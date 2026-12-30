"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useAuthState } from "@/components/AuthProvider";
import { youtubeIdFromUrl } from "@/lib/features";
import type { CollabQuestion } from "@/lib/collab";
import MathText from "./MathText";

const MAX_PICK = 3;

type Created = { url: string; recipient: string; title: string };

function short(text: string, max = 120) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export default function ExternalShareComposer() {
  const { signedIn, email } = useAuthState();
  const supabase = useMemo(() => createClient(), []);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [questions, setQuestions] = useState<CollabQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const youtubeId = useMemo(() => youtubeIdFromUrl(url), [url]);
  const pickedQuestions = useMemo(
    () => questions.filter((q) => picked.includes(q.id)),
    [questions, picked]
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return questions;
    return questions.filter(
      (q) =>
        q.stem.toLowerCase().includes(needle) ||
        q.topic_slug.replace(/-/g, " ").includes(needle) ||
        String(q.year).includes(needle)
    );
  }, [questions, query]);

  useEffect(() => {
    if (signedIn !== true) return;
    let dead = false;
    supabase
      .from("questions")
      .select("id,stem,options,year,qnum,topic_slug,is_free")
      .eq("is_free", true)
      .order("year", { ascending: false })
      .limit(140)
      .then(({ data, error: loadError }) => {
        if (dead) return;
        if (!loadError) setQuestions((data as CollabQuestion[]) ?? []);
        setLoadingQuestions(false);
      });
    return () => {
      dead = true;
    };
  }, [signedIn, supabase]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [youtubeId]);

  useEffect(() => {
    if (signedIn === false) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 250);
      return () => window.clearTimeout(timer);
    }
  }, [signedIn]);

  function toggle(id: string) {
    setError("");
    setPicked((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : current.length >= MAX_PICK
          ? current
          : [...current, id]
    );
  }

  async function create() {
    if (!youtubeId) {
      setError("Paste a valid YouTube link first — youtube.com/watch?v=…, youtu.be/… or a Shorts link.");
      inputRef.current?.focus();
      return;
    }
    if (!picked.length) {
      setError("Attach at least one question so the recipient has something to answer.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/collab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          target: {
            kind: "youtube",
            youtubeId,
            title: title.trim() || "A shared YouTube video",
            channel: "YouTube",
          },
          questionIds: picked,
          note: note.trim(),
          recipient: recipient.trim(),
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "The share could not be created.");
        return;
      }
      setCreated({
        url: data.url,
        recipient: recipient.trim(),
        title: title.trim() || "A shared YouTube video",
      });
    } catch {
      setError("The share could not be created. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the input remains selectable */
    }
  }

  async function shareNative() {
    if (!created) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Past Graph questions on ${created.title}`,
          text: note.trim() || "A Past Graph study link with questions attached.",
          url: created.url,
        });
      } else {
        await copy();
      }
    } catch {
      /* cancelled */
    }
  }

  if (created) {
    const wa = `https://wa.me/?text=${encodeURIComponent(
      `Past Graph questions on "${created.title}": ${created.url}`
    )}`;
    return (
      <div className="share-page">
        <header className="share-head">
          <p className="share-kicker">SEND A MOMENT · LINK READY</p>
          <h1 className="display text-[34px] sm:text-[46px]">The link is ready to send.</h1>
          <p className="share-sub">
            {created.recipient ? `${created.recipient} can` : "They can"} open it without an account, watch the
            video in the page and answer beside it. Their answers come back to you here, grouped by question.
          </p>
        </header>

        <section className="share-done card">
          <div className="share-done-video">
            <div className="share-preview-frame">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                title={created.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div>
              <p className="share-kicker">ATTACHED QUESTIONS</p>
              <p className="share-done-title">{created.title}</p>
              {pickedQuestions.map((q, index) => (
                <p className="share-done-q" key={q.id}>
                  <span>{index + 1}</span>
                  {short(q.stem, 110)}
                </p>
              ))}
            </div>
          </div>

          <div className="share-linkbox">
            <input readOnly value={created.url} aria-label="Shareable question link" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn btn-primary !py-2.5 !px-4 !text-[13.5px]" onClick={copy}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>

          <div className="share-share-row">
            <button type="button" className="watch-tool" onClick={() => void shareNative()}>
              <span aria-hidden>↗</span> Share
            </button>
            <a className="watch-tool" href={wa} target="_blank" rel="noreferrer">
              <span aria-hidden>✆</span> WhatsApp
            </a>
            <a className="watch-tool" href={created.url} target="_blank" rel="noreferrer">
              <span aria-hidden>◉</span> Open as recipient
            </a>
            <Link className="watch-tool" href="/account">
              <span aria-hidden>▤</span> Your shares
            </Link>
          </div>

          <p className="share-foot">
            The answer key never travels in this link. Questions open on the free shelf, and the recipient&apos;s
            answers are checked on the server.
          </p>
        </section>

        <button
          type="button"
          className="share-again"
          onClick={() => {
            setCreated(null);
            setUrl("");
            setTitle("");
            setPicked([]);
            setNote("");
            setRecipient("");
            setCopied(false);
          }}
        >
          Share another YouTube link →
        </button>
      </div>
    );
  }

  return (
    <div className="share-page">
      <header className="share-head">
        <p className="share-kicker">SEND A MOMENT · EXTERNAL YOUTUBE</p>
        <h1 className="display text-[34px] sm:text-[48px]">Send a video and ask what they understood.</h1>
        <p className="share-sub">
          Paste any public YouTube link, attach up to {MAX_PICK} free questions, and send one link.
          They answer without an account; their answers come back to you.
        </p>
        <div className="share-head-badges">
          <span>any public YouTube link</span>
          <span>no account to answer</span>
          <span>answers grouped by question</span>
        </div>
      </header>

      {signedIn === false ? (
        <section className="share-signin card">
          <p className="share-kicker">ONE STEP BEFORE SENDING</p>
          <h2 className="display text-[24px]">Sign in to keep the answers.</h2>
          <p className="share-sub">
            A share needs an owner so replies have somewhere to return. Reading and answering a shared link
            stays account-free.
          </p>
          <div className="share-signin-actions">
            <Link href="/login?next=/share" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">
              Sign in
            </Link>
            <Link href="/signup" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">
              Create an account
            </Link>
          </div>
          {email && <p className="share-foot">Signed in as {email}.</p>}
        </section>
      ) : (
        <div className="share-grid">
          <section className="share-source card" aria-label="The YouTube moment">
            <div className="share-card-head">
              <div>
                <p className="share-kicker">01 · THE MOMENT</p>
                <h2 className="display text-[23px]">Paste the link.</h2>
              </div>
              <span className={`share-valid ${youtubeId ? "is-ok" : ""}`}>
                {youtubeId ? "link recognised" : "public link"}
              </span>
            </div>

            <label className="share-field">
              <span>YOUTUBE URL</span>
              <input
                ref={inputRef}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
              />
            </label>

            <div className={`share-preview ${youtubeId ? "has-link" : ""}`}>
              {youtubeId && !previewFailed ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                    alt=""
                    onError={() => setPreviewFailed(true)}
                  />
                  <span className="share-preview-play" aria-hidden>▶</span>
                </>
              ) : (
                <div className="share-preview-empty">
                  <span aria-hidden>▷</span>
                  <p>
                    {youtubeId
                      ? "The thumbnail did not load. The embed still opens the video."
                      : "The thumbnail appears here once the link is recognised."}
                  </p>
                </div>
              )}
            </div>

            <label className="share-field">
              <span>WHAT SHOULD WE CALL IT? <em>(optional)</em></span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Osmosis in 8 minutes"
                maxLength={140}
              />
            </label>

            <label className="share-field">
              <span>WHO IS IT FOR? <em>(optional)</em></span>
              <input
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                placeholder="e.g. Mr Adeyemi, my study group"
                maxLength={120}
              />
            </label>

            <label className="share-field">
              <span>WHY THESE QUESTIONS? <em>(optional)</em></span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="A sentence of context for the person opening it."
                maxLength={500}
                rows={3}
              />
            </label>
          </section>

          <section className="share-questions card" aria-label="Attach questions">
            <div className="share-card-head">
              <div>
                <p className="share-kicker">02 · THE QUESTIONS</p>
                <h2 className="display text-[23px]">Attach what matters.</h2>
              </div>
              <span className={`share-valid ${picked.length ? "is-ok" : ""}`}>
                {picked.length}/{MAX_PICK} chosen
              </span>
            </div>

            <input
              className="share-question-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search all free questions by topic, year or wording."
              aria-label="Search free questions"
            />

            {loadingQuestions ? (
              <p className="share-empty">Loading free questions…</p>
            ) : questions.length === 0 ? (
              <p className="share-empty">
                No free questions could be loaded. The rest of the page still works; try again when the
                question bank is reachable.
              </p>
            ) : (
              <div className="share-question-list">
                {filtered.slice(0, 60).map((q) => {
                  const active = picked.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className="share-question"
                      data-picked={active ? "1" : "0"}
                      onClick={() => toggle(q.id)}
                      aria-pressed={active}
                    >
                      <span className="share-question-check" aria-hidden>{active ? "✓" : "+"}</span>
                      <span className="share-question-body">
                        <span className="share-question-stem"><MathText text={q.stem} /></span>
                        <span className="share-question-meta">
                          {q.topic_slug.replace(/-/g, " ")} · {q.year} · Q{q.qnum}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="share-empty">No free question matches that search.</p>
                )}
              </div>
            )}

            <div className="share-picked">
              <p className="share-kicker">ATTACHED · {pickedQuestions.length}</p>
              {pickedQuestions.length === 0 ? (
                <p className="share-empty">Choose up to {MAX_PICK}; they appear beside the video.</p>
              ) : (
                pickedQuestions.map((q, index) => (
                  <p className="share-picked-row" key={q.id}>
                    <span>{index + 1}</span>
                    {short(q.stem, 96)}
                  </p>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {signedIn === true && (
        <div className="share-submit">
          <div>
            <p className="share-kicker">03 · SEND IT</p>
            <p className="share-submit-note">
              One link. The video, the questions and the way back to you.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary !py-3 !px-6 !text-[14.5px]"
            disabled={busy || !youtubeId || !picked.length}
            onClick={() => void create()}
          >
            {busy ? "Creating the link…" : "Create the share link →"}
          </button>
        </div>
      )}

      {error && <p className="share-error" role="alert">{error}</p>}

      <section className="share-how">
        {[
          ["01", "Paste", "Any public YouTube link is recognised locally; nothing is uploaded."],
          ["02", "Attach", "Pick free questions the recipient can actually answer without Premium."],
          ["03", "Receive", "The same link returns their answers, grouped by question and name."],
        ].map(([n, label, body]) => (
          <div key={n}>
            <span className="share-how-n">{n}</span>
            <strong>{label}</strong>
            <p>{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
