import { after, NextResponse } from "next/server";
import { verifyPaystackSignature } from "@/lib/paystack";
import { settlePayment } from "@/lib/premium";
import { planByAmount } from "@/lib/plans";
import { sendPremiumReceipt } from "@/lib/email-notifications";

/**
 * Paystack webhook — MUST read the raw body (req.text()) for signature validity.
 * Handles charge.success for card AND bank-transfer channels (transfers have no
 * browser callback — this webhook is their primary premium flip path).
 * Configure the endpoint in Paystack Dashboard → Settings → Webhooks.
 *
 * Settlement is shared with the verify route, so a browser callback racing this
 * event cannot grant twice. Amounts are one of the two plans in naira.
 */
export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature");
  if (!verifyPaystackSignature(raw, signature, secret)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      reference?: string;
      status?: string;
      amount?: number;
      metadata?: { user_id?: string } | string;
    };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  if (event.event !== "charge.success" || event.data?.status !== "success") {
    return NextResponse.json({ handled: false });
  }

  const reference = event.data.reference ?? "";
  if (!reference) return NextResponse.json({ handled: false });

  /* Paystack reports minor units; the plan catalogue is in naira. Accept the
     two live plans plus the legacy ₦750 row so old pending payments still settle. */
  const naira = typeof event.data.amount === "number" ? event.data.amount / 100 : NaN;
  const known = planByAmount(naira) || naira === 750;
  if (!known) return NextResponse.json({ handled: false });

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
