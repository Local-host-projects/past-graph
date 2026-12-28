import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { flutterwave } from "@/lib/flutterwave";
import { planById } from "@/lib/plans";

/**
 * Creates a Flutterwave hosted checkout for the selected plan.
 * transfer → payment_options "banktransfer": Flutterwave shows the customer
 * a dedicated account number on the hosted page. card → card,banktransfer.
 * Returns the hosted link; premium flips only via verify / webhook, never here.
 *
 * The plan is validated against `lib/plans.ts`; the naira amount is stored on
 * the server-seeded payment row, and that row decides the months on settlement.
 */
export async function POST(req: Request) {
  if (!process.env.FLW_SECRET_KEY) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user?.email) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { method?: "card" | "transfer"; plan?: string };
    const wantsTransfer = body.method === "transfer";
    const plan = planById(body.plan);
    const txRef = `pgflw-${randomUUID()}`;

    /* Seed the ledger before the hosted link exists. If this write fails we
       must not hand out a payable link the webhook cannot settle. */
    const admin = createAdminClient();
    const { error: ledgerError } = await admin.from("payments").insert({
      user_id: auth.user.id,
      reference: txRef,
      method: wantsTransfer ? "transfer" : "card_or_transfer",
      amount: plan.amount,
      status: "pending",
    });
    if (ledgerError) {
      return NextResponse.json({ error: "ledger_error" }, { status: 500 });
    }

    const redirectBase = (
      process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin
    ).replace(/\/+$/, "");

    const { ok, data } = await flutterwave<{ data?: { link?: string } }>("/payments", {
      method: "POST",
      body: {
        tx_ref: txRef,
        amount: plan.amount, // naira — Flutterwave takes the major unit (Paystack wanted kobo)
        currency: "NGN",
        /* Flutterwave v3 hosted checkout spells the bank-transfer channel
           "banktransfer" (no underscore). Passing "bank_transfer" silently
           leaves the transfer option off the hosted page. */
        payment_options: wantsTransfer ? "banktransfer" : "card,banktransfer",
        redirect_url: `${redirectBase}/pricing/success`,
        customer: {
          email: auth.user.email,
          name: (auth.user.user_metadata?.full_name as string | undefined) || "Past Graph student",
        },
        customizations: {
          title: "Past Graph Premium",
          description: `${plan.name} — ${plan.short} of the full archive: every question, video, article and sim.`,
        },
        meta: { user_id: auth.user.id, plan: plan.id, product: `past-graph-premium-${plan.months}mo` },
      },
    });

    if (!ok || data.status !== "success" || !data.data?.link) {
      /* no hosted page left this server: park the ledger row instead of
         leaving an unexplained pending payment */
      await admin.from("payments").update({ status: "failed" }).eq("reference", txRef);
      return NextResponse.json({ error: "flutterwave_error", detail: data.message ?? null }, { status: 502 });
    }

    return NextResponse.json({
      reference: txRef,
      link: data.data.link,
      plan: plan.id,
      months: plan.months,
      amount: plan.amount,
    });
  } catch {
    return NextResponse.json({ error: "network_error" }, { status: 502 });
  }
}
