const MAX_MEAL_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_MEAL_MODELS = new Set(["gpt-4o-mini"]);

/**
 * Validate the actual decoded image size, not just the base64 string length.
 * Reject non-canonical base64 before passing the data URL to the provider.
 */
export function isAllowedMealImageDataUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;

  const encoded = match[2];
  if (encoded.length % 4 !== 0 || encoded.length > 4 * Math.ceil(MAX_MEAL_IMAGE_BYTES / 3)) return false;

  const decoded = Buffer.from(encoded, "base64");
  return decoded.length > 0 &&
    decoded.length <= MAX_MEAL_IMAGE_BYTES &&
    decoded.toString("base64") === encoded;
}

/** Keep model selection on a known, bounded-cost model. */
export function getAllowedMealAnalysisModel(configured: string | undefined): string | null {
  const model = configured?.trim() || "gpt-4o-mini";
  return ALLOWED_MEAL_MODELS.has(model) ? model : null;
}
