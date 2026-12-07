import { NextResponse } from "next/server";
import { callbackCode, recoveryCookie, recoveryCookieOptions } from "@/lib/password-recovery";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const input = callbackCode(searchParams);
  const redirect = (path: string) => NextResponse.redirect(new URL(path, origin), {
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
  // Only fixed internal destinations are allowed. The recovery code stays
  // out of the destination URL and is exchanged only on form submission.
  if (searchParams.getAll("mode").length === 1 && searchParams.get("mode") === "recovery") {
    const response = new NextResponse(null, {
      status: 307,
      headers: { Location: "/update-password", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
    });
    if (input) {
      const pending = new URLSearchParams({ code: input.code });
      if (input.flowId) pending.set("sb_flow_id", input.flowId);
      response.cookies.set(recoveryCookie, pending.toString(), recoveryCookieOptions);
    } else {
      response.cookies.set(recoveryCookie, "", { ...recoveryCookieOptions, maxAge: 0 });
    }
    return response;
  }
  if (input) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(input.code, input.flowId ? { flowId: input.flowId } : undefined);
    if (!error) return redirect("/dashboard");
  }
  return redirect("/login");
}
