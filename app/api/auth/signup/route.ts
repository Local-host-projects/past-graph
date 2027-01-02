import { after, NextResponse } from "next/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { rateLimit, clientIp } from "@/lib/ai";
import { sendWelcomeEmail } from "@/lib/email-notifications";

const CREATE_TIMEOUT_MS = 15_000;
const PROFILE_TIMEOUT_MS = 2000;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

type AdminClient = NonNullable<ReturnType<typeof tryCreateAdminClient>>;

/** Profile rows are best-effort here; never delay the signup response on REST. */
async function ensureProfile(admin: AdminClient, id: string, email: string) {
  try {
    await Promise.race([
      Promise.resolve(
        admin
          .from("profiles")
          .upsert({ id, email }, { onConflict: "id", ignoreDuplicates: true })
      ),
      wait(PROFILE_TIMEOUT_MS),
    ]);
  } catch {
    /* best-effort; LoginForm and /auth/callback also upsert */
  }
}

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

  let created: Awaited<ReturnType<AdminClient["auth"]["admin"]["createUser"]>> | null = null;
  try {
    created = await Promise.race([
      admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { signup: "past-graph" },
      }),
      wait(CREATE_TIMEOUT_MS).then(() => null),
    ]);
  } catch {
    return NextResponse.json({ error: "signup_failed" }, { status: 502 });
  }

  if (!created) {
    return NextResponse.json({ error: "signup_timeout" }, { status: 504 });
  }

  const { data, error } = created;
  if (!error) {
    const userId = data.user?.id ?? null;
    if (userId) await ensureProfile(admin, userId, email);
    if (userId) {
      const origin = new URL(req.url).origin;
      after(() => sendWelcomeEmail({ to: email, userId, origin }));
    }
    return NextResponse.json({ ok: true, id: userId });
  }

  const code = (error.code ?? "").toLowerCase();
  const message = error.message.toLowerCase();
  const isDuplicate =
    code === "email_exists" ||
    code === "user_already_exists" ||
    code === "email_address_already_registered" ||
    message.includes("already") ||
    message.includes("exists") ||
    message.includes("registered");

  if (isDuplicate) {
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
              await ensureProfile(admin, existing.id, email);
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

  if (
    code === "weak_password" ||
    message.includes("password should") ||
    message.includes("password is too weak")
  ) {
    return NextResponse.json(
      { error: "weak_password", message: error.message },
      { status: 400 }
    );
  }

  if (error.status === 429 || code === "over_request_rate_limit") {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  console.error("[signup] createUser failed", error.message);
  return NextResponse.json({ error: "signup_failed" }, { status: 500 });
}
