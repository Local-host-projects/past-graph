import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Supabase Auth callback — the redirect target for:
 *   - OAuth (Google): ?code=...
 *   - email links with the PKCE flow: ?code=...
 *   - custom email templates that use {{ .TokenHash }}: ?token_hash=...&type=...
 *
 * Cookies are applied directly to the redirect response so the session is
 * guaranteed to be present on the very next request (/account). Register BOTH
 * the production and local URLs in Supabase Dashboard ->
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

  if (!code && !(tokenHash && type)) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const cookieStore = await cookies();
  const outgoing: { name: string; value: string; options?: CookieOptions }[] = [];
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          outgoing.push(...cookiesToSet);
        },
      },
    }
  );

  const { error, data } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type! });

  if (!error && data.user) {
    // ensure a profile row exists (user metadata only; premium is server-controlled)
    await supabase.from("profiles").upsert(
      { id: data.user.id, email: data.user.email },
      { onConflict: "id", ignoreDuplicates: true }
    );
  }

  const destination =
    !error && data.user
      ? new URL(next, origin)
      : new URL("/login?error=auth", origin);
  const response = NextResponse.redirect(destination);
  for (const { name, value, options } of outgoing) {
    response.cookies.set(name, value, options);
  }
  return response;
}
