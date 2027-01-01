"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { fmtShareTime, type CollabV2ShareView } from "@/lib/collab-v2";
import MathText from "./MathText";

type Person = {
  key: string;
  name: string;
  answered: number;
  correct: number;
  lastAt: string;
};

function when(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "recently";
  }
}

function pickText(question: { options: { label: string; text: string }[] }, label: string) {
  return question.options.find((option) => option.label === label)?.text ?? "";
}

export default function ShareSetOwner({ token }: { token: string }) {
  const [view, setView] = useState<CollabV2ShareView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let dead = false;
    fetch(`/api/collab/shares/${encodeURIComponent(token)}`)
      .then(async (response) => {
        const data = (await response.json()) as CollabV2ShareView & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "This answer sheet could not be loaded.");
        return data;
      })
      .then((data) => {
        if (!dead) setView(data);
      })
      .catch((err: Error) => {
        if (!dead) setError(err.message);
      })
      .finally(() => {
        if (!dead) setLoading(false);
      });
    return () => {
      dead = true;
    };
  }, [token]);

  const people = useMemo(() => {
    if (!view) return [];
    const map = new Map<string, Person>();
    for (const anchor of view.anchors) {
      for (const question of anchor.questions) {
        for (const response of question.responses ?? []) {
          const current = map.get(response.respondentKey) ?? {
            key: response.respondentKey,
            name: response.name,
            answered: 0,
            correct: 0,
            lastAt: response.createdAt,
          };
          current.answered += 1;
          if (response.correct) current.correct += 1;
          if (response.createdAt > current.lastAt) current.lastAt = response.createdAt;
          current.name = response.name;
          map.set(response.respondentKey, current);
        }
      }
    }
    return [...map.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }, [view]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(`/s/${token}`, window.location.origin).toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the recipient link can still be opened below */
    }
  }

  async function setStatus(status: "open" | "closed") {
    if (!view) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/collab/shares/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json()) as { status?: "open" | "closed"; error?: string };
      if (!response.ok) throw new Error(data.error ?? "The study set could not be updated.");
      setView((current) =>
        current ? { ...current, share: { ...current.share, status: data.status ?? status } } : current
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "The study set could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="share2-page"><p className="share2-muted py-20 text-center">Opening the answer sheet…</p></div>;
  }

  if (error && !view) {
    return (
      <div className="share2-page">
        <header className="share2-head">
          <p className="share2-kicker">STUDY SET · ANSWER SHEET</p>
          <h1 className="display">This answer sheet is not open.</h1>
          <p className="share2-sub">{error}</p>
          <div className="share2-actions mt-5">
            <Link href="/shares" className="btn btn-secondary !py-2.5 !px-4 !text-[14px]">Back to your study sets</Link>
            <Link href="/login?next=/shares" className="text-[13px] muted underline">Sign in with the owner account</Link>
          </div>
        </header>
      </div>
    );
  }

  if (!view) return null;

  const { share, summary } = view;
  const noAnswers = summary.answers === 0;

  return (
    <div className="share2-page">
      <header className="share2-head">
        <p className="share2-kicker">STUDY SET · ANSWER SHEET</p>
        <div className="share2-owner-title">
          <div className="min-w-0">
            <h1 className="display">{share.target.title}</h1>
            <p className="share2-view-meta">
              {share.target.kind === "video" || share.target.kind === "youtube"
                ? share.target.channel
                : share.target.subject ?? "Article"}
              {" · "}
              {share.anchors.length} anchors · {summary.possible} questions
              {" · "}
              created {when(share.createdAt)}
            </p>
            <p className="share2-view-from">
              From <strong>{share.fromName}</strong>
              {share.recipient ? <> · for {share.recipient}</> : null}
            </p>
          </div>
          <span className={`share2-status ${share.status === "closed" ? "is-closed" : ""}`}>
            {share.status === "closed" ? "closed" : "open"}
          </span>
        </div>
        {share.note && <blockquote className="share2-note">“{share.note}”</blockquote>}
      </header>

      <div className="share2-owner-actions">
        <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={() => void copy()}>
          {copied ? "Copied ✓" : "Copy recipient link"}
        </button>
        <a href={`/s/${share.token}`} target="_blank" rel="noreferrer" className="watch-tool">
          Open as recipient ↗
        </a>
        <button
          type="button"
          className="watch-tool"
          disabled={busy}
          onClick={() => void setStatus(share.status === "closed" ? "open" : "closed")}
        >
          {busy ? "Updating…" : share.status === "closed" ? "Reopen answers" : "Close answers"}
        </button>
        <Link href="/shares" className="watch-tool">All study sets</Link>
      </div>

      {error && <p className="share2-error" role="alert">{error}</p>}

      <section className="share2-summary" aria-label="Response summary">
        <div className="share2-stat">
          <span className="share2-stat-n">{summary.respondents}</span>
          <span className="share2-stat-label">respondent{summary.respondents === 1 ? "" : "s"}</span>
        </div>
        <div className="share2-stat">
          <span className="share2-stat-n">{summary.answers}</span>
          <span className="share2-stat-label">answer{summary.answers === 1 ? "" : "s"} on record</span>
        </div>
        <div className="share2-stat">
          <span className="share2-stat-n">{summary.correct}</span>
          <span className="share2-stat-label">correct of {summary.answers}</span>
        </div>
        <div className="share2-stat">
          <span className="share2-stat-n">
            {summary.answers ? Math.round((summary.correct / summary.answers) * 100) : 0}%
          </span>
          <span className="share2-stat-label">accuracy so far</span>
        </div>
      </section>

      {noAnswers ? (
        <section className="share2-empty-card card">
          <p className="share2-kicker">THE LINK IS OPEN</p>
          <h2 className="display text-[24px] mt-1">No answers yet.</h2>
          <p className="share2-muted mt-2 max-w-[58ch]">
            The questions are attached to {share.anchors.length} passage{share.anchors.length === 1 ? "" : "s"} or
            moment{share.anchors.length === 1 ? "" : "s"}. When someone answers, their picks and revisions appear
            here.
          </p>
        </section>
      ) : (
        <section className="share2-people-block" aria-label="Respondents">
          <div className="share2-section-head">
            <div>
              <p className="share2-kicker">WHO ANSWERED</p>
              <h2 className="display text-[23px]">One row per learner.</h2>
            </div>
            <p className="share2-muted">{summary.possible} questions in this set</p>
          </div>
          <div className="share2-people">
            {people.map((person) => (
              <div className="share2-person" key={person.key}>
                <span className="share2-person-name">{person.name}</span>
                <span className="share2-person-score">
                  {person.answered}/{summary.possible} answered · {person.correct} correct
                </span>
                <span className="share2-person-when">last {when(person.lastAt)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="share2-sheet" aria-label="Every anchor and answer">
        {view.anchors.map((anchor, anchorIndex) => {
          const total = anchor.questions.length;
          const answered = anchor.questions.reduce(
            (sum, question) => sum + (question.responses?.length ?? 0),
            0
          );
          return (
            <details className="share2-sheet-anchor" key={anchor.id} open={anchorIndex === 0}>
              <summary>
                <span className="share2-kicker">
                  {anchor.kind === "article" ? "PASSAGE" : "MOMENT"} {String(anchorIndex + 1).padStart(2, "0")}
                  {anchor.tStart != null
                    ? ` · ${fmtShareTime(anchor.tStart)}${anchor.tEnd != null ? `–${fmtShareTime(anchor.tEnd)}` : ""}`
                    : ""}
                </span>
                <span className="share2-sheet-label">{anchor.label}</span>
                <span className="share2-anchor-count">{answered} answer{answered === 1 ? "" : "s"} · {total} q</span>
              </summary>
              <div className="share2-sheet-body">
                {anchor.heading && anchor.kind === "article" && anchor.label !== anchor.heading && (
                  <p className="share2-active-context">{anchor.heading}</p>
                )}
                {anchor.questions.map((question, questionIndex) => (
                  <article className="share2-sheet-q" key={question.id}>
                    <p className="share2-qstem">
                      <span className="share2-qn">{String(questionIndex + 1).padStart(2, "0")}</span>
                      <MathText text={question.stem} />
                    </p>
                    <p className="share2-key">
                      Key <strong>{question.answer ?? "—"}</strong>
                      {pickText(question, question.answer ?? "") && (
                        <span> · {pickText(question, question.answer ?? "")}</span>
                      )}
                    </p>
                    {question.explanation && <p className="share2-key-note">{question.explanation}</p>}
                    {(question.responses ?? []).length === 0 ? (
                      <p className="share2-no-response">No answer yet.</p>
                    ) : (
                      <div className="share2-responses">
                        {(question.responses ?? []).map((response) => (
                          <div className="share2-response" key={`${response.respondentKey}-${response.revision}`}>
                            <span className="share2-response-name">{response.name}</span>
                            <span className="share2-response-pick">
                              <b>{response.picked}</b> {pickText(question, response.picked)}
                            </span>
                            <span className={`share2-response-verdict ${response.correct ? "is-right" : "is-wrong"}`}>
                              {response.correct ? "correct" : "wrong"}
                            </span>
                            {response.revision > 1 && <span className="share2-revision">rev {response.revision}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </details>
          );
        })}
      </section>

      <footer className="share2-owner-foot">
        <p className="share2-muted">
          Answers are stored against this link. Closing it stops new submissions but keeps every answer already
          on record.
        </p>
        <Link href="/articles" className="watch-tool">＋ Build an article study set</Link>
        <Link href="/shares/new" className="watch-tool">＋ Build a video study set</Link>
      </footer>
    </div>
  );
}
