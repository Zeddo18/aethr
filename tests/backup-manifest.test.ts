import { afterEach, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  APPROVED_STAGING_PROJECT_REF,
  createBackupManifest,
  verifyBackupManifest,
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


  it("rejects an encrypted dump replaced by a symbolic link", async () => {
    const directory = await backupDirectory();
    await createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    const dumpPath = path.join(directory, "data.sql.age");
    await rm(dumpPath);
    const target = path.join(directory, "outside-backup-target");
    await writeFile(target, "replacement bytes");
    await symlink(target, dumpPath);
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/regular files|regular, non-symlink/);
  });

  it("rejects a symbolic-link manifest", async () => {
    const directory = await backupDirectory();
    await createBackupManifest({
      directory, projectRef: APPROVED_STAGING_PROJECT_REF, supabaseCliVersion: "2.60.0",
    });
    const manifestPath = path.join(directory, "aethr-backup-manifest.json");
    await rm(manifestPath);
    const target = path.join(directory, "outside-manifest-target.json");
    await writeFile(target, "{}");
    await symlink(target, manifestPath);
    await expect(verifyBackupManifest(directory)).rejects.toThrow(/missing or is not a regular file/);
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

});
