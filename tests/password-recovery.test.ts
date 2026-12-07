import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "../app/auth/callback/route";
import { requestRecovery, updateRecoveredPassword } from "../app/(auth)/recovery-actions";
import { expiredRecovery, recoveryCookie, recoveryRedirect } from "../lib/password-recovery";

const mocks = vi.hoisted(() => ({
  client: vi.fn(), reset: vi.fn(), exchange: vi.fn(), update: vi.fn(), signOut: vi.fn(),
  origin: vi.fn(), get: vi.fn(), set: vi.fn(),
}));
vi.mock("next/headers", () => ({
  headers: async () => ({ get: mocks.origin }),
  cookies: async () => ({ get: mocks.get, set: mocks.set }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.client }));

const app = "https://app.example.test";
const staging = "https://aethr-staging.vercel.app";
const code = "sample-code";
const pending = `code=${code}&sb_flow_id=sample-flow`;
function fields(values: Record<string, string>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}
const password = "synthetic-test-password";
const update = (confirmation = password) => updateRecoveredPassword(undefined, fields({ password, confirmation }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL_ENV", undefined);
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", undefined);
  vi.stubEnv("AETHR_AUTH_ORIGIN", app);
  mocks.origin.mockReturnValue(app);
  mocks.client.mockResolvedValue({ auth: {
    resetPasswordForEmail: mocks.reset, exchangeCodeForSession: mocks.exchange,
    updateUser: mocks.update, signOut: mocks.signOut,
  } });
  mocks.get.mockReturnValue({ value: pending });
  mocks.exchange.mockResolvedValue({ data: { session: {}, redirectType: "recovery" }, error: null });
  mocks.signOut.mockResolvedValue({ error: null });
});

afterEach(() => vi.unstubAllEnvs());

it.each(["", "missing-at.example", "two words@example.test"])("rejects invalid email before calling Auth", async email => {
  expect(await requestRecovery(undefined, fields({ email }))).toHaveProperty("error");
  expect(mocks.client).not.toHaveBeenCalled();
});

it("returns the same message on success, provider errors, and a thrown provider failure", async () => {
  mocks.reset.mockResolvedValueOnce({ error: null })
    .mockResolvedValueOnce({ error: { message: "provider details" } })
    .mockRejectedValueOnce(new Error("transport details"));
  const send = (email: string) => requestRecovery(undefined, fields({ email }));
  const result = await send(" person@example.test ");
  expect(result).toEqual({ message: "If an account exists for that email, a password reset link will be sent." });
  expect(await send("missing@example.test")).toEqual(result);
  expect(await send("person@example.test")).toEqual(result);
  expect(mocks.reset).toHaveBeenNthCalledWith(1, "person@example.test", { redirectTo: `${app}/auth/callback?mode=recovery` });
  expect(mocks.client).toHaveBeenCalledWith({ recovery: "request" });
});

it.each(["https://wrong.example.test", null])("does not use an untrusted request origin", async origin => {
  mocks.origin.mockReturnValue(origin);
  expect(await requestRecovery(undefined, fields({ email: "person@example.test" }))).toHaveProperty("message");
  expect(mocks.reset).not.toHaveBeenCalled();
});

it("rejects a Vercel Preview request when only the project production hostname is configured", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", new URL(staging).hostname);
  vi.stubEnv("AETHR_AUTH_ORIGIN", undefined);
  mocks.origin.mockReturnValue(staging);
  expect(await requestRecovery(undefined, fields({ email: "person@example.test" }))).toHaveProperty("message");
  expect(mocks.client).not.toHaveBeenCalled();
  expect(mocks.reset).not.toHaveBeenCalled();
});

it("uses the explicitly configured staging origin in Preview even when Vercel supplies another hostname", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "other.example.test");
  vi.stubEnv("AETHR_AUTH_ORIGIN", staging);
  mocks.origin.mockReturnValue(staging);
  const form = fields({ email: "person@example.test", next: "https://elsewhere.example.test" });
  expect(await requestRecovery(undefined, form)).toHaveProperty("message");
  expect(mocks.reset).toHaveBeenCalledExactlyOnceWith("person@example.test", {
    redirectTo: `${staging}/auth/callback?mode=recovery`,
  });
});

it.each(["https://preview.example.test", "https://aethr-staging.vercel.app.other.test", "https://aethr-staging.vercel.app:8443"])(
  "rejects a request that does not exactly match the canonical staging origin", async origin => {
    vi.stubEnv("AETHR_AUTH_ORIGIN", staging);
    mocks.origin.mockImplementation(header => header === "origin" ? origin : staging);
    expect(await requestRecovery(undefined, fields({ email: "person@example.test" }))).toHaveProperty("message");
    expect(mocks.origin.mock.calls).toEqual([["origin"]]);
    expect(mocks.client).not.toHaveBeenCalled();
    expect(mocks.reset).not.toHaveBeenCalled();
  },
);

