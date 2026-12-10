import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildRecoveryCoachContext,
  validateRecoveryCoachAnswer,
  validateRecoveryCoachQuestion,
} from "../lib/ai/recovery-coach";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 37 Recovery Coach quota migration", () => {
  it("adds an independent six-reply quota and preserves all earlier limits", () => {
    const sql = read("supabase/phase37.sql");
    expect(sql).toContain("('parse', 'transcribe', 'coach', 'workout_coach', 'run_coach', 'recovery_coach')");
    expect(sql).toContain("when 'parse' then v_limit := 12");
    expect(sql).toContain("when 'transcribe' then v_limit := 4");
    expect(sql).toContain("when 'coach' then v_limit := 8");
    expect(sql).toContain("when 'workout_coach' then v_limit := 6");
    expect(sql).toContain("when 'run_coach' then v_limit := 6");
    expect(sql).toContain("when 'recovery_coach' then v_limit := 6");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    expect(read(".github/workflows/verify.yml"))
      .toContain("supabase/phase36.sql supabase/phase37.sql supabase/phase38.sql supabase/phase16.sql");
  });
});

describe("Recovery Coach request privacy and authorization", () => {
  it("requires authentication and same-origin before body parsing, quota and provider calls", () => {
    const route = read("app/api/coach/recovery/route.ts");
    const auth = route.indexOf("await supabase.auth.getUser()");
    const origin = route.indexOf("isSameOriginRequest(request)");
    const body = route.indexOf("readJsonBody(request");
    const quota = route.indexOf('consumeAiAllowance(supabase, "recovery_coach")');
    const provider = route.indexOf('fetch("https://api.openai.com/');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
  });

  it("loads only the authenticated user's last 14 days of wellness summaries after opt-in", () => {
    const route = read("app/api/coach/recovery/route.ts");
    expect(route).toContain("body.includeHistory === true");
    expect(route).toContain('.from("wellness_logs")');
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain('.gte("log_date", start)');
    expect(route).toContain('.lte("log_date", end)');
    expect(route).toContain(".limit(14)");
    expect(route).not.toContain('.select("*")');
    expect(route).not.toContain("notes");
  });

  it("uses non-clinical wellness guidance, structured output and bounded provider requests", () => {
    const route = read("app/api/coach/recovery/route.ts");
    expect(route).toContain("Do not diagnose sleep disorders");
    expect(route).toContain("do not prescribe treatment, supplements or medication");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
    expect(route).toContain('response_format: { type: "json_schema"');
  });
});

describe("Recovery Coach context minimization", () => {
  it("converts exact sleep timestamps to duration and excludes journal notes", () => {
    const context = JSON.parse(buildRecoveryCoachContext([{
      log_date: "2026-12-10",
      sleep_start: "2026-12-09T22:00:00.000Z",
      sleep_end: "2026-12-10T06:00:00.000Z",
      energy: "okay", rest_feeling: "rested", activity_feeling: "ready",
      notes: "private journal detail",
    } as never]));
    expect(context).toEqual([{
      date: "2026-12-10", sleep_minutes: 480,
      energy: "okay", rest_feeling: "rested", activity_feeling: "ready",
    }]);
    expect(JSON.stringify(context)).not.toContain("22:00");
    expect(JSON.stringify(context)).not.toContain("private journal detail");
  });

  it("caps history at fourteen rows and rejects malformed values", () => {
    const rows = Array.from({ length: 18 }, (_, i) => ({
      log_date: "2026-12-" + String(i + 1).padStart(2, "0"),
      sleep_start: null, sleep_end: null, energy: "low",
      rest_feeling: "tired", activity_feeling: "rest",
    }));
    expect(JSON.parse(buildRecoveryCoachContext(rows))).toHaveLength(14);
    expect(buildRecoveryCoachContext([{ ...rows[0], energy: "very-low" }])).toBe("[]");
    expect(buildRecoveryCoachContext([{ ...rows[0], sleep_start: "2026-12-10T22:00:00Z" }])).toBe("[]");
    expect(buildRecoveryCoachContext([{ ...rows[0], sleep_start: "bad", sleep_end: "bad" }])).toBe("[]");
  });

  it("validates and bounds questions and provider answers", () => {
    expect(validateRecoveryCoachQuestion("  Help me wind down at night  ")).toBe("Help me wind down at night");
    expect(validateRecoveryCoachQuestion("")).toBeNull();
    expect(validateRecoveryCoachQuestion("x".repeat(801))).toBeNull();
    expect(validateRecoveryCoachQuestion({ question: "invalid" })).toBeNull();
    expect(validateRecoveryCoachAnswer(" Try a calm, repeatable wind-down routine. ")).toBe("Try a calm, repeatable wind-down routine.");
    expect(validateRecoveryCoachAnswer("x".repeat(3001))).toBeNull();
    expect(validateRecoveryCoachAnswer("")).toBeNull();
  });
});

describe("Recovery Coach UI consent defaults", () => {
  it("keeps wellness history sharing off by default and per request", () => {
    const ui = read("components/recovery-coach.tsx");
    expect(ui).toContain("useState(false)");
    expect(ui).toContain("checked={includeHistory}");
    expect(ui).toContain("includeHistory })");
    expect(ui).toContain("This choice resets when the page reloads.");
    expect(ui).toContain("Journal notes and exact sleep timestamps are excluded.");
    expect(ui).toContain("AETHR does not save chat history.");
  });
});
