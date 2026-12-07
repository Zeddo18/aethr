import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const runbook = read("BACKUP_RESTORE_RUNBOOK.md");

describe("Phase 29A backup and restore readiness", () => {
  it("does not claim automatic backups or PITR on the current Free plan", () => {
    expect(runbook).toContain("**Free** plan");
    expect(runbook).toContain("No backup schedule, encrypted backup copy, restore test");
    expect(runbook).toContain("PITR) is a paid add-on");
    expect(runbook).toContain("Do not enable PITR");
  });

  it("requires a project identity check and encrypted handling of sensitive exports", () => {
    expect(runbook).toContain("qdbcdgtdkalashttdagt");
    expect(runbook).toContain("outside the repository");
    expect(runbook).toContain("Encrypt the files");
    expect(runbook).toContain("precise GPS coordinates");
    expect(runbook).toContain("Do not commit dumps or encryption keys to Git");
  });

  it("keeps restore drills isolated and does not claim a successful recovery", () => {
    expect(runbook).toContain("Do not restore over the existing staging project");
    expect(runbook).toContain("separate isolated restore target");
    expect(runbook).toContain("A successful dump is not a successful restore");
    expect(runbook).toContain("no recovery point objective or recovery time objective is declared");
  });

  it("distinguishes database dumps from application exports and provider configuration", () => {
    expect(runbook).toContain("app's JSON export is a user-owned application-data export, not a database backup");
    expect(runbook).toContain("Auth settings, API keys, Vercel environment variables");
    expect(runbook).toContain("Database backups do not include Supabase Storage objects");
  });

  it("does not represent this documentation phase as a live backup or restore", () => {
    expect(runbook).toContain("No database backup was created");
    expect(runbook).toContain("no Supabase migration was applied");
    expect(runbook).toContain("No staging or production data/settings were changed.");
  });
});
