#!/usr/bin/env node
/**
 * Phase 29B — local integrity manifest for encrypted AETHR staging dumps.
 * This tool never connects to Supabase, reads credentials, encrypts data, or
 * performs a restore. It only hashes already-encrypted files outside the repo.
 */
import { createHash } from "node:crypto";
import { constants as fsConstants, promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const APPROVED_STAGING_PROJECT_REF = "qdbcdgtdkalashttdagt";
export const MANIFEST_NAME = "aethr-backup-manifest.json";
export const MANIFEST_FORMAT = "aethr-db-backup-manifest-v1";
const REQUIRED_DUMPS = ["roles", "schema", "data"];
const ENCRYPTED_FILE = /^(roles|schema|data)\.sql\.(age|gpg|enc)$/;
const CLI_VERSION = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;
const MANIFEST_KEYS = ["createdAt", "files", "format", "projectRef", "supabaseCliVersion"];
const FILE_KEYS = ["name", "sha256", "sizeBytes"];

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

function fail(message) {
  throw new Error(message);
}

async function safeDirectory(directory) {
  const resolved = await fs.realpath(path.resolve(directory));
  const stat = await fs.stat(resolved);
  if (!stat.isDirectory()) fail("Backup path must be a directory.");
  const repo = await fs.realpath(repositoryRoot);
  const relative = path.relative(repo, resolved);
  if (relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative))) {
    fail("Backup files must be stored outside the Git repository.");
  }
  return resolved;
}

async function readStableRegularFile(filePath, description) {
  let before;
  try {
    before = await fs.lstat(filePath);
  } catch {
    fail(description + " is missing or cannot be inspected.");
  }
  if (!before.isFile() || before.isSymbolicLink()) {
    fail(description + " must be a regular, non-symlink file.");
  }

  // O_NOFOLLOW prevents a symlink swap between lstat and open on platforms
  // that support it. Device/inode checks provide an additional identity check.
  const flags = fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0);
  let handle;
  try {
    handle = await fs.open(filePath, flags);
    const opened = await handle.stat();
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino) {
      fail(description + " changed while it was being opened.");
    }
    const bytes = await handle.readFile();
    const after = await handle.stat();
    const current = await fs.lstat(filePath);
    if (!current.isFile() || current.isSymbolicLink() ||
        current.dev !== opened.dev || current.ino !== opened.ino ||
        after.dev !== opened.dev || after.ino !== opened.ino ||
        after.size !== opened.size || after.mtimeMs !== opened.mtimeMs ||
        after.ctimeMs !== opened.ctimeMs || bytes.length !== after.size ||
        current.size !== after.size || current.mtimeMs !== after.mtimeMs ||
        current.ctimeMs !== after.ctimeMs) {
      fail(description + " changed while it was being read.");
    }
    return bytes;
  } catch (error) {
    if (error instanceof Error && /changed while|regular, non-symlink/.test(error.message)) throw error;
    fail(description + " could not be read safely.");
  } finally {
    await handle?.close();
  }
}

async function encryptedDumpFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  const found = new Set();
  for (const entry of entries) {
    if (/^(roles|schema|data)\.sql$/.test(entry.name)) {
      fail("Plaintext SQL dump detected. Encrypt all dumps before creating a manifest.");
    }
    const match = entry.name.match(ENCRYPTED_FILE);
    if (!match) {
      if (/\.sql\.(age|gpg|enc)$/i.test(entry.name)) fail("Unexpected encrypted SQL dump filename: " + entry.name);
      continue;
    }
    if (!entry.isFile()) fail("Encrypted dump entries must be regular files, not links or directories.");
    if (found.has(match[1])) fail("More than one encrypted " + match[1] + " dump was found.");
    found.add(match[1]);
    const fullPath = path.join(directory, entry.name);
    const bytes = await readStableRegularFile(fullPath, "Encrypted dump " + entry.name);
    if (bytes.length === 0) fail("Encrypted dump is empty: " + entry.name);
    files.push({
      name: entry.name,
      sizeBytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
  }
  const missing = REQUIRED_DUMPS.filter(name => !found.has(name));
  if (missing.length) fail("Missing encrypted dump(s): " + missing.join(", "));
  return files.sort((a, b) => a.name.localeCompare(b.name));
}

export async function createBackupManifest({ directory, projectRef, supabaseCliVersion, now = new Date() }) {
  if (projectRef !== APPROVED_STAGING_PROJECT_REF) {
    fail("Refusing to create a manifest for an unapproved or non-staging project.");
  }
  if (typeof supabaseCliVersion !== "string" || !CLI_VERSION.test(supabaseCliVersion)) {
    fail("Provide the Supabase CLI version (for example, 2.60.0).");
  }
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) fail("Invalid manifest timestamp.");
  const root = await safeDirectory(directory);
  const files = await encryptedDumpFiles(root);
  const manifest = {
    format: MANIFEST_FORMAT,
    projectRef,
    createdAt: now.toISOString(),
    supabaseCliVersion,
    files,
  };
  const destination = path.join(root, MANIFEST_NAME);
  const handle = await fs.open(destination, "wx", 0o600);
  try {
    await handle.writeFile(JSON.stringify(manifest, null, 2) + "\n", "utf8");
  } finally {
    await handle.close();
  }
  return manifest;
}

