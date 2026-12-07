"use server";

import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { expiredRecovery, readRecoveryCode, recoveryCookie, recoveryCookieOptions, recoveryRedirect } from "@/lib/password-recovery";

const generic = "If an account exists for that email, a password reset link will be sent.";

type RecoveryState = { error?: string; message?: string; requestAgain?: boolean; fieldError?: "password" | "confirmation" } | undefined;

export async function requestRecovery(_: RecoveryState, form: FormData): Promise<RecoveryState> {
  const value = form.get("email");
  const email = typeof value === "string" ? value.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const origin = (await headers()).get("origin");
  const localDevelopment = process.env.NODE_ENV === "development" &&
    process.env.VERCEL_ENV !== "preview" && process.env.VERCEL_ENV !== "production";
  const configuredOrigin = process.env.AETHR_AUTH_ORIGIN || (localDevelopment ? "http://localhost:3000" : undefined);
  const redirectTo = recoveryRedirect(origin, configuredOrigin);
  if (redirectTo) {
    try {
      const db = await createClient({ recovery: "request" });
      await db.auth.resetPasswordForEmail(email, { redirectTo });
    } catch {
      // Response content is the same for every valid address and provider outcome.
    }
  }
  return { message: generic };
}

export async function updateRecoveredPassword(_: RecoveryState, form: FormData): Promise<RecoveryState> {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 8 || password.length > 72) {
    return { error: "Use 8 to 72 characters for your new password.", fieldError: "password" };
  }
  if (password !== form.get("confirmation")) return { error: "The passwords do not match.", fieldError: "confirmation" };

  const store = await cookies();
  const input = readRecoveryCode(store.get(recoveryCookie)?.value);
  if (!input) return { error: expiredRecovery, requestAgain: true };
  store.set(recoveryCookie, "", { ...recoveryCookieOptions, maxAge: 0 });

  try {
    const db = await createClient({ recovery: "update" });
    const { data, error } = await db.auth.exchangeCodeForSession(input.code, input.flowId ? { flowId: input.flowId } : undefined);
    if (error || !data.session) return { error: expiredRecovery, requestAgain: true };
    try {
      if (!("redirectType" in data) || data.redirectType !== "recovery") {
        return { error: expiredRecovery, requestAgain: true };
      }
      const result = await db.auth.updateUser({ password });
      if (!result.error && result.data.user) return { message: "Password updated. You can sign in with your new password." };
    } finally {
      await db.auth.signOut({ scope: "local" }).catch(() => undefined);
    }
  } catch {
    // Do not return provider details or replay a single-use code.
  }
  return { error: "Couldn't update your password. Request a new link and try again.", requestAgain: true };
}
