import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Create account — Past Graph" };

/* Auth screens read the live session; keep them off the prerender path. */
export const dynamic = "force-dynamic";

export default function Page() {
  return <LoginForm initialMode="up" />;
}
