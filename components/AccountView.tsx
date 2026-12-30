"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { BacklogWrapped } from "@/lib/backlog";

function minutesLabel(n: number) {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race<T | null>([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]).catch(() => null);
}

type MeResponse = {
  signedIn?: boolean;
  userId?: string;
  email?: string | null;
  premium?: boolean;
  until?: string | null;
  admin?: boolean;
};

export default function AccountView() {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [premium, setPremium] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [until, setUntil] = useState<string | null>(null);
  const [stats, setStats] = useState({ total: 0, correct: 0 });
  const [wrapped, setWrapped] = useState<BacklogWrapped | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        /* Server session check first: shows the signed-in account as soon as
           the callback cookie exists, without waiting on secondary queries. */
        const me = await withTimeout(
          fetch("/api/me", { cache: "no-store" }).then((r) => r.json()) as Promise<MeResponse>,
          10000
        );
        if (cancelled) return;
        if (!me) {
          const auth = await withTimeout(supabase.auth.getUser(), 8000);
          if (!cancelled && auth?.data?.user) {
            setEmail(auth.data.user.email ?? null);
          }
          if (!cancelled) setLoading(false);
          return;
        }
        if (!me.signedIn) {
          setLoading(false);
          return;
        }
        setEmail(me.email ?? null);
        setPremium(Boolean(me.premium));
        setAdmin(Boolean(me.admin));
        setUntil(me.until ?? null);
        setLoading(false);

        /* Secondary panels load independently with timeouts so a slow table
           or recap request can never leave the whole account page hanging. */
        if (me.userId) {
          void withTimeout(
            Promise.resolve(
              supabase.from("attempts").select("correct").eq("user_id", me.userId)
            ).then(({ data: attempts }) => attempts ?? []),
            15000
          ).then((attempts) => {
            if (cancelled || !attempts) return;
            setStats({
              total: attempts.length,
              correct: attempts.filter((a) => a.correct).length,
            });
          });
        }

        void withTimeout(
          fetch("/api/backlog").then((r) => r.json()) as Promise<{ wrapped?: BacklogWrapped | null }>,
          15000
        ).then((backlog) => {
          if (cancelled || !backlog) return;
          setWrapped(backlog.wrapped ?? null);
        });
      } catch {
        /* keep the page usable; the panels below render their empty states */
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function signOut() {
    try {
      const finished = await Promise.race([
        supabase.auth.signOut().then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 4000)),
      ]);
      if (!finished) {
        /* Network too slow to revoke globally: still clear the local cookie
           session so the browser is signed out immediately. */
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }
    } catch {
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    }
    window.location.href = "/";
  }

  if (loading) return <p className="max-w-2xl mx-auto px-6 py-16 muted text-[14px]">Loading…</p>;

  if (!email) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16">
        <h1 className="display text-[36px]">Account</h1>
        <p className="muted text-[15px] mt-2">Sign in to keep your attempts and unlock the archive.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/login" className="btn btn-primary">Sign in</Link>
          <Link href="/signup" className="btn btn-secondary">Create account</Link>
        </div>
      </div>
    );
  }

  const accuracy = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto px-6 py-14">
      <h1 className="display text-[36px]">Account</h1>
      <p className="muted text-[14px] mt-1">{email}</p>

      <div className="card p-6 mt-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[13px] muted">Plan</p>
            <p className="text-[20px] font-semibold tracking-tight mt-0.5">{admin ? "Admin · Premium" : premium ? "Premium" : "Free"}</p>
            {premium && until && <p className="text-[12.5px] muted mt-0.5">Active until {new Date(until).toLocaleDateString()}</p>}
            {admin && <p className="text-[12.5px] muted mt-0.5">Full archive access through the admin allowlist.</p>}
          </div>
          {!premium && <Link href="/pricing" className="btn btn-primary">Get Premium · from ₦1,500</Link>}
        </div>
      </div>

      <div className="card p-6 mt-4">
        <p className="text-[13px] muted">Practice</p>
        <div className="mt-2 flex gap-8">
          <div>
            <p className="text-[28px] font-semibold tracking-tight">{stats.total}</p>
            <p className="text-[12.5px] muted">questions answered</p>
          </div>
          <div>
            <p className="text-[28px] font-semibold tracking-tight">{accuracy}%</p>
            <p className="text-[12.5px] muted">accuracy</p>
          </div>
        </div>
      </div>

      <div className={`card wrapped-card p-6 mt-4 ${wrapped?.fresh ? "is-fresh" : ""}`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[13px] muted">Monthly Wrapped</p>
            <p className="text-[19px] font-semibold tracking-tight mt-0.5">
              {wrapped ? `Your ${wrapped.monthLabel} Wrapped` : "Your first Wrapped lands after a month"}
            </p>
            <p className="text-[12.5px] muted mt-1 max-w-[48ch]">
              {wrapped
                ? wrapped.fresh
                  ? "The month just closed. Everything below is built from your Backlog — no invented streak, no filler."
                  : "A completed month, kept in the graph alongside the current one."
                : "Answer a question or spend a few minutes in a sim and the month will have something honest to wrap."}
            </p>
          </div>
          <Link
            href="/recap"
            className={premium ? "btn btn-primary !py-2 !px-4 !text-[13.5px]" : "btn btn-secondary !py-2 !px-4 !text-[13.5px]"}
          >
            {premium ? "Open this month’s recap →" : "See what’s inside →"}
          </Link>
        </div>

        {wrapped ? (
          <>
            <div className="wrapped-stats">
              <div><strong>{minutesLabel(wrapped.totals.minutes)}</strong><span>on task</span></div>
              <div><strong>{wrapped.totals.questions}</strong><span>questions</span></div>
              <div><strong>{wrapped.totals.accuracy}%</strong><span>accuracy</span></div>
              <div><strong>{wrapped.totals.activeDays}</strong><span>active days</span></div>
            </div>
            <p className="wrapped-note">
              {wrapped.topSubject
                ? `Strongest subject: ${wrapped.topSubject.slug.replace(/-/g, " ")} at ${wrapped.topSubject.accuracy}% (${wrapped.topSubject.correct}/${wrapped.topSubject.questions}).`
                : "No graded subject cleared the honest sample threshold this month."}
              {wrapped.delta != null && (
                <> {wrapped.delta >= 0 ? "Up" : "Down"} {Math.abs(wrapped.delta)} points on the month before.</>
              )}
              {!premium && " The full Wrapped — steps, surfaces, six-month trajectory — is part of Premium."}
            </p>
          </>
        ) : (
          <div className="wrapped-empty">
            <span>The recap never invents an achievement. One real session is enough to start the ledger.</span>
            <Link href="/practice" className="btn btn-secondary !py-2 !px-4 !text-[13px]">Practise a question →</Link>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 mt-4">
        <div className="card p-6">
          <p className="text-[13px] muted">Reading clubs</p>
          <p className="text-[15.5px] font-semibold mt-0.5">Shared texts, real windows</p>
          <p className="text-[12.5px] muted mt-1">
            Article and book circles with section prompts, checkpoints and margin notes.
          </p>
          <Link href="/clubs" className="btn btn-secondary !py-2 !px-4 !text-[13.5px] mt-3">Browse clubs →</Link>
        </div>
        <div className="card p-6">
          <p className="text-[13px] muted">Six-month progress</p>
          <p className="text-[15.5px] font-semibold mt-0.5">After the exam, the graph continues</p>
          <p className="text-[12.5px] muted mt-1">
            Overall accuracy and subject-level movement, with the JAMB window marked.
          </p>
          <Link href="/progress" className="btn btn-secondary !py-2 !px-4 !text-[13.5px] mt-3">
            Open progress →
          </Link>
        </div>
      </div>

      {admin && (
        <div className="card p-6 mt-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-[13px] muted">Admin</p>
              <p className="text-[15.5px] font-semibold mt-0.5">Content and entitlements</p>
              <p className="text-[12.5px] muted mt-1">Grant premium, review the activity ledger and audit actions.</p>
            </div>
            <Link href="/admin" className="btn btn-primary !py-2 !px-4 !text-[13.5px]">Open admin →</Link>
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button className="btn btn-secondary" onClick={signOut}>Sign out</button>
        <Link href="/practice" className="btn btn-link">Back to practice</Link>
      </div>
    </div>
  );
}
