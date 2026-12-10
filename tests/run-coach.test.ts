import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildRunCoachContext,
  validateRunCoachAnswer,
  validateRunCoachQuestion,
} from "../lib/ai/run-coach";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 36 Run Coach quota migration", () => {
  it("adds a separate six-reply quota and preserves previous agent limits", () => {
    const sql = read("supabase/phase36.sql");
    expect(sql).toContain("('parse', 'transcribe', 'coach', 'workout_coach', 'run_coach')");
    expect(sql).toContain("when 'parse' then v_limit := 12");
    expect(sql).toContain("when 'transcribe' then v_limit := 4");
    expect(sql).toContain("when 'coach' then v_limit := 8");
    expect(sql).toContain("when 'workout_coach' then v_limit := 6");
    expect(sql).toContain("when 'run_coach' then v_limit := 6");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    expect(read(".github/workflows/verify.yml"))
      .toContain("supabase/phase35.sql supabase/phase36.sql supabase/phase37.sql supabase/phase38.sql supabase/phase16.sql");
  });
});

describe("Run Coach request privacy and authorization", () => {
  it("requires authentication and same-origin before body parsing, quota and provider calls", () => {
    const route = read("app/api/coach/run/route.ts");
    const auth = route.indexOf("await supabase.auth.getUser()");
    const origin = route.indexOf("isSameOriginRequest(request)");
    const body = route.indexOf("readJsonBody(request");
    const quota = route.indexOf('consumeAiAllowance(supabase, "run_coach")');
    const provider = route.indexOf('fetch("https://api.openai.com/');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
  });

  it("loads only the authenticated user's activity summaries after explicit opt-in", () => {
    const route = read("app/api/coach/run/route.ts");
    expect(route).toContain("body.includeHistory === true");
    expect(route).toContain('.from("activities")');
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain('.gte("started_at", start + "T00:00:00.000Z")');
    expect(route).toContain('.lte("started_at", end + "T23:59:59.999Z")');
    expect(route).toContain(".limit(20)");
    expect(route).toContain("shiftDate(end, -13)");
    expect(route).not.toContain("activity_route_points");
    expect(route).not.toContain("notes");
    expect(route).not.toContain('.select("*")');
  });

  it("uses safe movement guidance, structured output and bounded provider requests", () => {
    const route = read("app/api/coach/run/route.ts");
    expect(route).toContain("Do not diagnose injuries");
    expect(route).toContain("Do not prescribe extreme mileage");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
    expect(route).toContain('response_format: { type: "json_schema"');
  });
});

describe("Run Coach context minimization", () => {
  it("sends only bounded summaries and derived pace, never route or note fields", () => {
    const context = JSON.parse(buildRunCoachContext([{
      activity_type: "run", source: "gps", started_at: "2026-12-10T08:00:00.000Z",
      duration_seconds: 1800, distance_km: "5",
    }]));
    expect(context).toEqual([{
      activity: "run", source: "gps", started_at: "2026-12-10T08:00:00.000Z",
      duration_minutes: 30, distance_km: 5, pace_seconds_per_km: 360,
    }]);
    expect(JSON.stringify(context)).not.toContain("latitude");
    expect(JSON.stringify(context)).not.toContain("longitude");
    expect(JSON.stringify(context)).not.toContain("notes");
  });

  it("caps activity history at twenty rows and rejects invalid records", () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({
      activity_type: "walk", source: "manual", started_at: "2026-12-10T08:00:00.000Z",
      duration_seconds: 1200, distance_km: i,
    }));
    expect(JSON.parse(buildRunCoachContext(rows))).toHaveLength(20);
    expect(buildRunCoachContext([{ ...rows[0], activity_type: "cycle" }])).toBe("[]");
    expect(buildRunCoachContext([{ ...rows[0], duration_seconds: 0 }])).toBe("[]");
    expect(buildRunCoachContext([{ ...rows[0], distance_km: -2 }])).toBe("[]");
  });

  it("validates and bounds questions and provider answers", () => {
    expect(validateRunCoachQuestion("  Help me build an easy run-walk plan  ")).toBe("Help me build an easy run-walk plan");
    expect(validateRunCoachQuestion("")).toBeNull();
    expect(validateRunCoachQuestion("x".repeat(801))).toBeNull();
    expect(validateRunCoachQuestion({ question: "invalid" })).toBeNull();
    expect(validateRunCoachAnswer(" Start with a comfortable pace. ")).toBe("Start with a comfortable pace.");
    expect(validateRunCoachAnswer("x".repeat(3001))).toBeNull();
    expect(validateRunCoachAnswer("")).toBeNull();
  });
});

describe("Run Coach UI consent defaults", () => {
  it("keeps activity history sharing off by default and per request", () => {
    const ui = read("components/run-coach.tsx");
    expect(ui).toContain("useState(false)");
    expect(ui).toContain("checked={includeHistory}");
    expect(ui).toContain("includeHistory })");
    expect(ui).toContain("This choice resets when the page reloads.");
    expect(ui).toContain("GPS routes and notes are excluded.");
    expect(ui).toContain("AETHR does not save chat history.");
  });
});
