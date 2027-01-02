import { createAdminClient } from "@/utils/supabase/admin";
import { monthsForAmount } from "@/lib/plans";

/**
 * Flip premium for a user, extending from the later of
 * (a) now, or (b) an existing premium_until — so gift/renewal stacking is fair.
 * Returns the new premium_until in ISO, or null on failure.
 */
export async function grantPremium(userId: string, months = 3): Promise<string | null> {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("premium_until")
    .eq("id", userId)
    .single();

  const base =
    profile?.premium_until && new Date(profile.premium_until) > new Date()
      ? new Date(profile.premium_until)
      : new Date();
  base.setMonth(base.getMonth() + months);
  const until = base.toISOString();

  const { data: updated, error } = await admin
    .from("profiles")
    .update({ is_premium: true, premium_until: until })
    .eq("id", userId)
    .select("id");

  if (error || !updated?.length) return null;
  return until;
}

/** The current entitlement date, or null when the profile has never had one. */
export async function premiumUntil(userId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("premium_until")
    .eq("id", userId)
    .maybeSingle();
  return (data?.premium_until as string | null | undefined) ?? null;
}

export type Settlement =
  | { state: "missing" }
  | { state: "already"; userId: string }
  | { state: "granted"; userId: string; until: string; months: number; amount: number }
  | { state: "grant_failed"; userId: string };

/**
 * Settle a payment exactly once. Flutterwave sends both a browser redirect
 * (`/pricing/success` -> verify) and a `charge.completed` webhook for the same
 * transaction; Paystack does the same with verify + charge.success. Without this
 * claim the user would receive two grants.
 *
 * The amount stored on the server-seeded `payments` row decides the plan and
 * the month count. The caller may pass `months` for an explicit admin grant,
 * but checkout/webhooks never do.
 *
 * The conditional UPDATE is atomic in Postgres: the first caller flips
 * `pending -> success`, the second one matches zero rows and returns `already`.
 * If the premium write fails the claim is released so the webhook retry can
 * finish the job.
 */
export async function settlePayment(reference: string, months?: number): Promise<Settlement> {
  const admin = createAdminClient();
  const { data: row, error: selectError } = await admin
    .from("payments")
    .select("user_id,amount")
    .eq("reference", reference)
    .maybeSingle();
  /* A transient read failure is not "missing"; throw so callers answer 5xx
     and the webhook/poll retries instead of reporting a bad reference. */
  if (selectError) throw new Error(selectError.message);
  if (!row) return { state: "missing" };

  const userId = row.user_id as string;
  const grantedMonths = months ?? monthsForAmount(row.amount);

  const { data: claimed, error } = await admin
    .from("payments")
    .update({ status: "success", paid_at: new Date().toISOString() })
    .eq("reference", reference)
    .neq("status", "success")
    .select("user_id");

  if (error) throw new Error(error.message);
  if (!claimed?.length) return { state: "already", userId };

  const until = await grantPremium(userId, grantedMonths);
  if (!until) {
    await admin
      .from("payments")
      .update({ status: "pending", paid_at: null })
      .eq("reference", reference)
      .eq("status", "success");
    return { state: "grant_failed", userId };
  }
  return { state: "granted", userId, until, months: grantedMonths, amount: Number(row.amount) };
}
