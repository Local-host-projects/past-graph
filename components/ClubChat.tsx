"use client";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  CLUB_REACTIONS,
  CLUB_VOICE_MAX_B64,
  CLUB_VOICE_MAX_MS,
  CLUB_VOICE_MIMES,
  type ClubAttachment,
  type ClubExtraType,
  type ClubMessage,
  type ClubRoomState,
} from "@/lib/clubs";
import type { GoalClubQuestion } from "@/lib/goal-clubs";
import {
  allShareableExtras,
  attachmentForExtra,
  EXTRA_LABEL,
  type ShareableExtra,
} from "@/lib/club-extras";

/**
 * Club chat — a paper-and-ink study room for one club.
 *
 * Lives beside the club feed (never inside it). Messages, replies, quick
 * reactions, voice notes, shared questions/extras, search/filters and tags
 * all ride /api/clubs/group. Viewing works signed out; posting explains
 * sign-in or missing storage up front and never fires a doomed request.
 */

export type PendingAttachment = { nonce: number; attachment: ClubAttachment };

type Props = {
  slug: string;
  title: string;
  prompt?: string;
  questions: GoalClubQuestion[];
  extras: ShareableExtra[];
  room: ClubRoomState;
  refreshing: boolean;
  onRefresh: () => void;
  onSwitchFeed: (target?: { questionId?: string; extraType?: string; extraId?: string }) => void;
  onTagQuestion: (questionId: string) => Promise<string | null>;
  onMessageSent: (m: ClubMessage) => void;
  onMessageReacted: (messageId: string, emoji: string, active: boolean) => void;
  onAuthLost: () => void;
  pending: PendingAttachment | null;
  onPendingTaken: () => void;
  toast: (text: string) => void;
};

const MAX_ATTACHMENTS = 4;

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const that = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((today - that) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function fmtDur(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function initialsOf(name: string): string {
  const words = (name || "").replace(/[^a-zA-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words[0][0] + (words[1]?.[0] ?? "")).toUpperCase();
}

const AUTHOR_COLORS = ["#0b7285", "#9c36b5", "#c2255c", "#2b8a3e", "#b35c00", "#364fc7", "#5f3dc4", "#a61e4d"];
function colorFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 33 + name.charCodeAt(i)) >>> 0;
  return AUTHOR_COLORS[h % AUTHOR_COLORS.length];
}

function baseMime(m: string): string {
  return (m || "").split(";")[0].trim().toLowerCase();
}

function pickRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
  for (const m of candidates) {
    try {
      if (typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* keep trying */
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const s = typeof fr.result === "string" ? fr.result : "";
      const i = s.indexOf(",");
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    fr.onerror = () => reject(new Error("read_failed"));
    fr.readAsDataURL(blob);
  });
}

export function attachmentLabel(a: ClubAttachment): string {
  switch (a.kind) {
    case "note":
      return `Note · ${a.title}`;
    case "video":
      return `Video · ${a.title}`;
    case "question":
      return "Question";
    case "voice":
      return `Voice note · ${fmtDur(a.durationMs)}`;
    case "extra":
      return `${EXTRA_LABEL[a.extraType]} · ${a.title}`;
  }
}

function questionKind(q: GoalClubQuestion): string {
  if (Array.isArray(q.steps) && q.steps.length) return "Multi-step";
  if (q.kind === "multi") return "Multiple answers";
  if (q.kind === "blanks") return "Fill the blanks";
  return "Single answer";
}

function previewOfMessage(m: ClubMessage): string {
  const body = m.body.trim();
  if (body) return body.length > 86 ? `${body.slice(0, 86)}…` : body;
  if (m.attachments.length) return m.attachments.map(attachmentLabel).join(" · ");
  return "Message";
}

function attachmentSearchText(a: ClubAttachment): string {
  switch (a.kind) {
    case "note":
      return `${a.title} ${a.text}`;
    case "video":
      return `${a.title} ${a.url}`;
    case "question":
      return `question ${a.stem ?? ""}`;
    case "extra":
      return `${EXTRA_LABEL[a.extraType]} ${a.title}`;
    case "voice":
      return "voice note audio";
  }
}

type MessageFilter = "all" | "questions" | "notes" | "voice";

const MESSAGE_FILTERS: { key: MessageFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "questions", label: "Questions" },
  { key: "notes", label: "Notes" },
  { key: "voice", label: "Voice" },
];

function matchesFilter(m: ClubMessage, filter: MessageFilter): boolean {
  if (filter === "all") return true;
  if (filter === "questions") return m.attachments.some((a) => a.kind === "question");
  if (filter === "voice") return m.attachments.some((a) => a.kind === "voice");
  return m.attachments.some((a) => a.kind === "note" || a.kind === "video");
}

