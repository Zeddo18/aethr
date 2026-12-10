import { describe, it, expect, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { consumeAiAllowance, aiQuotaError } from "../lib/ai/quota";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const fakeClient = (result: unknown) => ({
  rpc: vi.fn().mockResolvedValue(result),
}) as unknown as SupabaseClient;

describe("Phase 15 persistent AI quota integration", () => {
  it("allows the provider call only after database confirms consumption", async () => {
    const c = fakeClient({ data: true, error: null });
    expect(await consumeAiAllowance(c, "parse")).toBe("allowed");
    expect(c.rpc).toHaveBeenCalledWith("consume_ai_quota", { p_kind: "parse" });
  });

  it("reserves a separate database-backed quota for Nutrition Coach replies", async () => {
    const c = fakeClient({ data: true, error: null });
    expect(await consumeAiAllowance(c, "coach")).toBe("allowed");
    expect(c.rpc).toHaveBeenCalledWith("consume_ai_quota", { p_kind: "coach" });
  });

  it("treats an exhausted database quota as a hard 429 without a provider call", async () => {
    const c = fakeClient({ data: false, error: null });
    const decision = await consumeAiAllowance(c, "transcribe");
    expect(decision).toBe("limited");
    const response = aiQuotaError("limited");
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("3600");
  });

  it("fails closed when the migration is missing or Supabase errors", async () => {
    const c = fakeClient({ data: null, error: { code: "PGRST202" } });
    const decision = await consumeAiAllowance(c, "parse");
    expect(decision).toBe("unavailable");
    const response = aiQuotaError("unavailable");
    expect(response.status).toBe(503);
  });

  it("fails closed on malformed RPC data", async () => {
    expect(await consumeAiAllowance(fakeClient({ data: "true", error: null }), "parse")).toBe("unavailable");
    const throwing = { rpc: vi.fn().mockRejectedValue(Error("network")) } as unknown as SupabaseClient;
    expect(await consumeAiAllowance(throwing, "parse")).toBe("unavailable");
  });

  it("requires a quota reservation before both paid OpenAI fetches", () => {
    const routes = [
      ["app/api/ai/parse/route.ts", 'consumeAiAllowance(supabase, "parse")'],
      ["app/api/ai/transcribe/route.ts", 'consumeAiAllowance(supabase, "transcribe")'],
      ["app/api/coach/nutrition/route.ts", 'consumeAiAllowance(supabase, "coach")'],
      ["app/api/coach/workout/route.ts", 'consumeAiAllowance(supabase, "workout_coach")'],
      ["app/api/coach/run/route.ts", 'consumeAiAllowance(supabase, "run_coach")'],
      ["app/api/coach/recovery/route.ts", 'consumeAiAllowance(supabase, "recovery_coach")'],
      ["app/api/coach/progress/route.ts", 'consumeAiAllowance(supabase, "progress_coach")'],
    ];
    for (const [path, reservation] of routes) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      const reservationIndex = source.indexOf(reservation);
      const providerIndex = source.indexOf('fetch("https://api.openai.com/');
      expect(reservationIndex, path).toBeGreaterThan(0);
      expect(providerIndex, path).toBeGreaterThan(reservationIndex);
      expect(source).toContain('if (allowance !== "allowed") return aiQuotaError(allowance);');
    }
  });
  it("authenticates and rejects cross-origin requests before reserving AI quota", () => {
    const routes = [
      "app/api/ai/parse/route.ts",
      "app/api/ai/transcribe/route.ts",
      "app/api/coach/nutrition/route.ts",
      "app/api/coach/workout/route.ts",
      "app/api/coach/run/route.ts",
      "app/api/coach/recovery/route.ts",
      "app/api/coach/progress/route.ts",
    ];
    for (const path of routes) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      const auth = source.indexOf("await supabase.auth.getUser()");
      const origin = source.indexOf("isSameOriginRequest(request)");
      const quota = source.indexOf("consumeAiAllowance(supabase");
      expect(auth, path).toBeGreaterThanOrEqual(0);
      expect(origin, path).toBeGreaterThan(auth);
      expect(quota, path).toBeGreaterThan(origin);
      expect(source).toContain('if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });');
      expect(source).toContain('return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });');
    }
  });

  it("validates request content before consuming a paid AI allowance", () => {
    const parse = readFileSync(join(process.cwd(), "app/api/ai/parse/route.ts"), "utf8");
    const parseBody = parse.indexOf("readJsonBody(request,");
    const parseQuota = parse.indexOf('consumeAiAllowance(supabase, "parse")');
    expect(parseBody).toBeGreaterThanOrEqual(0);
    expect(parseQuota).toBeGreaterThan(parseBody);

    const transcribe = readFileSync(join(process.cwd(), "app/api/ai/transcribe/route.ts"), "utf8");
    const audioRead = transcribe.indexOf("readRequestBytes(request,");
    const formParse = transcribe.indexOf("boundedRequest.formData()");
    const fileValidation = transcribe.indexOf("audio.size < 100");
    const signatureValidation = transcribe.indexOf("hasExpectedAudioSignature(audio.type, signature)");
    const transcribeQuota = transcribe.indexOf('consumeAiAllowance(supabase, "transcribe")');
    expect(audioRead).toBeGreaterThanOrEqual(0);
    expect(formParse).toBeGreaterThan(audioRead);
    expect(fileValidation).toBeGreaterThan(formParse);
    expect(signatureValidation).toBeGreaterThan(fileValidation);
    expect(transcribeQuota).toBeGreaterThan(signatureValidation);
  });

  it("requires provider timeouts and an immediate fail-closed return on quota denial", () => {
    for (const path of ["app/api/ai/parse/route.ts", "app/api/ai/transcribe/route.ts", "app/api/coach/nutrition/route.ts"]) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      const quota = source.indexOf("consumeAiAllowance(supabase");
      const denied = source.indexOf('if (allowance !== "allowed") return aiQuotaError(allowance);');
      const provider = source.indexOf('fetch("https://api.openai.com/');
      expect(denied, path).toBeGreaterThan(quota);
      expect(provider, path).toBeGreaterThan(denied);
      expect(source).toContain("signal: AbortSignal.timeout(25000)");
    }
  });

  it("rejects unsupported meal models and invalid image payloads before quota consumption", () => {
    const source = readFileSync(join(process.cwd(), "app/api/ai/parse/route.ts"), "utf8");
    const modelGuard = source.indexOf("if (!model) return NextResponse.json");
    const imageGuard = source.indexOf("!isAllowedMealImageDataUrl(image)");
    const quota = source.indexOf('consumeAiAllowance(supabase, "parse")');
    expect(modelGuard).toBeGreaterThan(0);
    expect(imageGuard).toBeGreaterThan(modelGuard);
    expect(quota).toBeGreaterThan(imageGuard);
    expect(source).toContain("model,");
    expect(source).toContain("max_tokens: 650");
  });

});
