"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createClient } from "@/utils/supabase/client";

type AuthState = {
  signedIn: boolean | null;
  email: string | null;
};

const AuthContext = createContext<AuthState>({ signedIn: null, email: null });

async function serverSession(): Promise<AuthState | null> {
  try {
    const res = await fetch("/api/me", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { signedIn?: boolean; email?: string | null };
    return { signedIn: Boolean(body.signedIn), email: body.email ?? null };
  } catch {
    return null;
  }
}

/**
 * Keeps the shared chrome honest about the current session.
 *
 * The root layout stays static: this provider hydrates once on the client and
 * hides signed-out-only CTAs after the session is known. It never renders a
 * protected surface, so the brief "unknown" state is safe.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ signedIn: null, email: null });

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    (async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active) return;
        if (data.user) {
          setState({ signedIn: true, email: data.user.email ?? null });
          return;
        }
        /* No user from the local session: if that was a network failure rather
           than an empty session, ask the server session route instead of
           flashing the signed-out CTAs at a signed-in reader. */
        const isMissing =
          error?.name === "AuthSessionMissingError" ||
          /session missing/i.test(error?.message ?? "");
        if (error && !isMissing) {
          const fromServer = await serverSession();
          if (!active) return;
          if (fromServer) {
            setState(fromServer);
            return;
          }
        }
        setState({ signedIn: false, email: null });
      } catch {
        const fromServer = await serverSession();
        if (!active) return;
        setState(fromServer ?? { signedIn: false, email: null });
      }
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setState({ signedIn: Boolean(session?.user), email: session?.user?.email ?? null });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuthState() {
  return useContext(AuthContext);
}
