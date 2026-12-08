import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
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
});
