import type { Metadata } from "next";
import AccountView from "@/components/AccountView";

export const metadata: Metadata = { title: "Account — Past Graph" };

/* Session-scoped: never prerender. A static pass would boot the Supabase
   browser client on the build machine, where project env may be absent. */
export const dynamic = "force-dynamic";

export default function Page() {
  return <AccountView />;
}
