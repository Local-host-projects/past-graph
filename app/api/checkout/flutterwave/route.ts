import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { createBankTransferAccount } from "@/lib/flutterwave";
import { planById } from "@/lib/plans";

/**
 * Creates a dedicated one-time bank-transfer account for the selected plan.
 *
 * 1. Mint a unique `pgva-<uuid>` reference and seed the `payments` ledger row
 *    (owner + naira amount are server-side; the row decides the months).
 * 2. Ask Flutterwave for a dynamic virtual account for that exact amount in
 *    NGN (falling back to the Pay-with-Bank-Transfer charge endpoint if Virtual
 *    Accounts is not enabled on the merchant).
 * 3. Return the account number/bank/expiry to display. Premium flips only when
 *    the signed webhook arrives and server-side verification confirms payment,
 *    or when the browser polling route verifies with Flutterwave.
 *
 * Never hand out payable details unless the ledger row was written first.
 */

const ACCOUNT_TTL_SECONDS = 60 * 60; // dynamic virtual accounts default to 1 hour

const noStore = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function splitName(user: { email?: string | null; user_metadata?: Record<string, unknown> }): {
  firstname?: string;
  lastname?: string;
} {
  const meta = user.user_metadata ?? {};
  const full = [meta.full_name, meta.name].find((v): v is string => typeof v === "string" && v.trim().length > 0);
  if (full) {
    const parts = full.trim().split(/\s+/);
    return { firstname: parts[0], lastname: parts.slice(1).join(" ") || undefined };
  }
  const local = (user.email ?? "").split("@")[0]?.replace(/[._-]+/g, " ").trim();
  if (local) {
    const parts = local.split(/\s+/);
    return { firstname: parts[0], lastname: parts.slice(1).join(" ") || undefined };
  }
  return {};
}

export async function POST(req: Request) {
  if (!process.env.FLW_SECRET_KEY) {
    return noStore({ error: "not_configured" }, 503);
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user?.email) {
    return noStore({ error: "unauthenticated" }, 401);
  }

  let body: { plan?: string; method?: string };
  try {
    body = (await req.json()) as { plan?: string; method?: string };
  } catch {
    body = {};
  }

  try {
    const plan = planById(body.plan);
    const txRef = `pgva-${randomUUID()}`;

    /* Seed the ledger before the account exists. If this write fails we must
       not hand out an account the webhook cannot settle. */
    const admin = createAdminClient();
    const { error: ledgerError } = await admin.from("payments").insert({
      user_id: auth.user.id,
      reference: txRef,
      method: "transfer",
      amount: plan.amount,
      status: "pending",
    });
    if (ledgerError) {
      return noStore({ error: "ledger_error" }, 500);
    }

    const names = splitName(auth.user);
    const phone =
      typeof auth.user.user_metadata?.phone === "string" ? auth.user.user_metadata.phone : undefined;
    const created = await createBankTransferAccount({
      txRef,
      amount: plan.amount,
      email: auth.user.email,
      firstname: names.firstname,
      lastname: names.lastname,
      phone,
      narration: `Past Graph ${plan.name}`,
      expiresSeconds: ACCOUNT_TTL_SECONDS,
    });

    if (!created.ok) {
      /* No account details were returned; park the ledger row so it does not
         look like a live pending payment. */
      await admin.from("payments").update({ status: "failed" }).eq("reference", txRef);
      return noStore({ error: "flutterwave_error", detail: created.message }, 502);
    }

    const expiresAt = new Date(Date.now() + ACCOUNT_TTL_SECONDS * 1000).toISOString();
    return noStore({
      reference: txRef,
      account_number: created.account.account_number,
      bank_name: created.account.bank_name,
      note: created.account.note,
      amount: plan.amount,
      currency: "NGN",
      expires_at: expiresAt,
      expires_in: ACCOUNT_TTL_SECONDS,
      plan: plan.id,
      plan_name: plan.name,
      months: plan.months,
      mode: created.account.mode,
    });
  } catch {
    return noStore({ error: "network_error" }, 502);
  }
}
