"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import type { CollabShareView } from "@/lib/collab";
import { embedHref, fmtTime, parseArticleBlocks } from "@/lib/connections";
import MathText from "./MathText";

const NAME_KEY = "pg_collab_name";
const RESPONDENT_KEY = "pg_collab_respondent";

type Verdict = { picked: string; correct: boolean; answer: string; explanation: string };

const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

function readRespondentKey() {
  try {
    const stored = window.localStorage.getItem(RESPONDENT_KEY);
    if (stored && /^[a-zA-Z0-9_-]{8,64}$/.test(stored)) return stored;
    const key = crypto.randomUUID().replace(/-/g, "");
    window.localStorage.setItem(RESPONDENT_KEY, key);
    return key;
  } catch {
    return crypto.randomUUID().replace(/-/g, "");
  }
}

export default function CollabAsk({ token }: { token: string }) {
  const [view, setView] = useState<CollabShareView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [respondentKey, setRespondentKey] = useState("");
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [nameWarn, setNameWarn] = useState(false);

  useEffect(() => {
    try {
      setName(window.localStorage.getItem(NAME_KEY) ?? "");
    } catch { /* private mode */ }
    setRespondentKey(readRespondentKey());
  }, []);

  useEffect(() => {
    let dead = false;
    fetch(`/api/collab?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const data = (await r.json()) as CollabShareView & { error?: string };
        if (!r.ok) throw new Error(data.error ?? "This share link is not valid.");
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

  const answered = useMemo(
    () => Object.values(verdicts).filter((v) => v.picked).length,
    [verdicts]
  );

  if (loading) {
    return <div className="max-w-3xl mx-auto px-6 py-24 muted text-[14px]">Opening the shared moment…</div>;
  }

  if (error || !view) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>PAST GRAPH · SHARED QUESTIONS</p>
        <h1 className="display text-[28px] mt-2">This link is not open</h1>
        <p className="text-[14px] muted mt-2 leading-relaxed">{error || "The share may have been removed, or the link is incomplete."}</p>
        <Link href="/" className="btn btn-secondary !py-2.5 !px-4 !text-[14px] mt-5">Past Graph home →</Link>
      </div>
    );
  }

  const share = view.share;
  const target = share.target;
  const moment = target.kind === "video" && target.tStart != null
    ? target.sectionTitle
      ? `${fmtTime(target.tStart)} · ${target.sectionTitle}`
      : fmtTime(target.tStart)
    : target.kind === "youtube"
      ? "A YouTube link"
      : target.kind === "article" && target.heading
        ? target.heading
        : target.kind === "article" && target.quote
          ? "A highlighted passage"
          : "The full piece";

  async function submit(questionId: string, picked: string) {
    if (!name.trim() || name.trim().length < 2) {
      setNameWarn(true);
      document.getElementById("collab-name")?.focus();
      return;
    }
    setNameWarn(false);
    setBusy(questionId);
    setError("");
    try {
      const res = await fetch("/api/collab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "respond",
          token,
          questionId,
          picked,
          name: name.trim(),
          respondentKey,
        }),
      });
      const data = (await res.json()) as { correct?: boolean; answer?: string; explanation?: string; error?: string };
      if (!res.ok || typeof data.correct !== "boolean") {
        setError(data.error ?? "The answer could not be sent.");
        return;
      }
      setVerdicts((prev) => ({
        ...prev,
        [questionId]: {
          picked,
          correct: data.correct!,
          answer: data.answer ?? "",
          explanation: data.explanation ?? "",
        },
      }));
      try { window.localStorage.setItem(NAME_KEY, name.trim()); } catch { /* private mode */ }
    } catch {
      setError("The answer could not be sent. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  const fullHref =
    target.kind === "video"
      ? `/videos/${target.id}${target.tStart != null ? `?t=${Math.round(target.tStart)}` : ""}`
      : target.kind === "youtube"
        ? `https://www.youtube.com/watch?v=${target.youtubeId}`
        : `/articles/${target.id}?${new URLSearchParams({
            ...(target.heading ? { section: target.heading } : {}),
            ...(target.quote ? { quote: target.quote } : {}),
          }).toString()}`;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <header className="collab-ask-head">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          PAST GRAPH · A QUESTION SHARED WITH YOU
        </p>
        <h1 className="display text-[27px] sm:text-[36px] mt-1.5 leading-[1.06]">
          {target.title}
        </h1>
        <p className="text-[13px] muted mt-1.5">
          {target.kind === "video"
            ? target.channel
            : target.kind === "youtube"
              ? target.channel
              : target.subject ?? "Article"} · {moment}
        </p>
        <p className="text-[12.5px] mt-2">
          From <strong>{share.fromName}</strong>
          {share.recipient ? <> · for {share.recipient}</> : null}
        </p>
        {share.note && <blockquote className="collab-note">“{share.note}”</blockquote>}
      </header>

      {view.gated ? (
        <section className="collab-gate slip">
          <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PREMIUM ARCHIVE · ★</p>
          <h2 className="display text-[22px] mt-1.5">This moment sits on the premium shelf</h2>
          <p className="text-[14px] muted mt-2 leading-relaxed max-w-[56ch]">
            The shared questions are still attached to the moment, but the clip or article opens with Premium.
            ₦1,500 covers a three-month term, or ask the sender for a free-shelf moment.
          </p>
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            <Link href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
            <Link href="/" className="text-[13px] muted underline">Keep browsing the free shelf</Link>
          </div>
        </section>
      ) : (
        <div className="collab-ask-grid">
          <section className="collab-moment" aria-label="The shared moment">
            {target.kind === "video" || target.kind === "youtube" ? (
              <>
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black" style={{ border: "1.5px solid var(--line)" }}>
                  <iframe
                    className="w-full h-full"
                    src={embedHref(
                      target.youtubeId,
                      target.kind === "video" ? target.tStart : undefined,
                      target.kind === "video" ? target.tEnd : undefined
                    )}
                    title={target.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap mt-2">
                  <span className="chip chip-leaf !text-[11px] !py-1">
                    {target.kind === "youtube"
                      ? "External YouTube link"
                      : target.tStart != null
                        ? `Cued to ${fmtTime(target.tStart)}`
                        : "Whole video"}
                  </span>
                  {target.kind === "youtube" ? (
                    <a href={fullHref} target="_blank" rel="noreferrer" className="text-[12.5px] muted underline">
                      Open on YouTube ↗
                    </a>
                  ) : (
                    <a href={fullHref} className="text-[12.5px] muted underline">Open in the video hall →</a>
                  )}
                </div>
              </>
            ) : (
              <div className="collab-article">
                {view.article?.heading && (
                  <h2 className="text-[19px] font-semibold tracking-tight">{view.article.heading}</h2>
                )}
                {view.article?.quote && (
                  <blockquote className="preview-quote my-3">
                    <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>THE HIGHLIGHT</p>
                    <p className="text-[15px] leading-relaxed mt-1"><MathText text={view.article.quote} /></p>
                  </blockquote>
                )}
                <div className="mt-2">
                  {parseArticleBlocks(view.article?.excerpt ?? "").map((b, i) =>
                    b.kind === "h2" ? (
                      <h3 key={i} className="text-[16px] font-semibold mt-4 mb-1"><MathText text={b.text} /></h3>
                    ) : b.kind === "ul" ? (
                      <ul key={i} className="ml-5 list-disc text-[15px] leading-relaxed">
                        {b.items.map((li, j) => (
                          <li key={j} className={`mt-1 ${view.article?.quote && norm(li).includes(norm(view.article.quote)) ? "quote-hit" : ""}`}>
                            <MathText text={li} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p key={i} className={`text-[15.5px] leading-[1.65] mt-2.5 ${view.article?.quote && norm(b.text).includes(norm(view.article.quote)) ? "quote-hit" : ""}`}>
                        <MathText text={b.text} />
                      </p>
                    )
                  )}
                </div>
                <a href={fullHref} className="text-[12.5px] muted underline mt-3 inline-block">Open the full article at this passage →</a>
              </div>
            )}
          </section>

          <section className="collab-answer-side" aria-label="Attached questions">
            <div className="collab-name-block">
              <label htmlFor="collab-name" className="mono text-[10px] tracking-[0.13em]">YOUR NAME <span style={{ color: "var(--zest-deep)" }}>*</span></label>
              <input
                id="collab-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="So the sender knows who answered"
                maxLength={40}
                className={nameWarn ? "is-warn" : ""}
                aria-invalid={nameWarn}
              />
              <p className="text-[11.5px] muted mt-1">
                {answered > 0
                  ? "Answers save as you go. You can change one before you leave."
                  : "No account needed. Answers go back to the person who shared this."}
              </p>
            </div>

            <div className="collab-answer-progress">
              <span className="mono text-[10px] tracking-[0.12em] muted">ATTACHED QUESTIONS</span>
              <span className="mono text-[10px]">{answered}/{view.questions.length} answered</span>
            </div>

            {view.questions.map((q, index) => {
              const verdict = verdicts[q.id];
              return (
                <article className="collab-ask-q" key={q.id} data-answered={verdict ? "1" : "0"}>
                  <p className="collab-ask-stem">
                    <span className="collab-result-n">{index + 1}</span>
                    <MathText text={q.stem} />
                  </p>
                  <div className="collab-ask-opts">
                    {q.options.map((o) => {
                      const isPicked = verdict?.picked === o.label;
                      const right = verdict && o.label === verdict.answer;
                      return (
                        <button
                          key={o.label}
                          type="button"
                          className="collab-ask-opt"
                          data-picked={isPicked ? "1" : "0"}
                          data-right={right ? "1" : "0"}
                          data-wrong={verdict && isPicked && !verdict.correct ? "1" : "0"}
                          disabled={busy === q.id}
                          onClick={() => submit(q.id, o.label).catch(() => {})}
                        >
                          <span className="collab-ask-label">{o.label}</span>
                          <span className="min-w-0"><MathText text={o.text} /></span>
                        </button>
                      );
                    })}
                  </div>
                  {verdict && (
                    <div className={`collab-ask-verdict ${verdict.correct ? "is-right" : "is-wrong"}`}>
                      <span className="v">{verdict.correct ? "Correct ✓" : "Not quite"}</span>
                      {!verdict.correct && <span className="w">You picked {verdict.picked}. The key is {verdict.answer}.</span>}
                      {verdict.explanation && <span className="w">{verdict.explanation}</span>}
                      <button
                        type="button"
                        className="collab-change"
                        onClick={() => {
                          setVerdicts((prev) => {
                            const next = { ...prev };
                            delete next[q.id];
                            return next;
                          });
                        }}
                      >
                        Change answer
                      </button>
                    </div>
                  )}
                  {busy === q.id && <p className="text-[11.5px] muted mt-1">Sending…</p>}
                </article>
              );
            })}

            {error && <p className="collab-error" role="alert">{error}</p>}

            {answered === view.questions.length && view.questions.length > 0 && (
              <div className="collab-done">
                <p className="collab-done-title">All {view.questions.length} answered</p>
                <p className="text-[12.5px] muted mt-1">
                  {share.fromName} will see your answers grouped by question and respondent. You can close this page now.
                </p>
                <a href={fullHref} className="watch-tool mt-3 inline-flex">Keep the moment open →</a>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
