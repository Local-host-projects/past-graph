"use client";

import Link from "next/link";

import { useEffect, useRef, useState } from "react";

/**
 * Payment verification/return page:
 *  - Paystack (legacy): /pricing/success?reference=...
 *  - Flutterwave: /pricing/success?tx_ref=pgva-… (bank transfer) or legacy
 *    pgflw-… hosted-checkout redirects.
 * The server verifies with the provider before premium flips. The current
 * virtual-account checkout polls /api/checkout/flutterwave/verify directly
 * on /pricing, but this page stays useful for old references/receipts and
 * re-checking while the webhook settles the payment in parallel.
 */
export default function PricingSuccess() {
  const [state, setState] = useState<"working" | "paid" | "pending" | "error">("working");
  const [detail, setDetail] = useState<string>("Making sure with your payment provider…");
  const [tick, setTick] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;
    const sp = new URLSearchParams(window.location.search);
    const txRef = (sp.get("tx_ref") ?? "").trim();
    const paystackRef = (sp.get("reference") ?? "").trim();
    const reference = txRef || paystackRef;
    if (!reference) {
      setState("pending");
      setDetail(
        "No reference in the link — if you paid by transfer, hold on for the webhook; otherwise return to pricing."
      );
      return;
    }
    const isFlw = reference.startsWith("pgva-") || reference.startsWith("pgflw-");
    const provider = isFlw ? "Flutterwave" : "Paystack";

    async function check() {
      if (cancelled || busyRef.current) return;
      busyRef.current = true;
      try {
        const res = await fetch(isFlw ? "/api/checkout/flutterwave/verify" : "/api/checkout/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        });
        const data = (await res.json()) as {
          paid?: boolean;
          status?: string;
          premium_until?: string;
          error?: string;
        };
        if (cancelled) return;
        if (data.paid) {
          setState("paid");
          const until = data.premium_until ? new Date(data.premium_until) : null;
          setDetail(
            until && !Number.isNaN(until.getTime())
              ? "Premium is live until " + until.toLocaleDateString()
              : "Premium is live. The receipt is in your account."
          );
          return;
        }
        if (data.status && data.status !== "success") {
          setState("pending");
          setDetail(`${provider} reports this payment as ${data.status}. Transfers can take a couple of minutes.`);
          if (isFlw && attempts < 24) {
            attempts += 1;
            timer = window.setTimeout(check, 5000);
          }
          return;
        }
        if (data.error === "unauthenticated") {
          setState("error");
          setDetail("Sign in with the account you paid from, then reload this page to confirm the transfer.");
          return;
        }
        if (data.error === "flutterwave_error" || data.error === "not_configured") {
          setState("pending");
          setDetail(`${provider} is still confirming this payment. If you already transferred, the webhook will switch premium on shortly.`);
          /* Provider blips are transient — keep polling quietly. A missing
             server key (not_configured) will not fix itself, so leave that to
             the manual "Check again" button. */
          if (isFlw && data.error === "flutterwave_error" && attempts < 24) {
            attempts += 1;
            timer = window.setTimeout(check, 5000);
          }
          return;
        }
        setState("error");
        setDetail(`We couldn't confirm that payment yet. Give the webhook a minute, or contact support. (${provider})`);
      } catch {
        if (cancelled) return;
        setState("error");
        setDetail(`We couldn't reach the server to confirm that payment. Check your connection and try again. (${provider})`);
      } finally {
        busyRef.current = false;
      }
    }

    void check();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [tick]);

  return (
    <div className="max-w-lg mx-auto px-6 py-24 text-center">
      <p className="chip" style={{ margin: "0 auto" }}>
        {state === "working" ? "Verifying" : state === "paid" ? "You're in" : "Almost there"}
      </p>
      <h1 className="display text-[34px] mt-4">
        {state === "paid" ? "The archive is yours." : state === "error" ? "Not confirmed yet" : "One moment…"}
      </h1>
      <p className="muted text-[15px] mt-3 leading-relaxed">{detail}</p>
      <div className="mt-8 flex gap-2 justify-center">
        <Link className="btn btn-primary" href="/practice">Enter the archive</Link>
        <Link className="btn btn-secondary" href="/pricing">Back to pricing</Link>
      </div>
      {(state === "pending" || state === "error") && (
        <button className="link-muted text-[13px] mt-6" onClick={() => setTick((n) => n + 1)}>
          Check again
        </button>
      )}
    </div>
  );
}
