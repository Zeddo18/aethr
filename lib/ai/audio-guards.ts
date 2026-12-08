/**
 * Check that an uploaded audio file's declared MIME type agrees with its
 * container signature before reserving a paid transcription request.
 *
 * This is a lightweight format-consistency check, not full media decoding or
 * proof that an upload is safe. Size and duration limits remain separate.
 */
export function hasExpectedAudioSignature(type: unknown, bytes: Uint8Array): boolean {
  if (typeof type !== "string" || bytes.length < 4) return false;
  const mime = type.toLowerCase();
  const ascii = (start: number, value: string) =>
    [...value].every((character, index) => bytes[start + index] === character.charCodeAt(0));

  switch (mime) {
    case "audio/webm":
      return bytes[0] === 0x1a && bytes[1] === 0x45 &&
        bytes[2] === 0xdf && bytes[3] === 0xa3;
    case "audio/mp4":
    case "audio/x-m4a":
    case "audio/mp4;codecs=mp4a.40.2":
      return bytes.length >= 12 && ascii(4, "ftyp");
    case "audio/mpeg":
      return ascii(0, "ID3") ||
        (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    case "audio/wav":
      return bytes.length >= 12 && ascii(0, "RIFF") && ascii(8, "WAVE");
    default:
      return false;
  }
}
