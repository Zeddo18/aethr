import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildWorkoutCoachContext,
  validateWorkoutCoachAnswer,
  validateWorkoutCoachQuestion,
} from "../lib/ai/workout-coach";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 35 Workout Coach quota migration", () => {
  it("adds an independent six-reply quota and preserves existing limits", () => {
    const sql = read("supabase/phase35.sql");
    expect(sql).toContain("('parse', 'transcribe', 'coach', 'workout_coach')");
    expect(sql).toContain("when 'parse' then v_limit := 12");
    expect(sql).toContain("when 'transcribe' then v_limit := 4");
    expect(sql).toContain("when 'coach' then v_limit := 8");
    expect(sql).toContain("when 'workout_coach' then v_limit := 6");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    const workflow = read(".github/workflows/verify.yml");
    expect(workflow).toContain("supabase/phase34.sql supabase/phase35.sql supabase/phase36.sql supabase/phase37.sql supabase/phase38.sql supabase/phase16.sql");
  });
});

describe("Workout Coach request privacy and authorization", () => {
  it("requires authentication and same-origin before body parsing, quota and provider calls", () => {
    const route = read("app/api/coach/workout/route.ts");
    const auth = route.indexOf("await supabase.auth.getUser()");
    const origin = route.indexOf("isSameOriginRequest(request)");
    const body = route.indexOf("readJsonBody(request");
    const quota = route.indexOf('consumeAiAllowance(supabase, "workout_coach")');
    const provider = route.indexOf('fetch("https://api.openai.com/');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
  });

  it("loads only the authenticated user's recent sessions and sets after explicit opt-in", () => {
    const route = read("app/api/coach/workout/route.ts");
    expect(route).toContain("body.includeHistory === true");
    expect(route).toContain('.from("workout_sessions")');
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain('.gte("started_at", start + "T00:00:00.000Z")');
    expect(route).toContain('.lte("started_at", end + "T23:59:59.999Z")');
    expect(route).toContain('.from("workout_sets")');
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain(".limit(12)");
    expect(route).toContain(".limit(80)");
    expect(route).not.toContain('.select("*")');
    expect(route).not.toContain("activity_route_points");
    expect(route).not.toContain("notes");
  });

  it("does not persist coach messages or send account/session IDs to the model", () => {
    const route = read("app/api/coach/workout/route.ts");
    expect(route).not.toContain("insert(");
    expect(route).not.toContain("upsert(");
    expect(route).not.toContain("coach_messages");
    expect(route).not.toContain("conversation_id");
    const helper = read("lib/ai/workout-coach.ts");
    expect(helper).toContain("session_number: sessionIndex.get(set.session_id)");
    expect(helper).not.toContain("session_id: set.session_id");
  });

  it("uses the approved model, structured bounded output and timeout", () => {
    const route = read("app/api/coach/workout/route.ts");
    expect(route).toContain("getAllowedMealAnalysisModel");
    expect(route).toContain("Do not diagnose injuries");
    expect(route).toContain("Do not encourage maximal lifts, unsafe progression, overtraining");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
    expect(route).toContain('response_format: { type: "json_schema"');
  });
});

describe("Workout Coach context minimization", () => {
  const sessions = [
    { id: "private-session-1", title: "Full body", started_at: "2026-12-10T08:00:00.000Z", finished_at: "2026-12-10T09:00:00.000Z" },
  ];
  const sets = [
    { session_id: "private-session-1", exercise_name: "Squat", set_number: 1, repetitions: 10, weight_kg: 30 },
  ];

  it("converts internal session IDs to ordinals and keeps only workout facts", () => {
    const context = buildWorkoutCoachContext(sessions, sets);
    expect(context).toContain('"session_number":1');
    expect(context).not.toContain("private-session-1");
    expect(context).toContain('"exercise":"Squat"');
    expect(context).not.toContain("user_id");
  });

  it("caps history and filters malformed session and set values", () => {
    const many = Array.from({ length: 15 }, (_, i) => ({
      id: "id-" + i, title: "Session " + i, started_at: "2026-12-10T08:00:00.000Z", finished_at: null,
    }));
    const parsed = JSON.parse(buildWorkoutCoachContext(many, sets));
    expect(parsed.sessions).toHaveLength(12);
    expect(buildWorkoutCoachContext([{ ...sessions[0], started_at: "bad-date" }], sets))
      .toContain('"sessions":[]');
    expect(buildWorkoutCoachContext(sessions, [{ ...sets[0], repetitions: 0 }]))
      .toContain('"sets":[]');
  });

  it("validates and bounds questions and model answers", () => {
    expect(validateWorkoutCoachQuestion("  Help me plan a routine  ")).toBe("Help me plan a routine");
    expect(validateWorkoutCoachQuestion("")).toBeNull();
    expect(validateWorkoutCoachQuestion("x".repeat(801))).toBeNull();
    expect(validateWorkoutCoachQuestion({ question: "invalid" })).toBeNull();
    expect(validateWorkoutCoachAnswer(" Take rest between sessions. ")).toBe("Take rest between sessions.");
    expect(validateWorkoutCoachAnswer("x".repeat(3001))).toBeNull();
    expect(validateWorkoutCoachAnswer("")).toBeNull();
  });
});

describe("Workout Coach UI consent defaults", () => {
  it("keeps workout history sharing off by default and per request", () => {
    const ui = read("components/workout-coach.tsx");
    expect(ui).toContain("useState(false)");
    expect(ui).toContain("checked={includeHistory}");
    expect(ui).toContain("includeHistory })");
    expect(ui).toContain("This choice resets when the page reloads.");
    expect(ui).toContain("AETHR does not save chat history.");
  });
});
