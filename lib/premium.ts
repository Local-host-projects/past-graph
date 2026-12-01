import { createAdminClient } from "@/utils/supabase/admin";

/**
 * Flip premium for a user, extending from the later of
 * (a) now, or (b) an existing premium_until — so gift/renewal stacking is fair.
 * Returns the new premium_until in ISO, or null on failure.
 */
export async function grantPremium(userId: string, months = 6): Promise<string | null> {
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

  const { error } = await admin
    .from("profiles")
    .update({ is_premium: true, premium_until: until })
    .eq("id", userId);

  if (error) return null;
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
  | { state: "granted"; userId: string; until: string }
  | { state: "grant_failed"; userId: string };

/**
 * Settle a payment exactly once. Flutterwave sends both a browser redirect
 * (`/pricing/success` -> verify) and a `charge.completed` webhook for the same
 * transaction; without this claim the user would receive two six-month grants.
 *
 * The conditional UPDATE is atomic in Postgres: the first caller flips
 * `pending -> success`, the second one matches zero rows and returns `already`.
 * If the premium write fails the claim is released so the webhook retry can
 * finish the job.
 */
export async function settlePayment(reference: string, months = 6): Promise<Settlement> {
  const admin = createAdminClient();
  const { data: claimed, error } = await admin
    .from("payments")
    .update({ status: "success", paid_at: new Date().toISOString() })
    .eq("reference", reference)
    .neq("status", "success")
    .select("user_id");

  if (error) throw new Error(error.message);

  if (!claimed?.length) {
    const { data: row } = await admin
      .from("payments")
      .select("user_id")
      .eq("reference", reference)
      .maybeSingle();
    return row ? { state: "already", userId: row.user_id as string } : { state: "missing" };
  }

  const userId = claimed[0].user_id as string;
  const until = await grantPremium(userId, months);
  if (!until) {
    await admin
      .from("payments")
      .update({ status: "pending", paid_at: null })
      .eq("reference", reference)
      .eq("status", "success");
    return { state: "grant_failed", userId };
  }
  return { state: "granted", userId, until };
}
