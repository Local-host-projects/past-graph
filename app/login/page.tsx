import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in or create account — Past Graph" };

/* Auth screens read the live session; keep them off the prerender path. */
export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return <LoginForm initialMode={mode === "up" ? "up" : "in"} />;
}
