import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];
const PROFILE_TIMEOUT_MS = 2500;
const FLOW_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

type AuthErrorLike = {
  name?: string;
  code?: string;
  status?: number;
  message?: string;
};

type AuthFailure = {
  reason: string;
  detail?: string | null;
};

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

/** Keep diagnostic values short and URL/log safe; they never contain tokens. */
function sanitizeDetail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!normalized) return null;
  return normalized.slice(0, 40);
}

function redirectNoStore(destination: URL | string) {
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function loginError(origin: string, failure: AuthFailure) {
  const target = new URL("/login", origin);
  target.searchParams.set("error", "auth");
  target.searchParams.set("reason", failure.reason);
  const detail = sanitizeDetail(failure.detail);
  if (detail) target.searchParams.set("detail", detail);
  return redirectNoStore(target);
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Same key supabase-js derives by default: sb-<project-ref>-auth-token. */
function storageKeyFor(supabaseUrl: string | undefined): string | null {
  if (!supabaseUrl) return null;
  try {
    return `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;
  } catch {
    return null;
  }
}

/**
 * Newer @supabase/auth-js stores a PKCE verifier per flow slot
 * (`<storageKey>-flow-<flowId>-code-verifier`) plus the legacy fixed key. The
 * legacy key is normally enough, so this is only consulted after Supabase
 * reports the verifier missing. Uses the flow index (oldest -> newest) when
 * present, otherwise a single unambiguous slot.
 */
function findSlotFlowId(
  allCookies: { name: string; value: string }[],
  storageKey: string | null
): string | null {
  if (!storageKey) return null;
  const byName = new Map(allCookies.map((cookie) => [cookie.name, cookie.value]));
  const hasSlot = (flowId: string) =>
    Boolean(
      byName.get(`${storageKey}-flow-${flowId}-code-verifier`) ||
        byName.get(`${storageKey}-flow-${flowId}-code-verifier.0`)
    );

  const rawIndex = byName.get(`${storageKey}-flows-code-verifier`);
  if (rawIndex?.startsWith("base64-")) {
    try {
      const decoded = Buffer.from(rawIndex.slice("base64-".length), "base64url").toString("utf8");
      const parsed = JSON.parse(decoded);
      if (Array.isArray(parsed)) {
        for (let i = parsed.length - 1; i >= 0; i--) {
          const id = parsed[i];
          if (typeof id === "string" && FLOW_ID_PATTERN.test(id) && hasSlot(id)) return id;
        }
      }
    } catch {
      /* fall through to slot-name scan */
    }
  }

  const prefix = `${storageKey}-flow-`;
  const suffix = "-code-verifier";
  const found = new Set<string>();
  for (const rawName of byName.keys()) {
    if (!rawName.startsWith(prefix)) continue;
    const base = rawName.split(".")[0];
    if (!base.endsWith(suffix)) continue;
    const id = base.slice(prefix.length, base.length - suffix.length);
    if (FLOW_ID_PATTERN.test(id) && hasSlot(id)) found.add(id);
  }
  return found.size === 1 ? [...found][0] : null;
}

function classifyAuthError(error: unknown): AuthFailure {
  const e = (error ?? {}) as AuthErrorLike;
  const detail = sanitizeDetail(e.code || e.name);
  if (e.name === "AuthPKCECodeVerifierMissingError" || e.code === "pkce_code_verifier_not_found") {
    return { reason: "verifier_missing" };
  }
  if (e.name === "AuthRetryableFetchError") {
    return { reason: "unavailable", detail };
  }
  const code = (e.code || "").toLowerCase();
  const message = (e.message || "").toLowerCase();
  if (
    code === "flow_state_not_found" ||
    code === "otp_expired" ||
    code === "bad_code_verifier" ||
    message.includes("expired") ||
    message.includes("already been used") ||
    e.status === 404
  ) {
    return { reason: "expired", detail };
  }
  return {
    reason: "code_exchange_failed",
    detail: detail || sanitizeDetail(e.status ? `status_${e.status}` : null),
  };
}

/**
 * Supabase Auth callback - the redirect target for:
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
 * Failures redirect to /login with a short `reason` (and optional sanitized
 * `detail`) so the login page can explain what happened without exposing any
 * tokens. Only same-origin relative `next` targets are accepted, so the
 * callback cannot be used as an open redirect.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"), origin);

  const providerErrorCode = searchParams.get("error_code");
  const providerError = searchParams.get("error");
  if (
    providerError ||
    providerErrorCode ||
    searchParams.has("error_description")
  ) {
    const haystack = `${providerError ?? ""} ${providerErrorCode ?? ""} ${searchParams.get("error_description") ?? ""}`.toLowerCase();
    const denied = /access_denied|access denied|cancel|denied/.test(haystack);
    return loginError(origin, {
      reason: denied ? "access_denied" : "provider_error",
      detail: providerErrorCode || providerError,
    });
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && OTP_TYPES.includes(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  if (!code && !(tokenHash && type)) {
    return loginError(origin, {
      reason: "missing_code",
      detail: tokenHash && !type ? "invalid_type" : undefined,
    });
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

  let user: { id: string; email?: string | null } | null = null;
  let failure: AuthFailure | null = null;

  if (code) {
    const rawFlowId = searchParams.get("sb_flow_id");
    const explicitFlowId =
      rawFlowId && FLOW_ID_PATTERN.test(rawFlowId) ? rawFlowId : null;
    let result = await supabase.auth.exchangeCodeForSession(
      code,
      explicitFlowId ? { flowId: explicitFlowId } : undefined
    );

    /* Recovery for the edge case where the browser only kept a per-flow
       verifier slot but the legacy fixed cookie is gone. The first attempt
       failed before calling Supabase, so the single-use code is still fresh. */
    const firstError = result.error as AuthErrorLike | null;
    if (
      firstError &&
      !explicitFlowId &&
      (firstError.name === "AuthPKCECodeVerifierMissingError" ||
        firstError.code === "pkce_code_verifier_not_found")
    ) {
      const fallbackFlowId = findSlotFlowId(
        cookieStore.getAll(),
        storageKeyFor(process.env.NEXT_PUBLIC_SUPABASE_URL)
      );
      if (fallbackFlowId) {
        result = await supabase.auth.exchangeCodeForSession(code, {
          flowId: fallbackFlowId,
        });
      }
    }

    if (result.error) {
      failure = classifyAuthError(result.error);
      const e = result.error as AuthErrorLike;
      console.warn("[auth/callback] code exchange failed", {
        reason: failure.reason,
        detail: failure.detail,
        status: e.status,
      });
    } else {
      user = result.data.user;
      if (!user) failure = { reason: "code_exchange_failed", detail: "no_user" };
    }
  } else {
    const result = await supabase.auth.verifyOtp({
      token_hash: tokenHash!,
      type: type!,
    });
    if (result.error) {
      failure = classifyAuthError(result.error);
      const e = result.error as AuthErrorLike;
      console.warn("[auth/callback] token verification failed", {
        reason: failure.reason,
        detail: failure.detail,
        status: e.status,
      });
    } else {
      user = result.data.user;
      if (!user) failure = { reason: "code_exchange_failed", detail: "no_user" };
    }
  }

  if (!failure && user) {
    /* Best-effort profile row: never let a slow REST upsert delay the redirect
       carrying the new session cookies. Premium stays server-controlled. */
    try {
      await Promise.race([
        Promise.resolve(
          supabase.from("profiles").upsert(
            { id: user.id, email: user.email },
            { onConflict: "id", ignoreDuplicates: true }
          )
        ),
        wait(PROFILE_TIMEOUT_MS),
      ]);
    } catch {
      /* ignore - LoginForm / signup route also ensure the row when needed */
    }
  }

  const response =
    !failure && user
      ? redirectNoStore(new URL(next, origin))
      : loginError(origin, failure ?? { reason: "code_exchange_failed" });
  for (const { name, value, options } of outgoing) {
    response.cookies.set(name, value, options);
  }
  return response;
}
