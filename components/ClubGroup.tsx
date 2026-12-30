"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  ClubAttachment,
  ClubBoardStroke,
  ClubGroup,
  ClubGroupData,
  ClubMessage,
  ClubQuestion,
  ClubSolveResult,
  ClubTag,
} from "@/lib/clubs";
import ClubWhiteboard from "./ClubWhiteboard";

/**
 * One topic group: a thread with attachments and replies, a tagged question
 * feed and race, and a shared whiteboard. Everything lives in the existing
 * events ledger through /api/clubs/group, viewable signed out and writable
 * after sign-in. No seeded members or fake messages.
 */

const MAX_ATTACHMENTS = 4;

function timeLabel(at: string) {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} · ${d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function errLabel(code: string) {
  switch (code) {
    case "rate_limited":
      return "You are moving fast — give it a minute and try again.";
    case "unauthenticated":
      return "Sign in to join the group.";
    case "empty":
      return "Write something or attach a note, video or question first.";
    case "unknown_question":
      return "That question is no longer in the bank.";
    case "bad_pick":
      return "Pick one of the options first.";
    case "bad_group":
    case "unknown_group":
      return "This topic group could not be found.";
    case "bad_stroke":
      return "That stroke could not be read. Try a shorter one.";
    case "clubs_unavailable":
      return "Live messages, tags and solves need the server service key, which this deployment does not have yet. The topic questions are still live.";
    default:
      return "The group could not reach the server. Try again.";
  }
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "link";
  }
}

function lessonHref(q: Pick<ClubQuestion, "id" | "subject_slug" | "year">, fallbackSubject: string) {
  const subject = q.subject_slug || fallbackSubject;
  const year = q.year ? `&year=${q.year}` : "";
  return `/practice?mode=paper&subject=${encodeURIComponent(subject)}${year}&q=${encodeURIComponent(q.id)}&enter=1`;
}

