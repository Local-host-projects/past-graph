import { after, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { premiumUntil, settlePayment } from "@/lib/premium";
import { createAdminClient } from "@/utils/supabase/admin";
import { verifyFlutterwaveTransaction } from "@/lib/flutterwave";
import { sendPremiumReceipt } from "@/lib/email-notifications";

const noStore = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Verifies a Flutterwave tx_ref (never trusts the client) and flips premium.
 * Ownership and the plan both come from OUR payments row — the tx_ref was
 * minted server-side at checkout with the plan amount. Then we verify with
 * Flutterwave itself (verify_by_reference) to confirm status/amount/currency.
 */
export async function POST(req: Request) {
  if (!process.env.FLW_SECRET_KEY) return noStore({ error: "not_configured" }, 503);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return noStore({ error: "unauthenticated" }, 401);

  let body: { reference?: string };
  try {
    body = (await req.json()) as { reference?: string };
  } catch {
    body = {};
  }
  const reference = (body.reference ?? "").trim();
  if (!/^pg(?:va|flw)-[\w-]{10,80}$/.test(reference)) {
    return noStore({ error: "bad_reference" }, 400);
  }

  // Ownership: the row we seeded at checkout time decides. A transient
  // ledger/database error must be retryable (5xx), not mistaken for a bad ref.
  const admin = createAdminClient();
  const { data: row, error: rowError } = await admin
    .from("payments")
    .select("user_id,amount,status")
    .eq("reference", reference)
    .maybeSingle();
  if (rowError) return noStore({ error: "ledger_unavailable" }, 503);
  if (!row) return noStore({ error: "bad_reference" }, 400);
  if (row.user_id !== auth.user.id) return noStore({ error: "forbidden" }, 403);

  if (row.status === "success") {
    return noStore({ paid: true, premium_until: await premiumUntil(auth.user.id) });
  }

  const verified = await verifyFlutterwaveTransaction({ reference });
  if (!verified.ok) {
    if (verified.notFound) {
      /* No transfer seen yet — the customer may still be paying. */
      return noStore({ paid: false, status: "pending" });
    }
    if (verified.httpStatus === 409) {
      return noStore({ error: "reference_mismatch" }, 400);
    }
    return noStore({ error: "flutterwave_error" }, 502);
  }

  const trx = verified.transaction;
  if (trx.status !== "successful") {
    return noStore({ paid: false, status: trx.status ?? "pending" });
  }
  const paid = Number(trx.amount);
  if (
    (trx.currency ?? "").toUpperCase() !== "NGN" ||
    !Number.isFinite(paid) ||
    Math.abs(paid - Number(row.amount)) > 0.5
  ) {
    return noStore({ error: "amount_mismatch" }, 400);
  }

  // Settle once: the webhook and this polling route both land on the same payment.
  let settled;
  try {
    settled = await settlePayment(reference);
  } catch {
    return noStore({ error: "settle_failed" }, 503);
  }
  if (settled.state === "missing") return noStore({ error: "bad_reference" }, 400);
  if (settled.userId !== auth.user.id) return noStore({ error: "forbidden" }, 403);
  if (settled.state === "grant_failed") return noStore({ error: "grant_failed" }, 502);
  if (settled.state === "granted") {
    const origin = new URL(req.url).origin;
    after(() =>
      sendPremiumReceipt({
        userId: settled.userId,
        reference,
        until: settled.until,
        months: settled.months,
        amount: settled.amount,
        email: auth.user.email ?? null,
        origin,
      })
    );
    return noStore({ paid: true, premium_until: settled.until });
  }

  // Already settled by the webhook; report the entitlement the profile holds.
  return noStore({ paid: true, premium_until: await premiumUntil(auth.user.id) });
}