it("uses the localhost fallback only during local development", async () => {
  vi.stubEnv("AETHR_AUTH_ORIGIN", undefined);
  vi.stubEnv("NODE_ENV", "development");
  mocks.origin.mockReturnValue("http://localhost:3000");
  const form = fields({ email: "person@example.test" });
  expect(await requestRecovery(undefined, form)).toHaveProperty("message");
  expect(mocks.reset).toHaveBeenCalledExactlyOnceWith("person@example.test", {
    redirectTo: "http://localhost:3000/auth/callback?mode=recovery",
  });
  mocks.reset.mockClear();
  vi.stubEnv("VERCEL_ENV", "preview");
  await requestRecovery(undefined, form);
  expect(mocks.reset).not.toHaveBeenCalled();
});

it("has no implicit origin for a production build", async () => {
  vi.stubEnv("AETHR_AUTH_ORIGIN", undefined);
  vi.stubEnv("VERCEL_ENV", "production");
  mocks.origin.mockReturnValue("http://localhost:3000");
  expect(await requestRecovery(undefined, fields({ email: "person@example.test" }))).toHaveProperty("message");
  expect(mocks.client).not.toHaveBeenCalled();
  expect(mocks.reset).not.toHaveBeenCalled();
});

it.each(["https://app.example.test/path", "https://example@app.example.test", "http://not-local.test"])(
  "requires a configured HTTPS origin without credentials or a path", configured => {
    expect(recoveryRedirect(new URL(configured).origin, configured)).toBeNull();
  },
);

it("stores a valid recovery code in an HttpOnly cookie and strips redirect inputs from the destination", async () => {
  const response = await GET(new Request(`${app}/auth/callback?mode=recovery&${pending}&next=//wrong.example.test`));
  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe("/update-password");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("set-cookie")).toMatch(/HttpOnly/i);
  expect(response.headers.get("set-cookie")).toMatch(/Max-Age=300/i);
  expect(response.cookies.get(recoveryCookie)?.value).toBe(pending);
  expect(mocks.exchange).not.toHaveBeenCalled();
});

it.each(["", "&code=one&code=two", "&code=%2F%2Fwrong", "&code=valid&error_code=otp_expired", "&code=valid&sb_flow_id=x"])(
  "handles a missing, ambiguous, invalid or expired callback without exchanging it", async query => {
    const response = await GET(new Request(`${app}/auth/callback?mode=recovery${query}`));
    expect(response.headers.get("location")).toBe("/update-password");
    expect(response.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
    expect(mocks.exchange).not.toHaveBeenCalled();
  },
);

it("keeps normal confirmation redirects fixed and never uses a supplied next URL", async () => {
  mocks.exchange.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: {} });
  const request = new Request(`${app}/auth/callback?code=signup-code&next=https://wrong.example.test`);
  expect((await GET(request)).headers.get("location")).toBe(`${app}/dashboard`);
  expect((await GET(request)).headers.get("location")).toBe(`${app}/login`);
  expect(mocks.client).toHaveBeenCalledWith();
});

it("validates password length and confirmation before consuming the recovery code", async () => {
  expect(await update("mismatch")).toEqual({ error: "The passwords do not match.", fieldError: "confirmation" });
  for (const invalid of ["short", "x".repeat(73)]) {
    expect(await updateRecoveredPassword(undefined, fields({ password: invalid, confirmation: invalid })))
      .toEqual({ error: "Use 8 to 72 characters for your new password.", fieldError: "password" });
  }
  expect(mocks.set).not.toHaveBeenCalled();
  expect(mocks.client).not.toHaveBeenCalled();
});

it("fails safely when the browser has no pending recovery", async () => {
  mocks.get.mockReturnValue(undefined);
  expect(await update()).toEqual({ error: expiredRecovery, requestAgain: true });
  expect(mocks.client).not.toHaveBeenCalled();
});

it.each([
  { data: { session: null }, error: { message: "expired" } },
  { data: { session: {}, redirectType: null }, error: null },
])("rejects an expired or ordinary sign-in session without updating the password", async result => {
  mocks.exchange.mockResolvedValue(result);
  expect(await update()).toEqual({ error: expiredRecovery, requestAgain: true });
  expect(mocks.update).not.toHaveBeenCalled();
});

it("handles an update failure without leaking provider details and closes the temporary session", async () => {
  mocks.update.mockResolvedValue({ error: { message: "private provider detail" } });
  const result = await update();
  expect(result).toEqual({ error: "Couldn't update your password. Request a new link and try again.", requestAgain: true });
  expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("updates the password only after a recovery exchange and consumes the pending cookie", async () => {
  mocks.update.mockResolvedValue({ data: { user: { id: "sample-user" } }, error: null });
  expect(await update()).toEqual({ message: "Password updated. You can sign in with your new password." });
  expect(mocks.client).toHaveBeenCalledWith({ recovery: "update" });
  expect(mocks.exchange).toHaveBeenCalledWith(code, { flowId: "sample-flow" });
  expect(mocks.update).toHaveBeenCalledWith({ password });
  expect(mocks.set).toHaveBeenCalledWith(recoveryCookie, "", expect.objectContaining({ maxAge: 0 }));
  expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
});
