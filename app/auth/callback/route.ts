import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Supabase Auth callback — the redirect target for:
 *   - OAuth (Google): ?code=...
 *   - email confirmation / magic link / password recovery with the PKCE
 *     flow: ?code=...
 *   - custom email templates that use {{ .TokenHash }}: ?token_hash=...&type=...
 *
 * Register BOTH the production and local URLs in Supabase Dashboard ->
 * Authentication -> URL Configuration -> Redirect URLs:
 *   https://past-graph.salaudeenramadan8.workers.dev/auth/callback
 *   http://localhost:3000/auth/callback
 *
 * Only relative `next` targets are accepted, so the callback cannot be used
 * as an open redirect.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const rawNext = searchParams.get("next") ?? "/account";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";

  if (searchParams.get("error")) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && OTP_TYPES.includes(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  if (code || (tokenHash && type)) {
    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore as any);
    const { error, data } =
      code
        ? await supabase.auth.exchangeCodeForSession(code)
        : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type! });

    if (!error && data.user) {
      // ensure a profile row exists (user metadata only; premium is server-controlled)
      await supabase.from("profiles").upsert(
        { id: data.user.id, email: data.user.email },
        { onConflict: "id", ignoreDuplicates: true }
      );
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
