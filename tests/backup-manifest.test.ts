import { afterEach, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  APPROVED_STAGING_PROJECT_REF,
  createBackupManifest,
  verifyBackupManifest,
  generateBackupSigningKeyPair,
  signBackupManifest,
  verifyBackupManifestSignature,
} from "../scripts/backup-manifest.mjs";

const temporaryDirectories: string[] = [];
async function backupDirectory() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "aethr-backup-test-"));
  temporaryDirectories.push(directory);
  for (const name of ["roles.sql.age", "schema.sql.age", "data.sql.age"]) {
    await writeFile(path.join(directory, name), "encrypted-fixture-" + name);
  }
  return directory;
}


async function signingKeys() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "aethr-signing-test-"));
  temporaryDirectories.push(directory);
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const privateKeyPath = path.join(directory, "backup-private.pem");
  const publicKeyPath = path.join(directory, "backup-public.pem");
  await writeFile(privateKeyPath, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
  await writeFile(publicKeyPath, publicKey.export({ type: "spki", format: "pem" }));
  return { directory, privateKeyPath, publicKeyPath };
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(directory => rm(directory, { recursive: true, force: true })));
});

describe("Phase 29B encrypted backup manifest", () => {
  it("creates a metadata-only manifest for the approved staging project", async () => {
    const directory = await backupDirectory();
    const manifest = await createBackupManifest({
      directory,
      projectRef: APPROVED_STAGING_PROJECT_REF,
      supabaseCliVersion: "2.60.0",
      now: new Date("2026-12-09T00:00:00.000Z"),
    });
    expect(manifest.files).toHaveLength(3);
    expect(manifest.files.every(file => /^[a-f0-9]{64}$/.test(file.sha256))).toBe(true);
    expect(JSON.stringify(manifest)).not.toMatch(/password|token|connection|string|gps|email/i);
    expect(await verifyBackupManifest(directory)).toMatchObject({ filesVerified: 3, projectRef: APPROVED_STAGING_PROJECT_REF });
  });

  it("rejects any project other than the explicitly approved staging project", async () => {
    const directory = await backupDirectory();
    await expect(createBackupManifest({
      directory, projectRef: "production-project", supabaseCliVersion: "2.60.0",
    })).rejects.toThrow(/unapproved or non-staging/);
  });

  it("refuses plaintext SQL dumps", async () => {
    const directory = await backupDirectory();
    await writeFile(path.join(directory, "data.sql"), "private data");
    await expect(createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    })).rejects.toThrow(/Plaintext SQL dump detected/);
  });

  it("rejects missing encrypted dump categories", async () => {
    const directory = await backupDirectory();
    await rm(path.join(directory, "roles.sql.age"));
    await expect(createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    })).rejects.toThrow(/Missing encrypted dump/);
  });

  it("detects tampering after manifest creation", async () => {
    const directory = await backupDirectory();
    await createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    await writeFile(path.join(directory, "data.sql.age"), "changed encrypted bytes");
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/integrity check failed/);
  });

  it("does not overwrite an existing manifest", async () => {
    const directory = await backupDirectory();
    const args = { directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0" };
    await createBackupManifest(args);
    await expect(createBackupManifest(args)).rejects.toThrow();
    const stored = JSON.parse(await readFile(path.join(directory, "aethr-backup-manifest.json"), "utf8"));
    expect(stored.format).toBe("aethr-db-backup-manifest-v1");
  });

  it("refuses backup directories inside the repository", async () => {
    const directory = path.join(process.cwd(), ".aethr-backup-test-inside-repo");
    await mkdir(directory, { recursive: true });
    temporaryDirectories.push(directory);
    await expect(createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    })).rejects.toThrow(/outside the Git repository/);
  });
  it("rejects malformed CLI versions instead of accepting a numeric prefix", async () => {
    const directory = await backupDirectory();
    await expect(createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0garbage",
    })).rejects.toThrow(/Supabase CLI version/);
  });

  it("rejects extra manifest metadata that could silently carry secrets", async () => {
    const directory = await backupDirectory();
    await createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    const manifestPath = path.join(directory, "aethr-backup-manifest.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    manifest.connectionString = "must-not-be-recorded";
    await writeFile(manifestPath, JSON.stringify(manifest));
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/metadata is invalid/);
  });

  it("rejects malformed per-file metadata and non-canonical timestamps", async () => {
    const directory = await backupDirectory();
    await createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    const manifestPath = path.join(directory, "aethr-backup-manifest.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    manifest.files[0].sha256 = "not-a-sha256";
    await writeFile(manifestPath, JSON.stringify(manifest));
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/file metadata is invalid/);

    manifest.files[0].sha256 = "a".repeat(64);
    manifest.createdAt = "2026-12-09T00:00:00+08:00";
    await writeFile(manifestPath, JSON.stringify(manifest));
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/metadata is invalid/);
  });

  it("rejects unexpected encrypted SQL dump filenames", async () => {
    const directory = await backupDirectory();
    await writeFile(path.join(directory, "extra.sql.age"), "unexpected encrypted content");
    await expect(createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    })).rejects.toThrow(/Unexpected encrypted SQL dump filename/);
  });

  it("exercises the actual create and verify CLI commands", async () => {
    const directory = await backupDirectory();
    const script = path.join(process.cwd(), "scripts/backup-manifest.mjs");
    const create = spawnSync(process.execPath, [
      script, "create", directory, APPROVED_STAGING_PROJECT_REF, "2.60.0",
    ], { encoding: "utf8" });
    expect(create.status).toBe(0);
    expect(create.stdout).toContain("Manifest created");
    const verify = spawnSync(process.execPath, [script, "verify", directory], { encoding: "utf8" });
    expect(verify.status).toBe(0);
    expect(verify.stdout).toContain("Backup integrity verified");
    expect(verify.stdout).not.toContain("encrypted-fixture");
  });

  it("returns a failing CLI exit code when an encrypted dump is changed", async () => {
    const directory = await backupDirectory();
    const script = path.join(process.cwd(), "scripts/backup-manifest.mjs");
    const create = spawnSync(process.execPath, [
      script, "create", directory, APPROVED_STAGING_PROJECT_REF, "2.60.0",
    ], { encoding: "utf8" });
    expect(create.status).toBe(0);
    await writeFile(path.join(directory, "schema.sql.age"), "tampered");
    const verify = spawnSync(process.execPath, [script, "verify", directory], { encoding: "utf8" });
    expect(verify.status).toBe(1);
    expect(verify.stderr).toContain("integrity check failed");
  });

  it("signs a valid manifest with Ed25519 and verifies it with the external public key", async () => {
    const backup = await backupDirectory();
    const keys = await signingKeys();
    await createBackupManifest({
      directory: backup, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    expect(await signBackupManifest({ directory: backup, privateKeyPath: keys.privateKeyPath }))
      .toMatchObject({ algorithm: "Ed25519" });
    expect(await verifyBackupManifestSignature({ directory: backup, publicKeyPath: keys.publicKeyPath }))
      .toMatchObject({ algorithm: "Ed25519", signatureVerified: true });
  });

  it("rejects a modified manifest after signing", async () => {
    const backup = await backupDirectory();
    const keys = await signingKeys();
    await createBackupManifest({
      directory: backup, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    await signBackupManifest({ directory: backup, privateKeyPath: keys.privateKeyPath });
    const manifestPath = path.join(backup, "aethr-backup-manifest.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    manifest.createdAt = "2026-12-10T00:00:00.000Z";
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    await expect(verifyBackupManifestSignature({ directory: backup, publicKeyPath: keys.publicKeyPath }))
      .rejects.toThrow(/signature verification failed/);
  });

  it("rejects verification with a different Ed25519 public key", async () => {
    const backup = await backupDirectory();
    const signer = await signingKeys();
    const other = await signingKeys();
    await createBackupManifest({
      directory: backup, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    await signBackupManifest({ directory: backup, privateKeyPath: signer.privateKeyPath });
    await expect(verifyBackupManifestSignature({ directory: backup, publicKeyPath: other.publicKeyPath }))
      .rejects.toThrow(/signature verification failed/);
  });

  it("refuses to store signing keys inside the Git repository", async () => {
    const backup = await backupDirectory();
    const privateKeyPath = path.join(process.cwd(), ".aethr-test-private.pem");
    const publicKeyPath = path.join(process.cwd(), ".aethr-test-public.pem");
    await expect(generateBackupSigningKeyPair({ privateKeyPath, publicKeyPath }))
      .rejects.toThrow(/outside the Git repository/);
  });

  it("creates keys without overwriting existing files", async () => {
    const keys = await signingKeys();
    await expect(generateBackupSigningKeyPair(keys)).rejects.toThrow();
  });

  it("exercises keygen, sign and signature verification CLI commands", async () => {
    const backup = await backupDirectory();
    const keysDir = await mkdtemp(path.join(os.tmpdir(), "aethr-cli-keygen-"));
    temporaryDirectories.push(keysDir);
    const privateKeyPath = path.join(keysDir, "private.pem");
    const publicKeyPath = path.join(keysDir, "public.pem");
    const script = path.join(process.cwd(), "scripts/backup-manifest.mjs");
    const keygen = spawnSync(process.execPath, [script, "keygen", privateKeyPath, publicKeyPath], { encoding: "utf8" });
    expect(keygen.status).toBe(0);
    await createBackupManifest({
      directory: backup, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    const sign = spawnSync(process.execPath, [script, "sign", backup, privateKeyPath], { encoding: "utf8" });
    expect(sign.status).toBe(0);
    const verify = spawnSync(process.execPath, [script, "verify-signature", backup, publicKeyPath], { encoding: "utf8" });
    expect(verify.status).toBe(0);
    expect(verify.stdout).toContain("signature verified");
  });

  it("rejects private signing keys readable by group or other users", async () => {
    const backup = await backupDirectory();
    const keys = await signingKeys();
    const insecurePath = path.join(keys.directory, "insecure-private.pem");
    const { privateKey } = generateKeyPairSync("ed25519");
    await writeFile(insecurePath, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o644 });
    await createBackupManifest({
      directory: backup, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    await expect(signBackupManifest({ directory: backup, privateKeyPath: insecurePath }))
      .rejects.toThrow(/permissions must be restricted/);
  });

});
