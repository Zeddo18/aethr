#!/usr/bin/env node
/**
 * Phase 29B — local integrity manifest for encrypted AETHR staging dumps.
 * This tool never connects to Supabase, reads credentials, encrypts data, or
 * performs a restore. It only hashes already-encrypted files outside the repo.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign as cryptoSign, verify as cryptoVerify } from "node:crypto";
import { promises as fs } from "node:fs";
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
    const stat = await fs.lstat(fullPath);
    if (!stat.isFile() || stat.isSymbolicLink()) fail("Encrypted dump must be a regular, non-symlink file.");
    const bytes = await fs.readFile(fullPath);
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


export const SIGNATURE_NAME = MANIFEST_NAME + ".sig";

async function safeKeyFile(filePath, requirePrivatePermissions = false) {
  const requestedPath = path.resolve(filePath);
  const requestedStat = await fs.lstat(requestedPath);
  if (requestedStat.isSymbolicLink()) fail("Signing key must not be a symlink.");
  const resolved = await fs.realpath(requestedPath);
  const stat = await fs.lstat(resolved);
  if (!stat.isFile() || stat.isSymbolicLink()) fail("Signing key must be a regular, non-symlink file.");
  if (requirePrivatePermissions && process.platform !== "win32" && (stat.mode & 0o077) !== 0) fail("Private signing key permissions must be restricted to the owner.");
  const repo = await fs.realpath(repositoryRoot);
  const relative = path.relative(repo, resolved);
  if (relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative))) {
    fail("Signing keys must be stored outside the Git repository.");
  }
  return resolved;
}

export async function generateBackupSigningKeyPair({ privateKeyPath, publicKeyPath }) {
  const privatePath = path.resolve(privateKeyPath);
  const publicPath = path.resolve(publicKeyPath);
  if (privatePath === publicPath) fail("Private and public key paths must be different.");
  await safeDirectory(path.dirname(privatePath));
  await safeDirectory(path.dirname(publicPath));
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const privatePem = privateKey.export({ type: "pkcs8", format: "pem" });
  const publicPem = publicKey.export({ type: "spki", format: "pem" });
  const privateHandle = await fs.open(privatePath, "wx", 0o600);
  try {
    await privateHandle.writeFile(privatePem);
  } finally {
    await privateHandle.close();
  }
  try {
    const publicHandle = await fs.open(publicPath, "wx", 0o644);
    try {
      await publicHandle.writeFile(publicPem);
    } finally {
      await publicHandle.close();
    }
  } catch (error) {
    await fs.rm(privatePath, { force: true });
    throw error;
  }
  return { privateKeyPath: privatePath, publicKeyPath: publicPath };
}

export async function signBackupManifest({ directory, privateKeyPath }) {
  const root = await safeDirectory(directory);
  const keyPath = await safeKeyFile(privateKeyPath, true);
  await verifyBackupManifest(root);
  const manifestPath = path.join(root, MANIFEST_NAME);
  const manifestStat = await fs.lstat(manifestPath).catch(() => null);
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) fail("Backup manifest is missing or is not a regular file.");
  const manifestBytes = await fs.readFile(manifestPath);
  let key;
  try {
    key = createPrivateKey(await fs.readFile(keyPath));
  } catch {
    fail("Unable to read a valid Ed25519 private key.");
  }
  if (key.asymmetricKeyType !== "ed25519") fail("Backup signing requires an Ed25519 private key.");
  const signature = cryptoSign(null, manifestBytes, key);
  const signaturePath = path.join(root, SIGNATURE_NAME);
  const handle = await fs.open(signaturePath, "wx", 0o600);
  try {
    await handle.writeFile(signature.toString("base64") + "\n", "utf8");
  } finally {
    await handle.close();
  }
  return { signaturePath, algorithm: "Ed25519" };
}

export async function verifyBackupManifestSignature({ directory, publicKeyPath }) {
  const root = await safeDirectory(directory);
  await verifyBackupManifest(root);
  const keyPath = await safeKeyFile(publicKeyPath);
  const signaturePath = path.join(root, SIGNATURE_NAME);
  const signatureStat = await fs.lstat(signaturePath).catch(() => null);
  if (!signatureStat?.isFile() || signatureStat.isSymbolicLink() || signatureStat.size > 256) {
    fail("Backup manifest signature is missing or invalid.");
  }
  const encoded = (await fs.readFile(signaturePath, "utf8")).trim();
  if (!/^[A-Za-z0-9+/]{86}==$/.test(encoded)) fail("Backup manifest signature encoding is invalid.");
  const signature = Buffer.from(encoded, "base64");
  if (signature.length !== 64 || signature.toString("base64") !== encoded) fail("Backup manifest signature encoding is invalid.");
  let key;
  try {
    key = createPublicKey(await fs.readFile(keyPath));
  } catch {
    fail("Unable to read a valid Ed25519 public key.");
  }
  if (key.asymmetricKeyType !== "ed25519") fail("Backup verification requires an Ed25519 public key.");
  const valid = cryptoVerify(null, await fs.readFile(path.join(root, MANIFEST_NAME)), key, signature);
  if (!valid) fail("Backup manifest signature verification failed.");
  return { algorithm: "Ed25519", signatureVerified: true };
}

export async function verifyBackupManifest(directory) {
  const root = await safeDirectory(directory);
  const manifestPath = path.join(root, MANIFEST_NAME);
  const manifestStat = await fs.lstat(manifestPath).catch(() => null);
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) fail("Backup manifest is missing or is not a regular file.");
  let manifest;
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  } catch {
    fail("Backup manifest is not valid JSON.");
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
  const [command, directory, value1, value2] = args;
  if (command === "create") {
    const manifest = await createBackupManifest({ directory, projectRef: value1, supabaseCliVersion: value2 });
    process.stdout.write("Manifest created for approved staging project; encrypted files: " + manifest.files.length + "\n");
    return;
  }
  if (command === "verify") {
    const result = await verifyBackupManifest(directory);
    process.stdout.write("Backup integrity verified; encrypted files: " + result.filesVerified + "\n");
    return;
  }
  if (command === "keygen") {
    await generateBackupSigningKeyPair({ privateKeyPath: directory, publicKeyPath: value1 });
    process.stdout.write("Ed25519 backup signing key pair created outside the repository. Keep the private key offline.\n");
    return;
  }
  if (command === "sign") {
    await signBackupManifest({ directory, privateKeyPath: value1 });
    process.stdout.write("Backup manifest signed with Ed25519.\n");
    return;
  }
  if (command === "verify-signature") {
    await verifyBackupManifestSignature({ directory, publicKeyPath: value1 });
    process.stdout.write("Backup manifest signature verified with Ed25519.\n");
    return;
  }
  fail("Usage: node scripts/backup-manifest.mjs create <external-backup-dir> qdbcdgtdkalashttdagt <supabase-cli-version> | verify <external-backup-dir> | keygen <external-private-key.pem> <external-public-key.pem> | sign <external-backup-dir> <external-private-key.pem> | verify-signature <external-backup-dir> <external-public-key.pem>");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write("Backup manifest check failed: " + (error?.message ?? "unknown error") + "\n");
    process.exitCode = 1;
  });
}
