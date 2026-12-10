import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 34 Nutrition Coach quota migration", () => {
  it("adds a separate coach quota without changing existing parse and transcription limits", () => {
    const sql = read("supabase/phase34.sql");
    expect(sql).toContain("('parse', 'transcribe', 'coach')");
    expect(sql).toContain("when 'parse' then v_limit := 12");
    expect(sql).toContain("when 'transcribe' then v_limit := 4");
    expect(sql).toContain("when 'coach' then v_limit := 8");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    expect(sql).toContain("revoke all on function public.consume_ai_quota(text) from public, anon, authenticated");
    expect(sql).toContain("grant execute on function public.consume_ai_quota(text) to authenticated");
  });
});

describe("Nutrition Coach request privacy and validation", () => {
  it("requires authentication and same-origin before reading a question or reserving quota", () => {
    const route = read("app/api/coach/nutrition/route.ts");
    const auth = route.indexOf("await supabase.auth.getUser()");
    const origin = route.indexOf("isSameOriginRequest(request)");
    const body = route.indexOf("readJsonBody(request");
    const quota = route.indexOf('consumeAiAllowance(supabase, "coach")');
    const provider = route.indexOf('fetch("https://api.openai.com/');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
  });

  it("loads only the authenticated user's recent food diary when explicit opt-in is true", () => {
    const route = read("app/api/coach/nutrition/route.ts");
    expect(route).toContain("body.includeDiary === true");
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain('.gte("eaten_on", start)');
    expect(route).toContain('.lte("eaten_on", end)');
    expect(route).not.toContain('.select("*")');
  });

  it("does not store conversation history or add a persistence table", () => {
    const route = read("app/api/coach/nutrition/route.ts");
    expect(route).not.toContain("insert(");
    expect(route).not.toContain("upsert(");
    expect(route).not.toContain("coach_messages");
    expect(route).not.toContain("conversation_id");
  });

  it("uses approved model, structured bounded output and provider timeout", () => {
    const route = read("app/api/coach/nutrition/route.ts");
    expect(route).toContain("getAllowedMealAnalysisModel");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
    expect(route).toContain("response_format: { type: \"json_schema\"");
  });
});
