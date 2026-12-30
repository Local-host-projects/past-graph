"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

/**
 * Fallback for Supabase redirects that deliver the session in the URL fragment
 * (implicit grant) instead of `?code=...`:
 *
 *   /login?error=auth#access_token=...&refresh_token=...
 *
 * The server callback cannot see a fragment, so it forwards to /login; this
 * component picks the tokens up in the browser, stores the session through the
 * same cookie storage the rest of the app uses, strips them from the URL and
 * continues to /account. It never grants anything server-side — the access
 * token still has to pass Supabase verification on the next request.
 *
 * Fragment errors (`#error=access_denied&error_code=...`) are mapped to a
 * `reason` query param so the login form can show an accurate message.
 */
export default function AuthFragmentHandler() {
  const supabase = useMemo(() => createClient(), []);
  const [status, setStatus] = useState<"idle" | "working" | "failed">("idle");

  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, "");
    if (!rawHash) return;

    const hashParams = new URLSearchParams(rawHash);
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");

    if (accessToken && refreshToken) {
      let cancelled = false;
      setStatus("working");
      (async () => {
        try {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (cancelled) return;
          if (error) {
            setStatus("failed");
            return;
          }
          const url = new URL(window.location.href);
          url.hash = "";
          url.searchParams.delete("error");
          url.searchParams.delete("reason");
          url.searchParams.delete("detail");
          window.history.replaceState(null, "", `${url.pathname}${url.search}`);
          window.location.replace("/account");
        } catch {
          if (!cancelled) setStatus("failed");
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    const rawError = (hashParams.get("error_code") || hashParams.get("error") || "").toLowerCase();
    if (rawError) {
      const reason = rawError.includes("access_denied") ? "access_denied" : "provider_error";
      const detail = /^[a-z0-9_]{1,40}$/.test(rawError) ? rawError : "";
      const url = new URL(window.location.href);
      url.hash = "";
      url.searchParams.set("error", "auth");
      url.searchParams.set("reason", reason);
      if (detail) url.searchParams.set("detail", detail);
      window.location.replace(`${url.pathname}${url.search}`);
    }
  }, [supabase]);

  if (status === "working") {
    return (
      <div className="max-w-md mx-auto px-6 pt-8">
        <p className="card-flat p-4 text-[13.5px]" role="status">
          Completing sign-in…
        </p>
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div className="max-w-md mx-auto px-6 pt-8">
        <p
          className="p-4 rounded-2xl text-[13.5px] leading-relaxed"
          role="alert"
          style={{
            color: "var(--red)",
            border: "1.5px solid rgba(229,72,77,0.5)",
            background: "rgba(229,72,77,0.06)",
          }}
        >
          That sign-in didn’t complete. Go back to the login page and try again.
        </p>
      </div>
    );
  }
  return null;
}
