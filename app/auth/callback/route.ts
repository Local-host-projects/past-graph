import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];
const PROFILE_TIMEOUT_MS = 2500;

/**
 * Only allow same-origin path redirects. Parsing with `new URL` rejects
 * protocol-relative (`//evil.com`) and backslash (`/\evil.com`) tricks that a
 * naive `startsWith("/")` check misses.
 */
function safeNext(raw: string | null, origin: string): string {
  if (!raw) return "/account";
  try {
    const target = new URL(raw, origin);
    if (target.origin !== origin) return "/account";
    if (!target.pathname.startsWith("/")) return "/account";
    if (target.pathname.startsWith("/auth/callback")) return "/account";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/account";
  }
}

function redirectNoStore(destination: URL | string) {
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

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
 * Only same-origin relative `next` targets are accepted, so the callback
 * cannot be used as an open redirect.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"), origin);

  if (
    searchParams.has("error") ||
    searchParams.has("error_code") ||
    searchParams.has("error_description")
  ) {
    return redirectNoStore(`${origin}/login?error=auth`);
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && OTP_TYPES.includes(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  if (!code && !(tokenHash && type)) {
    return redirectNoStore(`${origin}/login?error=auth`);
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
    /* Best-effort profile row: never let a slow REST upsert delay the redirect
       carrying the new session cookies. Premium stays server-controlled. */
    try {
      await Promise.race([
        Promise.resolve(
          supabase.from("profiles").upsert(
            { id: data.user.id, email: data.user.email },
            { onConflict: "id", ignoreDuplicates: true }
          )
        ),
        wait(PROFILE_TIMEOUT_MS),
      ]);
    } catch {
      /* ignore — LoginForm / signup route also ensure the row when needed */
    }
  }

  const destination =
    !error && data.user
      ? new URL(next, origin)
      : new URL("/login?error=auth", origin);
  const response = redirectNoStore(destination);
  for (const { name, value, options } of outgoing) {
    response.cookies.set(name, value, options);
  }
  return response;
}
