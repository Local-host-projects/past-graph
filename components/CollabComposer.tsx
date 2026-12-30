"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { CollabQuestion, CollabTarget } from "@/lib/collab";
import { fmtTime } from "@/lib/connections";
import MathText from "./MathText";

export type ComposerSource = CollabTarget & { topicSlug?: string };

const MAX_PICK = 3;

function momentLabel(source: ComposerSource) {
  if (source.kind === "video") {
    if (source.tStart == null) return "Whole video";
    const range =
      source.tEnd != null && source.tEnd > source.tStart
        ? `${fmtTime(source.tStart)}–${fmtTime(source.tEnd)}`
        : `from ${fmtTime(source.tStart)}`;
    return source.sectionTitle ? `${range} · ${source.sectionTitle}` : range;
  }
  if (source.kind === "youtube") return "External YouTube video";
  if (source.quote) return "Highlighted passage";
  if (source.heading) return `Section · ${source.heading}`;
  return "Whole article";
}

function sourceLabel(source: ComposerSource) {
  if (source.kind === "video") return source.channel || "Video";
  if (source.kind === "youtube") return "YouTube";
  return source.subject ? `${source.subject} · article` : "Article";
}

function sourceTitle(source: ComposerSource) {
  return source.title;
}

export default function CollabComposer({
  source,
  onClose,
  onCreated,
}: {
  source: ComposerSource;
  onClose: () => void;
  onCreated?: (url: string) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [questions, setQuestions] = useState<CollabQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [recipient, setRecipient] = useState("");
  const [step, setStep] = useState<"compose" | "preview" | "done">("compose");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      if (!source.topicSlug) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("questions")
        .select("id,stem,options,year,qnum,topic_slug,is_free")
        .eq("topic_slug", source.topicSlug)
        .eq("is_free", true)
        .order("year", { ascending: false })
        .limit(40);
      if (!dead) {
        setQuestions((data as CollabQuestion[]) ?? []);
        setLoading(false);
      }
    })();
    return () => {
      dead = true;
    };
  }, [source.topicSlug, supabase]);

  /* focus, scroll lock, escape */
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => closeRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter((item) => item.stem.toLowerCase().includes(q));
  }, [questions, query]);

  const pickedQuestions = questions.filter((q) => picked.includes(q.id));

  function toggle(id: string) {
    setError("");
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_PICK ? prev : [...prev, id]
    );
  }

  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/collab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          target:
            source.kind === "video"
              ? { kind: "video", id: source.id, tStart: source.tStart }
              : source.kind === "youtube"
                ? { kind: "youtube", youtubeId: source.youtubeId, title: source.title }
                : {
                    kind: "article",
                    id: source.id,
                    heading: source.heading,
                    quote: source.quote,
                  },
          questionIds: picked,
          note,
          recipient,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "The share could not be created.");
        return;
      }
      setUrl(data.url);
      setStep("done");
      onCreated?.(data.url);
    } catch {
      setError("The share could not be created. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Copy failed — select the link and copy it manually.");
    }
  }

  async function shareNative() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Past Graph · ${sourceTitle(source)}`,
          text: note || "A question from Past Graph, attached to this moment.",
          url,
        });
      } else {
        await copy();
      }
    } catch {
      /* dismissed sharing sheet; the link is still on screen */
    }
  }

  return (
    <div className="preview-backdrop" onClick={onClose} role="presentation">
      <div
        ref={sheetRef}
        className="preview-sheet collab-sheet pop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="collab-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="preview-grip" aria-hidden="true" />
        <header className="preview-head">
          <div className="min-w-0">
            <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>
              COLLABORATION · ASK FROM THIS {source.kind === "video" ? "MOMENT" : "PASSAGE"}
            </p>
            <h2 id="collab-title" className="display text-[22px] sm:text-[26px] mt-1 leading-[1.08]">
              {step === "done" ? "Link ready" : step === "preview" ? "Preview the share" : "Attach a question"}
            </h2>
          </div>
          <button ref={closeRef} className="preview-close" onClick={onClose} aria-label="Close the share sheet">
            ✕
          </button>
        </header>

        <div className="preview-body">
          <div className="collab-source">
            <span className="collab-source-icon" aria-hidden="true">
              {source.kind === "video" ? "▶" : "¶"}
            </span>
            <div className="min-w-0">
              <span className="collab-source-title">{sourceTitle(source)}</span>
              <span className="collab-source-meta">
                {sourceLabel(source)} · {momentLabel(source)}
              </span>
              {source.kind === "article" && source.quote && (
                <blockquote className="collab-quote">“{source.quote}”</blockquote>
              )}
            </div>
          </div>

          {step === "compose" && (
            <>
              {loading ? (
                <p className="text-[13px] muted mt-4">Finding questions for this topic…</p>
              ) : questions.length === 0 ? (
                <p className="text-[13.5px] muted mt-4">
                  There are no free-shelf questions for this topic yet. Everything else on the page still works.
                </p>
              ) : (
                <>
                  <div className="collab-pick-head">
                    <span className="mono text-[10px] tracking-[0.13em] muted">ATTACH UP TO {MAX_PICK} QUESTIONS</span>
                    <span className="mono text-[10px] tracking-[0.08em]" style={{ color: picked.length ? "var(--zest-deep)" : "var(--muted)" }}>
                      {picked.length}/{MAX_PICK} chosen
                    </span>
                  </div>
                  <input
                    className="collab-search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search this topic’s questions…"
                    aria-label="Search questions in this topic"
                  />
                  <div className="collab-questions">
                    {filtered.map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        className="collab-question"
                        data-picked={picked.includes(q.id) ? "1" : "0"}
                        onClick={() => toggle(q.id)}
                      >
                        <span className="collab-check" aria-hidden="true">
                          {picked.includes(q.id) ? "✓" : ""}
                        </span>
                        <span className="min-w-0">
                          <span className="collab-q-stem"><MathText text={q.stem} /></span>
                          <span className="collab-q-meta">{q.year} · Q{q.qnum}</span>
                        </span>
                      </button>
                    ))}
                    {filtered.length === 0 && <p className="text-[12.5px] muted">No question matches that search.</p>}
                  </div>

                  <label className="collab-field">
                    <span>Why these questions? <em>(optional)</em></span>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="Read this section, then try these two."
                    />
                  </label>
                  <label className="collab-field">
                    <span>For a teacher or peer <em>(optional)</em></span>
                    <input
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      maxLength={120}
                      placeholder="e.g. Mr Adeyemi, study group"
                    />
                  </label>
                </>
              )}

              {error && (
                <p className="collab-error" role="alert">
                  {error}
                  {/sign in/i.test(error) && (
                    <> <Link href="/login" className="underline font-semibold">Sign in →</Link></>
                  )}
                </p>
              )}

              <div className="preview-foot collab-foot">
                <button className="btn btn-secondary !py-3 !px-5 text-[14.5px]" onClick={onClose}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary !py-3 !px-5 text-[14.5px]"
                  disabled={picked.length === 0 || !questions.length}
                  onClick={() => {
                    setError("");
                    setStep("preview");
                  }}
                >
                  Preview share →
                </button>
              </div>
            </>
          )}

          {step === "preview" && (
            <>
              <div className="collab-preview-card">
                <p className="mono text-[10px] tracking-[0.13em]" style={{ color: "var(--muted)" }}>WHAT THE RECIPIENT SEES</p>
                <p className="collab-preview-title">{sourceTitle(source)}</p>
                <p className="collab-preview-meta">{sourceLabel(source)} · {momentLabel(source)}</p>
                {source.kind === "article" && source.quote && (
                  <blockquote className="collab-quote">“{source.quote}”</blockquote>
                )}
                {note && <p className="collab-preview-note">“{note}”</p>}
                {recipient && <p className="collab-preview-meta">For: {recipient}</p>}
                <div className="collab-preview-q">
                  <span className="mono text-[10px] tracking-[0.12em] muted">ATTACHED · {pickedQuestions.length}</span>
                  {pickedQuestions.map((q, i) => (
                    <div key={q.id} className="collab-preview-qrow">
                      <span className="collab-preview-n">{i + 1}</span>
                      <span className="text-[13.5px] leading-snug"><MathText text={q.stem} /></span>
                    </div>
                  ))}
                </div>
                <p className="collab-preview-hint">
                  The link opens at {source.kind === "video" ? "this exact timestamp" : "this passage"} and keeps the questions beside it.
                </p>
              </div>

              {error && <p className="collab-error" role="alert">{error}</p>}

              <div className="preview-foot collab-foot">
                <button className="btn btn-secondary !py-3 !px-5 text-[14.5px]" onClick={() => setStep("compose")} disabled={busy}>
                  ← Edit
                </button>
                <button className="btn btn-primary !py-3 !px-5 text-[14.5px]" onClick={create} disabled={busy}>
                  {busy ? "Creating…" : "Create share link →"}
                </button>
              </div>
            </>
          )}

          {step === "done" && (
            <>
              <div className="collab-preview-card">
                <p className="mono text-[10px] tracking-[0.13em]" style={{ color: "var(--leaf-deep, var(--zest-deep))" }}>
                  SHARE READY · {pickedQuestions.length} QUESTION{pickedQuestions.length === 1 ? "" : "S"}
                </p>
                <p className="collab-preview-title">Send this link to {recipient || "a teacher or peer"}</p>
                <p className="collab-preview-hint">
                  They can answer without an account. Answers come back here, grouped by question and respondent.
                </p>
                <div className="collab-linkbox">
                  <input readOnly value={url} aria-label="Shareable question link" onFocus={(e) => e.currentTarget.select()} />
                  <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={copy}>
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <div className="collab-share-row">
                  <button type="button" className="watch-tool" onClick={shareNative}>
                    <span aria-hidden>↗</span> Share
                  </button>
                  <a className="watch-tool" href={`https://wa.me/?text=${encodeURIComponent(`Past Graph questions on “${sourceTitle(source)}”: ${url}`)}`} target="_blank" rel="noreferrer">
                    <span aria-hidden>✆</span> WhatsApp
                  </a>
                  <a className="watch-tool" href={url} target="_blank" rel="noreferrer">
                    <span aria-hidden>◉</span> Open as recipient
                  </a>
                </div>
              </div>
              {error && <p className="collab-error" role="alert">{error}</p>}
              <div className="preview-foot collab-foot">
                <button className="btn btn-secondary !py-3 !px-5 text-[14.5px]" onClick={onClose}>
                  Done
                </button>
                <button
                  className="btn btn-primary !py-3 !px-5 text-[14.5px]"
                  onClick={() => {
                    setStep("compose");
                    setPicked([]);
                    setNote("");
                    setRecipient("");
                    setUrl("");
                  }}
                >
                  Ask another question
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
