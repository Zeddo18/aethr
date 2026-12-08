import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const middleware = readFileSync("lib/supabase/middleware.ts", "utf8");
const entry = readFileSync("middleware.ts", "utf8");
const smoke = readFileSync("scripts/verify-app-smoke.mjs", "utf8");

describe("Phase 31B authenticated API cache privacy", () => {
  it("routes all application requests through the session middleware", () => {
    expect(entry).toContain("return updateSession(request)");
    expect(entry).toContain('matcher: ["');
    expect(entry).not.toMatch(/api\/\*\*.*exclude/);
  });

  it("marks authenticated API responses private and non-cacheable", () => {
    const authenticatedBranch = middleware.slice(
      middleware.indexOf("// API responses may contain account-specific records."),
    );
    expect(authenticatedBranch).toContain('path.startsWith("/api/")');
    expect(authenticatedBranch).toContain('response.headers.set("Cache-Control", "private, no-store")');
    expect(authenticatedBranch).toContain('response.headers.set("Vary", "Cookie")');
  });

  it("returns machine-readable, non-cacheable denial responses to signed-out API clients", () => {
    const signedOutBranch = middleware.slice(
      middleware.indexOf('if (!user && !isPublic)'),
      middleware.indexOf('if (user &&'),
    );
    expect(signedOutBranch).toContain("NextResponse.json(");
    expect(signedOutBranch).toContain('status: 401');
    expect(signedOutBranch).toContain('"Cache-Control": "private, no-store"');
    expect(signedOutBranch).toContain('"Vary": "Cookie"');
  });

  it("keeps a production HTTP smoke assertion for every private API route", () => {
    expect(smoke).toContain('res.headers.get("cache-control")?.includes("no-store")');
    for (const route of [
      "/api/foods/search", "/api/foods/barcode", "/api/nutrition/library",
      "/api/activities", "/api/wellness", "/api/reminders",
      "/api/ai/parse", "/api/ai/transcribe", "/api/ai/confirm",
      "/api/nutrition/log-saved", "/api/account/export", "/api/account/delete",
    ]) expect(smoke).toContain(route);
  });
});