export async function verifyBackupManifest(directory) {
  const root = await safeDirectory(directory);
  const manifestPath = path.join(root, MANIFEST_NAME);
  const manifestStat = await fs.lstat(manifestPath).catch(() => null);
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) fail("Backup manifest is missing or is not a regular file.");
  let manifest;
  try {
    const manifestBytes = await readStableRegularFile(manifestPath, "Backup manifest");
    manifest = JSON.parse(manifestBytes.toString("utf8"));
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Backup manifest changed")) throw error;
    fail("Backup manifest is not valid JSON or could not be read safely.");
  }
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest) ||
      Object.keys(manifest).sort().join("|") !== MANIFEST_KEYS.join("|") ||
      manifest.format !== MANIFEST_FORMAT ||
      manifest.projectRef !== APPROVED_STAGING_PROJECT_REF ||
      typeof manifest.createdAt !== "string" ||
      Number.isNaN(Date.parse(manifest.createdAt)) ||
      new Date(manifest.createdAt).toISOString() !== manifest.createdAt ||
      typeof manifest.supabaseCliVersion !== "string" ||
      !CLI_VERSION.test(manifest.supabaseCliVersion) ||
      !Array.isArray(manifest.files)) {
    fail("Backup manifest metadata is invalid or targets an unapproved project.");
  }
  const expected = await encryptedDumpFiles(root);
  if (manifest.files.length !== expected.length) fail("Manifest file list does not match the encrypted dump set.");
  const recordedNames = new Set();
  for (const recorded of manifest.files) {
    if (!recorded || typeof recorded !== "object" || Array.isArray(recorded) ||
        Object.keys(recorded).sort().join("|") !== FILE_KEYS.join("|") ||
        typeof recorded.name !== "string" ||
        !ENCRYPTED_FILE.test(recorded.name) ||
        !Number.isSafeInteger(recorded.sizeBytes) || recorded.sizeBytes < 1 ||
        typeof recorded.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(recorded.sha256) ||
        recordedNames.has(recorded.name)) {
      fail("Backup manifest file metadata is invalid.");
    }
    recordedNames.add(recorded.name);
  }
  for (const actual of expected) {
    const recorded = manifest.files.find(file => file.name === actual.name);
    if (!recorded || recorded.sizeBytes !== actual.sizeBytes || recorded.sha256 !== actual.sha256) {
      fail("Backup integrity check failed for " + actual.name + ".");
    }
  }
  return { projectRef: manifest.projectRef, createdAt: manifest.createdAt, filesVerified: expected.length };
}

async function main(args) {
  const [command, directory, projectRef, cliVersion] = args;
  if (command === "create") {
    const manifest = await createBackupManifest({ directory, projectRef, supabaseCliVersion: cliVersion });
    process.stdout.write("Manifest created for approved staging project; encrypted files: " + manifest.files.length + "\n");
    return;
  }
  if (command === "verify") {
    const result = await verifyBackupManifest(directory);
    process.stdout.write("Backup integrity verified; encrypted files: " + result.filesVerified + "\n");
    return;
  }
  fail("Usage: node scripts/backup-manifest.mjs create <external-backup-dir> qdbcdgtdkalashttdagt <supabase-cli-version> | verify <external-backup-dir>");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write("Backup manifest check failed: " + (error?.message ?? "unknown error") + "\n");
    process.exitCode = 1;
  });
}
