/**
 * Entitlements shared by the API routes.
 *
 * There is no `is_admin` column in the live schema, so admin access is an
 * allowlist in the worker environment:
 *
 *   ADMIN_EMAILS=owner@example.com,teacher@example.com
 *   ADMIN_USER_IDS=<uuid>,<uuid>            (optional, exact ids)
 *
 * An admin is also entitled to the premium shelf — that is the requirement
 * "admin account with full access" without needing a database migration or a
 * silent premium write. The admin panel can still grant a durable
 * `profiles.is_premium` row when the owner wants one.
 */

function list(value: string | undefined): string[] {
  return (value ?? "")
    .split(/[,;\s]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

export function adminEmails(): string[] {
  return list(process.env.ADMIN_EMAILS);
}

export function adminUserIds(): string[] {
  return list(process.env.ADMIN_USER_IDS);
}

export function isAdminIdentity(
  user: { email?: string | null; id?: string | null } | null | undefined
): boolean {
  if (!user) return false;
  const email = (user.email ?? "").trim().toLowerCase();
  if (email && adminEmails().includes(email)) return true;
  const id = (user.id ?? "").trim().toLowerCase();
  return Boolean(id && adminUserIds().includes(id));
}

/** A profile row is premium; admins inherit full access without a write. */
export function hasPremiumAccess(
  profile: { is_premium?: boolean | null } | null | undefined,
  user: { email?: string | null; id?: string | null } | null | undefined
): boolean {
  return Boolean(profile?.is_premium) || isAdminIdentity(user);
}
