import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { hasPremiumAccess, isAdminIdentity } from "@/lib/entitlements";

export const dynamic = "force-dynamic";

export async function GET() {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return NextResponse.json({ signedIn: false, premium: false, admin: false });
  const { data: p } = await sb
    .from("profiles")
    .select("is_premium,premium_until")
    .eq("id", auth.user.id)
    .maybeSingle();
  return NextResponse.json({
    signedIn: true,
    userId: auth.user.id,
    email: auth.user.email ?? null,
    premium: hasPremiumAccess(p, auth.user),
    until: p?.premium_until ?? null,
    admin: isAdminIdentity(auth.user),
  });
}
