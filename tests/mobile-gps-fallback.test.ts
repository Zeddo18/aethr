import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("routes both GPS failures through the fallback that unlocks manual entry", () => {
  const source = readFileSync("components/activity-logger.tsx", "utf8");
  const watchSetup = source.slice(source.indexOf("function attachWatch"), source.indexOf("function handleGpsFailure"));
  const fallback = source.slice(source.indexOf("function handleGpsFailure"), source.indexOf("function pause"));
  const finish = source.slice(source.indexOf("function finish"), source.indexOf("async function save"));

  expect(watchSetup).toMatch(/handleGpsFailure,\s*\{ enableHighAccuracy/);
  expect(watchSetup).toContain("catch { handleGpsFailure(); }");
  expect(fallback).toMatch(/samples\.current\.length > 0[\s\S]*?finish\(\)/);
  expect(fallback).toMatch(/stopWatch\(\);\s*activeAt\.current = null;[\s\S]*?setTracking\(false\)/);
  expect(fallback).not.toMatch(/setDuration|setDistance|setNotes/);
  expect(finish).toMatch(/if \(!started\.current\) return/);
  expect(finish).toContain("setTracking(false)");
});

it("keeps manual activity entry available when GPS is unsupported or insecure and saves routes only by explicit GPS choice", () => {
  const source = readFileSync("components/activity-logger.tsx", "utf8");
  const begin = source.slice(source.indexOf("function begin"), source.indexOf("function attachWatch"));
  const save = source.slice(source.indexOf("async function save"), source.indexOf("const gpsReady"));

  expect(begin).toContain("!navigator.geolocation || !window.isSecureContext");
  expect(begin).toContain("You can still log the session manually.");
  expect(save).toContain('points:source==="gps" ? points : []');
});

});
