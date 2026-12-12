"use client";

import { useMemo, useState } from "react";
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

type Mode = "in" | "up" | "link";

export default function LoginForm({ initialMode = "in" }: { initialMode?: "in" | "up" }) {
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [busy, setBusy] = useState<"" | "google" | "password" | "link" | "resend">("");

  function switchMode(next: "in" | "up") {
    setMode(next);
    setError(null);
    setNotice(null);
    setNeedsConfirm(false);
  }

  function done() {
    sfx("complete");
    /* full load so middleware bakes the fresh session cookie */
    window.location.href = "/account";
  }

  async function ensureProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("profiles").upsert(
      { id: user.id, email: user.email },
      { onConflict: "id", ignoreDuplicates: true }
    );
  }

  async function google() {
    setError(null);
    setNotice(null);
    setBusy("google");
    sfx("tick");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/account` },
    });
    setBusy("");
    if (error) {
      sfx("wrong");
      setError(
        error.message.toLowerCase().includes("provider") || error.message.toLowerCase().includes("unsupported")
          ? "Google sign-in isn't switched on yet. Add the Google provider in your Supabase Auth settings, then this button works."
          : error.message
      );
    }
  }

  async function passwordFlow(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setNeedsConfirm(false);
    setBusy("password");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setBusy("");
        sfx("wrong");
        const confirm = error.message.toLowerCase().includes("confirm");
        setNeedsConfirm(confirm);
        setError(
          confirm
            ? "This email still needs confirmation. Check your inbox and spam folder, then sign in — or resend the confirmation below."
            : error.message
        );
      } else {
        await ensureProfile();
        done();
      }
    } else {
      /* When the project's email redirect still points at localhost, the
         server bridge creates a confirmed user and we sign in immediately.
         A 501 means the bridge is off, so fall through to normal Supabase. */
      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (res.ok) {
          const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          setBusy("");
          if (signInError) {
            sfx("wrong");
            setError(signInError.message);
            return;
          }
          await ensureProfile();
          done();
          return;
        }
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 409 || payload.error === "exists") {
          setBusy("");
          sfx("wrong");
          setError("An account with this email exists. Sign in instead — or reset through a sign-in link below.");
          return;
        }
        if (res.status === 429) {
          setBusy("");
          sfx("wrong");
          setError("Too many sign-up attempts from this connection. Wait a few minutes, then try again.");
          return;
        }
        if (res.status === 400) {
          setBusy("");
          sfx("wrong");
          setError(
            payload.error === "bad_password"
              ? "Use a password of at least 6 characters."
              : "Check the email address and try again."
          );
          return;
        }
      } catch {
        /* route unavailable: use the normal Supabase sign-up below */
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
      });
      setBusy("");
      if (error) {
        sfx("wrong");
        setError(
          error.message.toLowerCase().includes("already")
            ? "An account with this email exists. Sign in instead — or reset through a sign-in link below."
            : error.message
        );
      } else if (!data.session) {
        sfx("complete");
        setNeedsConfirm(true);
        setNotice(
          `Account created for ${email}. This project asks for email confirmation before the first sign-in — open the link in your inbox, then sign in.`
        );
      } else {
        await ensureProfile();
        done();
      }
    }
  }

  async function resendConfirmation() {
    if (!email.trim()) {
      setError("Enter the email you signed up with first.");
      return;
    }
    setError(null);
    setNotice(null);
    setBusy("resend");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
    });
    setBusy("");
    if (error) {
      sfx("wrong");
      setError(error.message);
    } else {
      sfx("complete");
      setNeedsConfirm(true);
      setNotice(`Confirmation email re-sent to ${email}. Check the inbox and spam folder, then open the link.`);
    }
  }

  async function magicLink() {
    setError(null);
    setNotice(null);
    setBusy("link");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
    });
    setBusy("");
    if (error) { sfx("wrong"); setError(error.message); }
    else {
      sfx("complete");
      setNotice(`Sign-in link sent to ${email}. It expires shortly — open it on this device.`);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "link") return magicLink();
    return passwordFlow(e);
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="display text-[38px]">
        {mode === "up" ? "Create account" : mode === "link" ? "Email sign-in" : "Sign in"}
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
          const active = key === "up" ? mode === "up" : mode !== "up";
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
        onSubmit={submit}
        className="grid gap-3"
        autoComplete={mode === "up" ? "new-password" : "current-password"}
      >
        {mode === "link" ? (
          <p className="text-[13.5px] muted leading-relaxed">
            No password needed — we send a one-time sign-in link to your email.
          </p>
        ) : null}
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

        {mode !== "link" && (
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
        )}

        <button className="btn btn-primary mt-1" disabled={busy !== ""} aria-busy={busy === "password"}>
          {busy === "password" ? "One moment…" : mode === "up" ? "Create account" : mode === "link" ? "Email me a sign-in link" : "Sign in"}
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
        {mode !== "link" && (
          <button
            type="button"
            className="link-muted text-left muted underline underline-offset-2"
            style={{ textDecorationColor: "var(--zest)" }}
            onClick={() => magicLink()}
            disabled={busy !== ""}
          >
            Or email me a one-time sign-in link instead
          </button>
        )}
      </div>

      {error && (
        <div className="mt-5 p-4 rounded-2xl leading-relaxed"
           style={{ color: "var(--red)", border: "1.5px solid rgba(229,72,77,0.5)", background: "rgba(229,72,77,0.06)" }}>
          <p className="text-[13.5px]">{error}</p>
          {needsConfirm && (
            <button
              type="button"
              className="btn btn-secondary !py-1.5 !px-4 !text-[12.5px] mt-3"
              onClick={resendConfirmation}
              disabled={busy !== ""}
            >
              {busy === "resend" ? "Sending…" : "Resend confirmation email"}
            </button>
          )}
        </div>
      )}
      {notice && (
        <div className="slip p-5 pl-8 mt-5">
          <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>
            {needsConfirm ? "CONFIRM YOUR EMAIL" : "MAIL SENT"}
          </p>
          <p className="text-[13.5px] mt-1 leading-relaxed">{notice}</p>
          {needsConfirm && (
            <button
              type="button"
              className="btn btn-secondary !py-1.5 !px-4 !text-[12.5px] mt-3"
              onClick={resendConfirmation}
              disabled={busy !== ""}
            >
              {busy === "resend" ? "Sending…" : "Resend confirmation email"}
            </button>
          )}
        </div>
      )}

      <p className="text-[12.5px] muted mt-6 leading-relaxed">
        Create an account with email and password, or ask for a one-time link. If this project
        requires confirmation, open the link in your inbox before your first sign-in. Google
        sign-in needs the Google provider enabled with your OAuth client.
      </p>
    </div>
  );
}
