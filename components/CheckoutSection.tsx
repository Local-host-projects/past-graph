"use client";

import Link from "next/link";

/**
 * Premium checkout — dedicated bank-transfer account per payment.
 *
 *  - Two plans from `lib/plans.ts`: ₦1,500 / 3 months and ₦3,000 / 6 months.
 *  - "Pay by bank transfer" calls POST /api/checkout/flutterwave, which seeds
 *    the payments ledger and asks Flutterwave for a one-time virtual account
 *    for that exact amount. The account number, bank and expiry render right
 *    here — no hosted page, no card/PayPal redirect.
 *  - While the account is active this page polls
 *    POST /api/checkout/flutterwave/verify (server-to-server verification with
 *    Flutterwave). The signed webhook settles the same payment in parallel.
 *    Premium flips server-side, never from this page.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { DEFAULT_PLAN_ID, PLANS, money, planById, type PlanId } from "@/lib/plans";

type Phase = "idle" | "starting" | "active" | "expired" | "paid" | "error";

type Account = {
  reference: string;
  account_number: string;
  bank_name: string;
  note: string | null;
  amount: number;
  expires_at: string;
  plan: PlanId;
};

type VerifyOutcome =
  | { kind: "paid"; premiumUntil?: string }
  | { kind: "pending"; status?: string }
  | { kind: "retry" }
  | { kind: "fatal"; message: string };

async function verifyTransfer(reference: string): Promise<VerifyOutcome> {
  try {
    const res = await fetch("/api/checkout/flutterwave/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    });
    let data: { paid?: boolean; status?: string; premium_until?: string; error?: string } = {};
    try {
      data = (await res.json()) as typeof data;
    } catch {
      /* non-JSON error body — handled below as a transient failure */
    }
    if (data.paid) return { kind: "paid", premiumUntil: data.premium_until };
    if (res.status === 401 || data.error === "unauthenticated") {
      return {
        kind: "fatal",
        message: "Sign in with the account that started this payment, then check again.",
      };
    }
    if (data.error === "bad_reference" || data.error === "forbidden") {
      return {
        kind: "fatal",
        message: "We couldn't match this payment to your account. Sign in with the account you paid from.",
      };
    }
    if (data.error === "not_configured") {
      return {
        kind: "fatal",
        message: "Bank-transfer confirmation isn't configured yet. Your transfer is safe — contact support with your reference.",
      };
    }
    if (data.error === "amount_mismatch" || data.error === "reference_mismatch") {
      return {
        kind: "fatal",
        message: "Flutterwave reported a mismatch for this payment. If you sent the exact amount, contact support with your reference.",
      };
    }
    if (data.error === "flutterwave_error" || data.error === "grant_failed" || res.status >= 500) {
      return { kind: "retry" };
    }
    if (data.error) {
      return {
        kind: "fatal",
        message: "We couldn't confirm this payment yet. Try again or contact support with your reference.",
      };
    }
    return { kind: "pending", status: data.status };
  } catch {
    return { kind: "retry" };
  }
}

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function CheckoutSection() {
  const supabase = useMemo(() => createClient(), []);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [pulse, setPulse] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [planId, setPlanId] = useState<PlanId>(DEFAULT_PLAN_ID);
  const [account, setAccount] = useState<Account | null>(null);
  const [paidUntil, setPaidUntil] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [manualChecking, setManualChecking] = useState(false);
  const [now, setNow] = useState(0);
  const plan = planById(planId);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (active) setSignedIn(Boolean(data?.user));
      } catch {
        if (active) setSignedIn(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleOutcome = useCallback((outcome: VerifyOutcome) => {
    if (outcome.kind === "paid") {
      setPhase("paid");
      setPaidUntil(outcome.premiumUntil ?? null);
      setPulse(null);
      setMessage(null);
      return;
    }
    if (outcome.kind === "fatal") {
      setPhase("error");
      setMessage(outcome.message);
      return;
    }
    if (outcome.kind === "pending") {
      const status = (outcome.status ?? "").toLowerCase();
      if (status === "failed") {
        setPulse(
          "The last attempt didn't go through — under- or over-payments are reversed automatically. Send the exact amount, or get a new account number."
        );
      } else if (status && status !== "pending" && status !== "successful") {
        setPulse(`Flutterwave shows this payment as ${status}. We'll keep checking.`);
      } else {
        setPulse("No transfer seen yet — this page checks automatically.");
      }
      return;
    }
    setPulse("Still confirming with Flutterwave — we'll keep checking.");
  }, []);

  /* Expire the on-screen account when its lifetime ends. */
  useEffect(() => {
    if (phase !== "active" || !account || now === 0) return;
    if (now >= Date.parse(account.expires_at)) setPhase("expired");
  }, [phase, account, now]);

  /* Poll Flutterwave verification while the account is active. Fast for the
     first two minutes, slower after that until expiry. */
  useEffect(() => {
    if (phase !== "active" || !account) return;
    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;
    const expiresMs = Date.parse(account.expires_at);
    const reference = account.reference;

    const schedule = () => {
      if (cancelled) return;
      const delay = attempts < 24 ? 5000 : 15000;
      timer = window.setTimeout(run, delay);
    };

    const run = async () => {
      if (cancelled) return;
      if (Date.now() >= expiresMs) {
        setPhase("expired");
        return;
      }
      const outcome = await verifyTransfer(reference);
      if (cancelled) return;
      attempts += 1;
      handleOutcome(outcome);
      if (outcome.kind === "paid" || outcome.kind === "fatal") return;
      if (Date.now() >= expiresMs) {
        setPhase("expired");
        return;
      }
      schedule();
    };

    timer = window.setTimeout(run, 4000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, account, handleOutcome]);

  async function startPayment() {
    if (phase === "starting") return;
    setMessage(null);
    setPulse(null);
    setPaidUntil(null);
    setCopied(null);
    if (signedIn === false) {
      setPhase("error");
      setMessage("Sign in first — premium is tied to your account.");
      return;
    }
    const chosen = planById(planId);
    setPhase("starting");
    try {
      const res = await fetch("/api/checkout/flutterwave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: chosen.id }),
      });
      let data: {
        reference?: string;
        account_number?: string;
        bank_name?: string;
        note?: string | null;
        amount?: number;
        expires_at?: string;
        plan?: PlanId;
        error?: string;
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        /* non-JSON error body */
      }
      if (!res.ok || !data.reference || !data.account_number || !data.bank_name) {
        setAccount(null);
        setPhase("error");
        if (res.status === 401 || data.error === "unauthenticated") {
          setMessage("Sign in first — premium is tied to your account.");
        } else if (res.status === 503 || data.error === "not_configured") {
          setMessage("Bank-transfer payments aren't switched on yet. The site owner needs to add the Flutterwave keys.");
        } else if (data.error === "ledger_error") {
          setMessage("We couldn't open a payment record just now. Try again in a moment.");
        } else {
          setMessage("We couldn't create your account number right now. Try again in a moment.");
        }
        return;
      }
      setAccount({
        reference: data.reference,
        account_number: data.account_number,
        bank_name: data.bank_name,
        note: data.note ?? null,
        amount: Number(data.amount ?? chosen.amount),
        expires_at: data.expires_at || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        plan: data.plan ?? chosen.id,
      });
      setPhase("active");
    } catch {
      setAccount(null);
      setPhase("error");
      setMessage("Network hiccup creating your account number. Try again.");
    }
  }

  async function checkNow() {
    if (!account || manualChecking) return;
    setManualChecking(true);
    try {
      const outcome = await verifyTransfer(account.reference);
      handleOutcome(outcome);
    } finally {
      setManualChecking(false);
    }
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      /* clipboard blocked — user can select the number manually */
    }
  }

  function choosePlan(id: PlanId) {
    if (id === planId) return;
    setPlanId(id);
    setAccount(null);
    setPhase("idle");
    setMessage(null);
    setPulse(null);
    setPaidUntil(null);
    setCopied(null);
  }

  const busy = phase === "starting";
  const expiresMs = account ? Date.parse(account.expires_at) : 0;
  const remainingMs = expiresMs - (now || Date.now());
  const expired = remainingMs <= 0;
  const accountPlan = account ? planById(account.plan) : plan;
  const paidDate = paidUntil ? new Date(paidUntil) : null;
  const showAccount = Boolean(account) && (phase === "active" || phase === "expired");

  return (
    <div>
      <div className="plan-picker" role="radiogroup" aria-label="Choose a premium plan">
        {PLANS.map((option) => {
          const active = option.id === planId;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              className="plan-option"
              data-active={active ? "1" : "0"}
              onClick={() => choosePlan(option.id)}
            >
              <span className="plan-option-top">
                <span className="plan-option-name">{option.name}</span>
                {option.badge && <span className="plan-option-badge">{option.badge}</span>}
              </span>
              <span className="plan-option-price">{money(option.amount)}</span>
              <span className="plan-option-meta">{option.short} · {money(option.perMonth)}/month</span>
              <span className="plan-option-blurb">{option.blurb}</span>
            </button>
          );
        })}
      </div>

      {showAccount && account && (
        <div className="card-flat p-5 mt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="chip" style={{ background: "var(--leaf)", color: "var(--ink)" }}>
              One-time bank account
            </span>
            <span className="va-expiry" data-urgent={remainingMs > 0 && remainingMs < 5 * 60 * 1000 ? "1" : "0"}>
              {expired ? "Expired" : `Expires in ${clock(remainingMs)}`}
            </span>
          </div>

          <p className="va-label mt-4">Send exactly</p>
          <p className="va-amount">{money(account.amount)}</p>

          <div className="va-field">
            <div className="min-w-0">
              <p className="va-label">Account number</p>
              <p className="va-number">{account.account_number}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary va-copy"
              onClick={() => copy(account.account_number, "number")}
            >
              {copied === "number" ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="va-row">
            <div>
              <p className="va-label">Bank</p>
              <p className="va-value">{account.bank_name}</p>
            </div>
            <div className="min-w-0">
              <p className="va-label">Reference</p>
              <p className="va-value va-mono">{account.reference}</p>
            </div>
          </div>

          {account.note && <p className="text-[12px] muted mt-3 leading-relaxed">Note: {account.note}</p>}

          {expired ? (
            <p className="text-[12.5px] mt-3 leading-relaxed" style={{ color: "var(--red)" }}>
              This one-time account has expired. Don&apos;t send money to it — get a fresh account number below. If you
              paid before it expired, check the status with the button below.
            </p>
          ) : (
            <p className="text-[12.5px] muted mt-3 leading-relaxed">
              Transfer from any Nigerian bank app to this account. Send the exact amount — under- or over-payments are
              reversed automatically. Premium switches on by itself once the transfer lands; keep this page open and
              we&apos;ll check every few seconds.
            </p>
          )}
        </div>
      )}

      {phase === "paid" && (
        <div
          className="card-flat p-5 mt-4"
          role="status"
          style={{ borderColor: "var(--leaf)", background: "rgba(220, 232, 160, 0.28)" }}
        >
          <p className="text-[14px] font-semibold">
            {accountPlan.name} is on{paidDate && !Number.isNaN(paidDate.getTime()) ? ` until ${paidDate.toLocaleDateString()}` : ""}.
          </p>
          <p className="text-[13px] muted mt-1 leading-relaxed">
            Flutterwave confirmed your transfer of {money(account?.amount ?? accountPlan.amount)}. Every paper, video,
            article, sim and club is unlocked.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Link className="btn btn-primary" href="/practice">Start practising</Link>
            <Link className="btn btn-secondary" href="/account">Go to account</Link>
          </div>
        </div>
      )}

      {phase !== "paid" && phase !== "active" && phase !== "expired" && (
        <button className="btn btn-primary w-full mt-4" disabled={busy} onClick={startPayment}>
          {busy
            ? "Creating your account number…"
            : phase === "error"
              ? `Try again — ${money(plan.amount)} by bank transfer`
              : `Pay ${money(plan.amount)} by bank transfer`}
        </button>
      )}

      {phase === "active" && account && (
        <div className="mt-3 grid gap-2">
          <button type="button" className="btn btn-secondary w-full" disabled={manualChecking} onClick={checkNow}>
            {manualChecking ? "Checking with Flutterwave…" : "I've sent the transfer — check now"}
          </button>
        </div>
      )}

      {phase === "expired" && account && (
        <div className="mt-3 grid sm:grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={startPayment}>
            {busy ? "Creating…" : "Get a new account number"}
          </button>
          <button type="button" className="btn btn-secondary" disabled={manualChecking} onClick={checkNow}>
            {manualChecking ? "Checking with Flutterwave…" : "Check an earlier payment"}
          </button>
        </div>
      )}

      {!signedIn && signedIn !== null && phase !== "paid" && (
        <p className="text-[12px] muted mt-2">
          You&apos;ll be asked to <Link className="link-muted" href="/login">sign in</Link> — premium attaches to your account, not your device.
        </p>
      )}

      {message && (
        <p className="text-[13px] mt-3" role="alert" style={{ color: "var(--red)" }}>
          {message}
        </p>
      )}

      {pulse && (phase === "active" || phase === "expired") && (
        <p className="text-[12.5px] muted mt-3" aria-live="polite">
          {pulse}
        </p>
      )}

      <p className="text-[12px] muted mt-3 leading-relaxed">
        Each payment gets its own one-time account number, created for the exact plan amount. Premium activates only
        after our server verifies your transfer with Flutterwave — never from this page.
      </p>

      <style jsx>{`
        .va-label {
          font-family: var(--font-mono);
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--muted);
          line-height: 1.3;
        }
        .va-amount {
          font-family: var(--font-display);
          font-size: 32px;
          line-height: 1.05;
          margin-top: 2px;
        }
        .va-field {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 12px;
          padding: 12px 14px;
          background: #fff;
          border: 1px solid var(--hairline);
          border-radius: 14px;
        }
        .va-number {
          font-family: var(--font-mono);
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 0.04em;
          color: var(--ink);
          word-break: break-all;
          line-height: 1.25;
        }
        .va-value {
          font-size: 13.5px;
          font-weight: 600;
          color: var(--ink);
          margin-top: 1px;
          word-break: break-word;
        }
        .va-mono {
          font-family: var(--font-mono);
          font-size: 11px;
          font-weight: 500;
          word-break: break-all;
        }
        .va-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 10px;
          margin-top: 12px;
        }
        @media (min-width: 520px) {
          .va-row {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          }
        }
        .va-expiry {
          font-family: var(--font-mono);
          font-size: 11px;
          color: var(--muted);
          white-space: nowrap;
        }
        .va-expiry[data-urgent="1"] {
          color: var(--red);
        }
        .va-copy {
          flex-shrink: 0;
          padding: 8px 12px;
          font-size: 12px;
        }
      `}</style>
    </div>
  );
}
