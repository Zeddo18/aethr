import Link from "next/link";
import { cookies } from "next/headers";
import { UpdatePasswordForm } from "@/components/password-recovery-form";
import { expiredRecovery, readRecoveryCode, recoveryCookie } from "@/lib/password-recovery";

export const metadata = { title: "Choose a new password · AETHR" };

export default async function UpdatePasswordPage() {
  const store = await cookies();
  const hasCode = Boolean(readRecoveryCode(store.get(recoveryCookie)?.value));
  return (
    <>
      <h1 className="mb-6 font-display text-2xl font-semibold">Choose a new password</h1>
      {hasCode ? <UpdatePasswordForm /> : (
        <>
          <p role="alert" className="text-sm text-red-400">{expiredRecovery}</p>
          <Link href="/forgot-password" className="btn mt-4 w-full text-center">Request a new link</Link>
        </>
      )}
    </>
  );
}
