import { describe, expect, it } from "vitest";
import { hasExpectedAudioSignature } from "../lib/ai/audio-guards";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (value: string) => [...value].map(character => character.charCodeAt(0));

describe("Phase 32C audio upload signature validation", () => {
  it("accepts supported MIME types only when their container signature matches", () => {
    expect(hasExpectedAudioSignature("audio/webm", bytes(0x1a, 0x45, 0xdf, 0xa3))).toBe(true);
    expect(hasExpectedAudioSignature("audio/mp4", bytes(0, 0, 0, 24, ...ascii("ftyp"), 0, 0, 0, 0))).toBe(true);
    expect(hasExpectedAudioSignature("audio/x-m4a", bytes(0, 0, 0, 24, ...ascii("ftyp"), 0, 0, 0, 0))).toBe(true);
    expect(hasExpectedAudioSignature("audio/mp4;codecs=mp4a.40.2", bytes(0, 0, 0, 24, ...ascii("ftyp"), 0, 0, 0, 0))).toBe(true);
    expect(hasExpectedAudioSignature("audio/mpeg", bytes(...ascii("ID3"), 4, 0, 0, 0))).toBe(true);
    expect(hasExpectedAudioSignature("audio/mpeg", bytes(0xff, 0xfb, 0x90, 0x64))).toBe(true);
    expect(hasExpectedAudioSignature("audio/wav", bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WAVE")))).toBe(true);
  });

  it("rejects MIME spoofing, unsupported formats and truncated signatures", () => {
    const webm = bytes(0x1a, 0x45, 0xdf, 0xa3);
    expect(hasExpectedAudioSignature("audio/mpeg", webm)).toBe(false);
    expect(hasExpectedAudioSignature("audio/webm", bytes(...ascii("RIFF"), 0, 0, 0, 0))).toBe(false);
    expect(hasExpectedAudioSignature("audio/ogg", bytes(0x4f, 0x67, 0x67, 0x53))).toBe(false);
    expect(hasExpectedAudioSignature("audio/mp4", bytes(0, 0, 0, 0, ...ascii("free")))).toBe(false);
    expect(hasExpectedAudioSignature("audio/wav", bytes(...ascii("RIFF"), 0, 0, 0, 0))).toBe(false);
    expect(hasExpectedAudioSignature("audio/webm", bytes(0x1a, 0x45, 0xdf))).toBe(false);
    expect(hasExpectedAudioSignature("", webm)).toBe(false);
    expect(hasExpectedAudioSignature("audio/webm", new Uint8Array())).toBe(false);
  });
});
