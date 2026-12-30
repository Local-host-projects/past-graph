import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { isAdminIdentity } from "@/lib/entitlements";
import AdminApp from "@/components/AdminApp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · Past Graph",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  const user = auth?.user;
  if (!user) redirect("/login?next=/admin");

  if (!isAdminIdentity(user)) {
    return (
      <div className="admin-page">
        <Link href="/account" className="link-muted text-[13px]">← Account</Link>
        <div className="admin-card mt-5">
          <p className="admin-kicker">ADMIN ACCESS</p>
          <h1 className="display text-[32px] mt-1">This account is not on the allowlist</h1>
          <p className="text-[14px] muted mt-3 leading-relaxed">
            Admin access is controlled by the server environment, not by a database flag. Add this
            exact identity to <code className="admin-code">ADMIN_EMAILS</code> (or{" "}
            <code className="admin-code">ADMIN_USER_IDS</code>) in the deployment environment, then
            reload this page.
          </p>
          <dl className="admin-facts">
            <div><dt>Signed in as</dt><dd>{user.email ?? "No email on this account"}</dd></div>
            <div><dt>User ID</dt><dd className="mono">{user.id}</dd></div>
          </dl>
          <p className="text-[12.5px] muted mt-4">
            The same allowlist also grants the premium shelf, so the admin account gets full archive
            access without a premium payment or a database migration.
          </p>
          <div className="flex gap-2 mt-5 flex-wrap">
            <Link href="/account" className="btn btn-secondary !py-2.5 !px-5 !text-[13.5px]">Back to account</Link>
            <Link href="/" className="btn btn-link">Home</Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminApp />;
}
