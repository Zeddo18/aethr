import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("Phase 30A iPhone layout and accessibility source guards", () => {
  it("uses a device-width viewport with safe-area-aware rendering", () => {
    const layout = read("app/layout.tsx");
    const appLayout = read("app/(app)/layout.tsx");
    expect(layout).toMatch(/width:\s*"device-width"/);
    expect(layout).toMatch(/initialScale:\s*1/);
    expect(layout).toMatch(/viewportFit:\s*"cover"/);
    expect(appLayout).toContain("env(safe-area-inset-top)");
  });

  it("keeps mobile navigation reachable and exposes the current page", () => {
    const nav = read("components/nav.tsx");
    expect(nav).toContain('<nav aria-label="Main"');
    expect(nav).toContain('aria-current={active(href) ? "page" : undefined}');
    expect(nav).toMatch(/mobile-tab-bar[\s\S]*?grid-cols-5[\s\S]*?md:hidden/);
    expect(nav).toContain("min-h-14");
    for (const label of ["Today", "Food", "Gym", "Run", "AI"]) {
      expect(nav).toContain('label: "' + label + '"');
    }
  });

  it("preserves iOS safe-area padding and prevents keyboard-triggered zoom", () => {
    const css = read("app/globals.css");
    expect(css).toContain("-webkit-text-size-adjust: 100%");
    expect(css).toMatch(/input, select, button, textarea\s*\{\s*font-size:\s*16px/);
    expect(css).toContain("scroll-padding-bottom: calc(3.5rem + env(safe-area-inset-bottom");
    expect(css).toContain("padding-bottom: calc(7rem + env(safe-area-inset-bottom");
    expect(css).toContain("padding-bottom: env(safe-area-inset-bottom");
    expect(css).toMatch(/\.field\s*\{[^}]*min-height:\s*48px/);
    expect(css).toMatch(/\.btn\s*\{[^}]*min-height:\s*48px/);
  });

  it("keeps visible keyboard focus and honors reduced-motion preferences", () => {
    const css = read("app/globals.css");
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:/);
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?animation:\s*none\s*!important[\s\S]*?transition:\s*none\s*!important/);
  });
});
