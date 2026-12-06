import Link from "next/link";
import { RecoveryRequestForm } from "@/components/password-recovery-form";

export const metadata = { title: "Forgot password · AETHR" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-semibold">Reset your password</h1>
      <p className="mb-6 mt-2 text-sm text-muted">Enter your email and open the reset link in this same browser.</p>
      <RecoveryRequestForm />
      <Link href="/login" className="btn-ghost mt-3 w-full justify-center text-accent">Back to sign in</Link>
    </>
  );
}
