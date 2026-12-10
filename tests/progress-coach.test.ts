import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildProgressCoachContext,
  validateProgressCoachAnswer,
  validateProgressCoachQuestion,
} from "../lib/ai/progress-coach";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 38 Progress Coach quota migration", () => {
  it("adds an independent six-reply quota and preserves previous agent limits", () => {
    const sql = read("supabase/phase38.sql");
    expect(sql).toContain("('parse', 'transcribe', 'coach', 'workout_coach', 'run_coach', 'recovery_coach', 'progress_coach')");
    expect(sql).toContain("when 'parse' then v_limit := 12");
    expect(sql).toContain("when 'transcribe' then v_limit := 4");
    expect(sql).toContain("when 'coach' then v_limit := 8");
    expect(sql).toContain("when 'workout_coach' then v_limit := 6");
    expect(sql).toContain("when 'run_coach' then v_limit := 6");
    expect(sql).toContain("when 'recovery_coach' then v_limit := 6");
    expect(sql).toContain("when 'progress_coach' then v_limit := 6");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    expect(read(".github/workflows/verify.yml"))
      .toContain("supabase/phase37.sql supabase/phase38.sql supabase/phase16.sql");
  });
});

describe("Progress Coach request privacy and authorization", () => {
  it("requires authentication and same-origin before body parsing, quota and provider calls", () => {
    const route = read("app/api/coach/progress/route.ts");
    const auth = route.indexOf("await supabase.auth.getUser()");
    const origin = route.indexOf("isSameOriginRequest(request)");
    const body = route.indexOf("readJsonBody(request");
    const quota = route.indexOf('consumeAiAllowance(supabase, "progress_coach")');
    const provider = route.indexOf('fetch("https://api.openai.com/');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
  });

  it("queries only minimal fields from the authenticated user's four-week records", () => {
    const route = read("app/api/coach/progress/route.ts");
    expect(route).toContain('.from("meal_entries").select("eaten_on")');
    expect(route).toContain('.from("workout_sessions").select("started_at,finished_at")');
    expect(route).toContain('.from("activities").select("started_at,activity_type,duration_seconds,distance_km")');
    expect(route.match(/\.eq\("user_id", user\.id\)/g)).toHaveLength(3);
    expect(route).toContain(".limit(500)");
    expect(route).toContain(".limit(100)");
    expect(route).not.toContain("notes");
    expect(route).not.toContain("activity_route_points");
    expect(route).not.toContain("weight_kg");
    expect(route).not.toContain("calories");
  });

  it("prohibits restrictive goals, streak pressure and performance rankings", () => {
    const route = read("app/api/coach/progress/route.ts");
    expect(route).toContain("Never prescribe weight loss, calorie deficits, restrictive eating, weight targets or performance rankings.");
    expect(route).toContain("Do not shame users, create streak pressure");
    expect(route).toContain("four weekly aggregate summaries");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
  });
});

describe("Progress Coach aggregation and privacy", () => {
  it("sends four weekly aggregates, not raw diary or activity rows", () => {
    const result = buildProgressCoachContext(
      "2026-11-14", "2026-12-11",
      [{ eaten_on: "2026-12-10" }, { eaten_on: "2026-12-10" }, { eaten_on: "2026-12-08" }],
      [{ started_at: "2026-12-10T08:00:00.000Z", finished_at: "2026-12-10T09:00:00.000Z" }],
      [{ started_at: "2026-12-10T08:00:00.000Z", activity_type: "run", duration_seconds: 1800, distance_km: 5 }],
    );
    const context = JSON.parse(result.context);
    expect(context).toHaveLength(4);
    expect(context[3]).toEqual({
      week: "Week 4", food_logging_days: 2, completed_workouts: 1,
      movement_sessions: 1, movement_minutes: 30, movement_km: 5,
      runs: 1, walks: 0, treadmill_sessions: 0,
    });
    expect(JSON.stringify(context)).not.toContain("2026-12-10");
    expect(JSON.stringify(context)).not.toContain("started_at");
    expect(JSON.stringify(context)).not.toContain("eaten_on");
    expect(result.partial).toBe(false);
  });

  it("filters invalid movement rows and flags capped source datasets", () => {
    const meals = Array.from({ length: 500 }, () => ({ eaten_on: "2026-12-10" }));
    const result = buildProgressCoachContext("2026-11-14", "2026-12-11", meals, [], [
      { started_at: "2026-12-10T08:00:00Z", activity_type: "run", duration_seconds: -1, distance_km: 2 },
      { started_at: "2026-12-10T08:00:00Z", activity_type: "cycling", duration_seconds: 300, distance_km: 2 },
    ]);
    expect(result.partial).toBe(true);
    expect(JSON.parse(result.context)[3].movement_sessions).toBe(0);
  });

  it("validates and bounds questions and provider answers", () => {
    expect(validateProgressCoachQuestion("  Suggest one realistic habit for next week  ")).toBe("Suggest one realistic habit for next week");
    expect(validateProgressCoachQuestion("")).toBeNull();
    expect(validateProgressCoachQuestion("x".repeat(801))).toBeNull();
    expect(validateProgressCoachQuestion({ question: "invalid" })).toBeNull();
    expect(validateProgressCoachAnswer(" Try one small, repeatable change. ")).toBe("Try one small, repeatable change.");
    expect(validateProgressCoachAnswer("x".repeat(3001))).toBeNull();
    expect(validateProgressCoachAnswer("")).toBeNull();
  });
});

describe("Progress Coach UI consent defaults", () => {
  it("keeps progress sharing off by default and per request", () => {
    const ui = read("components/progress-coach.tsx");
    expect(ui).toContain("useState(false)");
    expect(ui).toContain("checked={includeHistory}");
    expect(ui).toContain("includeHistory })");
    expect(ui).toContain("This choice resets when the page reloads.");
    expect(ui).toContain("Raw meal, workout and activity records are summarized on the server first.");
    expect(ui).toContain("AETHR does not save chat history.");
  });
});
