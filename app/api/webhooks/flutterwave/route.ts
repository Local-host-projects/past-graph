import { after, NextResponse } from "next/server";
import { verifyFlwHash, verifyFlutterwaveTransaction } from "@/lib/flutterwave";
import { settlePayment } from "@/lib/premium";
import { createAdminClient } from "@/utils/supabase/admin";
import { sendPremiumReceipt } from "@/lib/email-notifications";

/**
 * Flutterwave webhook — MUST read the raw body before parsing.
 *
 * Authenticity has two layers:
 *  1. `verif-hash` header equals the secret hash configured in
 *     Dashboard → Settings → Webhooks (constant-time compare).
 *  2. The payload is never trusted for money facts. We look up OUR ledger row
 *     by tx_ref and call Flutterwave's verification API; only when Flutterwave
 *     confirms status=successful, NGN and the exact plan amount do we settle.
 *
 * Handles dynamic virtual-account bank transfers (`pgva-`) plus legacy hosted
 * checkout references (`pgflw-`). Endpoint to paste in the dashboard:
 *   https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave
 */
export async function POST(req: Request) {
  const secretHash = process.env.FLW_SECRET_HASH;
  if (!secretHash) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (!process.env.FLW_SECRET_KEY) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const raw = await req.text();
  if (!verifyFlwHash(req.headers.get("verif-hash"), secretHash)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      id?: number | string;
      tx_ref?: string;
      status?: string;
      amount?: number | string;
      currency?: string;
      payment_type?: string;
      flw_ref?: string;
    };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  if (event.event !== "charge.completed" || event.data?.status !== "successful") {
    return NextResponse.json({ handled: false });
  }

  const reference = (event.data.tx_ref ?? "").trim();
  if (!/^pg(?:va|flw)-[\w-]{10,80}$/.test(reference)) {
    return NextResponse.json({ handled: false });
  }

  /* The payments row owns user_id and the plan — minted server-side, never
     client-supplied. */
  const admin = createAdminClient();
  const { data: row, error: rowError } = await admin
    .from("payments")
    .select("user_id,amount,status")
    .eq("reference", reference)
    .maybeSingle();
  if (rowError) return NextResponse.json({ error: "ledger_unavailable" }, { status: 500 });
  if (!row) return NextResponse.json({ handled: false });

  if (row.status === "success") {
    return NextResponse.json({ handled: true, already: true, until: null });
  }

  /* Verify with Flutterwave itself — never settle from the webhook body. */
  const verified = await verifyFlutterwaveTransaction({
    reference,
    id: event.data.id,
  });
  if (!verified.ok) {
    if (verified.notFound) {
      /* Provider hasn't indexed the transfer yet; ask for a retry. */
      return NextResponse.json({ error: "verify_pending" }, { status: 503 });
    }
    if (verified.httpStatus === 409) {
      return NextResponse.json({ error: "reference_mismatch" }, { status: 400 });
    }
    /* Transient verification/API failure → 5xx so Flutterwave retries. */
    return NextResponse.json({ error: "verify_failed" }, { status: 502 });
  }

  const tx = verified.transaction;
  if (tx.status !== "successful") {
    return NextResponse.json({ handled: false, status: tx.status ?? "unknown" });
  }
  if ((tx.currency ?? "").toUpperCase() !== "NGN") {
    return NextResponse.json({ error: "currency_mismatch" }, { status: 400 });
  }
  const paid = Number(tx.amount);
  const expected = Number(row.amount);
  if (!Number.isFinite(paid) || !Number.isFinite(expected) || Math.abs(paid - expected) > 0.5) {
    return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
  }

  /* Settle once: the success-page verify call may already have granted
     premium. settlePayment flips pending → success atomically. */
  try {
    const settled = await settlePayment(reference);
    if (settled.state === "missing") return NextResponse.json({ handled: false });
    if (settled.state === "grant_failed") {
      return NextResponse.json({ error: "grant_failed" }, { status: 500 });
    }
    if (settled.state === "granted") {
      const origin = new URL(req.url).origin;
      after(() =>
        sendPremiumReceipt({
          userId: settled.userId,
          reference,
          until: settled.until,
          months: settled.months,
          amount: settled.amount,
          origin,
        })
      );
    }
    return NextResponse.json({
      handled: true,
      until: settled.state === "granted" ? settled.until : null,
      already: settled.state === "already",
    });
  } catch {
    return NextResponse.json({ error: "settle_failed" }, { status: 500 });
  }
}
