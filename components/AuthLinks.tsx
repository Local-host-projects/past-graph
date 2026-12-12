"use client";

import { useAuthState } from "@/components/AuthProvider";

/**
 * Signed-out-only CTAs. They stay hidden while the session is unknown so a
 * signed-in reader never sees "Join free" or "Create account" flash in.
 */
export function HeaderJoinFree() {
  const { signedIn } = useAuthState();
  if (signedIn !== false) return null;
  return (
    <a href="/signup" className="pill-link hidden sm:inline-flex shrink-0">
      Join free
    </a>
  );
}

export function FooterCreateAccount() {
  const { signedIn } = useAuthState();
  if (signedIn !== false) return null;
  return (
    <a href="/signup" className="link-muted">
      Create account
    </a>
  );
}