function matchesQuery(m: ClubMessage, tokens: string[]): boolean {
  if (!tokens.length) return true;
  const hay = [m.body, m.name, ...m.attachments.map(attachmentSearchText)].join(" ").toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

function draftKey(slug: string): string {
  return `pg:club-draft:${slug}`;
}

/* ------------------------------------------------------------------ */
/* Voice note player                                                   */
/* ------------------------------------------------------------------ */

function VoiceNote({ mime, data, durationMs }: { mime: string; data: string; durationMs: number }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const bars = useMemo(() => {
    let h = 0x811c9dc5;
    const seed = `${data.length}:${durationMs}`;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193) >>> 0;
    return Array.from({ length: 26 }, (_, i) => {
      const v = ((h >>> (i % 24)) & 7) / 7;
      return 0.28 + v * 0.72;
    });
  }, [data.length, durationMs]);

  async function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      return;
    }
    try {
      if (a.ended || a.currentTime >= (a.duration || Infinity)) a.currentTime = 0;
      await a.play();
    } catch {
      setPlaying(false);
    }
  }

  return (
    <div className="cw-voice" data-duration={durationMs}>
      <button
        type="button"
        className="cw-voice-play"
        aria-label={playing ? "Pause voice note" : "Play voice note"}
        onClick={() => void toggle()}
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <span className="cw-voice-bars" aria-hidden="true">
        {bars.map((b, i) => (
          <i
            key={i}
            style={{ height: `${Math.round(6 + b * 16)}px`, opacity: i / bars.length <= progress ? 1 : 0.42 }}
          />
        ))}
      </span>
      <span className="cw-voice-time mono">{fmtDur(playing && progress > 0 ? progress * durationMs : durationMs)}</span>
      <audio
        ref={audioRef}
        className="cw-voice-audio"
        src={`data:${mime};base64,${data}`}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          if (a.duration && Number.isFinite(a.duration)) setProgress(Math.max(0, Math.min(1, a.currentTime / a.duration)));
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small mention renderer                                              */
/* ------------------------------------------------------------------ */

function renderMentions(text: string) {
  const parts = text.split(/(@[A-Za-z0-9_.-]+)/g);
  return parts.map((p, i) =>
    p.startsWith("@") && p.length > 1 ? (
      <span key={i} className="cw-mention">
        {p}
      </span>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

/* ------------------------------------------------------------------ */
/* Attachment picker sheet                                             */
/* ------------------------------------------------------------------ */

function AttachSheet({
  questions,
  extras,
  onAdd,
  onClose,
}: {
  questions: GoalClubQuestion[];
  extras: ShareableExtra[];
  onAdd: (a: ClubAttachment) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"questions" | "extras" | "write">("questions");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [formErr, setFormErr] = useState("");

  const allExtras = useMemo(() => {
    const clubKeys = new Set(extras.map((e) => `${e.extraType}:${e.id}`));
    return [...extras, ...allShareableExtras().filter((x) => !clubKeys.has(`${x.extraType}:${x.id}`))];
  }, [extras]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submitNote() {
    const text = noteText.replace(/\s+/g, " ").trim();
    if (!text) {
      setFormErr("Write the note first.");
      return;
    }
    onAdd({ kind: "note", title: noteTitle.trim().slice(0, 100) || "Note", text: text.slice(0, 700) });
  }

  function submitVideo() {
    const url = videoUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setFormErr("Paste a full video link starting with https://");
      return;
    }
    onAdd({ kind: "video", title: videoTitle.trim().slice(0, 120) || "Video", url: url.slice(0, 400) });
  }

  let lastType = "";

  return (
    <div className="cw-sheet" role="dialog" aria-label="Attach to message">
      <div className="cw-sheet-head">
        <div className="cw-sheet-tabs" role="tablist" aria-label="Attachment kinds">
          {(
            [
              ["questions", "Questions"],
              ["extras", "Labs & role-play"],
              ["write", "Note or link"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className="cw-sheet-tab"
              data-on={tab === key ? "1" : "0"}
              onClick={() => {
                setTab(key);
                setFormErr("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="cw-sheet-close" aria-label="Close attachments" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="cw-sheet-body">
        {tab === "questions" ? (
          questions.length ? (
            <ul className="cw-pick-list">
              {questions.map((q, i) => (
                <li key={q.id}>
                  <button
                    type="button"
                    className="cw-pick cw-sheet-q"
                    onClick={() => onAdd({ kind: "question", questionId: q.id, stem: q.stem.slice(0, 260) })}
                  >
                    <span className="cw-pick-kicker mono">
                      Q{i + 1} · {questionKind(q)}
                      {q.year ? ` · ${q.year}` : ""}
                    </span>
                    <span className="cw-pick-title">{q.stem.replace(/\s+/g, " ").slice(0, 120)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="cw-sheet-empty">No questions in this club right now.</p>
          )
        ) : null}

        {tab === "extras" ? (
          <ul className="cw-pick-list">
            {allExtras.map((x) => {
              const header = x.extraType !== lastType ? EXTRA_LABEL[x.extraType] : "";
              lastType = x.extraType;
              return (
                <li key={`${x.extraType}:${x.id}`}>
                  {header ? <p className="cw-pick-group mono">{header}s</p> : null}
                  <button
                    type="button"
                    className="cw-pick cw-sheet-x"
                    data-extra-type={x.extraType}
                    onClick={() => onAdd(attachmentForExtra(x))}
                  >
                    <span className="cw-pick-kicker mono">
                      {EXTRA_LABEL[x.extraType]}
                      {x.kicker ? ` · ${x.kicker.slice(0, 70)}` : ""}
                    </span>
                    <span className="cw-pick-title">{x.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {tab === "write" ? (
          <div className="cw-write">
            <div className="cw-write-block">
              <label className="cw-write-label mono" htmlFor="cw-note-title">
                NOTE
              </label>
              <input
                id="cw-note-title"
                className="cw-input"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Title (optional)"
                maxLength={100}
              />
              <textarea
                className="cw-input cw-input-area"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write the hint, method or reminder…"
                rows={3}
                maxLength={700}
                aria-label="Note text"
              />
              <button type="button" className="cw-sheet-add" onClick={submitNote} disabled={!noteText.trim()}>
                Attach note
              </button>
            </div>
            <div className="cw-write-block">
              <label className="cw-write-label mono" htmlFor="cw-video-title">
                VIDEO LINK
              </label>
              <input
                id="cw-video-title"
                className="cw-input"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                placeholder="Title (optional)"
                maxLength={120}
              />
              <input
                className="cw-input"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://…"
                inputMode="url"
                maxLength={400}
                aria-label="Video link"
              />
              <button type="button" className="cw-sheet-add" onClick={submitVideo} disabled={!videoUrl.trim()}>
                Attach link
              </button>
            </div>
            {formErr ? (
              <p className="cw-err" role="alert">
                {formErr}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */

export default function ClubChat({
  slug,
  title,
  prompt,
  questions,
  extras,
  room,
  refreshing,
  onRefresh,
  onSwitchFeed,
  onTagQuestion,
  onMessageSent,
  onMessageReacted,
  onAuthLost,
  pending,
  onPendingTaken,
  toast,
}: Props) {
  const [text, setText] = useState("");
  const [atts, setAttsState] = useState<ClubAttachment[]>([]);
  const attsRef = useRef<ClubAttachment[]>([]);
  const setAtts = (next: ClubAttachment[]) => {
    attsRef.current = next;
    setAttsState(next);
  };
  const [replyTo, setReplyTo] = useState<ClubMessage | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [recording, setRecording] = useState(false);
  const [recSecs, setRecSecs] = useState(0);
  const [tagBusy, setTagBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MessageFilter>("all");
  const [reactFor, setReactFor] = useState<string | null>(null);
  const [reactBusy, setReactBusy] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [unseenBelow, setUnseenBelow] = useState(0);
  const [atBottom, setAtBottom] = useState(true);

  const logRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const pendingNonce = useRef(0);
  const atBottomRef = useRef(true);
  const initialScrollDone = useRef(false);
  const prevCountRef = useRef(0);
  const highlightTimer = useRef<number | null>(null);

  type RecHandle = {
    rec: MediaRecorder;
    stream: MediaStream;
    chunks: Blob[];
    startedAt: number;
    tick: number;
    cap: number;
    mime: string;
    cancel: boolean;
  };
  const recRef = useRef<RecHandle | null>(null);

  const canPost = room.loaded && room.signedIn && !room.socialUnavailable && !room.error;
  const taggedIds = useMemo(() => new Set(room.tags.map((t) => t.questionId)), [room.tags]);
  const clubExtraKeys = useMemo(() => new Set(extras.map((x) => `${x.extraType}:${x.id}`)), [extras]);
  const questionById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  /* Scroll to newest message on first load and when already reading the tail;
     otherwise surface a "new messages" jump chip instead of yanking the view. */
  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    if (!room.loaded) return;
    if (!initialScrollDone.current) {
      initialScrollDone.current = true;
      prevCountRef.current = room.messages.length;
      el.scrollTop = el.scrollHeight;
      atBottomRef.current = true;
      setAtBottom(true);
      setUnseenBelow(0);
      return;
    }
    const delta = Math.max(0, room.messages.length - prevCountRef.current);
    prevCountRef.current = room.messages.length;
    if (!delta) return;
    const fresh = room.messages.slice(-delta);
    if (atBottomRef.current || fresh.some((m) => m.mine)) {
      el.scrollTop = el.scrollHeight;
      setUnseenBelow(0);
    } else {
      setUnseenBelow((n) => n + delta);
    }
  }, [room.messages, room.loaded]);

  /* Restore an unsent draft when returning to the room. */
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(draftKey(slug));
      if (saved && saved.trim()) setText(saved.slice(0, 600));
    } catch {
      /* storage unavailable */
    }
  }, [slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (text.trim()) window.localStorage.setItem(draftKey(slug), text.slice(0, 600));
        else window.localStorage.removeItem(draftKey(slug));
      } catch {
        /* storage unavailable */
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [slug, text]);

  useEffect(
    () => () => {
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    },
    []
  );

  const searchTokens = useMemo(
    () =>
      query
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean),
    [query]
  );
  const filtering = searchTokens.length > 0 || filter !== "all";
  const visibleMessages = useMemo(
    () => room.messages.filter((m) => matchesFilter(m, filter) && matchesQuery(m, searchTokens)),
    [room.messages, filter, searchTokens]
  );

  function clearFilters() {
    setQuery("");
    setFilter("all");
  }

  function handleScroll() {
    const el = logRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 56;
    atBottomRef.current = near;
    setAtBottom((prev) => (prev === near ? prev : near));
    if (near) setUnseenBelow((n) => (n ? 0 : n));
  }

  function scrollToLatest() {
    const el = logRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    atBottomRef.current = true;
    setAtBottom(true);
    setUnseenBelow(0);
  }

  function jumpToMessage(id: string) {
    const find = () => {
      const root = logRef.current;
      if (!root) return null;
      const safe = id.replace(/[^0-9A-Za-z_-]/g, "");
      return root.querySelector<HTMLElement>(`[data-msg-id="${safe}"]`);
    };
    const flash = (el: HTMLElement) => {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      setHighlightId(id);
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(() => setHighlightId((cur) => (cur === id ? null : cur)), 1500);
    };
    const target = find();
    if (target) {
      flash(target);
      return;
    }
    if (filtering) {
      clearFilters();
      window.setTimeout(() => {
        const later = find();
        if (later) flash(later);
      }, 90);
    }
  }

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function toggleReaction(messageId: string, emoji: string) {
    if (reactBusy) return;
    if (!room.loaded) return;
    if (room.socialUnavailable) {
      setErr("Reactions need chat storage, which this deployment doesn't have connected yet.");
      return;
    }
    if (!room.signedIn) {
      setErr("Sign in to react to messages.");
      return;
    }
    setReactBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group: slug, action: "react", messageId, emoji }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; active?: boolean; error?: string };
      if (res.ok && data.ok && typeof data.active === "boolean") {
        onMessageReacted(messageId, emoji, data.active);
        setReactFor(null);
      } else if (res.status === 401) {
        setErr("Session expired — sign in again to react.");
        onAuthLost();
      } else if (res.status === 429) {
        setErr("Easy — give reactions a second and try again.");
      } else if (res.status === 503) {
        setErr("Reactions are unavailable right now. Try again shortly.");
      } else {
        setErr("Could not save that reaction. Try again.");
      }
    } catch {
      setErr("Network error — that reaction wasn't saved.");
    } finally {
      setReactBusy(false);
    }
  }

  /* A question/extra shared from the feed lands in this composer tray */
  useEffect(() => {
    if (!pending || pending.nonce === pendingNonce.current) return;
    pendingNonce.current = pending.nonce;
    addAttachment(pending.attachment);
    onPendingTaken();
    window.setTimeout(() => taRef.current?.focus(), 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  /* Clean up an in-flight recording when leaving the tab */
  useEffect(
    () => () => {
      const h = recRef.current;
      if (!h) return;
      h.cancel = true;
      window.clearInterval(h.tick);
      window.clearTimeout(h.cap);
      try {
        if (h.rec.state !== "inactive") h.rec.stop();
      } catch {
        /* already stopped */
      }
      h.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          /* ignore */
        }
      });
      recRef.current = null;
    },
    []
  );

  function addAttachment(a: ClubAttachment) {
    const prev = attsRef.current;
    if (a.kind === "question" && prev.some((x) => x.kind === "question" && x.questionId === a.questionId)) {
      setSheetOpen(false);
      return;
    }
    if (a.kind === "extra" && prev.some((x) => x.kind === "extra" && x.extraType === a.extraType && x.id === a.id)) {
      setSheetOpen(false);
      return;
    }
    if (a.kind === "voice" && prev.some((x) => x.kind === "voice")) {
      setErr("One voice note per message — send this one first.");
      return;
    }
    if (prev.length >= MAX_ATTACHMENTS) {
      setErr(`Up to ${MAX_ATTACHMENTS} attachments per message.`);
      return;
    }
    setAtts([...prev, a]);
    setSheetOpen(false);
    setErr("");
    window.setTimeout(() => taRef.current?.focus(), 30);
  }

  function removeAttachment(i: number) {
    setAtts(attsRef.current.filter((_, k) => k !== i));
    setErr("");
  }

  function startReply(m: ClubMessage) {
    setReplyTo(m);
    setSheetOpen(false);
    window.setTimeout(() => taRef.current?.focus(), 30);
  }

  function resizeTextarea() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(96, Math.max(24, ta.scrollHeight))}px`;
  }

  async function startRecording() {
    if (!canPost || recording) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setErr("Voice notes aren't supported in this browser. Attach a question or note instead.");
      return;
    }
    setErr("");
    setSheetOpen(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickRecorderMime();
      let rec: MediaRecorder;
      /* 32 kbps voice keeps a full 60 s note inside the attachment cap. */
      const opts: MediaRecorderOptions = mime
        ? { mimeType: mime, audioBitsPerSecond: 32_000 }
        : { audioBitsPerSecond: 32_000 };
      try {
        rec = new MediaRecorder(stream, opts);
      } catch {
        try {
          rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        } catch {
          rec = new MediaRecorder(stream);
        }
      }
      const h: RecHandle = {
        rec,
        stream,
        chunks: [],
        startedAt: Date.now(),
        tick: 0,
        cap: 0,
        mime,
        cancel: false,
      };
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size) h.chunks.push(e.data);
      };
      rec.onstop = async () => {
        window.clearInterval(h.tick);
        window.clearTimeout(h.cap);
        stream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            /* ignore */
          }
        });
        recRef.current = null;
        setRecording(false);
        setRecSecs(0);
        if (h.cancel) return;
        try {
          const mimeOut = baseMime(rec.mimeType || mime || "audio/webm");
          if (!(CLUB_VOICE_MIMES as readonly string[]).includes(mimeOut)) {
            setErr("This browser recorded an unsupported audio format — try attaching a note instead.");
            return;
          }
          const blob = new Blob(h.chunks, { type: mimeOut });
          if (!blob.size) {
            setErr("Nothing was recorded — try again.");
            return;
          }
          const data = await blobToBase64(blob);
          if (!data || data.length > CLUB_VOICE_MAX_B64) {
            setErr("That voice note is too long — keep it under 60 seconds.");
            return;
          }
          const durationMs = Math.max(200, Math.min(CLUB_VOICE_MAX_MS, Date.now() - h.startedAt));
          addAttachment({ kind: "voice", mime: mimeOut, data, durationMs });
        } catch {
          setErr("Could not prepare that voice note. Try again.");
        }
      };
      recRef.current = h;
      rec.start(1000);
      setRecording(true);
      setRecSecs(0);
      h.tick = window.setInterval(() => {
        const elapsed = Date.now() - h.startedAt;
        setRecSecs(Math.floor(elapsed / 1000));
        if (elapsed >= CLUB_VOICE_MAX_MS && rec.state !== "inactive") rec.stop();
      }, 250);
      h.cap = window.setTimeout(() => {
        if (rec.state !== "inactive") rec.stop();
      }, CLUB_VOICE_MAX_MS + 250);
    } catch {
      setErr("Microphone access was blocked. Allow the mic in your browser, or attach a question or note instead.");
    }
  }

  function stopRecording(cancel: boolean) {
    const h = recRef.current;
    if (!h) return;
    h.cancel = cancel;
    try {
      if (h.rec.state !== "inactive") h.rec.stop();
    } catch {
      recRef.current = null;
      setRecording(false);
      setRecSecs(0);
    }
  }

  async function send() {
    if (busy) return;
    const body = text.trim();
    const attsToSend = attsRef.current;
    if (!body && !attsToSend.length) return;
    if (!room.loaded) return;
    if (room.socialUnavailable) {
      setErr("Live chat needs chat storage, which this deployment doesn't have connected yet.");
      return;
    }
    if (!room.signedIn) {
      setErr("Sign in to post in the club chat.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group: slug,
          action: "message",
          body,
          ...(replyTo ? { parentId: replyTo.id } : {}),
          attachments: attsToSend,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: ClubMessage; error?: string };
      if (res.ok && data.message) {
        const msg: ClubMessage = {
          ...data.message,
          name: data.message.name || room.me || "You",
          mine: true,
          attachments: Array.isArray(data.message.attachments) ? data.message.attachments : attsToSend,
        };
        onMessageSent(msg);
        setText("");
        setAtts([]);
        setReplyTo(null);
        if (taRef.current) taRef.current.style.height = "24px";
      } else if (res.status === 401) {
        setErr("Session expired — sign in again to post.");
        onAuthLost();
      } else if (res.status === 503) {
        setErr("Chat storage isn't connected on this deployment right now — the message wasn't sent.");
        onRefresh();
      } else if (res.status === 429) {
        setErr("You're sending messages quickly — give it a minute and try again.");
      } else if (res.status === 413) {
        setErr("That message is too large — shorten the voice note or remove an attachment.");
      } else if (res.status === 400) {
        setErr("That message had nothing the room could store — add text or an attachment.");
      } else {
        setErr("Could not send that message. Try again.");
      }
    } catch {
      setErr("Network error — the message didn't send. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function onComposerKey(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!busy) void send();
    }
  }

  async function tagQuestion(questionId: string) {
    if (tagBusy) return;
    setTagBusy(questionId);
    setErr("");
    const problem = await onTagQuestion(questionId);
    setTagBusy(null);
    if (problem) setErr(problem);
    else toast("Question tagged in this club.");
  }

  function renderAttachment(a: ClubAttachment, key: number) {
    if (a.kind === "voice") {
      return <VoiceNote key={key} mime={a.mime} data={a.data} durationMs={a.durationMs} />;
    }
    if (a.kind === "note") {
      return (
        <div className="cw-att cw-att-note" key={key}>
          <span className="cw-att-chip mono">NOTE</span>
          <strong className="cw-att-title">{a.title}</strong>
          <p className="cw-att-text">{a.text}</p>
        </div>
      );
    }
    if (a.kind === "video") {
      return (
        <a className="cw-att cw-att-video" key={key} href={a.url} target="_blank" rel="noreferrer noopener">
          {a.youtubeId ? (
            <span className="cw-video-thumb" aria-hidden="true">
              <img src={`https://i.ytimg.com/vi/${a.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" />
              <span className="cw-video-play">▶</span>
            </span>
          ) : null}
          <span className="cw-att-video-meta">
            <span className="cw-att-chip mono">{a.youtubeId ? "VIDEO · YOUTUBE" : "VIDEO"}</span>
            <strong className="cw-att-title">{a.title}</strong>
            <span className="cw-att-link">Watch link ↗</span>
          </span>
        </a>
      );
    }
    if (a.kind === "question") {
      const q = questionById.get(a.questionId);
      const inClub = Boolean(q);
      const tagged = taggedIds.has(a.questionId);
      return (
        <div className="cw-att cw-att-question" key={key}>
          <span className="cw-att-chip mono">
            QUESTION{q ? ` · ${questionKind(q).toUpperCase()}` : ""}
          </span>
          <p className="cw-att-stem">{a.stem || q?.stem || "Shared question"}</p>
          <div className="cw-att-actions">
            {inClub ? (
              <button
                type="button"
                className="cw-att-btn"
                onClick={() => onSwitchFeed({ questionId: a.questionId })}
              >
                Open in feed →
              </button>
            ) : null}
            {tagged ? (
              <span className="cw-att-tagged mono">✓ TAGGED IN CLUB</span>
            ) : (
              <button
                type="button"
                className="cw-att-btn"
                onClick={() => void tagQuestion(a.questionId)}
                disabled={!canPost || tagBusy === a.questionId}
                title={canPost ? "Add this question to the club's tagged set" : "Sign in to tag questions"}
              >
                {tagBusy === a.questionId ? "Tagging…" : "Tag in club"}
              </button>
            )}
          </div>
        </div>
      );
    }
    const local = clubExtraKeys.has(`${a.extraType}:${a.id}`);
    return (
      <div className="cw-att cw-att-extra" key={key}>
        <span className="cw-att-chip mono">{EXTRA_LABEL[a.extraType].toUpperCase()}</span>
        <strong className="cw-att-title">{a.title}</strong>
        <div className="cw-att-actions">
          {local ? (
            <button
              type="button"
              className="cw-att-btn"
              onClick={() => onSwitchFeed({ extraType: a.extraType, extraId: a.id })}
            >
              Open in club feed →
            </button>
          ) : (
            <a className="cw-att-btn" href={a.href}>
              Open {EXTRA_LABEL[a.extraType].toLowerCase()} →
            </a>
          )}
        </div>
      </div>
    );
  }

  const hasDraft = Boolean(text.trim()) || atts.length > 0;
  const placeholder = !room.loaded
    ? "Connecting to the club chat…"
    : room.error
      ? "Chat is unavailable right now"
      : room.socialUnavailable
        ? "Chat storage isn't connected yet"
        : !room.signedIn
          ? "Sign in to message the club"
          : "Message the club…";

  let lastDay = "";

  return (
    <div
      className="cw-chat"
      data-loaded={room.loaded ? "1" : "0"}
      data-signed-in={room.signedIn ? "1" : "0"}
      data-social={room.socialUnavailable ? "1" : "0"}
    >
      <div className="cw-chat-toolbar">
        <div className="cw-chat-col cw-toolbar-in">
          <label className="cw-search">
            <span className="cw-search-ico" aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search messages, questions, notes…"
              aria-label="Search messages, questions and notes in this club"
            />
            {query ? (
              <button type="button" className="cw-search-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                ✕
              </button>
            ) : null}
          </label>
          <div className="cw-filters" role="group" aria-label="Filter messages">
            {MESSAGE_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className="cw-filter"
                data-active={filter === f.key ? "1" : "0"}
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          {filtering ? (
            <span className="cw-toolbar-count mono" aria-live="polite">
              {visibleMessages.length}/{room.messages.length}
            </span>
          ) : null}
        </div>
      </div>

      <div
        className="cw-chat-scroll"
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label={`${title} chat messages`}
        onScroll={handleScroll}
      >
        <div className="cw-chat-col">
          {!room.loaded ? (
            <p className="cw-chat-connecting" role="status">
              Connecting to the club chat…
            </p>
          ) : null}

          {room.error ? (
            <div className="cw-notice cw-notice-warn" role="alert">
              <span>Couldn&apos;t load the chat room right now.</span>
              <button type="button" className="cw-notice-btn" onClick={onRefresh} disabled={refreshing}>
                {refreshing ? "Retrying…" : "Retry"}
              </button>
            </div>
          ) : null}

          {room.loaded && !room.error && room.socialUnavailable ? (
            <div className="cw-notice cw-notice-warn" role="status">
              <span>
                Live chat isn&apos;t connected on this deployment yet, so messages, voice notes and tags can&apos;t be
                stored. The club feed and its questions still work.
              </span>
            </div>
          ) : null}

          {room.loaded && !room.error && !room.socialUnavailable && !room.signedIn ? (
            <div className="cw-notice cw-notice-soft" role="status">
              <span>
                Viewing as a guest — <Link href="/login">sign in</Link> to send messages, voice notes and tag questions.
              </span>
            </div>
          ) : null}

          {room.leaders.length > 0 ? (
            <section className="cw-leaders" aria-label="Club leaderboard">
              <p className="mono cw-leaders-kicker">LEADERBOARD</p>
              <ol>
                {room.leaders.slice(0, 5).map((l) => (
                  <li key={l.userId}>
                    <span className="cw-leaders-name" style={{ color: colorFor(l.name) }}>
                      {l.mine ? "You" : l.name}
                    </span>
                    <span className="mono">
                      {l.correct} correct · {l.attempts} {l.attempts === 1 ? "try" : "tries"}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {room.loaded && !room.error && room.messages.length === 0 ? (
            <div className="cw-empty">
              <span className="cw-empty-ico" aria-hidden="true">
                💬
              </span>
              <p className="cw-empty-title">No messages yet</p>
              <p className="cw-empty-text">
                {room.signedIn && !room.socialUnavailable
                  ? "Say hello, ask about a step, or share a question from the club feed so everyone can work on it here."
                  : "When members start talking, their messages, voice notes and shared questions show up here."}
              </p>
              <button type="button" className="cw-empty-btn" onClick={() => onSwitchFeed()}>
                Browse the club feed →
              </button>
            </div>
          ) : null}

          {room.loaded && !room.error && room.messages.length > 0 && visibleMessages.length === 0 ? (
            <div className="cw-empty cw-empty-filter">
              <p className="cw-empty-title">No messages match.</p>
              <p className="cw-empty-text">
                {query.trim()
                  ? `Nothing matches “${query.trim()}”${filter !== "all" ? ` in ${filter}` : ""}.`
                  : `No ${filter} messages yet.`}
              </p>
              <button type="button" className="cw-empty-btn" onClick={clearFilters}>
                Clear search &amp; filters
              </button>
            </div>
          ) : null}

          {visibleMessages.map((m) => {
            const day = fmtDay(m.at);
            const showDay = day && day !== lastDay;
            if (showDay) lastDay = day;
            const parent = m.parentId ? room.messages.find((x) => x.id === m.parentId) : null;
            const quote = m.parentId
              ? parent
                ? { name: parent.mine ? "You" : parent.name, text: previewOfMessage(parent) }
                : { name: "Earlier message", text: "Message above" }
              : null;
            const isLong = m.body.length > 320;
            const isExpanded = expanded.has(m.id);
            const bodyText = isLong && !isExpanded ? `${m.body.slice(0, 280).trimEnd()}…` : m.body;
            const jumped = highlightId === m.id;
            return (
              <div key={m.id} className="cw-msg-wrap">
                {showDay ? (
                  <div className="cw-day" aria-hidden="true">
                    <span className="mono">{day}</span>
                  </div>
                ) : null}
                <div
                  className={`cw-row cw-msg${m.mine ? " is-mine" : ""}${jumped ? " is-highlight" : ""}`}
                  data-mine={m.mine ? "1" : "0"}
                  data-msg-id={m.id}
                >
                  {!m.mine ? (
                    <span className="cw-avatar-sm" style={{ background: colorFor(m.name) }} aria-hidden="true">
                      {initialsOf(m.name)}
                    </span>
                  ) : null}
                  <div className="cw-bubble">
                    {quote ? (
                      <button
                        type="button"
                        className="cw-quote"
                        title="Jump to the original message"
                        onClick={() => {
                          if (m.parentId) jumpToMessage(m.parentId);
                        }}
                      >
                        <span className="cw-quote-name" style={{ color: colorFor(quote.name) }}>
                          {quote.name}
                        </span>
                        <span className="cw-quote-text">{quote.text}</span>
                      </button>
                    ) : null}
                    {!m.mine ? (
                      <span className="cw-author" style={{ color: colorFor(m.name) }}>
                        {m.name}
                      </span>
                    ) : null}
                    {m.attachments.length ? (
                      <div className="cw-atts">{m.attachments.map((a, i) => renderAttachment(a, i))}</div>
                    ) : null}
                    {m.body ? (
                      <>
                        <p className="cw-text">{renderMentions(bodyText)}</p>
                        {isLong ? (
                          <button
                            type="button"
                            className="cw-more-btn"
                            onClick={() => toggleExpanded(m.id)}
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? "Show less" : "Show more"}
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    <div className="cw-react-row">
                      {(m.reactions ?? []).map((r) => (
                        <button
                          key={r.emoji}
                          type="button"
                          className="cw-react-chip"
                          data-mine={r.mine ? "1" : "0"}
                          disabled={reactBusy || !room.signedIn || room.socialUnavailable}
                          aria-pressed={r.mine}
                          aria-label={`${r.emoji} ${r.count} ${r.count === 1 ? "reaction" : "reactions"}${r.mine ? ", including yours" : ""}`}
                          title={room.signedIn ? (r.mine ? "Remove your reaction" : "React with " + r.emoji) : "Sign in to react"}
                          onClick={() => void toggleReaction(m.id, r.emoji)}
                        >
                          <span aria-hidden="true">{r.emoji}</span>
                          <span className="cw-react-count">{r.count}</span>
                        </button>
                      ))}
                      {room.signedIn && !room.socialUnavailable ? (
                        <button
                          type="button"
                          className="cw-react-add"
                          aria-label="Add a reaction"
                          title="React"
                          aria-expanded={reactFor === m.id}
                          onClick={() => setReactFor((cur) => (cur === m.id ? null : m.id))}
                        >
                          <span aria-hidden="true">☺</span>
                        </button>
                      ) : null}
                      {reactFor === m.id ? (
                        <div className="cw-react-pop" role="group" aria-label="Pick a reaction">
                          {CLUB_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              className="cw-react-opt"
                              aria-label={`React with ${emoji}`}
                              disabled={reactBusy}
                              onClick={() => void toggleReaction(m.id, emoji)}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <span className="cw-meta mono">
                      {fmtTime(m.at)}
                      {m.mine ? " ✓✓" : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="cw-reply-btn"
                    aria-label={`Reply to ${m.mine ? "your" : `${m.name}'s`} message`}
                    title="Reply"
                    onClick={() => startReply(m)}
                  >
                    ↩
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {room.loaded && visibleMessages.length > 0 && (unseenBelow > 0 || !atBottom) ? (
        <button type="button" className="cw-jump-latest" onClick={scrollToLatest}>
          <span aria-hidden="true">↓</span>{" "}
          {unseenBelow > 0 ? `${unseenBelow} new message${unseenBelow === 1 ? "" : "s"}` : "Jump to latest"}
        </button>
      ) : null}

      <div className="cw-compose">
        <div className="cw-chat-col">
          {sheetOpen && canPost ? (
            <AttachSheet
              questions={questions}
              extras={extras}
              onAdd={addAttachment}
              onClose={() => setSheetOpen(false)}
            />
          ) : null}

          {replyTo ? (
            <div className="cw-reply-preview">
              <div className="cw-reply-preview-text">
                <span className="cw-quote-name">
                  Replying to {replyTo.mine ? "yourself" : replyTo.name}
                </span>
                <span className="cw-quote-text">{previewOfMessage(replyTo)}</span>
              </div>
              <button type="button" className="cw-mini-btn" aria-label="Cancel reply" onClick={() => setReplyTo(null)}>
                ✕
              </button>
            </div>
          ) : null}

          {atts.length > 0 ? (
            <div className="cw-tray" aria-label="Attachments ready to send">
              {atts.map((a, i) => (
                <div className="cw-tray-item" key={`${a.kind}-${i}`}>
                  {a.kind === "voice" ? (
                    <VoiceNote mime={a.mime} data={a.data} durationMs={a.durationMs} />
                  ) : (
                    <span className="cw-tray-label">{attachmentLabel(a)}</span>
                  )}
                  <button
                    type="button"
                    className="cw-mini-btn"
                    aria-label={`Remove ${attachmentLabel(a)}`}
                    onClick={() => removeAttachment(i)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {err ? (
            <p className="cw-err" role="alert">
              {err}
            </p>
          ) : null}

          {recording ? (
            <div className="cw-rec" role="status">
              <span className="cw-rec-dot" aria-hidden="true" />
              <span className="cw-rec-label mono">Recording voice note · {fmtDur(recSecs * 1000)}</span>
              <button type="button" className="cw-rec-cancel" onClick={() => stopRecording(true)}>
                Cancel
              </button>
              <button type="button" className="cw-rec-stop" onClick={() => stopRecording(false)}>
                Stop
              </button>
            </div>
          ) : (
            <div className="cw-composer">
              <button
                type="button"
                className="cw-icon-btn cw-attach-btn"
                aria-label="Attach a question, lab, note or link"
                title="Attach"
                disabled={!canPost}
                onClick={() => setSheetOpen((v) => !v)}
              >
                ＋
              </button>
              <textarea
                ref={taRef}
                className="cw-input cw-composer-input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  resizeTextarea();
                }}
                onKeyDown={onComposerKey}
                placeholder={placeholder}
                rows={1}
                maxLength={600}
                disabled={!canPost}
                aria-label="Message the club"
              />
              {hasDraft ? (
                <button
                  type="button"
                  className="cw-send"
                  onClick={() => void send()}
                  disabled={!canPost || busy}
                  aria-label="Send message"
                >
                  {busy ? "…" : "Send"}
                </button>
              ) : (
                <button
                  type="button"
                  className="cw-icon-btn cw-voice-btn"
                  aria-label="Record a voice note"
                  title="Voice note"
                  disabled={!canPost}
                  onClick={() => void startRecording()}
                >
                  🎙
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
