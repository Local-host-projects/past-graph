import type { Metadata } from "next";
import LoginForm from "@/components/LoginForm";
import AuthFragmentHandler from "@/components/AuthFragmentHandler";

export const metadata: Metadata = { title: "Sign in or create account — Past Graph" };

/* Auth screens read the live session; keep them off the prerender path. */
export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  return (
    <>
      <AuthFragmentHandler />
      <LoginForm initialMode={mode === "up" ? "up" : "in"} />
    </>
  );
}
