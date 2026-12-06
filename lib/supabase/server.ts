import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient({ recovery }: { recovery?: "request" | "update" } = {}) {
  const cookieStore = await cookies();
  // Password recovery needs the browser's PKCE verifier, but the resulting
  // session belongs only to the password-update request.
  const temporaryCookies = recovery === "update"
    ? new Map(cookieStore.getAll().map(({ name, value }) => [name, value]))
    : null;
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...(recovery ? {
        cookieOptions: {
          name: "aethr-recovery-auth",
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax" as const,
          path: "/",
        },
      } : {}),
      cookies: {
        getAll: () => temporaryCookies
          ? Array.from(temporaryCookies, ([name, value]) => ({ name, value }))
          : cookieStore.getAll(),
        setAll(list: { name: string; value: string; options: CookieOptions }[]) {
          if (temporaryCookies) {
            for (const { name, value, options } of list) {
              if (options.maxAge === 0) temporaryCookies.delete(name);
              else temporaryCookies.set(name, value);
            }
            return;
          }
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component; middleware refreshes the session.
          }
        },
      },
    }
  );
}
