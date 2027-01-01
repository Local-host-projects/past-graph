"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ClubChat, { type PendingAttachment } from "./ClubChat";
import ClubFeed, { type ClubFeedFocus } from "./ClubFeed";
import { extrasForTopics } from "@/lib/club-extras";
import type {
  ClubAttachment,
  ClubGroup,
  ClubLeader,
  ClubMessage,
  ClubRoomState,
  ClubTag,
} from "@/lib/clubs";
import type { GoalClubGroup, GoalClubQuestion } from "@/lib/goal-clubs";
import { recordFeedSearch, recordFeedSignal, saveGoalClub } from "@/lib/feed-signals";

/**
 * Club workspace — one club, two separate surfaces:
 *   Chat : a paper-and-ink study room for talking, reacting, voice notes and
 *          sharing items
 *   Feed : a regular-feed-style snap walk of the club's blended questions
 * A tab control on the right switches between them; chat never sits in the
 * feed scroll.
 */

type View = "feed" | "chat";

type Props = {
  slug: string;
  initialGroup: ClubGroup;
  goal: GoalClubGroup;
  initialQuestions: GoalClubQuestion[];
  /** goal clubs are prompt-built; topic clubs are single-topic rooms */
  mode?: "goal" | "topic";
};

const EMPTY_ROOM: ClubRoomState = {
  loaded: false,
  signedIn: false,
  me: "",
  socialUnavailable: false,
  messages: [],
  leaders: [],
  tags: [],
  error: null,
};

