import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { premiumUntil, settlePayment } from "@/lib/premium";
import { createAdminClient } from "@/utils/supabase/admin";
import { flutterwave } from "@/lib/flutterwave";

/**
 * Verifies a Flutterwave tx_ref (never trusts the client) and flips premium.
 * Ownership and the plan both come from OUR payments row — the tx_ref was
 * minted server-side at checkout with the plan amount. Then verify_by_reference
 * confirms status/amount/currency with Flutterwave itself.
 */
export async function POST(req: Request) {
  if (!process.env.FLW_SECRET_KEY) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json()) as { reference?: string };
  const reference = (body.reference ?? "").trim();
  if (!/^pgflw-[\w-]{10,80}$/.test(reference)) {
    return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  }

  // Ownership: the row we seeded at checkout time decides.
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("payments")
    .select("user_id,amount")
    .eq("reference", reference)
    .maybeSingle();
  if (!row) return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  if (row.user_id !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { ok, data } = await flutterwave<{
    data?: {
      tx_ref?: string;
      status?: string;
      amount?: number;
      currency?: string;
    };
  }>(`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`);

  if (!ok || !data.data) {
    return NextResponse.json({ error: "flutterwave_error" }, { status: 502 });
  }

  const trx = data.data;
  if (trx.status !== "successful") {
    return NextResponse.json({ paid: false, status: trx.status ?? "unknown" });
  }
  if (trx.currency !== "NGN" || typeof trx.amount !== "number" || Math.abs(trx.amount - Number(row.amount)) > 0.5) {
    return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
  }

  // Settle once: the webhook and this redirect both land on the same payment.
  const settled = await settlePayment(reference);
  if (settled.state === "missing") return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  if (settled.userId !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (settled.state === "grant_failed") return NextResponse.json({ error: "grant_failed" }, { status: 502 });
  if (settled.state === "granted") return NextResponse.json({ paid: true, premium_until: settled.until });

  // Already settled by the webhook; report the entitlement the profile holds.
  return NextResponse.json({ paid: true, premium_until: await premiumUntil(auth.user.id) });
}
