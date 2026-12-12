import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { rateLimit, clientIp } from "@/lib/ai";

/**
 * Confirmed sign-up bridge.
 *
 * Supabase still has this project's Auth Site URL pointing at localhost and
 * requires email confirmation, so the normal confirmation link cannot land on
 * the deployed app. Until the dashboard's Site URL / redirect allow-list and
 * SMTP are configured, this route creates the user already confirmed with the
 * service role and the client signs in immediately.
 *
 * It is deliberately gated: set AUTH_AUTO_CONFIRM=1 only while the email
 * redirect is not usable. Turn it off (and configure SMTP + Site URL) before
 * opening sign-ups to the public.
 */
export async function POST(req: Request) {
  if (process.env.AUTH_AUTO_CONFIRM !== "1") {
    return NextResponse.json({ error: "email_confirmation_required" }, { status: 501 });
  }

  const ip = clientIp(req);
  if (!rateLimit(`signup:${ip}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as
    | { email?: string; password?: string }
    | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const password = body?.password ?? "";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "bad_email" }, { status: 400 });
  }
  if (password.length < 6 || password.length > 200) {
    return NextResponse.json({ error: "bad_password" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { signup: "past-graph" },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("already") || message.includes("exists") || message.includes("registered")) {
      return NextResponse.json({ error: "exists" }, { status: 409 });
    }
    console.error("[signup] createUser failed", error.message);
    return NextResponse.json({ error: "signup_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.user?.id ?? null });
}
