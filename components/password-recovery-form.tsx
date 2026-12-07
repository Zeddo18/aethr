"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestRecovery, updateRecoveredPassword } from "@/app/(auth)/recovery-actions";

export function RecoveryRequestForm() {
  const [state, action, pending] = useActionState(requestRecovery, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="recovery-email" className="label">Email</label>
        <input id="recovery-email" name="email" type="email" autoComplete="email" autoCapitalize="none"
          maxLength={254} className="field" required aria-invalid={Boolean(state?.error)}
          aria-describedby={state?.error ? "recovery-email-error" : undefined} />
      </div>
      {state?.error && <p id="recovery-email-error" role="alert" className="text-sm text-red-400">{state.error}</p>}
      <p role="status" className="text-sm text-accent">{state?.message}</p>
      <button className="btn w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updateRecoveredPassword, undefined);
  const passwordInvalid = state?.fieldError === "password";
  const confirmationInvalid = state?.fieldError === "confirmation";
  if (state?.message) return (
    <>
      <p role="status" className="text-sm text-accent">{state.message}</p>
      <Link href="/login" className="btn mt-4 w-full">Sign in</Link>
    </>
  );
  if (state?.requestAgain) return (
    <>
      <p role="alert" className="text-sm text-red-400">{state.error}</p>
      <Link href="/forgot-password" className="btn mt-4 w-full text-center">Request a new link</Link>
    </>
  );

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="new-password" className="label">New password</label>
        <input id="new-password" name="password" type="password" autoComplete="new-password"
          minLength={8} maxLength={72} className="field" required aria-invalid={passwordInvalid}
          aria-describedby={passwordInvalid ? "password-length password-error" : "password-length"} />
        <p id="password-length" className="mt-1 text-sm text-muted">Use 8 to 72 characters.</p>
      </div>
      <div>
        <label htmlFor="confirm-password" className="label">Confirm new password</label>
        <input id="confirm-password" name="confirmation" type="password" autoComplete="new-password"
          minLength={8} maxLength={72} className="field" required aria-invalid={confirmationInvalid}
          aria-describedby={confirmationInvalid ? "confirmation-error" : undefined} />
      </div>
      {state?.error && <p id={state.fieldError ? `${state.fieldError}-error` : undefined} role="alert" className="text-sm text-red-400">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Saving…" : "Update password"}</button>
    </form>
  );
}
