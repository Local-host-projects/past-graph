import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { hasPremiumAccess, isAdminIdentity } from "@/lib/entitlements";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const PROFILE_TIMEOUT_MS = 4000;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export async function GET() {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json(
      { signedIn: false, premium: false, admin: false },
      { headers: NO_STORE }
    );
  }

  /* The profile lookup only decorates the identity response (plan + expiry).
     If the profiles table is slow or unavailable, still return the signed-in
     identity immediately instead of hanging the account page. */
  let p: { is_premium?: boolean | null; premium_until?: string | null } | null = null;
  try {
    const { data } = await Promise.race([
      Promise.resolve(
        sb
          .from("profiles")
          .select("is_premium,premium_until")
          .eq("id", auth.user.id)
          .maybeSingle()
      ),
      wait(PROFILE_TIMEOUT_MS).then(() => ({ data: null })),
    ]);
    p = data ?? null;
  } catch {
    p = null;
  }

  return NextResponse.json(
    {
      signedIn: true,
      userId: auth.user.id,
      email: auth.user.email ?? null,
      premium: hasPremiumAccess(p, auth.user),
      until: p?.premium_until ?? null,
      admin: isAdminIdentity(auth.user),
    },
    { headers: NO_STORE }
  );
}
