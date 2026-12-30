"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { sfx, sfxInit } from "@/lib/sfx";
import type { Question } from "@/lib/types";
import { isLocked, maxTries, triesLeft } from "@/lib/attempts";
import QuestionView from "./QuestionView";
import FeedStepCard from "./FeedStepCard";
import TrailSlide from "./steps/TrailSlide";
import RoleplaySlide from "./steps/RoleplaySlide";
import ReactionSlide from "./ReactionSlide";
import { TRAIL_ITEMS } from "@/lib/step-feed-data";
import { ROLE_SCENARIOS } from "@/lib/roleplay-feed-scenarios";
import { LIVE_REACTIONS } from "@/lib/feed-extras";
import { attachmentForExtra, EXTRA_LABEL, type ShareableExtra } from "@/lib/club-extras";
import type { ClubAttachment, ClubRoomState } from "@/lib/clubs";
import type { GoalClubGroup, GoalClubQuestion } from "@/lib/goal-clubs";
import { recordFeedSignal } from "@/lib/feed-signals";

/**
 * Club feed — the club's own practice walk.
 *
 * Same visual grammar and mechanics as /feed: one full-screen question per
 * snap, right-hand rail for save / follow / share, caption strip with the
 * reason it was picked. Blended questions come first in the club's order;
 * topic-matched authored role-plays / trails / live-3D reactions slot in
 * between them. "Send to chat" hands the current item to the club chat tab.
 */

export type ClubFeedFocus = {
  nonce: number;
  questionId?: string;
  extraType?: string;
  extraId?: string;
};

type Props = {
  slug: string;
  mode?: "goal" | "topic";
  goal?: GoalClubGroup;
  questions: GoalClubQuestion[];
  extras: ShareableExtra[];
  room: ClubRoomState;
  active: boolean;
  focus: ClubFeedFocus | null;
  onFocusHandled: () => void;
  onProgress: (index: number, total: number) => void;
  onShareToChat: (a: ClubAttachment) => void;
  onOpenChat: () => void;
};

type Slide =
  | { key: string; type: "question"; q: GoalClubQuestion }
  | { key: string; type: "extra"; x: ShareableExtra };

const MAX_EXTRAS_IN_FEED = 4;

const readMap = (key: string): Record<string, boolean> => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
};

const persistMap = (key: string, val: Record<string, boolean>) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* private mode */
  }
};

function asQuestion(q: GoalClubQuestion): Question {
  return {
    id: q.id,
    subject_slug: q.subject_slug,
    topic_slug: q.topic_slug,
    year: q.year,
    qnum: q.qnum,
    stem: q.stem,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
    kind: q.kind === "blanks" ? "blanks" : q.kind === "multi" ? "multi" : "single",
    steps: q.steps ?? null,
    difficulty: q.difficulty ?? 2,
    is_free: q.is_free !== false,
  };
}

function pretty(slug: string): string {
  return slug.replace(/-/g, " ");
}

