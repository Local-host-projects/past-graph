"use client";

import { useEffect, useState } from "react";

/**
 * Checkout callback target for both providers:
 *  - Paystack: /pricing/success?reference=...
 *  - Flutterwave: /pricing/success?tx_ref=pgflw-…  (hosted-page redirect)
 * The server verifies against the provider before premium flips.
 */
export default function PricingSuccess() {
  const [state, setState] = useState<"working" | "paid" | "pending" | "error">("working");
  const [detail, setDetail] = useState<string>("Making sure with your payment provider…");

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const txRef = (sp.get("tx_ref") ?? "").trim();
    const paystackRef = (sp.get("reference") ?? "").trim();
    const reference = txRef || paystackRef;
    if (!reference) {
      setState("pending");
      setDetail("No reference in the link — if you paid by transfer, hold on for the webhook; otherwise return to pricing.");
      return;
    }
    const isFlw = reference.startsWith("pgflw-");
    const provider = isFlw ? "Flutterwave" : "Paystack";
    (async () => {
      const res = await fetch(isFlw ? "/api/checkout/flutterwave/verify" : "/api/checkout/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = (await res.json()) as { paid?: boolean; status?: string; premium_until?: string };
      if (data.paid) {
        setState("paid");
        const until = data.premium_until ? new Date(data.premium_until) : null;
        setDetail(
          until && !Number.isNaN(until.getTime())
            ? "Premium is live until " + until.toLocaleDateString()
            : "Premium is live. The receipt is in your account."
        );
      } else if (data.status && data.status !== "success") {
        setState("pending");
        setDetail(`${provider} reports this payment as ${data.status}. Transfers can take a couple of minutes.`);
      } else {
        setState("error");
        setDetail(`We couldn't confirm that payment yet. Give the webhook a minute, or contact support. (${provider})`);
      }
    })();
  }, []);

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
        <a className="btn btn-primary" href="/practice">Enter the archive</a>
        <a className="btn btn-secondary" href="/pricing">Back to pricing</a>
      </div>
      {state === "pending" && (
        <button className="link-muted text-[13px] mt-6" onClick={() => window.location.reload()}>
          Try again
        </button>
      )}
    </div>
  );
}