function initialsOf(title: string): string {
  const words = title.replace(/[^a-zA-Z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "PG";
  return (words[0][0] + (words[1]?.[0] ?? "")).toUpperCase();
}

export default function ClubWorkspace({
  slug,
  initialGroup,
  goal,
  initialQuestions,
  mode = "goal",
}: Props) {
  const [view, setView] = useState<View>("feed");
  const [questions, setQuestions] = useState<GoalClubQuestion[]>(initialQuestions);
  const [room, setRoomState] = useState<ClubRoomState>(EMPTY_ROOM);
  const roomRef = useRef<ClubRoomState>(EMPTY_ROOM);
  const [refreshing, setRefreshing] = useState(false);
  const [feedProgress, setFeedProgress] = useState({ i: 0, total: initialQuestions.length });
  const [pending, setPending] = useState<PendingAttachment | null>(null);
  const [focus, setFocus] = useState<ClubFeedFocus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimer = useRef<number | null>(null);
  const loadSeq = useRef(0);
  const loadingRef = useRef(false);
  const pendingNonce = useRef(0);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    []
  );

  const patchRoom = useCallback((patch: Partial<ClubRoomState>) => {
    setRoomState((prev) => {
      const next = { ...prev, ...patch };
      roomRef.current = next;
      return next;
    });
  }, []);

  const loadRoom = useCallback(
    async (manual = false) => {
      if (loadingRef.current && !manual) return;
      loadingRef.current = true;
      if (manual) setRefreshing(true);
      const seq = ++loadSeq.current;

      const attempt = async (timeoutMs: number): Promise<Record<string, unknown>> => {
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
        try {
          const res = await fetch(`/api/clubs/group?group=${encodeURIComponent(slug)}`, {
            signal: ctrl.signal,
            cache: "no-store",
          });
          if (!res.ok) throw new Error(`http_${res.status}`);
          const data = (await res.json()) as Record<string, unknown>;
          if (!data || data.ok !== true) throw new Error("bad_payload");
          return data;
        } finally {
          window.clearTimeout(timer);
        }
      };

      try {
        let data: Record<string, unknown>;
        try {
          data = await attempt(18_000);
        } catch {
          data = await attempt(10_000);
        }
        if (seq !== loadSeq.current) return;
        const messages = Array.isArray(data.messages) ? (data.messages as ClubMessage[]) : [];
        const leaders = Array.isArray(data.leaders) ? (data.leaders as ClubLeader[]) : [];
        const tags = Array.isArray(data.tags) ? (data.tags as ClubTag[]) : [];
        patchRoom({
          loaded: true,
          signedIn: Boolean(data.signedIn),
          me: typeof data.me === "string" ? data.me : "",
          socialUnavailable: Boolean(data.socialUnavailable),
          messages,
          leaders,
          tags,
          error: null,
        });
        if (Array.isArray(data.questions) && data.questions.length) {
          const qs = data.questions as GoalClubQuestion[];
          /* Only accept complete rows so a public-only fallback response
             never replaces the complete playlist we already have. */
          const complete = qs.filter((q) => Boolean(q && typeof q.answer === "string" && q.answer.trim()));
          if (complete.length) setQuestions((prev) => (complete.length >= prev.length ? complete : prev));
        }
      } catch {
        if (seq !== loadSeq.current) return;
        patchRoom({ loaded: true, error: "room_unreachable" });
      } finally {
        if (seq === loadSeq.current) {
          loadingRef.current = false;
          if (manual) setRefreshing(false);
        }
      }
    },
    [patchRoom, slug]
  );

  /* First load + remember the goal on this device (goal clubs only). */
  useEffect(() => {
    void loadRoom();
    if (mode !== "goal") return;
    try {
      saveGoalClub({
        slug,
        prompt: goal.prompt,
        title: goal.title,
        topics: goal.topics.map((t) => t.key),
      });
      if (goal.prompt) recordFeedSearch(goal.prompt);
    } catch {
      /* storage unavailable */
    }
  }, [goal, loadRoom, mode, slug]);

  /* Deep links: ?tab=chat opens the room, ?q=<id> / ?x=<type:id> opens the feed there. */
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("tab") === "chat") setView("chat");
      const q = sp.get("q");
      const x = sp.get("x");
      if (q) {
        setFocus({ nonce: Date.now(), questionId: q });
      } else if (x) {
        const i = x.indexOf(":");
        if (i > 0) {
          setFocus({ nonce: Date.now(), extraType: x.slice(0, i), extraId: x.slice(i + 1) });
        }
      }
    } catch {
      /* ignore malformed URL */
    }
  }, [slug]);

  /* Keep ?tab=chat in the address bar so the view is shareable / refreshable. */
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (view === "chat") url.searchParams.set("tab", "chat");
      else url.searchParams.delete("tab");
      const next = `${url.pathname}${url.search}${url.hash}`;
      if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState(null, "", next);
      }
    } catch {
      /* history unavailable */
    }
  }, [view]);

  const openChat = useCallback(() => setView("chat"), []);
  const openFeed = useCallback((target?: { questionId?: string; extraType?: string; extraId?: string }) => {
    if (target && (target.questionId || (target.extraType && target.extraId))) {
      setFocus({ nonce: Date.now(), ...target });
    }
    setView("feed");
  }, []);

  const onShareToChat = useCallback(
    (a: ClubAttachment) => {
      setPending({ nonce: ++pendingNonce.current, attachment: a });
      setView("chat");
      showToast("Ready in your chat message — add a note or hit Send.");
    },
    [showToast]
  );
  const onPendingTaken = useCallback(() => setPending(null), []);
  const onFocusHandled = useCallback(() => setFocus(null), []);
  const onProgress = useCallback((i: number, total: number) => {
    setFeedProgress((prev) => (prev.i === i && prev.total === total ? prev : { i, total }));
  }, []);

  const onMessageSent = useCallback(
    (m: ClubMessage) => {
      setRoomState((prev) => {
        const next = { ...prev, messages: [...prev.messages, m] };
        roomRef.current = next;
        return next;
      });
    },
    []
  );

  const onMessageReacted = useCallback((messageId: string, emoji: string, active: boolean) => {
    setRoomState((prev) => {
      let changed = false;
      const messages = prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        changed = true;
        const current = m.reactions ?? [];
        const existing = current.find((r) => r.emoji === emoji);
        let reactions = current;
        if (active) {
          if (existing) {
            reactions = current.map((r) =>
              r.emoji === emoji ? { ...r, count: r.mine ? r.count : r.count + 1, mine: true } : r
            );
          } else {
            reactions = [...current, { emoji, count: 1, mine: true }];
          }
        } else if (existing) {
          reactions = current
            .map((r) =>
              r.emoji === emoji ? { ...r, count: r.mine ? Math.max(0, r.count - 1) : r.count, mine: false } : r
            )
            .filter((r) => r.count > 0);
        }
        return { ...m, reactions };
      });
      if (!changed) return prev;
      const next = { ...prev, messages };
      roomRef.current = next;
      return next;
    });
  }, []);

  const onAuthLost = useCallback(() => {
    void loadRoom(true);
  }, [loadRoom]);

  const tagQuestion = useCallback(
    async (questionId: string): Promise<string | null> => {
      const r = roomRef.current;
      if (r.socialUnavailable) return "Tagging needs chat storage, which this deployment doesn't have connected yet.";
      if (!r.signedIn) return "Sign in to tag questions.";
      try {
        const res = await fetch("/api/clubs/group", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ group: slug, action: "tag", questionId }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; tag?: ClubTag; error?: string };
        if (res.ok && data.ok && data.tag) {
          const tag = data.tag;
          setRoomState((prev) => {
            const next: ClubRoomState = {
              ...prev,
              tags: [...prev.tags.filter((t) => t.questionId !== tag.questionId), tag],
            };
            roomRef.current = next;
            return next;
          });
          return null;
        }
        if (res.status === 401) return "Session expired — sign in again to tag questions.";
        if (res.status === 429) return "You're tagging quickly — give it a minute.";
        if (res.status === 503) return "Tagging needs chat storage, which this deployment doesn't have connected yet.";
        return "Could not tag that question. Try again.";
      } catch {
        return "Network error — the question wasn't tagged.";
      }
    },
    [slug]
  );

  async function shareClub() {
    const url = `${location.origin}/clubs/${slug}`;
    try {
      if (navigator.share) await navigator.share({ url, title: `${goal.title} — ${mode === "topic" ? "topic club" : "goal club"} on Past Graph` });
      else {
        await navigator.clipboard.writeText(url);
        showToast("Club link copied — send it to your class.");
      }
    } catch {
      showToast("Couldn't share — the link is in the address bar.");
    }
    if (mode === "goal") {
      recordFeedSignal("goal", goal.topics[0]?.topic ?? "", goal.topics[0]?.subject ?? "");
    }
  }

  const extras = useMemo(() => extrasForTopics(goal.topics.map((t) => t.key)), [goal.topics]);

  const subtitle =
    view === "chat"
      ? `Club Chat · ${room.messages.length} message${room.messages.length === 1 ? "" : "s"}`
      : `Club Feed · ${feedProgress.total ? `${Math.min(feedProgress.i + 1, feedProgress.total)} / ${feedProgress.total}` : "0 / 0"}`;

  return (
    <div
      className="cw reels feed-dark"
      data-view={view}
      data-club-slug={slug}
      data-club-mode={mode}
      data-qcount={questions.length}
    >
      <header className="cw-top">
        <Link href="/clubs" className="cw-back" aria-label="Back to all clubs">
          ← <span>Clubs</span>
        </Link>
        <div className="cw-id">
          <span className="cw-avatar" aria-hidden="true">
            {initialsOf(goal.title)}
          </span>
          <div className="cw-id-text">
            <h1 className="cw-title" title={goal.prompt || goal.title}>
              {goal.title}
            </h1>
            <p className="cw-sub mono">{subtitle}</p>
          </div>
        </div>
        <div className="cw-head-actions">
          {view === "chat" ? (
            <button
              type="button"
              className="cw-head-btn"
              aria-label="Refresh chat"
              title="Refresh chat"
              disabled={refreshing}
              onClick={() => void loadRoom(true)}
            >
              {refreshing ? "…" : "↻"}
            </button>
          ) : null}
          <button
            type="button"
            className="cw-head-btn cw-head-share"
            aria-label="Share club link"
            title="Share club link"
            onClick={() => void shareClub()}
          >
            ↗
          </button>
        </div>
      </header>

      <div className="cw-body">
        <div
          id="cw-panel-feed"
          role="tabpanel"
          aria-labelledby="cw-tab-feed"
          className={`cw-panel${view === "feed" ? "" : " cw-panel-off"}`}
          aria-hidden={view === "feed" ? undefined : true}
        >
          <ClubFeed
            slug={slug}
            mode={mode}
            goal={goal}
            questions={questions}
            extras={extras}
            room={room}
            active={view === "feed"}
            focus={focus}
            onFocusHandled={onFocusHandled}
            onProgress={onProgress}
            onShareToChat={onShareToChat}
            onOpenChat={openChat}
          />
        </div>
        <div
          id="cw-panel-chat"
          role="tabpanel"
          aria-labelledby="cw-tab-chat"
          className={`cw-panel${view === "chat" ? "" : " cw-panel-off"}`}
          aria-hidden={view === "chat" ? undefined : true}
        >
          <ClubChat
            slug={slug}
            title={goal.title}
            questions={questions}
            extras={extras}
            room={room}
            refreshing={refreshing}
            onRefresh={() => void loadRoom(true)}
            onSwitchFeed={openFeed}
            onTagQuestion={tagQuestion}
            onMessageSent={onMessageSent}
            onMessageReacted={onMessageReacted}
            onAuthLost={onAuthLost}
            pending={pending}
            onPendingTaken={onPendingTaken}
            toast={showToast}
          />
        </div>
      </div>

      {/* Right-hand view switch: Chat <-> Feed. Positioned by CSS on the
          right edge (desktop middle; phone top-right inside the header band). */}
      <div className="cw-switch" role="tablist" aria-label="Club view" aria-orientation="vertical">
        <button
          type="button"
          role="tab"
          id="cw-tab-chat"
          aria-selected={view === "chat"}
          aria-controls="cw-panel-chat"
          className="cw-tab cw-tab-chat"
          data-on={view === "chat" ? "1" : "0"}
          onClick={openChat}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.7c-.6.5-1.4 0-1.4-.7V16A2.5 2.5 0 0 1 4 13.5v-8Z"
              fill="currentColor"
            />
          </svg>
          <span>Chat</span>
        </button>
        <button
          type="button"
          role="tab"
          id="cw-tab-feed"
          aria-selected={view === "feed"}
          aria-controls="cw-panel-feed"
          className="cw-tab cw-tab-feed"
          data-on={view === "feed" ? "1" : "0"}
          onClick={() => setView("feed")}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
            <path
              d="M5 4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15Zm3 3v2.2h8V7.5H8Zm0 4.4v2.2h8v-2.2H8Zm0 4.4v2.2h5v-2.2H8Z"
              fill="currentColor"
            />
          </svg>
          <span>Feed</span>
        </button>
      </div>

      {toast ? (
        <div className="cw-toast cw-toast-top" role="status">
          <span className="mono chip chip-soft">{toast}</span>
        </div>
      ) : null}

      {/* keep initials helper referenced for future club avatars */}
      <span className="sr-only" aria-hidden="true">
        {initialsOf(initialGroup.topicName)}
      </span>
    </div>
  );
}
