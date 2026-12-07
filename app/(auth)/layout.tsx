import Link from "next/link";
import { Brand } from "@/components/brand";
import { OrbitLine } from "@/components/orbit-line";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10"
      style={{ paddingTop: "max(2.5rem, env(safe-area-inset-top))", paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}>
      <Brand size={56} />
      <OrbitLine className="mb-8 mt-5 h-6 w-full" />
      {children}
      <div className="mt-8 border-t border-line pt-4 text-center text-sm text-muted">
        <Link href="/privacy" className="inline-flex min-h-6 items-center underline-offset-4 hover:text-accent hover:underline">
          Privacy notice
        </Link>
      </div>
    </main>
  );
}
