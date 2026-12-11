import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

const agents = [
  { name: "Nutrition", page: "app/(app)/coach/nutrition/page.tsx", component: "components/nutrition-coach.tsx", route: "app/api/coach/nutrition/route.ts", quota: '"coach"' },
  { name: "Workout", page: "app/(app)/coach/workout/page.tsx", component: "components/workout-coach.tsx", route: "app/api/coach/workout/route.ts", quota: '"workout_coach"' },
  { name: "Run", page: "app/(app)/coach/run/page.tsx", component: "components/run-coach.tsx", route: "app/api/coach/run/route.ts", quota: '"run_coach"' },
  { name: "Recovery", page: "app/(app)/coach/recovery/page.tsx", component: "components/recovery-coach.tsx", route: "app/api/coach/recovery/route.ts", quota: '"recovery_coach"' },
  { name: "Progress", page: "app/(app)/coach/progress/page.tsx", component: "components/progress-coach.tsx", route: "app/api/coach/progress/route.ts", quota: '"progress_coach"' },
];

describe("Phase 39 — five-agent acceptance guardrails", () => {
  it.each(agents)("$name page is present and uses its matching UI component", agent => {
    expect(read(agent.page)).toContain(agent.name + "Coach");
    expect(read(agent.component)).toContain('fetch("/api/coach/');
    expect(read(agent.component)).toContain("useState(false)");
    expect(read(agent.component)).toContain("checked={include");
    expect(read(agent.component)).toContain("This choice resets when the page reloads.");
    expect(read(agent.component)).toContain("AETHR does not save chat history.");
  });

  it.each(agents)("$name API authenticates, checks origin, validates input, and reserves its own quota", agent => {
    const source = read(agent.route);
    const auth = source.indexOf("await supabase.auth.getUser()");
    const origin = source.indexOf("isSameOriginRequest(request)");
    const body = source.indexOf("readJsonBody(request");
    const quota = source.indexOf("consumeAiAllowance(supabase, " + agent.quota + ")");
    const provider = source.indexOf('fetch("https://api.openai.com/v1/chat/completions"');
    expect(auth).toBeGreaterThanOrEqual(0);
    expect(origin).toBeGreaterThan(auth);
    expect(body).toBeGreaterThan(origin);
    expect(quota).toBeGreaterThan(body);
    expect(provider).toBeGreaterThan(quota);
    expect(source).toContain('if (allowance !== "allowed") return aiQuotaError(allowance);');
    expect(source).toContain("getAllowedMealAnalysisModel");
    expect(source).toContain("signal: AbortSignal.timeout(25000)");
  });

  it.each(agents)("$name API uses bounded structured output and rejects invalid provider responses", agent => {
    const source = read(agent.route);
    expect(source).toContain('response_format: { type: "json_schema"');
    expect(source).toContain("max_tokens: 420");
    expect(source).toContain("validate");
    expect(source).toContain("if (!answer)");
    expect(source).toContain("status: 502");
  });

  it("does not expose the OpenAI key through client-side environment variables", () => {
    const files = agents.map(agent => read(agent.component)).join("\n");
    expect(files).not.toContain("OPENAI_API_KEY");
    expect(files).not.toContain("NEXT_PUBLIC_OPENAI");
    for (const agent of agents) {
      const route = read(agent.route);
      expect(route).toContain("process.env.OPENAI_API_KEY");
      expect(route).not.toContain("NEXT_PUBLIC_OPENAI");
    }
  });

  it("keeps the five agents on distinct server-side quota kinds", () => {
    const quota = read("lib/ai/quota.ts");
    for (const agent of agents) expect(quota).toContain(agent.quota.slice(1, -1));
    const dbTest = read("tests/db/ai-quota.sql");
    for (const agent of agents) expect(dbTest).toContain(agent.quota.slice(1, -1));
  });
});
