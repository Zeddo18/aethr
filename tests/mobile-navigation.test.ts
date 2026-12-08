import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("puts the profile and sign-out path outside the desktop sidebar", () => {
  const dashboard = readFileSync("app/(app)/dashboard/page.tsx", "utf8");
  const profile = readFileSync("app/(app)/profile/page.tsx", "utf8");

  expect(dashboard).toMatch(/<Link href="\/profile"[^>]*md:hidden[^>]*>[\s\S]*?Profile<\/Link>/);
  expect(profile).toMatch(/<form action=\{signOut\}[^>]*md:hidden[^>]*>[\s\S]*?<button[^>]*>Sign out<\/button>/);
});

it("reserves the iPhone safe areas and scrolls focus clear of the mobile tab bar", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const layout = readFileSync("app/(app)/layout.tsx", "utf8");
  const nav = readFileSync("components/nav.tsx", "utf8");

  expect(nav).toMatch(/className="mobile-tab-bar .*md:hidden"/);
  expect(layout).toContain('className="app-content ');
  expect(css).toMatch(/html:has\(\.mobile-tab-bar\)\s*\{\s*scroll-padding-bottom: calc\(3\.5rem \+ env\(safe-area-inset-bottom/);
  for (const selector of [".mobile-tab-bar", ".app-content"]) {
    const rule = css.split(selector + " {")[1].split("}")[0];
    for (const inset of ["left", "right", "bottom"]) expect(rule).toContain("safe-area-inset-" + inset);
  }
});

it("keeps the five mobile tabs labeled, current-page aware, and at least 56px tall", () => {
  const source = readFileSync("components/nav.tsx", "utf8");
  const mobile = source.slice(source.indexOf("{/* Mobile bottom bar */}"));

  expect(mobile).toContain('<nav aria-label="Main"');
  expect(mobile).toContain('aria-current={active(href) ? "page" : undefined}');
  expect(mobile).toContain("min-h-14");
  expect(mobile).toContain("{ITEMS.map");
  for (const label of ["Today", "Food", "Gym", "Run", "AI"]) expect(source).toContain(`label: "${label}"`);
});

});
