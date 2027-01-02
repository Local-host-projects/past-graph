"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseArticleBlocks, type ArticleBlock } from "@/lib/connections";
import {
  fmtShareTime,
  type CollabV2AnchorView,
  type CollabV2AnswerView,
  type CollabV2QuestionView,
  type CollabV2ShareView,
} from "@/lib/collab-v2";
import MathText from "./MathText";

const NAME_KEY = "pg_collab_name";
const RESPONDENT_KEY = "pg_collab_respondent";

type Draft = {
  picked: string;
  text: string;
  basedOn?: CollabV2AnswerView["basedOn"];
};

type SeekCommand = { seconds: number; nonce: number };

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();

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

function pickText(question: CollabV2QuestionView, label: string) {
  if (!label) return "";
  return question.options.find((option) => option.label === label)?.text ?? "";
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

function draftFromMine(answer?: CollabV2AnswerView): Draft {
  return {
    picked: answer?.picked ?? "",
    text: answer?.text ?? "",
    basedOn: answer?.basedOn,
  };
}

export default function ShareSetView({ token }: { token: string }) {
  const [view, setView] = useState<CollabV2ShareView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [respondentKey, setRespondentKey] = useState("");
  const [nameWarn, setNameWarn] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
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
        if (!response.ok) throw new Error(data.error ?? "This share link is not valid.");
        return data;
      })
      .then((data) => {
        if (dead) return;
        setView(data);
        setActiveAnchorId((current) => current ?? data.anchors[0]?.id ?? null);
        const seeded: Record<string, Draft> = {};
        for (const anchor of data.anchors) {
          for (const question of anchor.questions) {
            if (question.mine) seeded[`${anchor.id}::${question.id}`] = draftFromMine(question.mine);
          }
        }
        setDrafts(seeded);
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
  const mineCount = useMemo(
    () =>
      view
        ? view.anchors.reduce(
            (total, anchor) => total + anchor.questions.filter((question) => question.mine).length,
            0
          )
        : 0,
    [view]
  );

  const anchorIndex = useCallback(
    (id: string | null) => {
      if (!view || !id) return -1;
      return view.anchors.findIndex((anchor) => anchor.id === id);
    },
    [view]
  );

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
    } else if (!scrollToBlock && window.innerWidth < 900) {
      window.setTimeout(() => sidebarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    }
  }

  function setDraft(key: string, patch: Partial<Draft>) {
    setDrafts((previous) => ({
      ...previous,
      [key]: { ...(previous[key] ?? draftFromMine(undefined)), ...patch },
    }));
  }

  function replaceMyAnswer(anchorId: string, questionId: string, answer: CollabV2AnswerView) {
    setView((previous) => {
      if (!previous) return previous;
      let respondents = 0;
      let answers = 0;
      const respondentKeys = new Set<string>();
      const anchors = previous.anchors.map((anchor) => ({
        ...anchor,
        questions: anchor.questions.map((question) => {
          if (anchor.id !== anchorId || question.id !== questionId) return question;
          const responses = [
            ...(question.responses ?? []).filter((response) => response.respondentKey !== answer.respondentKey),
            answer,
          ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return { ...question, responses, mine: answer };
        }),
      }));
      for (const anchor of anchors) {
        for (const question of anchor.questions) {
          for (const response of question.responses ?? []) {
            answers += 1;
            if (!respondentKeys.has(response.respondentKey)) {
              respondentKeys.add(response.respondentKey);
              respondents += 1;
            }
          }
        }
      }
      return { ...previous, anchors, summary: { ...previous.summary, respondents, answers } };
    });
  }

  async function save(anchor: CollabV2AnchorView, question: CollabV2QuestionView, draft: Draft) {
    if (!name.trim() || name.trim().length < 2) {
      setNameWarn(true);
      nameRef.current?.focus();
      return;
    }
    if (!draft.picked && !draft.text.trim()) {
      setError("Write your perspective or choose an answer option first.");
      return;
    }
    if (share?.status === "closed") {
      setError("This share is closed. The owner is no longer collecting answers.");
      return;
    }
    const key = `${anchor.id}::${question.id}`;
    setNameWarn(false);
    setError("");
    setBusy(key);
    try {
      const response = await fetch(`/api/collab/shares/${encodeURIComponent(token)}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anchorId: anchor.id,
          questionId: question.id,
          picked: draft.picked,
          text: draft.text.trim(),
          basedOn: draft.basedOn,
          name: name.trim(),
          respondentKey,
        }),
      });
      const data = (await response.json()) as {
        answer?: CollabV2AnswerView;
        error?: string;
      };
      if (!response.ok || !data.answer) {
        setError(data.error ?? "Your perspective could not be saved.");
        return;
      }
      replaceMyAnswer(anchor.id, question.id, data.answer);
      setDrafts((previous) => ({ ...previous, [key]: draftFromMine(data.answer) }));
      setSaved(key);
      window.setTimeout(() => setSaved((current) => (current === key ? null : current)), 2200);
      try {
        window.localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        /* private mode */
      }
    } catch {
      setError("Your perspective could not be saved. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  function useExisting(anchor: CollabV2AnchorView, question: CollabV2QuestionView, answer: CollabV2AnswerView) {
    const draft: Draft = {
      picked: answer.picked,
      text: answer.text,
      basedOn: {
        respondentKey: answer.respondentKey,
        name: answer.name,
        picked: answer.picked,
        text: answer.text,
      },
    };
    void save(anchor, question, draft);
  }

  function useAndEdit(anchor: CollabV2AnchorView, question: CollabV2QuestionView, answer: CollabV2AnswerView) {
    const key = `${anchor.id}::${question.id}`;
    setDraft(key, {
      picked: answer.picked,
      text: answer.text,
      basedOn: {
        respondentKey: answer.respondentKey,
        name: answer.name,
        picked: answer.picked,
        text: answer.text,
      },
    });
    window.setTimeout(() => document.getElementById(`share2-draft-${key}`)?.focus(), 30);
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
        <p className="share2-muted py-20 text-center">Opening the share…</p>
      </div>
    );
  }

  if (error && !view) {
    return (
      <div className="share2-view">
        <header className="share2-view-head">
          <p className="share2-kicker">PAST GRAPH · SHARE</p>
          <h1 className="display">This link is not open.</h1>
          <p className="share2-sub">{error || "The share may have been removed, or the link is incomplete."}</p>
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
  const questionPage = share.target.kind === "article" ? `/articles/${share.target.id}` : null;

  const renderQuestions = (anchor: CollabV2AnchorView, startIndex = 0) => (
    <div className="share2-qlist">
      {anchor.questions.map((question, index) => {
        const key = `${anchor.id}::${question.id}`;
        const draft = drafts[key] ?? draftFromMine(question.mine);
        const responses = question.responses ?? [];
        const mine = question.mine;
        const hasDraft = Boolean(draft.picked || draft.text.trim());
        return (
          <article className="share2-q" key={key} data-answered={mine ? "1" : "0"}>
            <p className="share2-qstem">
              <span className="share2-qn">{String(startIndex + index + 1).padStart(2, "0")}</span>
              <MathText text={question.stem} />
            </p>

            <div className="share2-opts" role="group" aria-label="Answer options">
              {question.options.map((option) => {
                const picked = draft.picked === option.label;
                return (
                  <button
                    key={option.label}
                    type="button"
                    className="share2-opt"
                    data-picked={picked ? "1" : "0"}
                    aria-pressed={picked}
                    disabled={closed || busy === key}
                    onClick={() => setDraft(key, { picked: picked ? "" : option.label })}
                  >
                    <span className="share2-opt-label">{option.label}</span>
                    <span className="min-w-0"><MathText text={option.text} /></span>
                  </button>
                );
              })}
            </div>

            <label className="share2-perspective">
              <span>YOUR PERSPECTIVE</span>
              <textarea
                id={`share2-draft-${key}`}
                value={draft.text}
                onChange={(event) => setDraft(key, { text: event.target.value })}
                placeholder="Explain how you see it. There is no grade here — just your reasoning."
                maxLength={1200}
                rows={3}
                disabled={closed || busy === key}
              />
            </label>
            {draft.basedOn && (
              <p className="share2-based-note">
                Building on <strong>{draft.basedOn.name}</strong>&apos;s answer
                <button
                  type="button"
                  className="share2-linkbtn"
                  onClick={() => setDraft(key, { basedOn: undefined })}
                >
                  clear
                </button>
              </p>
            )}
            <div className="share2-qactions">
              <button
                type="button"
                className="btn btn-primary !py-2 !px-4 !text-[13px]"
                disabled={closed || busy === key || !hasDraft}
                onClick={() => void save(anchor, question, draft)}
              >
                {busy === key
                  ? "Saving…"
                  : mine
                    ? "Update my perspective"
                    : "Share my perspective"}
              </button>
              {mine && (
                <button
                  type="button"
                  className="share2-linkbtn"
                  disabled={closed || busy === key}
                  onClick={() => setDraft(key, draftFromMine(mine))}
                >
                  Reset to saved
                </button>
              )}
              {saved === key && <span className="share2-saved-note" role="status">Saved · visible to everyone</span>}
            </div>

            <section className="share2-answers" aria-label="Everyone's answers">
              <header className="share2-answers-head">
                <span className="share2-kicker">EVERYONE&apos;S ANSWERS</span>
                <span className="share2-answers-count">
                  {responses.length} {responses.length === 1 ? "answer" : "answers"}
                </span>
              </header>
              {responses.length === 0 ? (
                <p className="share2-no-response">No one has answered this yet. Be the first perspective.</p>
              ) : (
                <div className="share2-responses">
                  {responses.map((response) => {
                    const isMine = response.respondentKey === respondentKey;
                    return (
                      <article
                        className="share2-response-card"
                        key={`${response.respondentKey}-${response.revision}`}
                        data-mine={isMine ? "1" : "0"}
                      >
                        <header className="share2-response-top">
                          <span className="share2-response-name">
                            {response.name}
                            {isMine && <em> · you</em>}
                          </span>
                          <span className="share2-response-when">{when(response.createdAt)}</span>
                        </header>
                        {response.picked && (
                          <p className="share2-response-pick">
                            <b>{response.picked}</b>{" "}
                            {pickText(question, response.picked) || "Option"}
                          </p>
                        )}
                        {response.text && <p className="share2-response-text">{response.text}</p>}
                        {response.basedOn && (
                          <p className="share2-response-based">Used {response.basedOn.name}&apos;s answer</p>
                        )}
                        <footer className="share2-response-foot">
                          {response.revision > 1 && <span>rev {response.revision}</span>}
                          {!isMine && !closed && (
                            <>
                              <button
                                type="button"
                                className="share2-linkbtn"
                                disabled={busy === key}
                                onClick={() => useExisting(anchor, question, response)}
                              >
                                Use this answer
                              </button>
                              <button
                                type="button"
                                className="share2-linkbtn"
                                disabled={busy === key}
                                onClick={() => useAndEdit(anchor, question, response)}
                              >
                                Use + add mine
                              </button>
                            </>
                          )}
                        </footer>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {error && <p className="share2-error" role="alert">{error}</p>}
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
              <a href={questionPage} className="watch-tool">Open the full piece →</a>
            )}
          </div>
        </div>
        {share.note && <blockquote className="share2-note">&ldquo;{share.note}&rdquo;</blockquote>}
        {view.isOwner && (
          <p className="share2-owner-note">
            You are viewing your own share as a recipient. The owner sheet lives in{" "}
            <a href={`/shares/${share.token}`}>your share sheet →</a>
          </p>
        )}
      </header>

      {view.gated ? (
        <section className="share2-gate card">
          <p className="share2-kicker">PREMIUM ARCHIVE · ◇</p>
          <h2 className="display text-[24px] mt-1.5">This share sits on the premium shelf.</h2>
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
                  <p className="share2-muted">The highlighted passages carry the questions. Open a passage to see every perspective.</p>
                  {questionPage && <a href={questionPage} className="watch-tool">Open the full piece →</a>}
                </footer>
              </article>
            )}
          </section>

          <aside
            ref={sidebarRef}
            className={`share2-side ${panelOpen ? "is-open" : ""}`}
            aria-label="Attached questions and answers"
          >
            <div className="share2-side-grip" aria-hidden="true" />
            <header className="share2-side-head">
              <div>
                <p className="share2-kicker">QUESTIONS &amp; PERSPECTIVES</p>
                <p className="share2-side-count">
                  {mineCount}/{totalQuestions} answered by you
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
              <span style={{ width: `${totalQuestions ? (mineCount / totalQuestions) * 100 : 0}%` }} />
            </div>

            <label className="share2-name" htmlFor="share2-name">
              <span>YOUR NAME <b>*</b></span>
              <input
                ref={nameRef}
                id="share2-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="So everyone knows whose perspective this is"
                maxLength={40}
                className={nameWarn ? "is-warn" : ""}
                aria-invalid={nameWarn}
              />
              <small>No account needed. Your answers appear beside the shared piece.</small>
            </label>

            {closed && (
              <p className="share2-closed" role="status">
                This share is closed. You can still read the passages and every perspective already shared, but new answers are not being collected.
              </p>
            )}

            <div className="share2-anchor-tabs" role="tablist" aria-label="Passages and moments">
              {view.anchors.map((anchor, index) => {
                const done = anchor.questions.filter((question) => question.mine).length;
                const answers = anchor.questions.reduce((sum, question) => sum + (question.responses?.length ?? 0), 0);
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
                    <span className="share2-anchor-count">{answers} answer{answers === 1 ? "" : "s"}</span>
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
              </section>
            )}

            {error && <p className="share2-error" role="alert">{error}</p>}
          </aside>

          {!panelOpen && (
            <button type="button" className="share2-fab" onClick={() => setPanelOpen(true)}>
              Questions &amp; answers · {mineCount}/{totalQuestions}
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
          ? "The player API did not load. Use a timestamp below; the embed opens at that time and the questions appear beside it."
          : "Playback pauses when it reaches a timestamp. Click any timestamp to jump there and open its questions."}
      </p>
      <div className="share2-moment-bar" aria-label="Video timestamps">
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
