"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createClient } from "@/utils/supabase/client";

type AuthState = {
  signedIn: boolean | null;
  email: string | null;
};

const AuthContext = createContext<AuthState>({ signedIn: null, email: null });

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

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setState({ signedIn: Boolean(data.user), email: data.user?.email ?? null });
    });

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
