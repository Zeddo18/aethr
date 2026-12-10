import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const notice = read("app/privacy/page.tsx");

describe("Phase 28A privacy notice", () => {
  it("discloses the account, profile, nutrition, fitness, GPS, wellness and reminder categories", () => {
    for (const phrase of [
      "Account information", "Profile information", "Nutrition records", "Fitness records",
      "Optional location records", "Wellness records", "Reminder preferences",
    ]) expect(notice).toContain(phrase);
    expect(read("components/profile-form.tsx")).toContain('name="birth_date"');
    expect(read("supabase/phase5.sql")).toContain("activity_route_points");
    expect(read("supabase/phase8.sql")).toContain("sleep_start");
    expect(read("supabase/phase9.sql")).toContain("reminder_time");
  });

  it("names the providers actually called by the server", () => {
    expect(notice).toContain("Supabase");
    expect(notice).toContain("Vercel");
    expect(notice).toContain("OpenAI");
    expect(notice).toContain("All forms of history sharing are off by default.");
    expect(notice).toContain("Nutrition Coach questions and responses are not stored as chat history by");
    expect(notice).toContain("Open Food Facts");
    expect(read("app/api/coach/nutrition/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/workout/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/run/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/recovery/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/progress/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/progress/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/recovery/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/coach/workout/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(notice).toContain("Workout Coach");
    expect(read("app/api/ai/parse/route.ts")).toContain("https://api.openai.com/v1/chat/completions");
    expect(read("app/api/ai/transcribe/route.ts")).toContain("https://api.openai.com/v1/audio/transcriptions");
    expect(read("lib/ai/meal.ts")).toContain("world.openfoodfacts.org");
    expect(read("app/api/ai/parse/route.ts")).toContain("searchNutritionForMeal(meal.foods)");
    expect(read("lib/ai/meal.ts")).toContain("lookup(item.name)");
    expect(read("app/api/foods/barcode/route.ts")).toContain("world.openfoodfacts.org");
  });

  it("describes the implemented foreground-only, user-saved GPS behavior", () => {
    expect(notice).toContain("foreground-only");
    const logger = read("components/activity-logger.tsx");
    expect(logger).toContain("navigator.geolocation.watchPosition");
    expect(logger).toContain('source==="gps" ? points : []');
    expect(logger).toContain("Your route is stored only if you confirm.");
  });

  it("discloses that account deletion fails closed when the server-only key is absent", () => {
    expect(notice).toContain("HTTP 503");
    const deletion = read("app/api/account/delete/route.ts");
    expect(deletion).toContain("if (!url || !anonKey || !isServerOnlyAdminKey(serverKey))");
    expect(deletion).toContain('return json("Account deletion is not configured yet. No data was deleted.", 503)');
  });

  it("makes the notice public and links it from authentication and account settings", () => {
    expect(read("lib/supabase/middleware.ts")).toContain('"/privacy"');
    expect(read("app/(auth)/layout.tsx")).toContain('href="/privacy"');
    expect(read("components/account-privacy-settings.tsx")).toContain('href="/privacy"');
    expect(read("scripts/verify-app-smoke.mjs")).toContain('request("/privacy")');
  });

  it("does not imply account deletion is always available", () => {
    const settings = read("components/account-privacy-settings.tsx");
    expect(settings).toContain("Account deletion works only when this deployment has the required server-side configuration");
    expect(settings).toContain("no data will be deleted");
    expect(settings).toMatch(/This feature must be\s+configured by the app administrator before it can run\./);
  });

  it("does not promise provider retention, backup deletion, or a published privacy contact", () => {
    expect(notice).toContain("does not set or guarantee those providers' retention periods");
    expect(notice).toContain("infrastructure backups");
    expect(notice).toContain("has not yet been published");
    expect(notice).toContain("does not enforce a minimum age");
  });
});
