import { NextResponse } from "next/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { rateLimit, clientIp } from "@/lib/ai";

/**
 * Direct email/password sign-up — no email confirmation code step.
 *
 * Uses the service-role admin API to create the account already confirmed
 * (`email_confirm: true`), then the browser signs in immediately with
 * `signInWithPassword`. If the email already exists but was left unconfirmed
 * by older settings, it is confirmed here so the user can sign in directly.
 *
 * If the server has no SUPABASE_SERVICE_ROLE_KEY, the route reports
 * `admin_unavailable` and the login page falls back to supabase.auth.signUp
 * (which signs in directly when the Supabase "Confirm email" setting is off).
 */
export async function POST(req: Request) {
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

  const admin = tryCreateAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "admin_unavailable" }, { status: 503 });
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { signup: "past-graph" },
  });

  if (!error) {
    if (data.user?.id) {
      try {
        await admin
          .from("profiles")
          .upsert({ id: data.user.id, email }, { onConflict: "id", ignoreDuplicates: true });
      } catch {
        /* profile row is best-effort here; callers also upsert it */
      }
    }
    return NextResponse.json({ ok: true, id: data.user?.id ?? null });
  }

  const message = error.message.toLowerCase();
  if (message.includes("already") || message.includes("exists") || message.includes("registered")) {
    /* An older unconfirmed account blocks re-signup. Confirm it so the user
       can sign in immediately with the password they just chose — the
       sign-in step still verifies that password. */
    try {
      for (let page = 1; page <= 10; page++) {
        const { data: list, error: listError } = await admin.auth.admin.listUsers({
          page,
          perPage: 200,
        });
        if (listError) break;
        const users = list?.users ?? [];
        const existing = users.find((u) => (u.email ?? "").toLowerCase() === email);
        if (existing) {
          if (!existing.email_confirmed_at) {
            const { error: confirmError } = await admin.auth.admin.updateUserById(
              existing.id,
              { email_confirm: true }
            );
            if (!confirmError) {
              try {
                await admin
                  .from("profiles")
                  .upsert({ id: existing.id, email }, { onConflict: "id", ignoreDuplicates: true });
              } catch {
                /* best-effort; /auth/callback and the login page also upsert */
              }
              return NextResponse.json({ ok: true, id: existing.id, confirmed_existing: true });
            }
          }
          break;
        }
        if (users.length < 200) break;
      }
    } catch {
      /* fall through to the normal exists response */
    }
    return NextResponse.json({ error: "exists" }, { status: 409 });
  }

  console.error("[signup] createUser failed", error.message);
  return NextResponse.json({ error: "signup_failed" }, { status: 500 });
}
