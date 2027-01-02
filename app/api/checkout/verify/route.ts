import { after, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { premiumUntil, settlePayment } from "@/lib/premium";
import { createAdminClient } from "@/utils/supabase/admin";
import { sendPremiumReceipt } from "@/lib/email-notifications";

/**
 * Verifies a Paystack reference (never trusts the client) and flips premium.
 * Called after inline-checkout success or bank-transfer completion.
 *
 * Ownership and the plan come from the server-seeded `payments` row. Paystack's
 * verify response must match that row's amount, in kobo. Settlement is the same
 * exactly-once claim used by the webhook, so a callback race cannot double-grant.
 */
export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json()) as { reference?: string };
  const reference = (body.reference ?? "").trim();
  if (!/^[-_\w.]{8,64}$/.test(reference) || reference.startsWith("claim_")) {
    return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("payments")
    .select("user_id,amount")
    .eq("reference", reference)
    .maybeSingle();
  if (!row) return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  if (row.user_id !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(20_000),
  });

  const data = (await res.json()) as {
    status?: boolean;
    data?: { status?: string; amount?: number; metadata?: Record<string, unknown>; customer?: { email?: string } };
  };

  if (!res.ok || !data.status || !data.data) {
    return NextResponse.json({ error: "paystack_error" }, { status: 502 });
  }

  const trx = data.data;
  if (trx.status !== "success") {
    return NextResponse.json({ paid: false, status: trx.status ?? "unknown" });
  }
  if (typeof trx.amount !== "number" || trx.amount !== Number(row.amount) * 100) {
    return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
  }

  const settled = await settlePayment(reference);
  if (settled.state === "missing") return NextResponse.json({ error: "bad_reference" }, { status: 400 });
  if (settled.userId !== auth.user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (settled.state === "grant_failed") return NextResponse.json({ error: "grant_failed" }, { status: 502 });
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
    return NextResponse.json({ paid: true, premium_until: settled.until });
  }

  return NextResponse.json({ paid: true, premium_until: await premiumUntil(auth.user.id) });
}
