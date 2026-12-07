import { createHash } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { createClient } from "../lib/supabase/server";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
    set: (name: string, value: string, options: { maxAge?: number }) => {
      if (options.maxAge === 0) jar.delete(name);
      else jar.set(name, value);
    },
  }),
}));

afterEach(() => {
  jar.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("uses the installed SDK's recovery verifier without persisting a browser login", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://mock-supabase.example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "mock-only");
  const user = { id: "mock-user", aud: "authenticated" };
  let challenge: string | undefined;
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    expect(url.origin).toBe("https://mock-supabase.example.test");
    if (url.pathname === "/auth/v1/recover") {
      challenge = JSON.parse(String(init?.body)).code_challenge;
      return Response.json({});
    }
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
      const { code_verifier } = JSON.parse(String(init?.body));
      expect(createHash("sha256").update(code_verifier).digest("base64url")).toBe(challenge);
      return Response.json({
        user, access_token: "mock-access", refresh_token: "mock-refresh", token_type: "bearer", expires_in: 3600,
      });
    }
    if (url.pathname === "/auth/v1/user" && init?.method === "PUT") return Response.json(user);
    throw new Error("Unexpected auth request");
  });
  vi.stubGlobal("fetch", fetchMock);
  const request = await createClient({ recovery: "request" });
  const sent = await request.auth.resetPasswordForEmail("test@example.test", {
    redirectTo: "https://app.example.test/auth/callback?mode=recovery",
  });
  expect(sent.error).toBeNull();
  expect(jar.has("aethr-recovery-auth-code-verifier")).toBe(true);
  const original = new Map(jar);

  const update = await createClient({ recovery: "update" });
  const exchange = await update.auth.exchangeCodeForSession("mock-code");
  expect(exchange.error).toBeNull();
  expect(exchange.data).toHaveProperty("redirectType", "recovery");
  const result = await update.auth.updateUser({ password: "mock-password-only" });
  expect(result.error).toBeNull();
  expect(result.data.user?.id).toBe(user.id);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(jar).toEqual(original);
});