function VideoAttachmentCard({
  title,
  url,
  youtubeId,
}: {
  title: string;
  url: string;
  youtubeId?: string;
}) {
  const [play, setPlay] = useState(false);
  return (
    <div className="cg-att cg-att-video">
      <div className="cg-att-video-head">
        <span className="cg-att-kind">Video</span>
        <strong className="cg-att-title">{title}</strong>
        <span className="cg-att-host">{hostOf(url)}</span>
      </div>
      {play && youtubeId ? (
        <div className="cg-video-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : null}
      <div className="cg-att-actions">
        {youtubeId ? (
          <button type="button" className="cg-linkbtn" onClick={() => setPlay((v) => !v)}>
            {play ? "Close player" : "Play here"}
          </button>
        ) : null}
        <a className="cg-linkbtn" href={url} target="_blank" rel="noopener noreferrer">
          Open video ↗
        </a>
      </div>
    </div>
  );
}

export default function ClubGroup({ group }: { group: ClubGroup }) {
  const [data, setData] = useState<ClubGroupData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<"thread" | "race" | "board">("thread");
  const [focusQ, setFocusQ] = useState("");

  /* thread composer */
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<ClubAttachment[]>([]);
  const [replyTo, setReplyTo] = useState<ClubMessage | null>(null);
  const [attachMode, setAttachMode] = useState<null | "note" | "video" | "question">(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [attachQuestionId, setAttachQuestionId] = useState("");
  const [posting, setPosting] = useState(false);
  const [threadError, setThreadError] = useState("");

  /* race */
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [solving, setSolving] = useState<string | null>(null);
  const [solveError, setSolveError] = useState("");
  const [tagBusy, setTagBusy] = useState<string | null>(null);

  const composerRef = useRef<HTMLTextAreaElement>(null);
  const seqRef = useRef(0);

  const load = useCallback(
    async (quiet = false) => {
      const seq = ++seqRef.current;
      try {
        const res = await fetch(`/api/clubs/group?group=${encodeURIComponent(group.slug)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(String(res.status));
        const d = (await res.json()) as ClubGroupData;
        if (seq !== seqRef.current) return;
        if (!d || !d.ok || !d.group) throw new Error("bad payload");
        setData(d);
        setLoadError("");
      } catch {
        if (seq === seqRef.current && !quiet) {
          setLoadError("The group could not be loaded. Check your connection and retry.");
        }
      }
    },
    [group.slug]
  );

  useEffect(() => {
    void load(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 12_000);
    return () => window.clearInterval(timer);
  }, [load]);

  /* deep link: /clubs/<slug>?q=<id> or #q-<id> opens the race at that question */
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const q = (sp.get("q") ?? "").trim();
    const hash = window.location.hash.replace(/^#/, "");
    const fromHash = hash.startsWith("q-") ? hash.slice(2).trim() : "";
    const id = q || fromHash;
    if (hash === "race" || id) setTab("race");
    if (id) setFocusQ(id);
  }, []);

  const ready = Boolean(data);
  useEffect(() => {
    if (tab !== "race" || !ready || !focusQ) return;
    const el = document.getElementById(`q-${focusQ}`);
    if (!el) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(
      () => el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }),
      90
    );
    return () => window.clearTimeout(t);
  }, [tab, ready, focusQ]);

  function jumpToQuestion(questionId: string) {
    setTab("race");
    setFocusQ(questionId);
    window.setTimeout(() => {
      document
        .getElementById(`q-${questionId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  }

  async function postMessage() {
    if (!data || posting) return;
    const body = draft.trim();
    if (!body && !attachments.length) {
      setThreadError(errLabel("empty"));
      return;
    }
    if (!data.signedIn) {
      setThreadError(errLabel("unauthenticated"));
      return;
    }
    setPosting(true);
    setThreadError("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message",
          group: group.slug,
          body,
          parentId: replyTo?.id,
          attachments,
        }),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: ClubMessage;
        error?: string;
      };
      if (!res.ok || !out.ok || !out.message) {
        setThreadError(errLabel(out.error ?? ""));
        return;
      }
      const posted = out.message;
      setData((prev) => (prev ? { ...prev, messages: [...prev.messages, posted] } : prev));
      setDraft("");
      setAttachments([]);
      setReplyTo(null);
      setAttachMode(null);
      void load(true);
    } catch {
      setThreadError(errLabel("upstream"));
    } finally {
      setPosting(false);
    }
  }

  function startReply(m: ClubMessage) {
    if (!data?.signedIn) {
      setThreadError(errLabel("unauthenticated"));
      return;
    }
    setReplyTo(m);
    setTab("thread");
    setThreadError("");
    window.setTimeout(() => {
      composerRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      composerRef.current?.focus();
    }, 40);
  }

  function addNote() {
    const text = noteText.trim();
    if (!text) {
      setThreadError("Write the note before attaching it.");
      return;
    }
    if (attachments.length >= MAX_ATTACHMENTS) {
      setThreadError("Up to 4 attachments per message.");
      return;
    }
    setAttachments((prev) => [
      ...prev,
      { kind: "note", title: noteTitle.trim().slice(0, 100) || "Note", text: text.slice(0, 700) },
    ]);
    setNoteTitle("");
    setNoteText("");
    setAttachMode(null);
    setThreadError("");
  }

  function addVideo() {
    const url = videoUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setThreadError("Paste a full video link starting with http:// or https://.");
      return;
    }
    if (attachments.length >= MAX_ATTACHMENTS) {
      setThreadError("Up to 4 attachments per message.");
      return;
    }
    setAttachments((prev) => [
      ...prev,
      {
        kind: "video",
        title: videoTitle.trim().slice(0, 120) || `Video on ${hostOf(url)}`,
        url: url.slice(0, 400),
      },
    ]);
    setVideoTitle("");
    setVideoUrl("");
    setAttachMode(null);
    setThreadError("");
  }

  function addQuestionAttachment(questions: ClubQuestion[]) {
    const q = questions.find((x) => x.id === attachQuestionId);
    if (!q) {
      setThreadError("Choose a question to attach.");
      return;
    }
    if (attachments.length >= MAX_ATTACHMENTS) {
      setThreadError("Up to 4 attachments per message.");
      return;
    }
    if (attachments.some((a) => a.kind === "question" && a.questionId === q.id)) {
      setThreadError("That question is already attached to this message.");
      return;
    }
    setAttachments((prev) => [
      ...prev,
      { kind: "question", questionId: q.id, stem: q.stem.slice(0, 240) },
    ]);
    setAttachMode(null);
    setThreadError("");
  }

  async function toggleTag(q: ClubQuestion) {
    if (!data || tagBusy) return;
    if (!data.signedIn) {
      setSolveError(errLabel("unauthenticated"));
      return;
    }
    const existing = data.tags.find((t) => t.questionId === q.id);
    setTagBusy(q.id);
    setSolveError("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: existing ? "untag" : "tag",
          group: group.slug,
          questionId: q.id,
        }),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tag?: ClubTag;
        error?: string;
      };
      if (!res.ok || !out.ok) {
        setSolveError(errLabel(out.error ?? ""));
        return;
      }
      if (existing) {
        setData((prev) =>
          prev ? { ...prev, tags: prev.tags.filter((t) => t.questionId !== q.id) } : prev
        );
      } else {
        const tag: ClubTag = out.tag ?? {
          questionId: q.id,
          by: data.me || "You",
          at: new Date().toISOString(),
          mine: true,
        };
        setData((prev) =>
          prev
            ? {
                ...prev,
                tags: [...prev.tags.filter((t) => t.questionId !== q.id), tag],
              }
            : prev
        );
      }
      void load(true);
    } catch {
      setSolveError(errLabel("upstream"));
    } finally {
      setTagBusy(null);
    }
  }

  async function solve(q: ClubQuestion) {
    if (!data) return;
    if (!data.signedIn) {
      setSolveError(errLabel("unauthenticated"));
      return;
    }
    const pick = picked[q.id];
    if (!pick) {
      setSolveError(errLabel("bad_pick"));
      return;
    }
    setSolving(q.id);
    setSolveError("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "solve",
          group: group.slug,
          questionId: q.id,
          picked: pick,
        }),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: ClubSolveResult;
        error?: string;
      };
      if (!res.ok || !out.ok || !out.result) {
        setSolveError(errLabel(out.error ?? ""));
        return;
      }
      const result = out.result;
      setData((prev) =>
        prev
          ? {
              ...prev,
              mySolves: { ...prev.mySolves, [q.id]: result },
              solveCounts: result.correct
                ? {
                    ...prev.solveCounts,
                    [q.id]:
                      (prev.solveCounts[q.id] ?? 0) +
                      (prev.mySolves[q.id]?.correct ? 0 : 1),
                  }
                : prev.solveCounts,
            }
          : prev
      );
      if (!result.correct) {
        setPicked((prev) => {
          const next = { ...prev };
          delete next[q.id];
          return next;
        });
      }
      void load(true);
    } catch {
      setSolveError(errLabel("upstream"));
    } finally {
      setSolving(null);
    }
  }

  const addBoardStroke = useCallback((stroke: ClubBoardStroke) => {
    setData((prev) =>
      prev && !prev.board.some((s) => s.id === stroke.id)
        ? { ...prev, board: [...prev.board, stroke] }
        : prev
    );
  }, []);

  const clearBoardLocal = useCallback(() => {
    setData((prev) => (prev ? { ...prev, board: [] } : prev));
  }, []);

  if (!data) {
      if (loadError) {
        return (
          <div className="cg-page">
            <Link href="/clubs" className="cg-back">← All topic groups</Link>
            <div className="cg-empty" role="alert">
              <h1 className="cg-title">Could not open this group</h1>
              <p>{loadError}</p>
              <button type="button" className="cg-btn cg-btn-ink" onClick={() => void load(false)}>
                Retry
              </button>
            </div>
          </div>
        );
      }
      return (
        <div className="cg-page">
          <Link href="/clubs" className="cg-back">← All topic groups</Link>
          <p className="cg-loading" role="status">
            Opening the {group.topicName} group…
          </p>
        </div>
      );
  }

  const room = data;
  const byId = new Map(room.messages.map((m) => [m.id, m]));
  const rootOf = (m: ClubMessage): string => {
    let cur = m;
    let guard = 0;
    while (cur.parentId && guard++ < 12) {
      const parent = byId.get(cur.parentId);
      if (!parent) break;
      cur = parent;
    }
    return cur.id;
  };
  const topLevel = room.messages.filter((m) => rootOf(m) === m.id);
  const repliesOf = (rootId: string) =>
    room.messages.filter((m) => m.id !== rootId && rootOf(m) === rootId);
  const shownCount = room.questions.length;
  const bankCount = Math.max(room.group.count, shownCount);
  const allShown = shownCount >= room.group.count;

  function renderAttachment(a: ClubAttachment, key: string): ReactNode {
    if (a.kind === "note") {
      return (
        <div className="cg-att cg-att-note" key={key}>
          <span className="cg-att-kind">Note</span>
          <strong className="cg-att-title">{a.title}</strong>
          <p className="cg-att-text">{a.text}</p>
        </div>
      );
    }
    if (a.kind === "video") {
      return <VideoAttachmentCard key={key} title={a.title} url={a.url} youtubeId={a.youtubeId} />;
    }
    if (a.kind === "extra") {
      return (
        <div className="cg-att cg-att-question" key={key}>
          <span className="cg-att-kind">{a.extraType === "sim" ? "Simulation" : a.extraType === "roleplay" ? "Role-play" : a.extraType === "trail" ? "Walk-through" : "Live 3D"}</span>
          <strong className="cg-att-title">{a.title}</strong>
          <div className="cg-att-actions">
            <a className="cg-linkbtn" href={a.href}>
              Open activity →
            </a>
          </div>
        </div>
      );
    }
    if (a.kind === "voice") {
      return (
        <div className="cg-att cg-att-note" key={key}>
          <span className="cg-att-kind">Voice note · {Math.max(1, Math.round(a.durationMs / 1000))}s</span>
          <audio controls preload="metadata" src={`data:${a.mime};base64,${a.data}`} />
        </div>
      );
    }
    if (a.kind !== "question") return null;
    const q = room.questions.find((x) => x.id === a.questionId);
    const stem = a.stem || q?.stem || "Question from the bank";
    return (
      <div className="cg-att cg-att-question" key={key}>
        <span className="cg-att-kind">Question attached</span>
        <p className="cg-att-text">{stem}</p>
        <div className="cg-att-actions">
          <button type="button" className="cg-linkbtn" onClick={() => jumpToQuestion(a.questionId)}>
            Open in race →
          </button>
          <a
            className="cg-linkbtn"
            href={`/practice?mode=paper&subject=${encodeURIComponent(
              q?.subject_slug || group.subject
            )}${q?.year ? `&year=${q.year}` : ""}&q=${encodeURIComponent(a.questionId)}&enter=1`}
          >
            Open in practice ↗
          </a>
        </div>
      </div>
    );
  }

  function renderMessage(m: ClubMessage, isReply = false): ReactNode {
    const parent = m.parentId ? byId.get(m.parentId) : null;
    return (
      <article
        key={m.id}
        className={`cg-msg${m.mine ? " is-mine" : ""}${isReply ? " is-reply" : ""}`}
      >
        <header className="cg-msg-head">
          <span className="cg-avatar" aria-hidden="true">
            {(m.mine ? room.me || "Y" : m.name || "S").slice(0, 1).toUpperCase()}
          </span>
          <span className="cg-msg-name">{m.mine ? "You" : m.name || "Student"}</span>
          {isReply && parent ? (
            <span className="cg-msg-tag">
              ↳ reply to {parent.mine ? "you" : parent.name || "Student"}
            </span>
          ) : null}
          <time className="cg-msg-time" dateTime={m.at}>
            {timeLabel(m.at)}
          </time>
        </header>
        {m.body ? <p className="cg-msg-body">{m.body}</p> : null}
        {m.attachments.length ? (
          <div className="cg-atts">
            {m.attachments.map((a, i) => renderAttachment(a, `${m.id}-${i}`))}
          </div>
        ) : null}
        <footer className="cg-msg-foot">
          <button type="button" className="cg-linkbtn" onClick={() => startReply(m)}>
            Reply
          </button>
        </footer>
      </article>
    );
  }

  function renderDraftAttachment(a: ClubAttachment, i: number): ReactNode {
    let label = "";
    if (a.kind === "note") label = `Note · ${a.title}`;
    else if (a.kind === "video") label = `Video · ${a.title}`;
    else if (a.kind === "extra") label = `${a.title}`;
    else if (a.kind === "voice") label = `Voice note · ${Math.max(1, Math.round(a.durationMs / 1000))}s`;
    else {
      const q = room.questions.find((x) => x.id === a.questionId);
      label = `Question · ${(a.stem || q?.stem || "from the bank").slice(0, 64)}`;
    }
    return (
      <li className="cg-draft-item" key={`${a.kind}-${i}`}>
        <span>{label}</span>
        <button
          type="button"
          className="cg-x"
          aria-label={`Remove attachment ${i + 1}`}
          onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
        >
          ✕
        </button>
      </li>
    );
  }

  const composer = room.signedIn ? (
    <form
      id="cg-composer"
      className="cg-composer"
      onSubmit={(e) => {
        e.preventDefault();
        void postMessage();
      }}
    >
      {replyTo ? (
        <div className="cg-replying">
          <span>
            Replying to <strong>{replyTo.mine ? "yourself" : replyTo.name || "Student"}</strong>
            {replyTo.body ? `: “${replyTo.body.slice(0, 90)}${replyTo.body.length > 90 ? "…" : ""}”` : ""}
          </span>
          <button
            type="button"
            className="cg-x"
            aria-label="Cancel reply"
            onClick={() => setReplyTo(null)}
          >
            ✕
          </button>
        </div>
      ) : null}

      <textarea
        ref={composerRef}
        className="cg-textarea"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={600}
        rows={3}
        placeholder={`Ask about ${group.topicName}, drop a step, disagree with reasons…`}
        aria-label="Write a message to the group"
      />

      {attachments.length ? (
        <ul className="cg-drafts" aria-label="Attachments on this message">
          {attachments.map((a, i) => renderDraftAttachment(a, i))}
        </ul>
      ) : null}

      {attachMode === "note" ? (
        <div className="cg-attach-panel">
          <p className="cg-attach-title">Attach a note</p>
          <input
            className="cg-input"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            maxLength={100}
            placeholder="Title (optional) — e.g. My working"
            aria-label="Note title"
          />
          <textarea
            className="cg-textarea"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            maxLength={700}
            rows={3}
            placeholder="Write the note: a definition, the step you are stuck on, a worked line…"
            aria-label="Note text"
          />
          <div className="cg-attach-actions">
            <button type="button" className="cg-btn cg-btn-ink cg-btn-sm" onClick={addNote}>
              Add note
            </button>
            <button type="button" className="cg-linkbtn" onClick={() => setAttachMode(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {attachMode === "video" ? (
        <div className="cg-attach-panel">
          <p className="cg-attach-title">Attach a video</p>
          <input
            className="cg-input"
            value={videoTitle}
            onChange={(e) => setVideoTitle(e.target.value)}
            maxLength={120}
            placeholder="Title (optional) — e.g. Explanation of projectile motion"
            aria-label="Video title"
          />
          <input
            className="cg-input"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            maxLength={400}
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=…"
            aria-label="Video link"
          />
          <div className="cg-attach-actions">
            <button type="button" className="cg-btn cg-btn-ink cg-btn-sm" onClick={addVideo}>
              Add video
            </button>
            <button type="button" className="cg-linkbtn" onClick={() => setAttachMode(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {attachMode === "question" ? (
        <div className="cg-attach-panel">
          <p className="cg-attach-title">Attach a question from this group</p>
          {room.questions.length ? (
            <select
              className="cg-select"
              value={attachQuestionId}
              onChange={(e) => setAttachQuestionId(e.target.value)}
              aria-label="Question to attach"
            >
              {room.questions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.year ? `${q.year} · ` : ""}Q{String(q.qnum || 0).padStart(2, "0")} ·{" "}
                  {q.stem.replace(/\s+/g, " ").slice(0, 72)}
                </option>
              ))}
            </select>
          ) : (
            <p className="cg-fine">No questions are loaded for this topic yet.</p>
          )}
          <div className="cg-attach-actions">
            <button
              type="button"
              className="cg-btn cg-btn-ink cg-btn-sm"
              disabled={!room.questions.length}
              onClick={() => addQuestionAttachment(room.questions)}
            >
              Attach question
            </button>
            <button type="button" className="cg-linkbtn" onClick={() => setAttachMode(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <div className="cg-composer-foot">
        <div className="cg-attach-btns" role="group" aria-label="Add an attachment">
          <button
            type="button"
            className={`cg-minibtn${attachMode === "note" ? " is-on" : ""}`}
            aria-expanded={attachMode === "note"}
            onClick={() => {
              setAttachMode(attachMode === "note" ? null : "note");
              setThreadError("");
            }}
          >
            + Note
          </button>
          <button
            type="button"
            className={`cg-minibtn${attachMode === "video" ? " is-on" : ""}`}
            aria-expanded={attachMode === "video"}
            onClick={() => {
              setAttachMode(attachMode === "video" ? null : "video");
              setThreadError("");
            }}
          >
            + Video
          </button>
          <button
            type="button"
            className={`cg-minibtn${attachMode === "question" ? " is-on" : ""}`}
            aria-expanded={attachMode === "question"}
            onClick={() => {
              setAttachMode(attachMode === "question" ? null : "question");
              setThreadError("");
              if (!attachQuestionId && room.questions[0]) {
                setAttachQuestionId(room.questions[0].id);
              }
            }}
          >
            + Question
          </button>
        </div>
        <button
          type="submit"
          className="cg-btn cg-btn-zest cg-btn-sm"
          disabled={posting || (!draft.trim() && !attachments.length)}
        >
          {posting ? "Posting…" : replyTo ? "Post reply" : "Post to thread"}
        </button>
      </div>

      {threadError ? (
        <p className="cg-error" role="alert">
          {threadError}
        </p>
      ) : null}
      <p className="cg-fine">
        Signed in as {room.me || "you"}. Messages are visible to everyone in this group; keep it about{" "}
        {group.topicName}.
      </p>
    </form>
  ) : (
    <div className="cg-signin">
      <div>
        <p className="cg-signin-title">Join the {group.topicName} group</p>
        <p className="cg-signin-text">
          Sign in to post in the thread, reply, attach notes, videos and questions, tag questions from
          the feed, race to solve them and draw on the shared whiteboard.
        </p>
      </div>
      <Link href="/login" className="cg-btn cg-btn-ink">
        Sign in →
      </Link>
    </div>
  );

  return (
    <div className="cg-page cg-roompage">
      <Link href="/clubs" className="cg-back">
        ← All topic groups
      </Link>

      <header className="cg-grouphead">
        <div className="cg-grouphead-main">
          <p className="cg-kicker">
            {group.subjectName.toUpperCase()} · TOPIC GROUP
          </p>
          <h1 className="cg-title">{group.topicName}</h1>
          <p className="cg-sub">
            Built from the {group.subjectName} question bank. Talk it through in the thread, attach
            notes, videos and questions, tag more questions from the feed, then race to solve them and
            sketch the idea on the whiteboard.
          </p>
          <p className="cg-who">
            {room.signedIn ? (
              <>Signed in as {room.me || "you"}.</>
            ) : (
              <>
                Viewing signed out. <Link href="/login">Sign in</Link> to join the thread and race.
              </>
            )}
          </p>
        </div>
        <div className="cg-grouphead-side">
          <a
            className="cg-btn cg-btn-ghost cg-btn-sm"
            href={`/practice?mode=paper&subject=${encodeURIComponent(group.subject)}`}
          >
            {group.subjectName} question bank ↗
          </a>
          <dl className="cg-stats cg-stats-room">
            <div>
              <dt>In the bank</dt>
              <dd>{group.count}</dd>
            </div>
            <div>
              <dt>Messages</dt>
              <dd>{room.messages.length}</dd>
            </div>
            <div>
              <dt>Tagged</dt>
              <dd>{room.tags.length}</dd>
            </div>
            <div>
              <dt>Board strokes</dt>
              <dd>{room.board.length}</dd>
            </div>
          </dl>
        </div>
      </header>

      {loadError ? (
        <p className="cg-notice" role="status">
          {loadError}{" "}
          <button type="button" className="cg-linkbtn" onClick={() => void load(false)}>
            Retry
          </button>
        </p>
      ) : null}

      {room.socialUnavailable ? (
        <p className="cg-notice" role="status">
          The shared thread, tags, race solves and whiteboard are unavailable right now. They need the server&apos;s
          service role key and a reachable social store. The topic questions below are live from the question bank.
        </p>
      ) : null}

      <div className="cg-tabs" role="tablist" aria-label="Group views">
        <button
          type="button"
          role="tab"
          id="cg-tab-thread"
          aria-selected={tab === "thread"}
          aria-controls="cg-panel-thread"
          className={`cg-tab${tab === "thread" ? " is-on" : ""}`}
          onClick={() => setTab("thread")}
        >
          Thread <span>{room.messages.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="cg-tab-race"
          aria-selected={tab === "race"}
          aria-controls="cg-panel-race"
          className={`cg-tab${tab === "race" ? " is-on" : ""}`}
          onClick={() => setTab("race")}
        >
          Race &amp; questions <span>{room.questions.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          id="cg-tab-board"
          aria-selected={tab === "board"}
          aria-controls="cg-panel-board"
          className={`cg-tab${tab === "board" ? " is-on" : ""}`}
          onClick={() => setTab("board")}
        >
          Whiteboard <span>{room.board.length}</span>
        </button>
      </div>

      {tab === "thread" ? (
        <section
          role="tabpanel"
          id="cg-panel-thread"
          aria-labelledby="cg-tab-thread"
          className="cg-panel"
        >
          <div className="cg-thread-head">
            <h2 className="cg-panel-title">Group thread</h2>
            <p className="cg-panel-sub">
              Ask, explain a step, disagree with reasons. Attach a note, a video or a question from
              this topic so the context stays in the thread.
            </p>
          </div>

          {room.messages.length === 0 ? (
            <p className="cg-thread-empty">
              No messages yet. Start the thread — or tag a question from the feed and bring it here.
            </p>
          ) : (
            <div className="cg-thread" aria-live="polite">
              {topLevel.map((m) => {
                const replies = repliesOf(m.id);
                return (
                  <div className="cg-thread-block" key={m.id}>
                    {renderMessage(m)}
                    {replies.length ? (
                      <div className="cg-replies">{replies.map((r) => renderMessage(r, true))}</div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {composer}
        </section>
      ) : null}

      {tab === "race" ? (
        <section
          role="tabpanel"
          id="cg-panel-race"
          aria-labelledby="cg-tab-race"
          className="cg-panel"
        >
          <div className="cg-thread-head">
            <h2 className="cg-panel-title">Race &amp; questions</h2>
            <p className="cg-panel-sub">
              {allShown
                ? `All ${group.count} questions in this topic are below, tagged ones first.`
                : `Showing ${shownCount} of ${group.count} questions in this topic, tagged ones first.`}{" "}
              Tag a question to pin it to the group, pick an option and submit to race.
            </p>
          </div>

          <div className="cg-race">
            <div className="cg-race-main">
              {!room.signedIn ? (
                <div className="cg-signin cg-signin-inline">
                  <div>
                    <p className="cg-signin-title">Viewing the race signed out</p>
                    <p className="cg-signin-text">
                      Sign in to tag questions, submit answers and appear on the race board.
                    </p>
                  </div>
                  <Link href="/login" className="cg-btn cg-btn-ink cg-btn-sm">
                    Sign in →
                  </Link>
                </div>
              ) : null}

              {solveError ? (
                <p className="cg-error" role="alert">
                  {solveError}
                </p>
              ) : null}

              {room.questions.length === 0 ? (
                <p className="cg-thread-empty">
                  No questions are loaded for this topic yet. Tag one from the feed or check back soon.
                </p>
              ) : (
                <ol className="cg-qlist">
                  {room.questions.map((q) => {
                    const tag = room.tags.find((t) => t.questionId === q.id);
                    const mine = room.mySolves[q.id];
                    const correct = Boolean(mine?.correct);
                    const choice = picked[q.id] ?? (correct ? mine?.picked ?? "" : "");
                    const solvedCount = room.solveCounts[q.id] ?? 0;
                    const busy = solving === q.id;
                    const isFocus = focusQ === q.id;
                    return (
                      <li
                        key={q.id}
                        id={`q-${q.id}`}
                        className={`cg-q${isFocus ? " is-focus" : ""}${tag ? " is-tagged" : ""}`}
                      >
                        <header className="cg-q-head">
                          <p className="cg-q-meta">
                            {room.group.subjectName}
                            {q.year ? ` · ${q.year}` : ""} · Q{String(q.qnum || 0).padStart(2, "0")}
                            {q.topic_slug && q.topic_slug !== group.topic
                              ? ` · ${q.topic_slug}`
                              : ""}
                            {solvedCount > 0
                              ? ` · ${solvedCount} solved in group`
                              : ""}
                          </p>
                          <div className="cg-q-tags">
                            {tag ? (
                              <span className="cg-tagbadge">
                                Tagged{tag.mine ? " by you" : ` by ${tag.by || "a member"}`}
                              </span>
                            ) : null}
                            <button
                              type="button"
                              className={`cg-minibtn${tag ? " is-on" : ""}`}
                              aria-pressed={Boolean(tag)}
                              disabled={tagBusy === q.id}
                              onClick={() => void toggleTag(q)}
                              title={
                                tag
                                  ? "Remove this question from the group tags"
                                  : "Tag this question into the group"
                              }
                            >
                              {tagBusy === q.id ? "Saving…" : tag ? "Untag" : "Tag to group"}
                            </button>
                          </div>
                        </header>

                        <p className="cg-q-stem">{q.stem}</p>

                        <div className="cg-options" role="group" aria-label="Answer options">
                          {q.options.map((o) => {
                            const label = String(o.label).toUpperCase();
                            const isPicked = choice === label;
                            const isCorrect = correct && mine?.picked === label;
                            return (
                              <button
                                key={label}
                                type="button"
                                className={`cg-option${isPicked ? " is-picked" : ""}${
                                  isCorrect ? " is-correct" : ""
                                }`}
                                aria-pressed={isPicked}
                                disabled={correct || busy}
                                onClick={() => {
                                  setSolveError("");
                                  setPicked((prev) => ({ ...prev, [q.id]: label }));
                                }}
                              >
                                <span className="cg-option-label">{label}</span>
                                <span className="cg-option-text">{String(o.text)}</span>
                              </button>
                            );
                          })}
                        </div>

                        {mine?.correct ? (
                          <div className="cg-verdict" role="status">
                            <p className="cg-verdict-title">
                              Correct{mine.answer ? ` — ${mine.answer}` : ""}
                            </p>
                            {mine.explanation ? (
                              <p className="cg-verdict-body">{mine.explanation}</p>
                            ) : null}
                          </div>
                        ) : null}

                        {mine && !mine.correct ? (
                          <p className="cg-wrong" role="status">
                            Not quite — pick another option and try again.
                          </p>
                        ) : null}

                        <div className="cg-q-actions">
                          {correct ? (
                            <span className="cg-solved-badge">Solved ✓</span>
                          ) : (
                            <button
                              type="button"
                              className="cg-btn cg-btn-zest cg-btn-sm"
                              disabled={!choice || busy}
                              onClick={() => void solve(q)}
                            >
                              {busy ? "Checking…" : "Submit answer"}
                            </button>
                          )}
                          <a className="cg-linkbtn" href={lessonHref(q, group.subject)}>
                            Open in the hall ↗
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <aside className="cg-leaders" aria-label="Race leaderboard">
              <h2 className="cg-panel-title">Race board</h2>
              {room.leaders.length === 0 ? (
                <p className="cg-empty-inline">
                  No solved questions yet. Submit the first correct answer.
                </p>
              ) : (
                <ol className="cg-leaders-list">
                  {room.leaders.map((l, i) => (
                    <li key={l.userId} className={`cg-leader${l.mine ? " is-mine" : ""}`}>
                      <span className="cg-rank">{i + 1}</span>
                      <span className="cg-leader-name">{l.mine ? "You" : l.name || "Student"}</span>
                      <span className="cg-leader-score">
                        <strong>{l.correct}</strong> solved{" "}
                        <em>
                          {l.attempts} {l.attempts === 1 ? "try" : "tries"}
                        </em>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="cg-fine">
                Counts distinct questions each person solved correctly. Wrong picks can be retried and
                count as tries.
              </p>
            </aside>
          </div>
        </section>
      ) : null}

      {tab === "board" ? (
        <section
          role="tabpanel"
          id="cg-panel-board"
          aria-labelledby="cg-tab-board"
          className="cg-panel"
        >
          <div className="cg-thread-head">
            <h2 className="cg-panel-title">Shared whiteboard</h2>
            <p className="cg-panel-sub">
              Sketch the graph, the mechanism or the free-body diagram for {group.topicName}. Every
              signed-in member can draw and clear.
            </p>
          </div>
          <ClubWhiteboard
            slug={group.slug}
            strokes={room.board}
            signedIn={room.signedIn}
            onStroke={addBoardStroke}
            onCleared={clearBoardLocal}
          />
        </section>
      ) : null}
    </div>
  );
}
