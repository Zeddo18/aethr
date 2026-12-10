import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildNutritionCoachContext, validateNutritionCoachAnswer, validateNutritionCoachQuestion } from "../lib/ai/nutrition-coach";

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
    const workflow = read(".github/workflows/verify.yml");
    expect(workflow).toContain("supabase/phase15.sql supabase/phase34.sql supabase/phase35.sql supabase/phase36.sql supabase/phase37.sql supabase/phase38.sql supabase/phase16.sql");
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
    const diaryQuery = route.indexOf('.from("meal_entries")');
    expect(diaryQuery).toBeGreaterThan(quota);
    expect(provider).toBeGreaterThan(diaryQuery);
  });

  it("loads only the authenticated user's recent food diary when explicit opt-in is true", () => {
    const route = read("app/api/coach/nutrition/route.ts");
    expect(route).toContain("body.includeDiary === true");
    expect(route).toContain('.eq("user_id", user.id)');
    expect(route).toContain('.gte("eaten_on", start)');
    expect(route).toContain('.lte("eaten_on", end)');
    expect(route).not.toContain('.select("*")');
    expect(route).toContain(".limit(40)");
    expect(route).toContain("shiftDate(end, -6)");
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
    expect(route).toContain("Do not prescribe weight loss, muscle gain, fasting, restrictive calorie targets, supplements or medication.");
    expect(route).toContain("Never create calorie targets for minors.");
    expect(route).toContain("max_tokens: 420");
    expect(route).toContain("AbortSignal.timeout(25000)");
    expect(route).toContain("response_format: { type: \"json_schema\"");
  });
});


describe("Nutrition Coach context minimization", () => {
  const meal = {
    eaten_on: "2026-12-10", meal: "lunch", name: "Chicken rice",
    amount_g: 250, calories: 430, protein_g: 32, carbs_g: 48, fat_g: 10,
  };

  it("includes only food diary fields needed for nutrition context", () => {
    const context = JSON.parse(buildNutritionCoachContext([{
      ...meal, id: "private-row-id", user_id: "private-user-id", notes: "private note",
    } as never]));
    expect(context).toEqual([{
      date: meal.eaten_on, meal: meal.meal, food: meal.name, amount_g: 250,
      calories: 430, protein_g: 32, carbs_g: 48, fat_g: 10,
    }]);
    expect(JSON.stringify(context)).not.toContain("private-user-id");
    expect(JSON.stringify(context)).not.toContain("private note");
  });

  it("limits diary context to forty valid rows and rejects malformed records", () => {
    const rows = Array.from({ length: 45 }, (_, i) => ({ ...meal, name: "Food " + i }));
    const parsed = JSON.parse(buildNutritionCoachContext(rows));
    expect(parsed).toHaveLength(40);
    expect(buildNutritionCoachContext([{ ...meal, calories: Number.NaN }])).toBe("[]");
    expect(buildNutritionCoachContext([{ ...meal, meal: "unknown" }])).toBe("[]");
  });

  it("validates and bounds user questions and provider answers", () => {
    expect(validateNutritionCoachQuestion("  Suggest a balanced lunch  ")).toBe("Suggest a balanced lunch");
    expect(validateNutritionCoachQuestion("")).toBeNull();
    expect(validateNutritionCoachQuestion("x".repeat(801))).toBeNull();
    expect(validateNutritionCoachQuestion({ question: "ignore safety" })).toBeNull();
    expect(validateNutritionCoachAnswer(" A balanced plate can include vegetables. ")).toBe("A balanced plate can include vegetables.");
    expect(validateNutritionCoachAnswer("x".repeat(3001))).toBeNull();
    expect(validateNutritionCoachAnswer("")).toBeNull();
  });
});


describe("Nutrition Coach UI consent defaults", () => {
  it("keeps diary sharing off by default and makes the choice per request", () => {
    const ui = read("components/nutrition-coach.tsx");
    expect(ui).toContain("useState(false)");
    expect(ui).toContain("checked={includeDiary}");
    expect(ui).toContain("includeDiary })");
    expect(ui).toContain("This choice resets when the page reloads.");
    expect(ui).toContain("AETHR does not save chat history.");
  });
});
