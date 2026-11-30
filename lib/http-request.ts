export type RequestBodyError = {
  ok: false;
  status: 400 | 413;
  message: string;
};

export type RequestBodySuccess = {
  ok: true;
  bytes: Uint8Array;
};

export type RequestBodyResult = RequestBodySuccess | RequestBodyError;

/**
 * Read a request body with an actual streamed byte limit. Content-Length is
 * checked early when present, but is never trusted as the only size control.
 */
export async function readRequestBytes(
  request: Request,
  maxBytes: number,
): Promise<RequestBodyResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("maxBytes must be a positive safe integer");
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) {
      return { ok: false, status: 400, message: "Invalid request size." };
    }
    if (Number(contentLength) > maxBytes) {
      return { ok: false, status: 413, message: "Request body is too large." };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, message: "Request body is required." };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, message: "Request body is too large." };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, message: "Unable to read request body." };
  } finally {
    reader.releaseLock();
  }

  if (total === 0) {
    return { ok: false, status: 400, message: "Request body is required." };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | RequestBodyError;

/** Parse JSON only after enforcing the streamed request-size limit. */
export async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<JsonBodyResult> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return { ok: false, status: 400, message: "Content-Type must be application/json." };
  }

  const body = await readRequestBytes(request, maxBytes);
  if (!body.ok) return body;

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(body.bytes);
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400, message: "Invalid JSON request body." };
  }
}
