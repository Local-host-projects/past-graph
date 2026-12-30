"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseArticleBlocks, type ArticleBlock } from "@/lib/connections";
import {
  fmtShareTime,
  type CollabV2AnchorView,
  type CollabV2QuestionView,
  type CollabV2ShareView,
} from "@/lib/collab-v2";
import MathText from "./MathText";

const NAME_KEY = "pg_collab_name";
const RESPONDENT_KEY = "pg_collab_respondent";

type Verdict = {
  picked: string;
  correct: boolean;
  answer: string;
  explanation: string;
  revision: number;
};

type SeekCommand = { seconds: number; nonce: number };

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

function optionText(question: CollabV2QuestionView, picked: string) {
  return question.options.find((option) => option.label === picked)?.text ?? "";
}

function blockText(block: ArticleBlock) {
  if (block.kind === "ul") return block.items.join(" ");
  return block.text;
}

function blockMatches(anchor: CollabV2AnchorView, block: ArticleBlock, index: number) {
  if (anchor.blockIndex === index) return true;
  if (anchor.kind !== "article") return false;
  if (anchor.heading && block.kind === "h2" && norm(block.text) === norm(anchor.heading)) return true;
  if (!anchor.quote) return false;
  const quote = norm(anchor.quote);
  if (!quote) return false;
  if (block.kind === "ul") {
    return block.items.some((item) => norm(item).includes(quote) || (quote.length > 60 && quote.includes(norm(item))));
  }
  return norm(block.text).includes(quote) || (quote.length > 60 && quote.includes(norm(block.text)));
}

function itemMatches(anchor: CollabV2AnchorView, item: string) {
  if (!anchor.quote) return false;
  const quote = norm(anchor.quote);
  const text = norm(item);
  return Boolean(text && quote && (text.includes(quote) || quote.includes(text)));
}

