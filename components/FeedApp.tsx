"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { sfx, sfxInit, isMuted } from "@/lib/sfx";
import type { Question, Step } from "@/lib/types";
import { isLocked, maxTries, triesLeft } from "@/lib/attempts";
import type { PreviewTarget } from "@/lib/connections";
import QuestionView from "./QuestionView";
import Link from "next/link";
import ContentPreview from "./ContentPreview";
import FeedTagClub from "./FeedTagClub";
import VideoDeck, { type DeckClip, type DeckVideo } from "./VideoDeck";
import TrailSlide from "./steps/TrailSlide";
import StorySlide from "./StorySlide";
import ReactionSlide from "./ReactionSlide";
import FeedStepCard from "./FeedStepCard";
import { TRAIL_ITEMS } from "@/lib/step-feed-data";
import { LIVE_REACTIONS } from "@/lib/feed-extras";
import { buildFeedSignalPayload, recordFeedSignal } from "@/lib/feed-signals";

/* clips: annotation slices surfaced by the ranker so a video slide reads
   sectionally — each chip is a watcher deep-link at that timestamp. */
type Clip = {
  t_start: number;
  t_end?: number;
  title: string;
  kind: string;
  sim_slug: string | null;
  article_slug: string | null;
  article_anchor_kind?: "full" | "section" | "quote" | null;
  article_anchor?: string | null;
  sim_anchor?: string | null;
};

type FeedItem = {
  type: "question" | "video" | "article" | "sim" | "trail" | "story" | "reaction";
  id?: string; slug?: string;
  subject_slug: string; topic_slug: string;
  year?: number; qnum?: number; stem?: string; kind?: string; is_free?: boolean; difficulty?: number;
  options?: { label: string; text: string }[] | null;
  answer?: string | null;
  explanation?: string | null;
  steps?: Step[] | null;
  youtube_id?: string; title?: string; channel?: string; blurb?: string; annotations?: number; clips?: Clip[];
  summary?: string; read_min?: number;
  kicker?: string;
  reason?: string;
};

type DailyBrief = {
  date: string;
  source: "gemini" | "daily";
  headline: string;
  note: string;
  suggestions: Array<{ subject: string; subject_name: string; type: string; why: string }>;
};

type SectionDef = { key: string; node: ReactNode; item?: FeedItem; deck?: FeedItem[] };

function itemKey(it: FeedItem) {
  if (it.type === "question") return `q:${it.id}`;
  if (it.type === "video") return `v:${it.id}`;
  if (it.type === "article") return `a:${it.slug}`;
  if (it.type === "trail") return `t:${it.id}`;
  if (it.type === "story") return `st:${it.id}`;
  if (it.type === "reaction") return `x:${it.id}`;
  return `sim:${it.slug}`;
}
function itemHref(it: FeedItem) {
  if (it.type === "question") return `/practice?mode=paper&subject=${it.subject_slug}&year=${it.year}&q=${it.id}&enter=1`;
  if (it.type === "video") return `/videos/${it.id}`;
  if (it.type === "article") return `/articles/${it.slug}`;
  if (it.type === "sim") return "/sims";
  if (it.type === "story") return `/practice?mode=stories&story=${it.id}&enter=1`;
  return `/feed#${it.type}-${it.id ?? ""}`;
}

/** a feed question becomes a real Question when the API shipped the answer data */
function asQuestion(it: FeedItem): Question | null {
  if (it.type !== "question" || !it.id || !it.stem || !it.options?.length || !it.answer) return null;
  return {
    id: it.id,
    subject_slug: it.subject_slug,
    topic_slug: it.topic_slug,
    year: it.year ?? 0,
    qnum: it.qnum ?? 0,
    stem: it.stem,
    options: it.options,
    answer: it.answer,
    explanation: it.explanation ?? "",
    kind: it.kind === "blanks" ? "blanks" : it.kind === "multi" ? "multi" : "single",
    steps: (it.steps as Step[] | null) ?? null,
    difficulty: it.difficulty ?? 2,
    is_free: it.is_free !== false,
  };
}

