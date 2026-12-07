import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const theme = read("tailwind.config.ts");
const css = read("app/globals.css");

function colorToken(name: string): string {
  const match = theme.match(new RegExp(name + ':\\s*"(#[0-9a-fA-F]{6})"'));
  if (!match) throw new Error("Missing theme color token: " + name);
  return match[1];
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map(index => parseInt(hex.slice(index + 1, index + 3), 16) / 255);
  const linear = channels.map(value =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Phase 28B shared dark-theme accessibility contrast", () => {
  it("keeps shared borders at or above 3:1 on paper and surface", () => {
    const line = colorToken("line");
    expect(contrast(line, colorToken("paper"))).toBeGreaterThanOrEqual(3);
    expect(contrast(line, colorToken("surface"))).toBeGreaterThanOrEqual(3);
  });

  it("keeps placeholder text at or above 4.5:1 on the field surface", () => {
    expect(css).toContain("placeholder:text-muted");
    expect(css).not.toContain("placeholder:text-muted/70");
    expect(contrast(colorToken("muted"), colorToken("surface"))).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the visible focus ring distinguishable on both app surfaces", () => {
    const focus = css.match(/:focus-visible\\s*\\{\\s*outline:\\s*2px solid (#[0-9a-fA-F]{6})/);
    expect(focus).not.toBeNull();
    const ring = focus![1];
    expect(contrast(ring, colorToken("paper"))).toBeGreaterThanOrEqual(3);
    expect(contrast(ring, colorToken("surface"))).toBeGreaterThanOrEqual(3);
  });
});
