import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("stops microphone capture on navigation and suppresses uploads from a cancelled recorder", () => {
  const source = readFileSync("components/ai-food-assistant.tsx", "utf8");
  const cleanup = source.slice(source.indexOf("useEffect(()"), source.indexOf("async function photo"));
  const recording = source.slice(source.indexOf("async function toggleVoice"), source.indexOf("async function analyze"));

  expect(cleanup).toMatch(/microphoneRequest\.current = null;[\s\S]*?recorder\.current = null;[\s\S]*?current\.stop\(\);[\s\S]*?track\.stop\(\)/);
  expect(recording).toMatch(/getUserMedia[\s\S]*?if \(microphoneRequest\.current !== request\) \{\s*stream\.getTracks\(\)\.forEach\(track => track\.stop\(\)\);\s*return;/);
  expect(recording).toMatch(/rec\.onstop = async \(\) => \{\s*if \(recorder\.current !== rec\) return;[\s\S]*?fetch\("\/api\/ai\/transcribe"/);
});

it("keeps manual meal entry available when microphone support or permission is unavailable", () => {
  const source = readFileSync("components/ai-food-assistant.tsx", "utf8");
  const recording = source.slice(source.indexOf("async function toggleVoice"), source.indexOf("async function analyze"));

  expect(recording).toContain("!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === \"undefined\"");
  expect(recording).toContain("Voice recording isn't supported in this browser. Type your meal instead.");
  expect(recording).toContain("Microphone permission was denied or the recorder is unavailable. Type your meal instead.");
  expect(recording).toContain("microphone.current?.getTracks().forEach(t => t.stop())");
});

});
