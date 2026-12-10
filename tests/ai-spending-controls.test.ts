import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("AI spending and abuse-control release documentation", () => {
  it("distinguishes per-user quotas from a global dollar-spend cap", () => {
    const runbook = read("AI_SPENDING_CONTROLS.md");
    expect(runbook).toContain("12 requests per authenticated user per UTC hour");
    expect(runbook).toContain("4 requests per authenticated user per UTC hour");
    expect(runbook).toContain("8 replies per authenticated user per UTC hour");
    expect(runbook).toContain("6 replies per authenticated user per UTC hour");
    expect(runbook).toContain("Recovery Coach quota");
    expect(runbook).toContain("Progress Coach quota");
    expect(runbook).toContain("Progress Coach quota");
    expect(runbook).toContain("There is no global application-wide request ceiling or dollar-spend cap in AETHR.");
    expect(runbook).toContain("Request/token rate limits constrain throughput; they are not equivalent to a hard dollar-spend ceiling.");
  });

  it("does not describe provider notifications as guaranteed hard spending stops", () => {
    const runbook = read("AI_SPENDING_CONTROLS.md");
    expect(runbook).toContain("verify whether each configured threshold is a notification, a soft limit, or an enforced stop");
    expect(runbook).toContain("If hard enforcement is not explicitly confirmed, treat it as an alert only.");
  });

  it("documents server-side key handling and the fail-closed emergency disable path", () => {
    const runbook = read("AI_SPENDING_CONTROLS.md");
    expect(runbook).toContain("OPENAI_API_KEY");
    expect(runbook).toContain("Never use a `NEXT_PUBLIC_*` name");
    expect(runbook).toContain("the AI routes return HTTP 503");
    expect(runbook).toContain("manual meal entry remains available");
  });

  it("keeps provider-side spending setup as an explicit public-launch gate", () => {
    const checklist = read("RELEASE_CHECKLIST.md");
    expect(checklist).toContain("AI_SPENDING_CONTROLS.md");
    expect(checklist).toContain("Do not claim AETHR has a global dollar-spend cap");
    expect(checklist).toContain("Rehearse emergency provider-key revocation and server-side secret removal in staging.");
  });
});
