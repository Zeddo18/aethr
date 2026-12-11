import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Phase 40 — unified AI Coach Hub", () => {
  it("provides a dedicated authenticated app route for all five coaches", () => {
    const page = read("app/(app)/coach/page.tsx");
    for (const coach of ["Nutrition", "Workout", "Run", "Recovery", "Progress"]) {
      expect(page).toContain(coach + " Coach");
    }
    for (const href of [
      "/coach/nutrition",
      "/coach/workout",
      "/coach/run",
      "/coach/recovery",
      "/coach/progress",
    ]) {
      expect(page).toContain(href);
    }
  });

  it("exposes the Coach Hub from Today and the existing AI Assistant", () => {
    expect(read("app/(app)/dashboard/page.tsx")).toContain('href="/coach"');
    expect(read("app/(app)/assistant/page.tsx")).toContain('href="/coach"');
  });

  it("keeps the individual coach routes behind the authenticated app layout", () => {
    const layout = read("app/(app)/layout.tsx");
    expect(layout).toContain("await supabase.auth.getUser()");
    expect(layout).toContain('redirect("/login")');
  });

  it("explains opt-in context sharing and non-persistent coach chat", () => {
    const page = read("app/(app)/coach/page.tsx");
    expect(page).toContain("optional");
    expect(page).toContain("does not save coach chat history");
  });
});