export default function ClubFeed({
  slug,
  mode = "goal",
  goal,
  questions,
  extras,
  room,
  active,
  focus,
  onFocusHandled,
  onProgress,
  onShareToChat,
  onOpenChat,
}: Props) {
  const [idx, setIdx] = useState(0);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, { letter: string; correct: boolean; tries: number; locked: boolean }>
  >({});
  const [constructed, setConstructed] = useState<Record<string, boolean>>({});
  const constructedRef = useRef<Record<string, boolean>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    []
  );

  useEffect(() => {
    sfxInit();
    setSaved(readMap("pg_feed_saved"));
    setFollows(readMap("pg_feed_follows"));
  }, []);

  /* Blended questions first; authored extras slot in after every third
     question so the kinds vary without burying the club's own blend. */
  const slides = useMemo<Slide[]>(() => {
    const out: Slide[] = [];
    let ei = 0;
    const cap = Math.min(extras.length, MAX_EXTRAS_IN_FEED);
    questions.forEach((q, i) => {
      out.push({ key: `q:${q.id}`, type: "question", q });
      if (ei < cap && (i + 1) % 3 === 0) {
        const x = extras[ei++];
        out.push({ key: `x:${x.extraType}:${x.id}`, type: "extra", x });
      }
    });
    while (ei < cap) {
      const x = extras[ei++];
      out.push({ key: `x:${x.extraType}:${x.id}`, type: "extra", x });
    }
    return out;
  }, [questions, extras]);

  /* index bookkeeping + header progress */
  useEffect(() => {
    setIdx((cur) => Math.min(cur, Math.max(0, slides.length - 1)));
  }, [slides.length]);

  useEffect(() => {
    onProgress(Math.min(idx, Math.max(0, slides.length - 1)), slides.length);
  }, [idx, slides.length, onProgress]);

  /* Slide tracking */
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !slides.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.55) {
            const i = Number((entry.target as HTMLElement).dataset.i);
            if (Number.isFinite(i)) setIdx(i);
          }
        }
      },
      { root: el, threshold: [0.55] }
    );
    el.querySelectorAll<HTMLElement>(".cw-slide").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [slides.length]);

  const scrollTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, i));
      const el = scrollerRef.current?.querySelector<HTMLElement>(`.cw-slide[data-i="${next}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      setIdx(next);
      sfx("tick");
    },
    [slides.length]
  );

  /* Keyboard walk: arrows, J/K, N/P — same keys as the main feed. */
  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const k = e.key;
      if (k === "ArrowDown" || k === "j" || k === "J" || k === "n" || k === "N") {
        e.preventDefault();
        if (idx < slides.length - 1) scrollTo(idx + 1);
      } else if (k === "ArrowUp" || k === "k" || k === "K" || k === "p" || k === "P") {
        e.preventDefault();
        if (idx > 0) scrollTo(idx - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, idx, slides.length, scrollTo]);

  /* Jump requested by the chat ("Open in feed") or a ?q= / ?x= deep link. */
  useEffect(() => {
    if (!focus) return;
    const sc = scrollerRef.current;
    if (sc) {
      let sel = "";
      if (focus.questionId) sel = `[data-qid="${CSS.escape(focus.questionId)}"]`;
      else if (focus.extraType && focus.extraId) sel = `[data-extra="${CSS.escape(`${focus.extraType}:${focus.extraId}`)}"]`;
      const el = sel ? sc.querySelector<HTMLElement>(sel) : null;
      if (el) {
        el.scrollIntoView({ block: "start" });
        const i = Number((el as HTMLElement).dataset.i);
        if (Number.isFinite(i)) setIdx(i);
      } else {
        showToast("That item isn't in this club's feed — showing the start.");
      }
    }
    onFocusHandled();
  }, [focus, onFocusHandled, showToast, slides.length]);

  const markConstructed = useCallback((id: string) => {
    if (constructedRef.current[id]) return;
    constructedRef.current[id] = true;
    setConstructed((m) => ({ ...m, [id]: true }));
  }, []);

  const unmarkConstructed = useCallback((id: string) => {
    delete constructedRef.current[id];
    setConstructed((m) => {
      if (!m[id]) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
  }, []);

  const pick = useCallback(
    (qq: Question, letter: string) => {
      const prev = answers[qq.id];
      if (prev?.locked) return;
      if (prev && maxTries(qq) <= 1) return;
      const truth = qq.answer.trim().toUpperCase().replace(/\s/g, "");
      const correct = letter.trim().toUpperCase().replace(/\s/g, "") === truth;
      const tries = (prev?.tries ?? 0) + 1;
      const locked = isLocked(qq, tries, correct);
      setAnswers((m) => ({ ...m, [qq.id]: { letter, correct, tries, locked } }));
      sfx(correct ? "correct" : "wrong");
      recordFeedSignal("pick", qq.topic_slug, qq.subject_slug, correct);
      if (!correct && !locked) {
        const left = triesLeft(qq, tries);
        showToast(`Not quite — ${left} ${left === 1 ? "try" : "tries"} left on this builder.`);
      }
      /* Signed-in members also post the pick to the room leaderboard; a guest
         marks and explains locally without firing a doomed request. */
      if (room.loaded && room.signedIn && !room.socialUnavailable && !room.error) {
        void fetch("/api/clubs/group", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ group: slug, action: "solve", questionId: qq.id, picked: letter }),
        }).catch(() => {});
      }
    },
    [answers, room.error, room.loaded, room.signedIn, room.socialUnavailable, showToast, slug]
  );

  const onExtraComplete = useCallback(
    (score: number, log: string) => {
      const line = log.split(/\r?\n/)[0] ?? `score ${score}/100`;
      showToast(`Logged · ${line} (${score}/100)`);
    },
    [showToast]
  );

  function toggleIn(storageKey: string, setter: (f: (m: Record<string, boolean>) => Record<string, boolean>) => void, key: string) {
    setter((m) => {
      const next = { ...m, [key]: !m[key] };
      persistMap(storageKey, next);
      return next;
    });
  }

  async function share(s: Slide) {
    const url = `${location.origin}/clubs/${slug}${
      s.type === "question"
        ? `?q=${encodeURIComponent(s.q.id)}`
        : `?x=${encodeURIComponent(`${s.x.extraType}:${s.x.id}`)}`
    }`;
    const title = s.type === "question" ? "Past Graph — club question" : `${EXTRA_LABEL[s.x.extraType]}: ${s.x.title}`;
    try {
      if (navigator.share) {
        await navigator.share({ url, title });
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Link copied — paste it in your class group.");
      }
    } catch {
      showToast("Couldn't share — the link is in the address bar.");
    }
    sfx("open");
  }

  function sendToChat(s: Slide) {
    sfx("tick");
    if (s.type === "question") {
      onShareToChat({ kind: "question", questionId: s.q.id, stem: s.q.stem.slice(0, 260) });
    } else {
      onShareToChat(attachmentForExtra(s.x));
    }
  }

  function renderExtra(x: ShareableExtra): ReactNode {
    if (x.extraType === "trail") {
      const item = TRAIL_ITEMS.find((t) => t.id === x.id);
      if (item) return <TrailSlide item={item} onComplete={onExtraComplete} />;
    }
    if (x.extraType === "roleplay") {
      const item = ROLE_SCENARIOS.find((r) => r.id === x.id);
      if (item) return <RoleplaySlide scenario={item} onComplete={onExtraComplete} />;
    }
    if (x.extraType === "reaction") {
      const item = LIVE_REACTIONS.find((r) => r.id === x.id);
      if (item) return <ReactionSlide item={item} />;
    }
    return (
      <div className="slip p-5 pl-8 w-full max-w-md">
        <span className="chip chip-soft">{EXTRA_LABEL[x.extraType]}</span>
        <h3 className="display text-[20px] mt-2.5">{x.title}</h3>
        <a className="btn btn-secondary !py-2 !px-4 !text-[13px] mt-3 inline-flex" href={x.href}>
          Open →
        </a>
      </div>
    );
  }

  function rail(s: Slide, topic: string, subject: string) {
    const saveKey = s.type === "question" ? `q:${s.q.id}` : `x:${s.x.extraType}:${s.x.id}`;
    const followKey = `t:${topic}`;
    const labelStem = s.type === "question" ? s.q.stem.replace(/\s+/g, " ").slice(0, 70) : s.x.title;
    return (
      <div className="feed-rail">
        <button
          type="button"
          className="rail-btn"
          data-on={saved[saveKey] ? "1" : "0"}
          aria-pressed={Boolean(saved[saveKey])}
          aria-label={`Save ${s.type === "question" ? "question" : s.x.title}`}
          onClick={() => {
            sfx("tick");
            const nextOn = !saved[saveKey];
            toggleIn("pg_feed_saved", setSaved, saveKey);
            recordFeedSignal(nextOn ? "save" : "unsave", topic, subject);
          }}
        >
          {saved[saveKey] ? "★" : "☆"}
        </button>
        <span className="rail-cap">Save</span>

        <button
          type="button"
          className="rail-btn"
          data-on={follows[followKey] ? "1" : "0"}
          aria-pressed={Boolean(follows[followKey])}
          aria-label={`Follow ${pretty(topic) || "topic"}`}
          onClick={() => {
            sfx("tick");
            const nextOn = !follows[followKey];
            toggleIn("pg_feed_follows", setFollows, followKey);
            recordFeedSignal(nextOn ? "follow" : "unfollow", topic, subject);
          }}
        >
          {follows[followKey] ? "✓" : "+"}
        </button>
        <span className="rail-cap">Follow</span>

        <button
          type="button"
          className="rail-btn cw-rail-chat"
          aria-label={`Send to chat: ${labelStem}`}
          title="Share this in the club chat"
          onClick={() => sendToChat(s)}
        >
          ➤
        </button>
        <span className="rail-cap">Chat</span>

        <button type="button" className="rail-btn" aria-label="Share link" onClick={() => void share(s)}>
          ↗
        </button>
        <span className="rail-cap">Share</span>
      </div>
    );
  }

  if (!slides.length) {
    return (
      <div className="cw-feed cw-feed-empty" role="region" aria-label="Club feed">
        <div className="cw-feed-empty-card">
          <p className="mono cw-feed-empty-kicker">CLUB FEED</p>
          <h2>No questions in this club yet</h2>
          <p>The bank didn&apos;t return questions for these topics right now. Try again in a moment, or talk it through in the chat.</p>
          <div className="cw-feed-empty-actions">
            <button type="button" className="btn btn-secondary" onClick={onOpenChat}>
              Open club chat →
            </button>
            <Link className="btn btn-secondary" href="/clubs">
              ← All clubs
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="cw-feed"
      role="region"
      aria-label={`Club feed: ${goal?.title ?? "club questions"}`}
      data-slides={slides.length}
      data-view="feed"
    >
      <div
        ref={scrollerRef}
        className="reels-scroller cw-scroller"
        tabIndex={0}
        aria-label="Club feed slides — scroll or use arrow keys for the next question"
      >
        {slides.map((s, i) => {
          const isQ = s.type === "question";
          const q = isQ ? asQuestion(s.q) : null;
          const ans = q ? answers[q.id] : null;
          const topic = isQ ? s.q.topic_slug : s.x.topic;
          const subject = isQ ? s.q.subject_slug : s.x.subject;
          const reason = isQ
            ? mode === "topic"
              ? `Picked for ${pretty(topic)} — varied by kind, walked like the main practice feed.`
              : `Blended for your goal${goal ? ` “${goal.title}”` : ""} — ${pretty(topic)} round-robin, varied by kind.`
            : `${EXTRA_LABEL[s.x.extraType]} matched to ${pretty(topic)} — hands-on practice for this club.`;
          return (
            <section
              key={s.key}
              className="reel-section cw-slide"
              data-i={i}
              data-qid={isQ ? s.q.id : undefined}
              data-extra={isQ ? undefined : `${s.x.extraType}:${s.x.id}`}
              data-kind={isQ ? (Array.isArray(s.q.steps) && s.q.steps.length ? "steps" : s.q.kind) : `extra-${s.x.extraType}`}
              aria-label={isQ ? `Question ${i + 1} of ${slides.length}` : `${EXTRA_LABEL[s.x.extraType]}: ${s.x.title}`}
            >
              {s.type === "question" ? (
                <div className="reel-body reel-tight cw-q-body">
                  <QuestionView
                    q={q!}
                    compact
                    showSubject
                    answered={Boolean(ans)}
                    picked={ans?.letter ?? null}
                    locked={ans?.locked ?? false}
                    tries={ans?.tries ?? 0}
                    onPick={pick}
                    constructed={Boolean(constructed[s.q.id])}
                    onConstructed={markConstructed}
                    onRestart={unmarkConstructed}
                  />
                </div>
              ) : (
                <div className="reel-body feed-step-body">
                  <FeedStepCard>{renderExtra(s.x)}</FeedStepCard>
                </div>
              )}
              {rail(s, topic, subject)}
              <div className="feed-caption">
                <p className="mono text-[10.5px] tracking-[0.06em]" style={{ color: "rgba(245,240,228,0.55)" }}>
                  #{topic || "club"}
                  {subject ? ` · #${subject}` : ""}
                  {s.type === "question" && s.q.year ? ` · ${s.q.year}` : ""}
                  {s.type === "extra" ? ` · ${EXTRA_LABEL[s.x.extraType].toUpperCase()}` : ""}
                </p>
                <p className="mt-1 text-[12px]" style={{ color: "rgba(245,240,228,0.72)" }}>
                  {reason}
                </p>
              </div>
            </section>
          );
        })}
      </div>

      {toast ? (
        <div className="cw-toast" role="status">
          <span className="mono chip chip-soft">{toast}</span>
        </div>
      ) : null}
    </div>
  );
}
