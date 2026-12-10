import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("AETHR development agent system", () => {
  it("defines repository-wide safety and delivery rules", () => {
    const rules = read("AGENTS.md");
    expect(rules).toContain("Never use real health, fitness, GPS or account data in tests.");
    expect(rules).toContain("Do not merge until all required CI checks pass");
    expect(rules).toContain("Never run a restore against active staging or production.");
  });

  it("provides the orchestrator and core specialist agents", () => {
    for (const path of [
      ".github/agents/aethr-orchestrator.agent.md",
      ".github/agents/aethr-engineer.agent.md",
      ".github/agents/aethr-security.agent.md",
      ".github/agents/aethr-qa.agent.md",
      ".github/agents/aethr-supabase.agent.md",
      ".github/agents/aethr-ai-integration.agent.md",
    ]) {
      expect(existsSync(join(process.cwd(), path))).toBe(true);
      expect(read(path)).toContain("AGENTS.md");
    }
  });

  it("provides reusable repository, Supabase and verification skills", () => {
    for (const path of [
      ".github/skills/repo-context/SKILL.md",
      ".github/skills/supabase-safe-change/SKILL.md",
      ".github/skills/verification-gates/SKILL.md",
    ]) {
      expect(existsSync(join(process.cwd(), path))).toBe(true);
      expect(read(path)).toContain("description:");
    }
  });

  it("defines safety requirements for future in-app fitness agents", () => {
    const safety = read(".github/skills/fitness-agent-safety/SKILL.md");
    expect(safety).toContain("Data minimization and consent");
    expect(safety).toContain("No restrictive calorie targets for minors.");
    expect(safety).toContain("Do not diagnose or treat medical conditions");
  });

  it("does not describe development agents as deployed runtime services", () => {
    const orchestrator = read(".github/agents/aethr-orchestrator.agent.md");
    expect(orchestrator).toContain("You act only when invoked");
    expect(orchestrator).toContain("Do not claim to be an autonomous background service.");
  });
});
