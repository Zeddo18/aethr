const production = process.env.NODE_ENV === "production";

export const recoveryCookie = production ? "__Host-aethr-recovery" : "aethr-recovery";
export const recoveryCookieOptions = {
  httpOnly: true,
  secure: production,
  sameSite: "lax",
  path: "/",
  maxAge: 300,
} as const;
export const expiredRecovery = "This reset link is expired, invalid, or was opened in a different browser. Request a new link.";

export function recoveryRedirect(requestOrigin: string | null, configuredOrigin: string | undefined) {
  if (!requestOrigin || !configuredOrigin) return null;
  try {
    const url = new URL(configuredOrigin);
    const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.origin !== requestOrigin || url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
        (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))) return null;
    return new URL("/auth/callback?mode=recovery", url).href;
  } catch {
    return null;
  }
}

export function callbackCode(params: URLSearchParams) {
  const codes = params.getAll("code");
  const flows = params.getAll("sb_flow_id");
  if (["error", "error_code", "error_description"].some(key => params.has(key)) ||
      codes.length !== 1 || !/^[a-zA-Z0-9_-]{1,256}$/.test(codes[0]) ||
      flows.length > 1 || (flows.length === 1 && !/^[a-zA-Z0-9_-]{8,64}$/.test(flows[0]))) return null;
  return { code: codes[0], flowId: flows[0] };
}

export function readRecoveryCode(value?: string) {
  return value ? callbackCode(new URLSearchParams(value)) : null;
}
