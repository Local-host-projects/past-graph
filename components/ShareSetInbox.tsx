"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { useAuthState } from "@/components/AuthProvider";
import { type CollabV2Share } from "@/lib/collab-v2";

type OwnerShare = {
  share: CollabV2Share;
  targetTitle: string;
  summary: { respondents: number; answers: number; possible: number };
  anchors: { id: string; label: string; kind: "article" | "video"; questions: number }[];
};

function when(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "recently";
  }
}

export default function ShareSetInbox() {
  const { signedIn } = useAuthState();
  const [shares, setShares] = useState<OwnerShare[] | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (signedIn !== true) return;
    let dead = false;
    fetch("/api/collab/shares?mine=1")
      .then(async (response) => {
        const data = (await response.json()) as { shares?: OwnerShare[]; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Your shares could not be loaded.");
        return data;
      })
      .then((data) => {
        if (!dead) setShares(data.shares ?? []);
      })
      .catch((err: Error) => {
        if (!dead) setError(err.message);
      });
    return () => {
      dead = true;
    };
  }, [signedIn, reload]);

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(new URL(`/s/${token}`, window.location.origin).toString());
      setCopied(token);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      /* the link is still visible in the detail view */
    }
  }

  if (signedIn === null) {
    return <p className="share2-muted py-20 text-center">Checking your session…</p>;
  }

  if (signedIn === false) {
    return (
      <div className="share2-page">
        <header className="share2-head">
          <p className="share2-kicker">SHARES · OWNER INBOX</p>
          <h1 className="display">Every perspective comes back to the sender.</h1>
          <p className="share2-sub">
            Sign in with the account that created the share to see every respondent and every perspective.
            Recipients never need an account.
          </p>
        </header>
        <section className="share2-card card">
          <p className="share2-kicker">ONE STEP BEFORE THE INBOX</p>
          <h2 className="display text-[24px] mt-1">Sign in to see your shares.</h2>
          <div className="share2-actions mt-4">
            <Link href="/login?next=/shares" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</Link>
            <Link href="/signup" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create an account</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="share2-page">
      <header className="share2-head">
        <p className="share2-kicker">SHARES · OWNER INBOX</p>
        <h1 className="display">Every reading, every lecture, every perspective.</h1>
        <p className="share2-sub">
          These are the shares you created. Open one to read all the answers, or copy its link to send
          again. Article shares are built on their own page — open an article and choose Build a share.
          Video shares are built in the video share studio. Make any share private to keep it for yourself.
        </p>
        <div className="share2-actions mt-4">
          <Link href="/articles" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Open an article →</Link>
          <Link href="/shares/new" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Video share</Link>
          <button type="button" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]" onClick={() => setReload((n) => n + 1)}>
            Refresh
          </button>
        </div>
      </header>

      {error && <p className="share2-error" role="alert">{error}</p>}

      {shares === null ? (
        <p className="share2-muted mt-8">Loading your shares…</p>
      ) : shares.length === 0 ? (
        <section className="share2-empty-card card mt-8">
          <p className="share2-kicker">NO SHARES YET</p>
          <h2 className="display text-[24px] mt-1">Start with one article or one lecture.</h2>
          <p className="share2-muted mt-2 max-w-[58ch]">
            Open an article, choose Build a share, highlight a passage or tag a section, attach free questions from
            its topic, and save one link — shareable or private. For a lecture, open the video share studio, pick
            timestamps, attach questions, and save the link. Every perspective gathers here.
          </p>
          <div className="share2-actions mt-4">
            <Link href="/articles" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Open an article</Link>
            <Link href="/shares/new" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Build a video share</Link>
            <Link href="/videos" className="text-[13px] muted underline">Browse videos</Link>
          </div>
        </section>
      ) : (
        <div className="share2-inbox">
          {shares.map((item) => {
            const { share, summary } = item;
            const pct = summary.possible ? Math.round((summary.answers / summary.possible) * 100) : 0;
            return (
              <article className="share2-inbox-card" key={share.token}>
                <header className="share2-inbox-head">
                  <div className="min-w-0">
                    <p className="share2-kicker">
                      {share.target.kind === "article" ? "READING SHARE" : "LECTURE SHARE"} · {when(share.createdAt)}
                    </p>
                    <h2 className="display">{item.targetTitle}</h2>
                    <p className="share2-inbox-meta">
                      {share.anchors.length} anchors · {summary.possible} questions ·{" "}
                      {summary.respondents} respondent{summary.respondents === 1 ? "" : "s"} ·{" "}
                      {summary.answers} perspective{summary.answers === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="share2-head-badges">
                    {share.visibility === "private" && <span className="share2-status is-private">private</span>}
                    <span className={`share2-status ${share.status === "closed" ? "is-closed" : ""}`}>
                      {share.status === "closed" ? "closed" : "open"}
                    </span>
                  </span>
                </header>

                {share.note && <p className="share2-inbox-note">&ldquo;{share.note}&rdquo;</p>}
                {share.recipient && <p className="share2-muted">For {share.recipient}</p>}

                <div className="share2-inbox-anchors">
                  {item.anchors.map((anchor, index) => (
                    <div className="share2-inbox-anchor" key={anchor.id}>
                      <span className="share2-anchor-n">{String(index + 1).padStart(2, "0")}</span>
                      <span className="share2-anchor-label">{anchor.label}</span>
                      <span className="share2-anchor-count">{anchor.questions} q</span>
                    </div>
                  ))}
                </div>

                <div className="share2-inbox-progress" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, pct)}%` }} />
                </div>

                <footer className="share2-inbox-foot">
                  <a href={`/shares/${share.token}`} className="btn btn-primary !py-2 !px-4 !text-[13px]">
                    Open the share sheet →
                  </a>
                  <button type="button" className="watch-tool" onClick={() => void copy(share.token)}>
                    {copied === share.token
                      ? "Copied ✓"
                      : share.visibility === "private"
                        ? "Copy private link"
                        : "Copy recipient link"}
                  </button>
                  <a href={`/s/${share.token}`} target="_blank" rel="noreferrer" className="watch-tool">
                    {share.visibility === "private" ? "Open as owner ↗" : "Open as recipient ↗"}
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