export default function ShareSetView({ token }: { token: string }) {
  const [view, setView] = useState<CollabV2ShareView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [respondentKey, setRespondentKey] = useState("");
  const [nameWarn, setNameWarn] = useState(false);
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [activeAnchorId, setActiveAnchorId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [seek, setSeek] = useState<SeekCommand | null>(null);
  const [copied, setCopied] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      setName(window.localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      /* private mode */
    }
    setRespondentKey(readRespondentKey());
  }, []);

  useEffect(() => {
    if (!respondentKey) return;
    let dead = false;
    setLoading(true);
    fetch(`/api/collab/shares/${encodeURIComponent(token)}?respondent=${encodeURIComponent(respondentKey)}`)
      .then(async (response) => {
        const data = (await response.json()) as CollabV2ShareView & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "This study set is not valid.");
        return data;
      })
      .then((data) => {
        if (dead) return;
        setView(data);
        setActiveAnchorId((current) => current ?? data.anchors[0]?.id ?? null);
        const seeded: Record<string, Verdict> = {};
        for (const anchor of data.anchors) {
          for (const question of anchor.questions) {
            if (!question.mine) continue;
            seeded[`${anchor.id}::${question.id}`] = {
              picked: question.mine.picked,
              correct: question.mine.correct,
              answer: question.mine.answer,
              explanation: question.mine.explanation,
              revision: question.mine.revision,
            };
          }
        }
        setVerdicts((previous) => ({ ...seeded, ...previous }));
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
  }, [token, respondentKey]);

  const share = view?.share;
  const articleBody = view?.article?.body ?? "";
  const blocks = useMemo(() => (articleBody ? parseArticleBlocks(articleBody) : []), [articleBody]);
  const totalQuestions = useMemo(
    () => (view ? view.anchors.reduce((total, anchor) => total + anchor.questions.length, 0) : 0),
    [view]
  );
  const answeredCount = useMemo(
    () => (view ? view.anchors.reduce((total, anchor) => total + anchor.questions.filter((q) => verdicts[`${anchor.id}::${q.id}`]).length, 0) : 0),
    [view, verdicts]
  );

  const anchorIndex = useCallback(
    (id: string | null) => {
      if (!view || !id) return -1;
      return view.anchors.findIndex((anchor) => anchor.id === id);
    },
    [view]
  );

  function answeredIn(anchor: CollabV2AnchorView) {
    return anchor.questions.filter((q) => verdicts[`${anchor.id}::${q.id}`]).length;
  }

  function openAnchor(anchor: CollabV2AnchorView, scrollToBlock = false) {
    setActiveAnchorId(anchor.id);
    setPanelOpen(true);
    if (share?.target.kind === "video" || share?.target.kind === "youtube") {
      if (anchor.tStart != null) setSeek({ seconds: anchor.tStart, nonce: Date.now() });
    }
    if (scrollToBlock && anchor.blockIndex != null) {
      window.setTimeout(() => {
        document.getElementById(`share2-block-${anchor.blockIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 30);
    } else if (window.innerWidth < 900) {
      window.setTimeout(() => sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    }
  }

  async function submit(anchor: CollabV2AnchorView, question: CollabV2QuestionView, picked: string) {
    if (!name.trim() || name.trim().length < 2) {
      setNameWarn(true);
      nameRef.current?.focus();
      return;
    }
    if (share?.status === "closed") {
      setError("This study set is closed. The owner is no longer collecting answers.");
      return;
    }
    const key = `${anchor.id}::${question.id}`;
    setNameWarn(false);
    setBusy(key);
    setError("");
    try {
      const response = await fetch(`/api/collab/shares/${encodeURIComponent(token)}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anchorId: anchor.id,
          questionId: question.id,
          picked,
          name: name.trim(),
          respondentKey,
        }),
      });
      const data = (await response.json()) as {
        correct?: boolean;
        answer?: string;
        explanation?: string;
        revision?: number;
        error?: string;
      };
      if (!response.ok || typeof data.correct !== "boolean") {
        setError(data.error ?? "The answer could not be saved.");
        return;
      }
      setVerdicts((previous) => ({
        ...previous,
        [key]: {
          picked,
          correct: data.correct === true,
          answer: data.answer ?? "",
          explanation: data.explanation ?? "",
          revision: data.revision ?? 1,
        },
      }));
      try {
        window.localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        /* private mode */
      }
    } catch {
      setError("The answer could not be saved. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(`/s/${token}`, window.location.origin).toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the address bar still works */
    }
  }

  if (loading) {
    return (
      <div className="share2-view">
        <p className="share2-muted py-20 text-center">Opening the study set…</p>
      </div>
    );
  }

  if (error && !view) {
    return (
      <div className="share2-view">
        <header className="share2-view-head">
          <p className="share2-kicker">PAST GRAPH · STUDY SET</p>
          <h1 className="display">This link is not open.</h1>
          <p className="share2-sub">{error || "The study set may have been removed, or the link is incomplete."}</p>
          <Link href="/" className="btn btn-secondary !py-2.5 !px-4 !text-[14px] mt-5">Past Graph home →</Link>
        </header>
      </div>
    );
  }

  if (!view || !share) return null;

  const active = view.anchors.find((anchor) => anchor.id === activeAnchorId) ?? view.anchors[0];
  const activeNumber = anchorIndex(active?.id ?? null);
  const closed = share.status === "closed";
  const isVideo = share.target.kind === "video" || share.target.kind === "youtube";
  const complete = totalQuestions > 0 && answeredCount === totalQuestions;
  const questionPage = share.target.kind === "article" ? `/articles/${share.target.id}` : null;

  const renderQuestions = (anchor: CollabV2AnchorView, startIndex = 0) => (
    <div className="share2-qlist">
      {anchor.questions.map((question, index) => {
        const key = `${anchor.id}::${question.id}`;
        const verdict = verdicts[key];
        return (
          <article className="share2-q" key={key} data-answered={verdict ? "1" : "0"}>
            <p className="share2-qstem">
              <span className="share2-qn">{String(startIndex + index + 1).padStart(2, "0")}</span>
              <MathText text={question.stem} />
            </p>
            <div className="share2-opts">
              {question.options.map((option) => {
                const picked = verdict?.picked === option.label;
                const right = Boolean(verdict && verdict.answer === option.label);
                return (
                  <button
                    key={option.label}
                    type="button"
                    className="share2-opt"
                    data-picked={picked ? "1" : "0"}
                    data-right={right ? "1" : "0"}
                    data-wrong={verdict && picked && !verdict.correct ? "1" : "0"}
                    disabled={closed || busy === key}
                    onClick={() => void submit(anchor, question, option.label)}
                  >
                    <span className="share2-opt-label">{option.label}</span>
                    <span className="min-w-0"><MathText text={option.text} /></span>
                  </button>
                );
              })}
            </div>
            {verdict && (
              <div className={`share2-verdict ${verdict.correct ? "is-right" : "is-wrong"}`}>
                <p className="share2-verdict-line">
                  <strong>{verdict.correct ? "Correct ✓" : "Not quite"}</strong>
                  {!verdict.correct && verdict.answer && (
                    <span> · the key is {verdict.answer}{optionText(question, verdict.answer) ? ` — ${optionText(question, verdict.answer)}` : ""}</span>
                  )}
                </p>
                {verdict.explanation && <p className="share2-verdict-note">{verdict.explanation}</p>}
                {!closed && (
                  <button
                    type="button"
                    className="share2-change"
                    onClick={() =>
                      setVerdicts((previous) => {
                        const next = { ...previous };
                        delete next[key];
                        return next;
                      })
                    }
                  >
                    Change answer
                  </button>
                )}
              </div>
            )}
            {busy === key && <p className="share2-saving">Saving…</p>}
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="share2-view">
      <header className="share2-view-head">
        <p className="share2-kicker">
          {share.target.kind === "article" ? "A READING SHARED WITH YOU" : "A LECTURE SHARED WITH YOU"}
        </p>
        <div className="share2-view-title-row">
          <div className="min-w-0">
            <h1 className="display">{share.target.title}</h1>
            <p className="share2-view-meta">
              {share.target.kind === "video" || share.target.kind === "youtube" ? share.target.channel : share.target.subject ?? "Article"}
              {" · "}
              {share.anchors.length} {share.anchors.length === 1 ? "anchor" : "anchors"}
              {" · "}
              {totalQuestions} {totalQuestions === 1 ? "question" : "questions"}
            </p>
            <p className="share2-view-from">
              From <strong>{share.fromName}</strong>
              {share.recipient ? <> · for {share.recipient}</> : null}
            </p>
          </div>
          <div className="share2-head-actions">
            <button type="button" className="watch-tool" onClick={() => void copyLink()}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
            {questionPage && (
              <a href={questionPage} className="watch-tool">Open the full piece ↗</a>
            )}
          </div>
        </div>
        {share.note && <blockquote className="share2-note">“{share.note}”</blockquote>}
        {view.isOwner && (
          <p className="share2-owner-note">
            You are viewing your own study set as a recipient. The answer sheet lives in{" "}
            <a href={`/shares/${share.token}`}>the owner inbox →</a>
          </p>
        )}
      </header>

      {view.gated ? (
        <section className="share2-gate card">
          <p className="share2-kicker">PREMIUM ARCHIVE · ★</p>
          <h2 className="display text-[24px] mt-1.5">This study set sits on the premium shelf.</h2>
          <p className="share2-muted mt-2 max-w-[58ch]">
            The passages and questions are attached, but the source opens with Premium. ₦1,500 covers a
            three-month term, or ask the sender for a free-shelf source.
          </p>
          <div className="share2-actions">
            <Link href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
            <Link href="/" className="text-[13px] muted underline">Keep browsing the free shelf</Link>
          </div>
        </section>
      ) : (
        <div className={`share2-layout ${isVideo ? "is-video" : "is-reading"}`}>
          <section className="share2-main" aria-label={isVideo ? "The shared video" : "The shared article"}>
            {isVideo ? (
              <VideoStage
                youtubeId={share.target.kind === "video" || share.target.kind === "youtube" ? share.target.youtubeId : ""}
                title={share.target.title}
                anchors={view.anchors}
                seek={seek}
                onReach={(anchorId) => {
                  setActiveAnchorId(anchorId);
                  setPanelOpen(true);
                }}
              />
            ) : (
              <article className="share2-reading">
                {blocks.length === 0 ? (
                  <p className="share2-empty">The article body could not be loaded. The questions are still open in the margin.</p>
                ) : (
                  blocks.map((block, index) => {
                    const hits = view.anchors.filter((anchor) => blockMatches(anchor, block, index));
                    const tools = hits.length > 0 && (
                      <span className="share2-hit-tools">
                        {hits.map((anchor) => (
                          <button
                            key={anchor.id}
                            type="button"
                            className="share2-hit"
                            data-active={active?.id === anchor.id ? "1" : "0"}
                            onClick={() => openAnchor(anchor)}
                            aria-label={`Open the questions on “${anchor.label}”`}
                          >
                            {anchorIndex(anchor.id) + 1}
                          </button>
                        ))}
                      </span>
                    );
                    if (block.kind === "h2") {
                      return (
                        <h2
                          key={index}
                          id={`share2-block-${index}`}
                          className={`share2-block share2-h2 ${hits.length ? "is-hit" : ""}`}
                        >
                          <MathText text={block.text} />
                          {tools}
                        </h2>
                      );
                    }
                    if (block.kind === "ul") {
                      return (
                        <ul key={index} id={`share2-block-${index}`} className={`share2-block share2-ul ${hits.length ? "is-hit" : ""}`}>
                          {block.items.map((item, itemIndex) => (
                            <li
                              key={itemIndex}
                              className={view.anchors.some((anchor) => itemMatches(anchor, item)) ? "is-hit" : ""}
                            >
                              <MathText text={item} />
                            </li>
                          ))}
                          {tools}
                        </ul>
                      );
                    }
                    return (
                      <p key={index} id={`share2-block-${index}`} className={`share2-block share2-p ${hits.length ? "is-hit" : ""}`}>
                        <MathText text={block.text} />
                        {tools}
                      </p>
                    );
                  })
                )}
                <footer className="share2-reading-foot">
                  <p className="share2-muted">The highlighted passages carry the questions. Use the margin to answer.</p>
                  {questionPage && <a href={questionPage} className="watch-tool">Open the full piece →</a>}
                </footer>
              </article>
            )}
          </section>

          <aside
            ref={sidebarRef}
            className={`share2-side ${panelOpen ? "is-open" : ""}`}
            aria-label="Attached questions"
          >
            <div className="share2-side-grip" aria-hidden="true" />
            <header className="share2-side-head">
              <div>
                <p className="share2-kicker">THE QUESTIONS</p>
                <p className="share2-side-count">
                  {answeredCount}/{totalQuestions} answered
                </p>
              </div>
              <button
                type="button"
                className="share2-side-close"
                onClick={() => setPanelOpen(false)}
                aria-label="Close the question panel"
              >
                ✕
              </button>
            </header>

            <div className="share2-progress" aria-hidden="true">
              <span style={{ width: `${totalQuestions ? (answeredCount / totalQuestions) * 100 : 0}%` }} />
            </div>

            <label className="share2-name" htmlFor="share2-name">
              <span>YOUR NAME <b>*</b></span>
              <input
                ref={nameRef}
                id="share2-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="So the sender knows who answered"
                maxLength={40}
                className={nameWarn ? "is-warn" : ""}
                aria-invalid={nameWarn}
              />
              <small>No account needed. Answers go back to {share.fromName}.</small>
            </label>

            {closed && (
              <p className="share2-closed" role="status">
                This study set is closed. You can read the passages and questions, but answers are no longer collected.
              </p>
            )}

            <div className="share2-anchor-tabs" role="tablist" aria-label="Passages and moments">
              {view.anchors.map((anchor, index) => {
                const done = answeredIn(anchor);
                return (
                  <button
                    key={anchor.id}
                    type="button"
                    role="tab"
                    aria-selected={active?.id === anchor.id}
                    className="share2-anchor-tab"
                    data-done={done === anchor.questions.length ? "1" : "0"}
                    onClick={() => openAnchor(anchor, share.target.kind === "article")}
                  >
                    <span className="share2-anchor-n">{String(index + 1).padStart(2, "0")}</span>
                    <span className="share2-anchor-label">{anchor.label}</span>
                    <span className="share2-anchor-count">{done}/{anchor.questions.length}</span>
                  </button>
                );
              })}
            </div>

            {active && (
              <section className="share2-active-anchor" aria-label={`Questions on anchor ${activeNumber + 1}`}>
                <header className="share2-active-head">
                  <p className="share2-kicker">
                    {active.kind === "article" ? "PASSAGE" : "MOMENT"} {String(activeNumber + 1).padStart(2, "0")}
                    {active.tStart != null ? ` · ${fmtShareTime(active.tStart)}${active.tEnd != null ? `–${fmtShareTime(active.tEnd)}` : ""}` : ""}
                  </p>
                  <h2>{active.label}</h2>
                  {active.heading && active.kind === "article" && active.label !== active.heading && (
                    <p className="share2-active-context">{active.heading}</p>
                  )}
                </header>
                {renderQuestions(active)}
                {answeredIn(active) === active.questions.length && active.questions.length > 0 && (
                  <p className="share2-anchor-done">Every question on this anchor is answered.</p>
                )}
              </section>
            )}

            {error && <p className="share2-error" role="alert">{error}</p>}

            {complete && (
              <div className="share2-done">
                <p className="share2-done-title">All {totalQuestions} answered</p>
                <p className="share2-muted">
                  {share.fromName} sees every answer grouped by passage or moment. You can close this page now.
                </p>
              </div>
            )}
          </aside>

          {!panelOpen && (
            <button type="button" className="share2-fab" onClick={() => setPanelOpen(true)}>
              Questions · {answeredCount}/{totalQuestions}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function VideoStage({
  youtubeId,
  title,
  anchors,
  seek,
  onReach,
}: {
  youtubeId: string;
  title: string;
  anchors: CollabV2AnchorView[];
  seek: SeekCommand | null;
  onReach: (anchorId: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const timer = useRef<number | null>(null);
  const reached = useRef<Set<string>>(new Set());
  const onReachRef = useRef(onReach);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [duration, setDuration] = useState(0);
  const [fallbackStart, setFallbackStart] = useState<number | null>(null);

  useEffect(() => {
    onReachRef.current = onReach;
  }, [onReach]);

  useEffect(() => {
    let dead = false;
    setReady(false);
    setFailed(false);
    const failTimer = window.setTimeout(() => {
      if (!dead && !player.current) setFailed(true);
    }, 5000);

    loadYouTubeApi().then((YT) => {
      if (dead || !host.current) return;
      if (!YT?.Player) {
        setFailed(true);
        return;
      }
      window.clearTimeout(failTimer);
      // The YouTube API replaces its mount node with an iframe. Keep the host
      // free of React-rendered children so React never tries to remove a node
      // the API has already moved.
      host.current.replaceChildren();
      const target = document.createElement("div");
      host.current.appendChild(target);
      player.current = new YT.Player(target, {
        videoId: youtubeId,
        playerVars: { autoplay: 0, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            if (dead) return;
            setReady(true);
            setDuration(player.current.getDuration?.() ?? 0);
            timer.current = window.setInterval(() => {
              const instance = player.current;
              if (!instance?.getCurrentTime) return;
              try {
                const time = instance.getCurrentTime() ?? 0;
                setNow(time);
                setDuration(instance.getDuration?.() ?? 0);
                if (instance.getPlayerState?.() !== 1) return;
                for (const anchor of anchors) {
                  if (anchor.tStart == null || reached.current.has(anchor.id)) continue;
                  const atMoment = time >= anchor.tStart && time < anchor.tStart + 1.4;
                  const inRange =
                    anchor.tEnd != null &&
                    time >= anchor.tStart &&
                    time <= Math.min(anchor.tEnd, anchor.tStart + 3600);
                  if (atMoment || inRange) {
                    reached.current.add(anchor.id);
                    instance.pauseVideo?.();
                    onReachRef.current(anchor.id);
                    break;
                  }
                }
              } catch {
                /* the player is between states */
              }
            }, 320);
          },
          onError: () => setFailed(true),
        },
      });
    });

    return () => {
      dead = true;
      window.clearTimeout(failTimer);
      if (timer.current) window.clearInterval(timer.current);
      try {
        player.current?.destroy?.();
      } catch {
        /* already gone */
      }
      player.current = null;
    };
  }, [youtubeId, anchors]);

  useEffect(() => {
    if (!seek || !player.current?.seekTo) return;
    try {
      player.current.seekTo(seek.seconds, true);
    } catch {
      /* not ready */
    }
  }, [seek]);

  function openMoment(anchor: CollabV2AnchorView) {
    if (anchor.tStart == null) return;
    reached.current.add(anchor.id);
    onReach(anchor.id);
    setFallbackStart(anchor.tStart);
    try {
      player.current?.seekTo?.(anchor.tStart, true);
    } catch {
      /* fallback iframe follows */
    }
  }

  return (
    <div className="share2-video">
      <div className="share2-player">
        {failed ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0${fallbackStart != null ? `&start=${Math.max(0, Math.round(fallbackStart))}` : ""}`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <>
            <div ref={host} className="share2-player-host" />
            {!ready && <p className="share2-player-loading">Loading the player…</p>}
          </>
        )}
      </div>
      <p className="share2-player-caption">
        {failed
          ? "The player API did not load. Use a moment below; the embed opens at that time and the questions open beside it."
          : "Playback pauses when it reaches a moment. You can also jump with a moment below."}
      </p>
      <div className="share2-moment-bar" aria-label="Video moments">
        <div className="share2-moment-track" aria-hidden="true">
          {duration > 0 &&
            anchors.map((anchor) =>
              anchor.tStart == null ? null : (
                <span
                  key={anchor.id}
                  style={{
                    left: `${Math.min(99.5, Math.max(0, (anchor.tStart / duration) * 100))}%`,
                    width:
                      anchor.tEnd != null && anchor.tEnd > anchor.tStart
                        ? `${Math.min(99, ((anchor.tEnd - anchor.tStart) / duration) * 100)}%`
                        : undefined,
                  }}
                />
              )
            )}
        </div>
        <div className="share2-moment-chips">
          {anchors.map((anchor, index) => (
            <button
              key={anchor.id}
              type="button"
              className="share2-moment-chip"
              onClick={() => openMoment(anchor)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {anchor.tStart != null ? fmtShareTime(anchor.tStart) : "Moment"}
            </button>
          ))}
        </div>
        <p className="share2-player-clock">
          {fmtShareTime(now)}{duration > 0 ? ` / ${fmtShareTime(duration)}` : ""}
        </p>
      </div>
    </div>
  );
}

function loadYouTubeApi(): Promise<any> {
  return new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
      script.onerror = () => resolve(null);
    }
    let tries = 0;
    const poll = window.setInterval(() => {
      tries += 1;
      if (window.YT?.Player) {
        window.clearInterval(poll);
        resolve(window.YT);
      } else if (tries > 40) {
        window.clearInterval(poll);
        resolve(null);
      }
    }, 150);
  });
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}
