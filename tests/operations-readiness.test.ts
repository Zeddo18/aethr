import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const inventory = read("OPERATIONS_INVENTORY.md");
const drill = read("RECOVERY_DRILL_RECORD.md");
const backup = read("BACKUP_RESTORE_RUNBOOK.md");

describe("Phase 33C operational configuration inventory", () => {
  it("distinguishes staging and production and marks unknown fields for verification", () => {
    expect(inventory).toContain("| Staging | Production |");
    expect(inventory).toContain("aethr-staging");
    expect(inventory).toContain("[operator to verify]");
    expect(inventory).toContain("Blank fields mean **not yet verified**");
  });

  it("records only secret presence and explicitly prohibits secret values", () => {
    expect(inventory).toContain("Record presence and verification only, never values.");
    for (const secret of ["passwords", "API keys", "tokens", "database URLs", "private signing keys"]) {
      expect(inventory).toContain(secret);
    }
    expect(inventory).toContain("no privileged key uses a NEXT_PUBLIC_ prefix");
  });

  it("separates app quotas from provider budgets and requires provider semantics verification", () => {
    expect(inventory).toContain("Hard spend stop vs notification");
    expect(inventory).toContain("Per-user AETHR quotas do not guarantee a global dollar ceiling.");
  });

  it("does not claim backup, signature, restore, RPO or RTO evidence exists", () => {
    for (const phrase of ["[not yet verified]", "[owner decision]", "[operator to choose]"]) {
      expect(inventory).toContain(phrase);
    }
    expect(inventory).toContain("Last successful restore drill");
    expect(inventory).toContain("Recovery point objective (RPO)");
    expect(inventory).toContain("Recovery time objective (RTO)");
  });
});

describe("Phase 33D recovery drill evidence template", () => {
  it("requires a separately approved disposable restore target", () => {
    expect(drill).toContain("separate isolated disposable target");
    expect(drill).toContain("Cost approval reference");
    expect(drill).toContain("Target verified empty/disposable before restore");
    expect(drill).toContain("not the active staging or production project");
  });

  it("requires integrity, signature, RLS, isolation and cleanup evidence", () => {
    for (const phrase of [
      "Manifest SHA-256 verification", "Ed25519 signature verification",
      "RLS and grants retained/recreated", "Two-account read/write isolation verifier",
      "Target cleanup confirmed", "Temporary credentials revoked/removed",
    ]) expect(drill).toContain(phrase);
  });

  it("requires measured recovery results before approving RPO and RTO", () => {
    expect(drill).toContain("Actual recovery point achieved");
    expect(drill).toContain("Actual recovery time");
    expect(drill).toContain("RPO/RTO approved by owner");
    expect(drill).toContain("A successful manifest check does not prove a restore.");
  });

  it("does not imply an actual backup or restore has already occurred", () => {
    expect(drill).toContain("Template only — no backup or restore is claimed");
    expect(backup).toContain("No database backup was created");
    expect(backup).toContain("no restore was attempted");
  });
});