const readMap = (key: string): Record<string, boolean> => {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(key) ?? "{}") as Record<string, boolean>; } catch { return {}; }
};
const readLog = (): string[] => {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(window.localStorage.getItem("pg_feed_seen") ?? "[]") as string[]; } catch { return []; }
};
const persistMap = (key: string, val: Record<string, boolean>) => {
  try { window.localStorage.setItem(key, JSON.stringify(val)); } catch { /* private mode */ }
};
const persistLog = (val: string[]) => {
  try { window.localStorage.setItem("pg_feed_seen", JSON.stringify(val)); } catch { /* private mode */ }
};

export default function FeedApp() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [premium, setPremium] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [daily, setDaily] = useState<DailyBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0);
  const [saved, setSaved] = useState<Record<string, boolean>>(() => readMap("pg_feed_saved"));
  const [follows, setFollows] = useState<Record<string, boolean>>(() => readMap("pg_feed_follows"));
  const seenRef = useRef<string[]>(readLog());
  const [toast, setToast] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);
  const [deckActive, setDeckActive] = useState(0);
  const [seek, setSeek] = useState<{ videoId: string; t: number } | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sectionsRef = useRef<SectionDef[]>([]);

  /** feed-inline attempts: one pick for singles, two for builders */
  const [answers, setAnswers] = useState<Record<string, { letter: string; correct: boolean; tries: number; locked: boolean }>>({});
  const [constructed, setConstructed] = useState<Record<string, boolean>>({});
  const constructedRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    sfxInit();
    setSaved(readMap("pg_feed_saved"));
    setFollows(readMap("pg_feed_follows"));
    seenRef.current = readLog();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seen: seenRef.current.slice(-40), signals: buildFeedSignalPayload() }),
      });
      const data = (await res.json()) as {
        items?: Array<{ item: FeedItem; reason: string }>;
        premium?: boolean;
        signedIn?: boolean;
        attempted?: Record<string, { picked: string; correct: boolean; tries?: number }>;
        daily?: DailyBrief | null;
      };
      setPremium(Boolean(data.premium));
      setSignedIn(Boolean(data.signedIn));
      setDaily(data.daily ?? null);
      const items = (data.items ?? []).map((x, i) => {
        const it = x.item as FeedItem;
        return { ...it, reason: x.reason, id: it.type === "question" || it.type === "video" ? it.id ?? String(i) : it.id ?? it.slug ?? String(i) };
      });
      if (data.attempted && Object.keys(data.attempted).length) {
        /* server-owned prefill — the browser session may be invisible to the
           JS client (httpOnly cookies), so the answered map rides with the feed;
           the route says `picked`, the sheet says `letter` — normalise */
        const qById = new Map<string, Question>();
        for (const it of items) {
          const q = asQuestion(it);
          if (q) qById.set(q.id, q);
        }
        const norm: Record<string, { letter: string; correct: boolean; tries: number; locked: boolean }> = {};
        for (const [qid, v] of Object.entries(data.attempted)) {
          const q = qById.get(qid) ?? { kind: "single", steps: null };
          const tries = Math.max(1, v.tries ?? 1);
          norm[qid] = {
            letter: v.picked,
            correct: v.correct,
            tries,
            locked: isLocked(q, tries, v.correct),
          };
        }
        setAnswers((prev) => ({ ...norm, ...prev }));
      }
      setItems(items);
    } catch {
      setItems([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const feedPick = useCallback(
    async (qq: Question, letter: string) => {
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
        setToast(`Not quite — ${left} ${left === 1 ? "try" : "tries"} left on this builder.`);
        setTimeout(() => setToast(null), 2600);
      }
      /* persistence rides the server now: it owns the session (httpOnly
         cookies) and the answer key — the client only names its pick */
      try {
        await fetch("/api/attempt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question_id: qq.id, picked: letter }),
        });
      } catch {
        /* anonymous / offline: the answer stays local */
      }
    },
    [answers]
  );

  const markConstructed = useCallback((id: string) => {
    if (constructedRef.current[id]) return;
    constructedRef.current[id] = true;
    setConstructed((m) => ({ ...m, [id]: true }));
  }, []);
  /* Interactive extras log silently in the background. No "Logged" toast:
     the outcome already lives on the card; a short graffiti splash marks it. */
  const [graffiti, setGraffiti] = useState<string | null>(null);
  const onExtraComplete = useCallback((score: number, _log: string) => {
    void score;
    setGraffiti(score >= 80 ? "NAILED IT" : score >= 50 ? "LOGGED" : "KEEP GOING");
    window.setTimeout(() => setGraffiti(null), 1800);
  }, []);
  /* replay re-hides the answer options and clears the earned pick so the
     learner can loop unsolved -> solved again without reloading */
  const unmarkConstructed = useCallback((id: string) => {
    delete constructedRef.current[id];
    setConstructed((m) => {
      if (!m[id]) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
    setAnswers((m) => {
      if (!m[id]) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
  }, []);

  /* all the explainers in this walk become one horizontal film deck */
  const deckVideos = useMemo(
    () =>
      items.filter(
        (it): it is FeedItem & { id: string; youtube_id: string; title: string } =>
          it.type === "video" && Boolean(it.id) && Boolean(it.youtube_id) && Boolean(it.title)
      ),
    [items]
  );

  const changeDeck = useCallback((i: number) => {
    setDeckActive(i);
    setSeek(null);
    sfx("tick");
  }, []);

  const openChapter = useCallback((v: DeckVideo, c: DeckClip) => {
    sfx("open");
    recordFeedSignal("clip", v.topic_slug, v.subject_slug);
    setPreview({
      kind: "video",
      id: v.id,
      title: v.title,
      subtitle: v.channel,
      label: c.title,
      anchor: { type: "section", tStart: c.t_start, tEnd: c.t_end, heading: c.title },
    });
  }, []);

  const openDetails = useCallback((v: DeckVideo) => {
    sfx("open");
    recordFeedSignal("video", v.topic_slug, v.subject_slug);
    const c = v.clips?.[0];
    setPreview({
      kind: "video",
      id: v.id,
      title: v.title,
      subtitle: v.channel,
      label: c?.title,
      anchor: c
        ? { type: "section", tStart: c.t_start, tEnd: c.t_end, heading: c.title }
        : { type: "full" },
    });
  }, []);

  /* slide tracking + seen-log (novelty lives across the session folder) */
  const scroller = scrollerRef;
  useEffect(() => {
    const el = scroller.current;
    if (!el || !items.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.55) {
            const i = Number((e.target as HTMLElement).dataset.i);
            if (!Number.isNaN(i)) {
              setIdx((prev) => {
                if (prev !== i && !isMuted()) sfx("tick");
                return i;
              });
              const sec = sectionsRef.current[i];
              const seenItems = sec?.deck ?? (sec?.item ? [sec.item] : []);
              for (const it of seenItems) {
                const key = itemKey(it);
                if (!seenRef.current.includes(key)) {
                  const next = [...seenRef.current, key].slice(-40);
                  seenRef.current = next;
                  persistLog(next);
                }
              }
            }
          }
        }
      },
      { root: el, threshold: [0.55] }
    );
    el.querySelectorAll<HTMLElement>(".reel-section").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items, scroller]);

  const scrollTo = useCallback((i: number) => {
    scrollerRef.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const scrollToSubject = useCallback((subject: string) => {
    const ix = sectionsRef.current.findIndex((s) => {
      if (s.item?.subject_slug === subject) return true;
      return s.deck?.some((d) => d.subject_slug === subject) ?? false;
    });
    if (ix >= 0) {
      setIdx(ix);
      scrollTo(ix);
      sfx("tick");
    }
  }, [scrollTo]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { window.history.back(); return; }
      const total = sectionsRef.current.length;
      const deck = sectionsRef.current[idx]?.deck;
      if (deck?.length && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        if (e.key === "ArrowRight") changeDeck(Math.min(deck.length - 1, deckActive + 1));
        else changeDeck(Math.max(0, deckActive - 1));
        return;
      }
      if (e.key === "n" || e.key === "N" || e.key === "ArrowDown") {
        e.preventDefault();
        if (idx < total - 1) { setIdx(idx + 1); scrollTo(idx + 1); sfx("tick"); }
      } else if (e.key === "p" || e.key === "P" || e.key === "ArrowUp") {
        e.preventDefault();
        if (idx > 0) { setIdx(idx - 1); scrollTo(idx - 1); sfx("tick"); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, deckActive, changeDeck, scrollTo]);

  function toggleIn(storageKey: string, setter: (f: (m: Record<string, boolean>) => Record<string, boolean>) => void, key: string) {
    setter((m) => {
      const next = { ...m, [key]: !m[key] };
      persistMap(storageKey, next);
      return next;
    });
  }

  async function share(it: FeedItem) {
    const url = `${location.origin}${itemHref(it)}`;
    try {
      if (navigator.share) await navigator.share({ url, title: "Past Graph" });
      else { await navigator.clipboard.writeText(url); setToast("Copied — drop it in the class group."); }
    } catch {
      setToast("Couldn't share — link is in the address bar.");
    }
    sfx("open");
    setTimeout(() => setToast(null), 2600);
  }

  /* ------------------------------------------------------------------ */

  /* the rail is three calm buttons — nothing else */
  const rail = (it: FeedItem) => (
    <div className="feed-rail">
      <button
        className="rail-btn"
        data-on={saved[itemKey(it)] ? "1" : "0"}
        aria-pressed={Boolean(saved[itemKey(it)])}
        aria-label="Save"
        onClick={() => {
          sfx("tick");
          const key = itemKey(it);
          const nextOn = !saved[key];
          toggleIn("pg_feed_saved", setSaved, key);
          recordFeedSignal(nextOn ? "save" : "unsave", it.topic_slug, it.subject_slug);
        }}
      >
        {saved[itemKey(it)] ? "★" : "☆"}
      </button>
      <span className="rail-cap">Save</span>

      <button
        className="rail-btn"
        data-on={follows["t:" + it.topic_slug] ? "1" : "0"}
        aria-pressed={Boolean(follows["t:" + it.topic_slug])}
        aria-label="Follow topic"
        onClick={() => {
          sfx("tick");
          const key = "t:" + it.topic_slug;
          const nextOn = !follows[key];
          toggleIn("pg_feed_follows", setFollows, key);
          recordFeedSignal(nextOn ? "follow" : "unfollow", it.topic_slug, it.subject_slug);
        }}
      >
        {follows["t:" + it.topic_slug] ? "✓" : "+"}
      </button>
      <span className="rail-cap">Follow</span>

      <button className="rail-btn" onClick={() => share(it)} aria-label="Share">↗</button>
      <span className="rail-cap">Share</span>
    </div>
  );

  const captionBox = (it: FeedItem) => (
    <div className="feed-caption">
      <p className="mono text-[10.5px] tracking-[0.06em]" style={{ color: "rgba(245,240,228,0.55)" }}>
        #{it.topic_slug} ·#{it.subject_slug}{it.year ? ` ·${it.year}` : ""}
      </p>
      <p className="mt-1 text-[12px] flex items-center gap-1.5" style={{ color: "rgba(245,240,228,0.72)" }}>
        <span className="pulse-dot" style={{ width: 6, height: 6, borderRadius: 99, background: "var(--zest)", display: "inline-block" }} />
        {it.reason ?? "picked for your walk"}
      </p>
      {it.type === "question" && it.id ? (
        <div className="mt-1.5 flex items-center gap-2 flex-wrap">
          <FeedTagClub
            questionId={it.id}
            subject={it.subject_slug}
            topic={it.topic_slug}
            stem={it.stem}
          />
        </div>
      ) : null}
    </div>
  );

  const sections = useMemo((): SectionDef[] => {
    const list: SectionDef[] = [];

    list.push({
      key: "welcome",
      node: (
        <section key="welcome" className="reel-section" data-i={0}>
          <div className="reel-body">
            <div className="w-full max-w-lg text-center" style={{ color: "var(--paper)" }}>
              <span className="sticker sticker-zest" style={{ display: "inline-block", transform: "rotate(-3deg)" }}>RANKED BY THE GRAPH</span>
              <h1 className="display text-[30px] sm:text-[38px] mt-4">Not a scroll — a walk.</h1>
              <p className="text-[14.5px] mt-3 leading-relaxed" style={{ color: "rgba(245,240,228,0.8)" }}>
                Your weakest threads first, then the video, the sim or the article that explains them.
                Answer right here — no topic repeats twice in a row.
              </p>
              {daily && (
                <div className="feed-daily" aria-label="Today's suggested walk">
                  <p className="feed-daily-kicker">TODAY&apos;S WALK · {daily.date}</p>
                  <p className="feed-daily-headline">{daily.headline}</p>
                  {daily.note && <p className="feed-daily-note">{daily.note}</p>}
                  <div className="feed-daily-picks">
                    {daily.suggestions.map((s) => (
                      <button
                        key={`${s.subject}:${s.type}`}
                        type="button"
                        className="feed-daily-pick"
                        title={`Jump to the first ${s.subject_name} stop`}
                        onClick={() => scrollToSubject(s.subject)}
                      >
                        <span className="feed-daily-pick-head">
                          <span className="feed-daily-subject">{s.subject_name}</span>
                          <span className="feed-daily-type">{s.type}</span>
                        </span>
                        <span className="feed-daily-why">{s.why}</span>
                      </button>
                    ))}
                  </div>
                  <p className="feed-daily-source">
                    {daily.source === "gemini"
                      ? "Picked fresh today with Gemini"
                      : "Daily rotation from the subject shelves"}
                  </p>
                </div>
              )}
              <p className="mono text-[12px] mt-5" style={{ color: "rgba(245,240,228,0.55)" }}>
                keys: N / P · ← / → inside the film · save ☆ · follow topics · share ↗
              </p>
              {!signedIn && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <Link href="/signup" className="feed-pill feed-pill-soft" style={{ display: "inline-flex" }}>
                    Create a free account
                  </Link>
                  <Link href="/login" className="feed-pill feed-pill-soft" style={{ display: "inline-flex" }}>
                    Sign in
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>
      ),
    });

    if (deckVideos.length) {
      const deckIndex = list.length;
      list.push({
        key: "video-deck",
        deck: deckVideos,
        node: (
          <section key="video-deck" className="reel-section" data-i={deckIndex}>
            <div className="reel-body" style={{ maxWidth: 980 }}>
              <VideoDeck
                videos={deckVideos}
                activeIndex={deckActive}
                onActiveChange={changeDeck}
                onChapter={openChapter}
                onDetails={openDetails}
                seek={seek}
                onOpenFull={(v) => {
                  sfx("open");
                  window.location.href = `/videos/${v.id}`;
                }}
              />
            </div>
          </section>
        ),
      });
    }

    items.forEach((it) => {
      if (it.type === "video") return;
      const sectionIndex = list.length;
      const locked = it.type === "question" && it.is_free === false && !premium;

      if (locked) {
        list.push({
          key: itemKey(it),
          item: it,
          node: (
            <section key={itemKey(it)} className="reel-section" data-i={sectionIndex}>
              <div className="reel-body">
                <div className="slip p-6 pl-8 w-full max-w-md">
                  <div className="barcode" style={{ maxWidth: 230 }} aria-hidden="true" />
                  <p className="mono text-[11px] tracking-[0.14em] mt-3" style={{ color: "var(--muted)" }}>NO. {it.subject_slug.toUpperCase()}-{it.year} — ARCHIVE</p>
                  <p className="display text-[21px] mt-2">Behind the paywall</p>
                  <p className="muted text-[14px] mt-1.5 leading-relaxed">
                    The 2000–2020 archive sleeps here. Six months of the whole graph is one payment.
                  </p>
                  <div className="mt-4 flex gap-2 flex-wrap">
                    <Link href="/pricing" className="btn btn-zest" onClick={() => sfx("lock")}>Unlock — ₦1,500 / 3 mo</Link>
                  </div>
                </div>
              </div>
              {rail(it)}
              {captionBox(it)}
            </section>
          ),
        });
        return;
      }

      if (it.type === "question") {
        const q = asQuestion(it);
        if (q) {
          list.push({
            key: itemKey(it),
            item: it,
            node: (
              <section key={itemKey(it)} className="reel-section" data-i={sectionIndex}>
                <div className="reel-body reel-tight">
                  <QuestionView
                    q={q}
                    compact
                    showSubject
                    answered={Boolean(answers[q.id])}
                    picked={answers[q.id]?.letter ?? null}
                    locked={answers[q.id]?.locked ?? false}
                    tries={answers[q.id]?.tries ?? 0}
                    onPick={feedPick}
                    constructed={Boolean(constructed[q.id])}
                    onConstructed={markConstructed}
                    onRestart={unmarkConstructed}
                  />
                </div>
                {rail(it)}
                {captionBox(it)}
              </section>
            ),
          });
          return;
        }
        /* fallback: no answer data — keep it navigable */
        list.push({
          key: itemKey(it),
          item: it,
          node: (
            <section key={itemKey(it)} className="reel-section" data-i={sectionIndex}>
              <div className="reel-body">
                <div className="slip p-5 pl-8 w-full max-w-lg">
                  <span className="mono text-[11px] tracking-[0.12em] px-2.5 py-1 rounded-full" style={{ background: "var(--paper-2)" }}>
                    {it.year} · {it.subject_slug.toUpperCase()} · Q{String(it.qnum ?? 0).padStart(2, "0")}
                  </span>
                  <a href={itemHref(it)} className="btn btn-primary !py-2 !px-5 !text-[14.5px] mt-4 block" onClick={() => sfx("open")}>
                    Solve it in the hall →
                  </a>
                </div>
              </div>
              {rail(it)}
              {captionBox(it)}
            </section>
          ),
        });
        return;
      }

      if (it.type === "trail" || it.type === "story" || it.type === "reaction") {
        const key = itemKey(it);
        const trail = it.type === "trail" ? TRAIL_ITEMS.find((t) => t.id === it.id) : null;
        const story = it.type === "story" && it.id ? it : null;
        const reaction = it.type === "reaction" ? LIVE_REACTIONS.find((x) => x.id === it.id) : null;
        if (trail || story || reaction) {
          list.push({
            key,
            item: it,
            node: (
              <section key={key} className="reel-section" data-i={sectionIndex}>
                <div className="reel-body feed-step-body">
                  <FeedStepCard>
                    {trail && <TrailSlide item={trail} onComplete={onExtraComplete} />}
                    {story && <StorySlide storyId={story.id!} onComplete={onExtraComplete} />}
                    {reaction && <ReactionSlide item={reaction} />}
                  </FeedStepCard>
                </div>
                {rail(it)}
                {captionBox(it)}
              </section>
            ),
          });
          return;
        }
      }

      if (it.type === "article") {
        list.push({
          key: `a:${it.slug}`,
          item: it,
          node: (
            <section key={`a:${it.slug}`} className="reel-section" data-i={sectionIndex}>
              <div className="reel-body reel-tight">
                <div className="slip p-4 pl-8 sm:p-5 sm:pl-9 w-full max-w-md text-left">
                  <span className="chip chip-soft">{it.read_min} min read</span>
                  <h3 className="display text-[20px] mt-2.5">{it.title}</h3>
                  <p className="muted text-[13px] mt-1.5 leading-relaxed">{(it.summary ?? "").slice(0, 130).trim()}…</p>
                  <button
                    type="button"
                    className="btn btn-secondary !py-2 !px-4 !text-[13.5px] mt-3.5"
                    onClick={() => {
                      sfx("open");
                      recordFeedSignal("article", it.topic_slug, it.subject_slug);
                      setPreview({ kind: "article", id: it.slug!, title: it.title, anchor: { type: "full" } });
                    }}
                  >
                    Read the brief →
                  </button>
                </div>
              </div>
              {rail(it)}
              {captionBox(it)}
            </section>
          ),
        });
        return;
      }

      list.push({
        key: `s:${it.slug}`,
        item: it,
        node: (
          <section key={`s:${it.slug}`} className="reel-section" data-i={sectionIndex}>
            <div className="reel-body reel-tight">
              <div className="slip p-4 pl-8 sm:p-5 sm:pl-9 w-full max-w-md text-left">
                <span className="chip chip-soft">simulation</span>
                <h3 className="display text-[20px] mt-2.5">{it.title}</h3>
                <p className="muted text-[13px] mt-1.5 leading-relaxed">{(it.blurb ?? "").slice(0, 120)}</p>
                <button
                  type="button"
                  className="btn btn-secondary !py-2 !px-4 !text-[13.5px] mt-3.5"
                  onClick={() => {
                    sfx("open");
                    recordFeedSignal("sim", it.topic_slug, it.subject_slug);
                    setPreview({ kind: "sim", id: it.slug!, title: it.title, anchor: { type: "full" } });
                  }}
                >
                  Play it →
                </button>
              </div>
            </div>
            {rail(it)}
            {captionBox(it)}
          </section>
        ),
      });
    });

    sectionsRef.current = list;
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, premium, signedIn, daily, scrollToSubject, saved, follows, answers, constructed, deckActive, deckVideos, seek, changeDeck, openChapter, openDetails, onExtraComplete]);

  const chrome = (
    <div className="reel-chip-top">
      <Link href="/" className="btn glass-ink !py-2 !px-4 !text-[13px]" style={{ border: "1.5px solid var(--card-bg)" }}>
        ✕ Exit
      </Link>
      <span className="mono chip chip-soft" style={{ cursor: "default" }}>
        GRAPH FEED · {sections.length ? `${Math.min(idx + 1, sections.length)} / ${sections.length}` : "–"}
      </span>
      <button
        className="btn glass-ink !py-2 !px-3 !text-[13px]"
        style={{ border: "1.5px solid var(--card-bg)", cursor: "pointer" }}
        onClick={() => { void load(); requestAnimationFrame(() => scrollerRef.current?.scrollTo({ top: 0 })); }}
      >
        ↻ New walk
      </button>
    </div>
  );

  function toastChip() {
    return (
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[80] pill-arrive">
        <span className="mono chip chip-soft">{toast}</span>
      </div>
    );
  }

  if (loading && !items.length) {
    return (
      <div className="reels feed-dark">
        <div className="absolute inset-0 grid place-items-center">
          <div className="slip p-6 pl-8 max-w-sm text-center">
            <div className="barcode mx-auto" style={{ maxWidth: 200 }} aria-hidden="true" />
            <p className="mono text-[11px] tracking-[0.14em] mt-3" style={{ color: "var(--muted)" }}>RANKING THE GRAPH…</p>
            <p className="text-[15px] mt-2">Mastery gap → freshness → builders first.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="reels feed-dark" role="region" aria-label="Graph feed">
      {chrome}

      <div ref={scrollerRef} className="reels-scroller">
        {items.length ? (
          sections.map((s) => s.node)
        ) : (
          <div className="absolute inset-0 grid place-items-center" style={{ color: "var(--paper)" }}>
            <div className="text-center">
              <p className="display text-[24px]">Nothing to walk right now</p>
              <p className="mt-2 text-[14px]" style={{ color: "rgba(245,240,228,0.7)" }}>
                The seed data may still be asleep — <Link href="/practice" className="underline">practice</Link> still works.
              </p>
            </div>
          </div>
        )}
      </div>

      {toast && toastChip()}
      {graffiti && (
        <div className="feed-graffiti" aria-hidden="true">
          <span>{graffiti}</span>
        </div>
      )}
      <ContentPreview
        target={preview}
        onClose={() => setPreview(null)}
        context="Connected to this walk"
        variant={preview?.kind === "video" ? "context" : "player"}
        onSeek={(t) => {
          if (preview?.kind !== "video") return;
          const at = deckVideos.findIndex((v) => v.id === preview.id);
          if (at >= 0) setDeckActive(at);
          setSeek({ videoId: preview.id, t });
          setPreview(null);
          if (deckVideos.length) {
            setIdx(1);
            scrollTo(1);
          }
        }}
      />
    </div>
  );
}
