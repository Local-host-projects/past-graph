"use client";

import { useEffect, useState } from "react";
import type { CollabShareView } from "@/lib/collab";
import { fmtTime } from "@/lib/connections";
import { useAuthState } from "./AuthProvider";
import MathText from "./MathText";

function when(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "recently";
  }
}

function shareMoment(view: CollabShareView) {
  const t = view.share.target;
  if (t.kind === "video") {
    if (t.tStart == null) return "Whole video";
    return `${fmtTime(t.tStart)}${t.sectionTitle ? ` · ${t.sectionTitle}` : ""}`;
  }
  if (t.kind === "youtube") return `YouTube · ${t.title}`;
  if (t.quote) return `“${t.quote.length > 58 ? t.quote.slice(0, 57) + "…" : t.quote}”`;
  if (t.heading) return t.heading;
  return "Whole article";
}

export default function CollabResponses({
  kind,
  id,
  refreshKey = 0,
  compact = false,
}: {
  kind?: "video" | "article";
  id?: string;
  refreshKey?: number;
  compact?: boolean;
}) {
  const { signedIn } = useAuthState();
  const [views, setViews] = useState<CollabShareView[] | null>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    /* Signed-out readers should never hit an owner-only endpoint: wait until
       the session is known and skip the request when there is no account. */
    if (!signedIn) {
      setViews(null);
      return;
    }
    let dead = false;
    const url = kind && id ? `/api/collab?owner=1&target=${kind}:${encodeURIComponent(id)}` : "/api/collab?mine=1";
    fetch(url)
      .then((r) => (r.ok ? r.json() : { shares: [] }))
      .then((data: { shares?: CollabShareView[] }) => {
        if (!dead) setViews(data.shares ?? []);
      })
      .catch(() => {
        if (!dead) setViews([]);
      });
    return () => {
      dead = true;
    };
  }, [kind, id, refreshKey, signedIn]);

  if (!views || views.length === 0) return null;

  const answers = views.reduce((n, v) => n + v.summary.answers, 0);
  const people = new Set<string>();
  for (const view of views) {
    for (const q of view.questions) {
      for (const r of q.responses ?? []) people.add(r.respondentKey);
    }
  }

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(new URL(`/ask/${token}`, window.location.origin).toString());
      setCopied(token);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      /* selection still works */
    }
  }

  return (
    <section className={`collab-inbox ${compact ? "collab-inbox-compact" : ""}`} aria-label="Answers to your shared questions">
      <button type="button" className="collab-inbox-head" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="collab-inbox-knot" aria-hidden="true">⌇</span>
        <span className="min-w-0 flex-1">
          <span className="collab-inbox-title">
            Your shared questions{kind === "video" ? " on this video" : kind === "article" ? " on this article" : ""}
          </span>
          <span className="collab-inbox-sub">
            {views.length} share{views.length === 1 ? "" : "s"} · {people.size} respondent{people.size === 1 ? "" : "s"} · {answers} answer{answers === 1 ? "" : "s"}
          </span>
        </span>
        <span className="collab-inbox-toggle" aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>

      {open && (
        <div className="collab-inbox-body">
          {views.map((view) => (
            <article key={view.share.token} className="collab-share-block">
              <header className="collab-share-head">
                <div className="min-w-0">
                  <p className="collab-share-moment">{shareMoment(view)}</p>
                  <p className="collab-share-meta">
                    Shared {when(view.share.createdAt)}
                    {view.share.recipient ? ` · for ${view.share.recipient}` : ""}
                    {" · "}{view.summary.respondents} respondent{view.summary.respondents === 1 ? "" : "s"}
                  </p>
                </div>
                <button type="button" className="watch-tool" onClick={() => copy(view.share.token)}>
                  {copied === view.share.token ? "Copied ✓" : "Copy link"}
                </button>
              </header>
              {view.share.note && <p className="collab-share-note">“{view.share.note}”</p>}

              {view.questions.map((q, index) => (
                <div key={q.id} className="collab-result-q">
                  <p className="collab-result-stem">
                    <span className="collab-result-n">{index + 1}</span>
                    <MathText text={q.stem} />
                  </p>
                  {(q.responses ?? []).length === 0 ? (
                    <p className="collab-result-empty">No answer yet — the link is still open.</p>
                  ) : (
                    <div className="collab-result-rows">
                      {(q.responses ?? []).map((r) => {
                        const picked = q.options.find((o) => o.label === r.picked);
                        return (
                          <div key={`${r.respondentKey}-${r.picked}`} className="collab-result-row">
                            <span className="collab-result-name">{r.name}</span>
                            <span className="collab-result-pick">
                              <span className="collab-result-label">{r.picked}</span>
                              {picked ? <MathText text={picked.text} /> : r.picked}
                            </span>
                            <span className={`collab-verdict ${r.correct ? "is-right" : "is-wrong"}`}>
                              {r.correct ? "correct" : "wrong"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.answer && <p className="collab-result-key">Key: {q.answer}</p>}
                </div>
              ))}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
