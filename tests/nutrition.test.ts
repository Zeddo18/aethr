import { describe, expect, it } from "vitest";
import { calculateTargets } from "../lib/nutrition";

const now = new Date("2026-11-15T12:00:00Z");
const base = { sex: "male", birth_date: "1996-06-01", height_cm: 180, weight_kg: 80, activity_level: "moderate", goal: "maintain" };

describe("calculateTargets", () => {
  it("returns an optional adult maintenance estimate", () => {
    expect(calculateTargets(base, now)?.calories).toBe(2759);
  });
  it("does not automatically prescribe deficits or surpluses", () => {
    expect(calculateTargets({ ...base, goal: "lose" }, now)).toBeNull();
    expect(calculateTargets({ ...base, goal: "gain" }, now)).toBeNull();
  });
  it("does not generate calorie targets for minors", () => {
    expect(calculateTargets({ ...base, birth_date: "2010-06-01" }, now)).toBeNull();
    expect(calculateTargets({ ...base, birth_date: "2008-11-16" }, now)).toBeNull();
  });
  it("allows the adult threshold only on the eighteenth birthday", () => {
    expect(calculateTargets({ ...base, birth_date: "2008-11-15" }, now)).not.toBeNull();
    expect(calculateTargets({ ...base, birth_date: "2008-11-16" }, now)).toBeNull();
  });
  it("rejects impossible, malformed, and future birth dates", () => {
    for (const birth_date of ["2008-02-30", "2008-2-01", "not-a-date", "2027-01-01"]) {
      expect(calculateTargets({ ...base, birth_date }, now)).toBeNull();
    }
  });
  it("rejects non-finite and non-positive measurements", () => {
    for (const height_cm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(calculateTargets({ ...base, height_cm }, now)).toBeNull();
    }
    for (const weight_kg of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(calculateTargets({ ...base, weight_kg }, now)).toBeNull();
    }
  });
  it("rejects invalid clock values and non-positive calculated outputs", () => {
    expect(calculateTargets(base, new Date(Number.NaN))).toBeNull();
    expect(calculateTargets({ ...base, height_cm: 1, weight_kg: 1 }, now)).toBeNull();
  });
  it("returns null for an incomplete profile", () => {
    expect(calculateTargets({ ...base, weight_kg: null }, now)).toBeNull();
  });
});
