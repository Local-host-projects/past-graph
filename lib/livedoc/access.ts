/**
 * Server-side Premium check for Live Documents (library, documents and the
 * wording AI route). Signed-out visitors are not premium; admins inherit the
 * shelf through `hasPremiumAccess`, same as the rest of the app.
 */
import { createClient } from "@/utils/supabase/server";
import { hasPremiumAccess } from "@/lib/entitlements";

export type LivedocAccess = { signedIn: boolean; premium: boolean };

export async function getLivedocAccess(): Promise<LivedocAccess> {
  try {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    const user = auth?.user;
    if (!user) return { signedIn: false, premium: false };
    const { data: profile } = await sb
      .from("profiles")
      .select("is_premium")
      .eq("id", user.id)
      .maybeSingle();
    return { signedIn: true, premium: hasPremiumAccess(profile, user) };
  } catch {
    return { signedIn: false, premium: false };
  }
}
