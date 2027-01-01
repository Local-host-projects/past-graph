"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { sfx } from "@/lib/sfx";

function GoogleGlyph() {
  return (
    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

type Mode = "in" | "up";

function authErrorMessage(params: URLSearchParams): string {
  const reason = params.get("reason") || "";
  const rawDetail = params.get("detail") || "";
  const detail = /^[a-z0-9_]{1,40}$/.test(rawDetail) ? rawDetail : "";
  const suffix = detail ? ` (${detail})` : "";
  switch (reason) {
    case "access_denied":
      return "Google sign-in was cancelled before it finished. Try again.";
    case "expired":
      return "That sign-in link expired or was already used. Start again from this page.";
    case "verifier_missing":
      return "Your browser didn't send the sign-in cookie back. Keep cookies enabled for this site, use the same browser window, and try again.";
    case "missing_code":
      return "That link didn't include a sign-in code. Start again from this page.";
    case "unavailable":
      return "Could not reach the sign-in service. Check your connection and try again.";
    case "provider_error":
      return `The sign-in provider didn't complete the sign-in${suffix}. Try again — if it keeps happening, the site owner needs to check the Google provider settings in Supabase.`;
    case "code_exchange_failed":
      return `The sign-in code couldn't be verified${suffix}. It may have expired or already been used — try signing in again.`;
    default:
      return "That sign-in link expired or was opened in a different browser. Try again.";
  }
}

export default function LoginForm({ initialMode = "in" }: { initialMode?: "in" | "up" }) {
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "google" | "password">("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "auth") {
      setError(authErrorMessage(params));
    }
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  /** Same-origin `next` target, defaulting to the account page. */
  function afterAuth(): string {
    try {
      const raw = new URLSearchParams(window.location.search).get("next");
      if (!raw) return "/account";
      const target = new URL(raw, window.location.origin);
      if (target.origin !== window.location.origin) return "/account";
      if (!target.pathname.startsWith("/") || target.pathname.startsWith("/auth/callback")) return "/account";
      return `${target.pathname}${target.search}${target.hash}`;
    } catch {
      return "/account";
    }
  }

  function done() {
    sfx("complete");
    /* full load so middleware bakes the fresh session cookie */
    window.location.href = afterAuth();
  }

  async function ensureProfile() {
    try {
      await Promise.race([
        (async () => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;
          await supabase.from("profiles").upsert(
            { id: user.id, email: user.email },
            { onConflict: "id", ignoreDuplicates: true }
          );
        })(),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
    } catch {
      /* profile row is best-effort; /auth/callback and /api/auth/signup handle it */
    }
  }

  async function google() {
    setError(null);
    setBusy("google");
    sfx("tick");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(afterAuth())}` },
      });
      if (error) {
        sfx("wrong");
        setError(
          error.message.toLowerCase().includes("provider") || error.message.toLowerCase().includes("unsupported")
            ? "Google sign-in isn't switched on yet. Add the Google provider in your Supabase Auth settings, then this button works."
            : error.message
        );
      }
    } catch {
      sfx("wrong");
      setError("Could not reach Google sign-in. Check your connection and try again.");
    } finally {
      setBusy("");
    }
  }

  type DirectSignup =
    | { outcome: "in" }
    | { outcome: "exists" }
    | { outcome: "rate" }
    | { outcome: "bad_email" }
    | { outcome: "bad_password"; message: string }
    | { outcome: "signin_failed"; message: string }
    | { outcome: "unavailable" };

  /** POST to the confirmed-signup bridge with a timeout so the button never sticks. */
  async function postSignupBridge(): Promise<{
    res: Response | null;
    payload: { error?: string; message?: string };
  }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      return { res, payload };
    } catch {
      return { res: null, payload: {} };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Creates a confirmed email/password account on the server and signs in
   * immediately — no email confirmation code step. Falls back to normal
   * supabase.signUp only when the server bridge has no service-role key.
   */
  async function signUpDirectly(): Promise<DirectSignup> {
    const { res, payload } = await postSignupBridge();
    if (!res) return { outcome: "unavailable" };
    if (res.ok) {
      try {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          return {
            outcome: "signin_failed",
            message: `Your account was created, but automatic sign-in didn't complete (${signInError.message}). Try signing in with your password.`,
          };
        }
        return { outcome: "in" };
      } catch (err) {
        return {
          outcome: "signin_failed",
          message: `Your account was created, but automatic sign-in didn't complete (${err instanceof Error ? err.message : "network error"}). Try signing in with your password.`,
        };
      }
    }
    if (res.status === 409 || payload.error === "exists") return { outcome: "exists" };
    if (res.status === 429 || payload.error === "rate_limited") return { outcome: "rate" };
    if (res.status === 400) {
      if (payload.error === "bad_password" || payload.error === "weak_password") {
        return {
          outcome: "bad_password",
          message: payload.message || "Use a password of at least 6 characters.",
        };
      }
      return { outcome: "bad_email" };
    }
    return { outcome: "unavailable" };
  }

  /** Existing unconfirmed account: ask the bridge to confirm it, then retry sign-in. */
  async function confirmExistingAccount(): Promise<boolean> {
    const { res } = await postSignupBridge();
    return Boolean(res?.ok);
  }

  async function tryPasswordSignIn(): Promise<string | null> {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error?.message ?? null;
    } catch (err) {
      return err instanceof Error ? err.message : "Could not reach the sign-in service.";
    }
  }

  async function passwordFlow(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("password");

    try {
      if (mode === "in") {
        let signInError = await tryPasswordSignIn();
        if (signInError && /confirm/i.test(signInError)) {
          /* Direct sign-in policy: confirm the account if it was left
             unconfirmed, then retry with the password just entered. */
          if (await confirmExistingAccount()) {
            signInError = await tryPasswordSignIn();
          }
        }
        if (signInError) {
          sfx("wrong");
          setError(
            /confirm/i.test(signInError)
              ? "This account still needs email confirmation on the server. Ask the site owner to switch off “Confirm email” in Supabase, then sign in."
              : /invalid login credentials/i.test(signInError)
                ? "That email and password don't match an account. Check them or create an account."
                : signInError
          );
          return;
        }
        void ensureProfile();
        done();
        return;
      }

      const direct = await signUpDirectly();
      if (direct.outcome === "in") {
        void ensureProfile();
        done();
        return;
      }
      if (direct.outcome === "signin_failed") {
        sfx("wrong");
        setError(direct.message);
        return;
      }
      if (direct.outcome === "exists") {
        /* Maybe they already have an account with this password: try sign-in
           once, otherwise switch to the sign-in tab with a clear message. */
        const signInError = await tryPasswordSignIn();
        if (!signInError) {
          void ensureProfile();
          done();
          return;
        }
        sfx("wrong");
        setMode("in");
        setError("An account with this email already exists. Sign in with your password instead.");
        return;
      }
      if (direct.outcome === "rate") {
        sfx("wrong");
        setError("Too many sign-up attempts from this connection. Wait a few minutes, then try again.");
        return;
      }
      if (direct.outcome === "bad_password") {
        sfx("wrong");
        setError(direct.message);
        return;
      }
      if (direct.outcome === "bad_email") {
        sfx("wrong");
        setError("Check the email address and try again.");
        return;
      }

      /* Fallback when the server bridge is unavailable: works if Supabase's
         "Confirm email" setting is off, because signUp returns a session. */
      try {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) {
          sfx("wrong");
          setError(
            signUpError.message.toLowerCase().includes("already")
              ? "An account with this email already exists. Sign in instead."
              : signUpError.message
          );
        } else if (!data.session) {
          sfx("wrong");
          if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            setMode("in");
            setError("An account with this email already exists. Sign in instead.");
          } else {
            setError(
              "Your account was created, but this server still requires email confirmation before sign-in. Ask the site owner to add SUPABASE_SERVICE_ROLE_KEY (or turn off “Confirm email” in Supabase), then sign in."
            );
          }
        } else {
          void ensureProfile();
          done();
        }
      } catch (err) {
        sfx("wrong");
        setError(
          `Could not create the account${err instanceof Error && err.message ? ` (${err.message})` : ""}. Check your connection and try again.`
        );
      }
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="display text-[38px]">
        {mode === "up" ? "Create account" : "Sign in"}
      </h1>
      <p className="muted text-[15px] mt-2 leading-relaxed">
        {mode === "up"
          ? "Start free. Your attempts and premium status follow you across devices."
          : "Your attempts and premium status follow you across devices."}
      </p>

      <div
        className="mt-6 grid grid-cols-2 gap-1 rounded-full p-1"
        style={{ background: "var(--bg-2)", border: "1.5px solid var(--line)" }}
        role="tablist"
        aria-label="Account mode"
      >
        {([["in", "Sign in"], ["up", "Create account"]] as const).map(([key, label]) => {
          const active = mode === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              className="rounded-full px-4 py-2 text-[13.5px] font-semibold"
              style={active ? { background: "var(--ink)", color: "var(--bg)" } : { color: "var(--muted)" }}
              onClick={() => switchMode(key)}
            >
              {label}
            </button>
          );
        })}
      </div>

      <button
        onClick={google}
        disabled={busy !== ""}
        className="btn btn-secondary w-full mt-4"
        aria-busy={busy === "google"}
      >
        <GoogleGlyph />
        {busy === "google" ? "Opening Google…" : "Continue with Google"}
      </button>

      <div className="flex items-center gap-3 my-5">
        <hr className="flex-1" style={{ border: "none", borderTop: "1.5px dashed rgba(32,26,17,0.3)" }} />
        <span className="text-[12px] muted mono">or with email and password</span>
        <hr className="flex-1" style={{ border: "none", borderTop: "1.5px dashed rgba(32,26,17,0.3)" }} />
      </div>

      <form
        onSubmit={passwordFlow}
        className="grid gap-3"
        autoComplete={mode === "up" ? "new-password" : "current-password"}
      >
        <label className="grid gap-1.5 text-[13px] muted">
          Email
          <input
            type="email" required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="rounded-full px-4 py-3 text-[16px] outline-none"
            style={{ border: "1.5px solid var(--line)", background: "var(--card-bg)", color: "var(--ink)" }}
          />
        </label>

        <label className="grid gap-1.5 text-[13px] muted">
          Password
          <input
            type="password" required minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "up" ? "At least 6 characters" : "Your password"}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            className="rounded-full px-4 py-3 text-[16px] outline-none"
            style={{ border: "1.5px solid var(--line)", background: "var(--card-bg)", color: "var(--ink)" }}
          />
        </label>

        <button className="btn btn-primary mt-1" disabled={busy !== ""} aria-busy={busy === "password"}>
          {busy === "password" ? "One moment…" : mode === "up" ? "Create account" : "Sign in"}
        </button>
      </form>

      <div className="mt-5 grid gap-2 text-[13.5px]">
        {mode !== "in" && (
          <button type="button" className="link-muted text-left" onClick={() => switchMode("in")}>
            Have an account? Sign in
          </button>
        )}
        {mode !== "up" && (
          <button type="button" className="link-muted text-left" onClick={() => switchMode("up")}>
            New here? Create an account
          </button>
        )}
      </div>

      {error && (
        <div
          className="mt-5 p-4 rounded-2xl leading-relaxed"
          style={{ color: "var(--red)", border: "1.5px solid rgba(229,72,77,0.5)", background: "rgba(229,72,77,0.06)" }}
        >
          <p className="text-[13.5px]">{error}</p>
        </div>
      )}

      <p className="text-[12.5px] muted mt-6 leading-relaxed">
        Create an account with email and password and you’re signed in right away — no email code.
        Google sign-in uses your Google account.
      </p>
    </div>
  );
}
