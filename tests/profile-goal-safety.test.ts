import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseProfileGoal } from "../lib/profile-goal";

describe("Phase 31A neutral profile focus", () => {
  it("accepts only the neutral routine-maintenance focus", () => {
    expect(parseProfileGoal("maintain")).toBe("maintain");
    expect(parseProfileGoal("")).toBeNull();
    expect(parseProfileGoal(null)).toBeNull();
  });

  it("rejects weight-loss, muscle-gain and arbitrary goals at the shared validator", () => {
    for (const value of ["lose", "gain", "cut", "bulk", "unknown", 12, {}]) {
      expect(parseProfileGoal(value)).toBeNull();
    }
  });

  it("keeps the profile UI free of weight-loss and muscle-gain goal choices", () => {
    const form = readFileSync("components/profile-form.tsx", "utf8");
    expect(form).toContain('label="Focus"');
    expect(form).toContain('options={[["maintain", "Maintain a balanced routine"]]}');
    expect(form).not.toContain('["lose"');
    expect(form).not.toContain('["gain"');
    expect(form).toContain("does not prescribe weight-loss or muscle-gain targets");
  });

  it("enforces the same restriction in the server action, not only the browser", () => {
    const action = readFileSync("app/actions.ts", "utf8");
    expect(action).toContain('const goalInput = formData.get("goal")');
    expect(action).toContain("parseProfileGoal(goalInput)");
    expect(action).toContain("AETHR supports a neutral routine-maintenance focus only.");
  });
});
