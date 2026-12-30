"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Video, Annotation, Sim, Article } from "@/lib/types";
import { isPremiumVideo } from "@/lib/premium-content";
import { articleExcerpt, parseArticleBlocks, previewHref, type Anchor } from "@/lib/connections";
import SimView from "./Sim";
import MathText from "./MathText";
import CollabComposer, { type ComposerSource } from "./CollabComposer";
import CollabResponses from "./CollabResponses";
import ActivityBeacon from "./ActivityBeacon";
import CompanionContext from "./CompanionContext";
import { sfx } from "@/lib/sfx";

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

function loadYouTubeAPI(): Promise<any> {
  return new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    }
    /* Poll instead of trusting the ready callback: the callback fires only on the
       script's very first load, never on component remounts after that. */
    const poll = () => {
      if (window.YT?.Player) return resolve(window.YT);
      setTimeout(poll, 90);
    };
    poll();
  });
}

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type Panel = { kind: "sim" | "article" | "note"; sim?: Sim; article?: Article; note?: Annotation; from?: Annotation };

/* Drag geometry: fraction of the wide grid owned by the video pane. */
const SPLIT_DEFAULT = 0.6;
const SPLIT_STOPS = [0.45, 0.6, 0.7];
const SPLIT_MIN = 0.3;
const SPLIT_MAX = 0.74;

function rubberband(overshoot: number, constant = 0.55) {
  const dim = 1; // fraction domain
  return (overshoot * dim * constant) / (dim + constant * Math.abs(overshoot));
}

export default function VideoStage() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  /* deep start: `?t=<seconds>` — feed clip chips land the viewer inside a slice */
  const bootT = useMemo(() => {
    const raw = Number(sp.get("t"));
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const supabase = useMemo(() => createClient(), []);
  const playerRef = useRef<any>(null);
  const playerBox = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  /** true when the video was playing at the instant a quiz intercepted it */
  const quizWasPlaying = useRef(false);
  /** stale companion fetches must not reopen a pane the reader already closed */
  const panelReq = useRef(0);

  const [video, setVideo] = useState<Video | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [now, setNow] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [loading, setLoading] = useState(true);
  const [wide, setWide] = useState(false);
  /* REQ-031 — web-controlled cinema. `left`/`right` is the quarter-turn side;
     the stage is CSS-rotated, never the OS. On an already-wide screen it fills
     the viewport without a redundant turn. */
  const [cinema, setCinema] = useState<"left" | "right" | null>(null);
  /* Cinema opens on the pure video. A timed prompt above the frame is the
     invitation to pull the 60/40 companion out; closing that pane returns to
     the uninterrupted frame. */
  const [cinemaMode, setCinemaMode] = useState<"video" | "split">("video");
  const [dur, setDur] = useState(0);
  const [fsAvailable, setFsAvailable] = useState(false);
  const [isFs, setIsFs] = useState(false);
  /* the return thread: {from, to} ties the moment a quiz sent the viewer back
     to the moment they left. when the returned-to section plays through its
     end, the thread pulls them straight home. cancellable at any time. */
  const [thread, setThread] = useState<{ from: number; to: number } | null>(null);
  /** REQ-020: the frozen moment a share sheet was opened from */
  const [askSource, setAskSource] = useState<ComposerSource | null>(null);
  const [shareRefresh, setShareRefresh] = useState(0);

  /* ---- retrieval popups: the video quizzes you on its own past -------------------
     entering section k pulls a question from section k-1's topic; a wrong answer
     offers the jump back to that section's timestamp. the server schedules these
     (mastery-aware), the watcher only fires them at the right moment. */
  type WatchQuiz = {
    id: string;
    when_t: number;
    back_t: number;
    back_title: string;
    question: { id: string; stem: string; options: { label: string; text: string }[]; answer: string; explanation: string | null };
  };
  const [quizzes, setQuizzes] = useState<WatchQuiz[]>([]);
  const [quiz, setQuiz] = useState<WatchQuiz | null>(null);
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const firedRef = useRef<Set<string>>(new Set());
  const [premium, setPremium] = useState<boolean | null>(null);

  /* ---- side-by-side when the viewport is wider than tall (incl. rotated phones) ---- */
  useEffect(() => {
    const mq = window.matchMedia("(min-aspect-ratio: 6/5)");
    const apply = () => setWide(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  /* ---- fullscreen keeps the route and the timestamp: only the shell grows ---- */
  useEffect(() => {
    setFsAvailable(Boolean(document.fullscreenEnabled && "requestFullscreen" in Element.prototype));
    const onFs = () => setIsFs(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const reducedMotion = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = mq.matches;
  }, []);

  /* ---- load video + annotations -------------------------------------------------- */
  useEffect(() => {
    (async () => {
      const { data: v } = await supabase.from("videos").select("*").eq("id", params.id).maybeSingle();
      setVideo(v as Video);
      /* the premium shelf is enforced here: a premium video plays for
         premium members, and shows the gate to everyone else */
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false }));
      setPremium(Boolean((me as { premium?: boolean }).premium));
      if (v) {
        const { data: a } = await supabase.from("video_annotations").select("*").eq("video_id", v.id).order("t_start");
        setAnnotations((a as Annotation[]) ?? []);
        try {
          const res = await fetch(`/api/watch-quiz?video=${v.id}`);
          const data = (await res.json()) as { quizzes?: WatchQuiz[] };
          /* a deep start (`?t=`) lands mid-video: boundaries before it never fire */
          for (const qz of data.quizzes ?? []) {
            if (bootT == null || qz.when_t > bootT + 2) setQuizzes((prev) => [...prev, qz]);
            else firedRef.current.add(qz.id);
          }
        } catch { /* quiz schedule is optional — the watcher works without it */ }
      }
      setLoading(false);
    })();
  }, [params.id, supabase, bootT]);

  /* ---- player + currentTime polling --------------------------------------------- */
  useEffect(() => {
    /* the box only exists once the loading branch is gone: setVideo and
       setLoading flush in separate commits (awaits between them), so the
       effect must wait for loading=false or it runs against a tree with
       no playerBox and never retries */
    if (!video || loading) return;
    /* a premium video waits for the /api/me verdict before mounting: construct
       early and the gate swap (or the gate itself) would orphan the player */
    if (isPremiumVideo(video.youtube_id) && premium === null) return;
    let timer: ReturnType<typeof setInterval>;
    let cancelled = false;
    (async () => {
      const YT = await loadYouTubeAPI();
      if (cancelled || !playerBox.current) return;
      /* YT.Player REPLACES its target element — hand it a throwaway child div
         instead of the React-managed one, so strict-mode remounts rebuild
         cleanly instead of hydrating a detached ghost. */
      const host = document.createElement("div");
      host.style.width = "100%";
      host.style.height = "100%";
      playerBox.current.appendChild(host);
      try {
        playerRef.current = new YT.Player(host, {
          videoId: video.youtube_id,
          /* enablejsapi + origin: current widgetapi builds refuse to mount (and
             sometimes throw) without them — the documented embedder contract */
          playerVars: { enablejsapi: 1, origin: window.location.origin, rel: 0, modestbranding: 1, playsinline: 1 },
          events: {
            onReady: (e: any) => {
              setDur(e.target.getDuration?.() ?? 0);
              if (bootT != null) e.target.seekTo(bootT, true);
              e.target.playVideo();
              /* exposed for test drives: seeking the real player from evaluate() */
              try { (window as any).__pgPlayer = e.target; } catch {}
            },
            onError: (e: any) => {
              console.error("pg-player-error", e?.data);
            },
          },
        });
      } catch (err) {
        console.error("pg-player-mount-fail", err);
      }
      timer = setInterval(() => {
        try {
          const t = playerRef.current?.getCurrentTime?.();
          if (typeof t === "number") setNow(t);
        } catch {}
      }, 250);
    })();
    return () => {
      cancelled = true;
      clearInterval(timer);
      try { playerRef.current?.destroy?.(); } catch {}
      try { playerBox.current?.replaceChildren(); } catch {}
      playerRef.current = null;
    };
  }, [video, bootT, premium, loading]);

  /* ---- the live slice: the annotation window the viewer is inside right now ---- */
  const live = annotations.find((a) => now >= a.t_start && now < a.t_end && a.id !== dismissed);

  /* ---- fire the scheduled quiz once the viewer is 3s into the new section ------- */
  useEffect(() => {
    if (quiz || panel) return; // one retrieval prompt at a time; companion open → wait
    const due = quizzes.find((q) => !firedRef.current.has(q.id) && now >= q.when_t + 3);
    if (due) {
      firedRef.current.add(due.id);
      /* a retrieval prompt interrupts, so it must also stop the tape. Resume
         only after the learner answers and chooses to go back. */
      try {
        const p = playerRef.current;
        quizWasPlaying.current = p?.getPlayerState?.() === 1;
        p?.pauseVideo?.();
      } catch { quizWasPlaying.current = false; }
      setQuiz(due);
      setQuizPick(null);
      sfx("open");
    }
  }, [now, quizzes, quiz, panel]);

  /* ---- the return thread: when the returned-to section ends, snap home ------- */
  useEffect(() => {
    if (!thread) return;
    const sec = annotations.find((a) => thread.to >= a.t_start && thread.to < a.t_end);
    if (!sec) return; // no anchor section — the thread just rides along
    if (now >= sec.t_end) {
      const p = playerRef.current;
      setThread(null);
      sfx("thread");
      /* resume a breath past the boundary so the crossing doesn't re-fire */
      p?.seekTo?.(thread.from + 1, true);
      p?.playVideo?.();
    } else if (now < thread.to - 4) {
      /* navigated away on their own — the thread unties itself */
      setThread(null);
    }
  }, [now, thread, annotations]);

  function answerQuiz(letter: string) {
    if (!quiz || quizPick) return;
    setQuizPick(letter);
    const correct = letter === quiz.question.answer;
    sfx(correct ? "correct" : "wrong");
    /* persistence rides the server (same route the feed uses) */
    try {
      void fetch("/api/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: quiz.question.id, picked: letter }),
      });
    } catch { /* anonymous or offline: stays local */ }
  }

  function closeQuiz() {
    /* answering is the only way out of the card, so now the tape may run */
    const was = quizWasPlaying.current;
    quizWasPlaying.current = false;
    if (was) {
      try { playerRef.current?.playVideo?.(); } catch { /* player gone */ }
    }
    setQuiz(null);
    setQuizPick(null);
  }

  function returnToSection() {
    if (!quiz) return;
    /* tie the return thread: when this earlier section plays through, the
       viewer is pulled straight back to where they left the story */
    setThread({ from: quiz.when_t, to: quiz.back_t });
    quizWasPlaying.current = false;
    sfx("open");
    seek(quiz.back_t);
    setQuiz(null);
    setQuizPick(null);
  }

  /* ---- split divider: 1:1 tracking, rubber-band bounds, velocity spring handoff --- */
  const drag = useRef<{ startX: number; startSplit: number; width: number; history: { t: number; x: number }[] } | null>(null);
  const springRef = useRef<number | null>(null);

  function cancelSpring() {
    if (springRef.current !== null) {
      cancelAnimationFrame(springRef.current);
      springRef.current = null;
    }
  }

  const splitValue = useRef(SPLIT_DEFAULT);

  function setSplit(v: number) {
    splitValue.current = v;
    gridRef.current?.style.setProperty("--split", v.toFixed(4));
  }

  function springTo(target: number, velocity: number) {
    cancelSpring();
    if (reducedMotion.current || Math.abs(target - splitValue.current) < 0.002) {
      setSplit(target);
      return;
    }
    let x = splitValue.current;
    let v = Math.max(-4, Math.min(4, velocity)); // cap: a violent flick must not explode the integrator
    let last = performance.now();
    let frames = 0;
    const k = 210;              // spring stiffness
    const c = 2 * Math.sqrt(k); // critically damped: no overshoot (damping ratio 1.0)
    const step = () => {
      const t = performance.now();
      const dt = Math.min((t - last) / 1000, 1 / 30);
      last = t;
      const a = -k * (x - target) - c * v;
      v = Math.max(-6, Math.min(6, v + a * dt));
      x = Math.min(SPLIT_MAX + 0.02, Math.max(SPLIT_MIN - 0.02, x + v * dt));
      setSplit(x);
      if ((Math.abs(x - target) < 0.0015 && Math.abs(v) < 0.0015) || ++frames > 300) {
        setSplit(target);
        springRef.current = null;
        return;
      }
      springRef.current = requestAnimationFrame(step);
    };
    springRef.current = requestAnimationFrame(step);
  }

  function onDividerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    cancelSpring();
    const grid = gridRef.current;
    if (!grid) return;
    try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetic or stale pointer id }; tracking still works while the pointer is over the divider */ }
    drag.current = {
      startX: e.clientX,
      startSplit: splitValue.current,
      width: grid.getBoundingClientRect().width - 26, // usable span (minus the divider lane)
      history: [{ t: performance.now(), x: e.clientX }],
    };
    e.currentTarget.dataset.drag = "1";
  }

  function onDividerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    d.history.push({ t: performance.now(), x: e.clientX });
    if (d.history.length > 8) d.history.shift();
    const raw = d.startSplit + (e.clientX - d.startX) / d.width;
    let v = raw;
    if (raw < SPLIT_MIN) v = SPLIT_MIN - rubberband(SPLIT_MIN - raw);
    else if (raw > SPLIT_MAX) v = SPLIT_MAX + rubberband(raw - SPLIT_MAX);
    setSplit(v);
  }

  function onDividerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    e.currentTarget.dataset.drag = "0";
    /* velocity from the last ~90ms of tracking, in fraction/s */
    const nowT = performance.now();
    const recent = d.history.filter((h) => nowT - h.t < 90);
    const pxPerSec = recent.length >= 2
      ? ((recent[recent.length - 1].x - recent[0].x) / Math.max(1, recent[recent.length - 1].t - recent[0].t)) * 1000
      : 0;
    const velFrac = Math.max(-4, Math.min(4, pxPerSec / d.width));
    /* momentum projection: where the gesture is headed, then the nearest 60/40-ish stop */
    const projected = splitValue.current + velFrac * 0.14;
    const target = SPLIT_STOPS.reduce((best, s) =>
      Math.abs(s - projected) < Math.abs(best - projected) ? s : best
    , SPLIT_STOPS[0]);
    springTo(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, target)), velFrac);
    sfx("tick");
  }

  /* ---- actions ------------------------------------------------------------------ */
  async function openAnnotation(a: Annotation) {
    const seq = ++panelReq.current;
    sfx("open");
    if (cinema) setCinemaMode("split");
    if (a.kind === "sim" && a.sim_slug) {
      const { data } = await supabase.from("sims").select("*").eq("slug", a.sim_slug).maybeSingle();
      if (seq !== panelReq.current) return;
      setPanel({ kind: "sim", sim: data as Sim, from: a });
    } else if (a.kind === "article" && a.article_slug) {
      const { data } = await supabase.from("articles").select("*").eq("slug", a.article_slug).maybeSingle();
      if (seq !== panelReq.current) return;
      setPanel({ kind: "article", article: data as Article, from: a });
    } else {
      setPanel({ kind: "note", note: a, from: a });
    }
  }

  function seek(t: number) {
    playerRef.current?.seekTo?.(t, true);
    playerRef.current?.playVideo?.();
    sfx("tick");
  }

  async function toggleFullscreen() {
    const el = shellRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
      sfx("tick");
    } catch {
      /* iPhone Safari has no element fullscreen; the YouTube control still
         provides native fullscreen there, and the route/timestamp survive. */
    }
  }

  function resetSplit() {
    cancelSpring();
    setSplit(SPLIT_DEFAULT);
    sfx("tick");
  }

  function enterCinema(side: "left" | "right" = "left") {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    panelReq.current++;
    setCinema(side);
    setCinemaMode("video");
    setPanel(null);
    sfx("open");
  }

  function exitCinema() {
    panelReq.current++;
    setCinema(null);
    sfx("tick");
  }

  /** Close the companion pane and give the whole frame back to the video. */
  function closeCompanion() {
    panelReq.current++;
    setPanel(null);
    if (cinema) setCinemaMode("video");
    sfx("tick");
  }

  /** Cinema layout control: pure video drops the companion and ignores late lookups. */
  function chooseCinemaMode(mode: "video" | "split") {
    if (mode === "video") {
      panelReq.current++;
      setPanel(null);
    }
    setCinemaMode(mode);
    sfx("tick");
  }

  function flipCinema() {
    setCinema((side) => (side === "left" ? "right" : "left"));
    sfx("tick");
  }

  /* Lock the page behind the rotated stage; a phone cannot scroll away from it. */
  useEffect(() => {
    if (!cinema) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, [cinema]);

  useEffect(() => {
    if (!cinema) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        exitCinema();
      }
      if (event.key === "f" || event.key === "F") flipCinema();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cinema]);

  function openAsk() {
    if (!video) return;
    const at = Math.round(now);
    const section = annotations.find((a) => at >= a.t_start && at < a.t_end);
    setAskSource({
      kind: "video",
      id: video.id,
      title: video.title,
      channel: video.channel,
      youtubeId: video.youtube_id,
      tStart: at > 0 ? at : undefined,
      tEnd: section?.t_end,
      sectionTitle: section?.title,
      topicSlug: video.topic_slug,
    });
    sfx("open");
  }

  /* Esc closes the companion; O opens the live pill. */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && panel && !cinema) { panelReq.current++; setPanel(null); }
      if ((e.key === "o" || e.key === "O") && live && !cinema) openAnnotation(live);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, live, cinema]);

  if (loading) return <div className="max-w-3xl mx-auto py-24 px-6 muted text-[14px]">Loading video…</div>;
  if (!video) {
    return (
      <div className="max-w-3xl mx-auto py-24 px-6">
        <p className="display text-[24px]">Video not found</p>
        <p className="muted text-[14px] mt-1">
          Seed the database first, then refresh. <Link className="link-muted underline" href="/videos">Back to videos</Link>
        </p>
      </div>
    );
  }

  const gated = isPremiumVideo(video.youtube_id) && premium === false;
  const cinemaSplit = Boolean(cinema) && cinemaMode === "split";
  const splitLayout = cinema ? cinemaSplit : wide && Boolean(panel);
  const simAnnotations = annotations.filter((a) => a.kind === "sim" && a.sim_slug);
  const firstSim = simAnnotations[0] ?? null;

  return (
    <div
      className={cinema ? "cinema-live" : "max-w-6xl mx-auto px-5 sm:px-8 py-10"}
      data-cinema={cinema ?? "off"}
      data-wide={wide ? "1" : "0"}
    >
      <header className="watch-page-head">
        <Link href="/videos" className="text-[13px] muted hover:underline">← All videos</Link>
        <h1 className="display text-[30px] sm:text-[42px] mt-2">{video.title}</h1>
        <p className="muted text-[14px] mt-1">{video.channel} — timestamped for Past Graph</p>
      </header>

      <div
        ref={gridRef}
        className={`watch-grid mt-6 ${splitLayout ? "split" : ""} ${cinema ? "cinema-grid" : ""}`}
        data-mode={cinemaMode}
      >
        {/* main column: player with the note overlaid ON it, then the timestamp trail */}
        <div
          className={`watch-main min-w-0 ${
            cinema && cinemaMode === "video" && live && !quiz ? "has-cinema-prompt" : ""
          }`}
        >
          {/* In pure-video cinema, the timed prompt sits ABOVE the frame. Clicking
              it pulls the 60/40 companion out; dismissing it leaves the film alone. */}
          {cinema && cinemaMode === "video" && live && !quiz && !gated && (
            <div className="cinema-prompt" role="status">
              <div className="cinema-prompt-copy">
                <span className="cinema-prompt-kicker">
                  AT {fmt(live.t_start)} · {live.kind === "sim" ? "HANDS-ON" : live.kind === "article" ? "READING" : "NOTE"}
                </span>
                <p className="cinema-prompt-title">{live.title}</p>
              </div>
              <button type="button" className="cinema-prompt-open" onClick={() => void openAnnotation(live)}>
                Open beside the video →
              </button>
              <button
                type="button"
                className="cinema-prompt-x"
                aria-label="Dismiss this prompt"
                onClick={() => { setDismissed(live.id); sfx("tick"); }}
              >
                ✕
              </button>
            </div>
          )}
          {!gated && (
            <ActivityBeacon
              type="video"
              refId={video.id}
              subject={video.subject_slug}
              topic={video.topic_slug}
              active={!gated}
            />
          )}
          {gated ? (
            <div className="slip p-6 pl-9 relative" style={{ boxShadow: "4px 5px 0 rgba(32,26,17,0.14)" }}>
              <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PREMIUM ARCHIVE · ★</p>
              <p className="display text-[22px] mt-1.5">{video.title}</p>
              <p className="text-[14px] muted mt-2 leading-relaxed max-w-[55ch]">
                This deep-dive sits on the premium shelf — {annotations.length || "several"} timestamped sections,
                quiz checkpoints at every boundary, and the companion sims. ₦1,500 covers a three-month term;
                ₦3,000 covers the full six-month season.
              </p>
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                <Link href="/pricing" className="btn btn-primary !py-2 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
                <Link href="/videos" className="text-[13.5px] muted underline">Browse the free shelf instead</Link>
              </div>
            </div>
          ) : (
          <div ref={shellRef} className="slip video-shell p-1.5 relative" style={{ boxShadow: "4px 5px 0 rgba(32,26,17,0.14)" }}>
            <div className="relative aspect-video w-full rounded-[14px] overflow-hidden bg-black video-frame">
              <div ref={playerBox} className="w-full h-full" />
              {isFs && (
                <button className="fs-exit" onClick={toggleFullscreen} aria-label="Exit full screen">
                  ✕ Exit
                </button>
              )}
              {/* retrieval popups live ON the video, up top; the note pill keeps the bottom */}
              {quiz && (
                <div className="quiz-overlay" role="dialog" aria-label="Quick check from an earlier section">
                  <div className="quiz-card">
                    <div className="quiz-head">
                      <span className="quiz-kicker">Quick check · {fmt(quiz.back_t)}</span>
                      <span className="quiz-pause">Paused</span>
                      <span className="quiz-src">from “{quiz.back_title.length > 34 ? quiz.back_title.slice(0, 34) + "…" : quiz.back_title}”</span>
                    </div>
                    <p className="quiz-stem">{quiz.question.stem}</p>
                    {!quizPick && (
                      <div className="quiz-opts">
                        {quiz.question.options.map((o) => (
                          <button key={o.label} className="quiz-opt" onClick={() => answerQuiz(o.label)}>
                            <span className="l">{o.label}</span>
                            <span className="t">{o.text}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {quizPick && quizPick === quiz.question.answer && (
                      <div className="quiz-verdict q-ok">
                        <span className="v">Clean ✓</span>
                        <span className="w">{quiz.question.explanation ?? "That's the move."}</span>
                        <div className="quiz-acts">
                          <button className="quiz-act" onClick={closeQuiz}>Back to the video</button>
                          <button className="quiz-act q-back" onClick={returnToSection}>
                            ↺ Review {fmt(quiz.back_t)} — {quiz.back_title.length > 26 ? quiz.back_title.slice(0, 26) + "…" : quiz.back_title}
                          </button>
                        </div>
                      </div>
                    )}
                    {quizPick && quizPick !== quiz.question.answer && (
                      <div className="quiz-verdict q-bad">
                        <span className="v">Not quite</span>
                        <span className="w">This was laid down at {fmt(quiz.back_t)}. Rewatch that bit, then it sticks.</span>
                        <div className="quiz-acts">
                          <button className="quiz-act q-back" onClick={returnToSection}>↺ Return to {fmt(quiz.back_t)} — {quiz.back_title.length > 26 ? quiz.back_title.slice(0, 26) + "…" : quiz.back_title}</button>
                          <button className="quiz-act q-later" onClick={closeQuiz}>Keep watching</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {/* the return thread: an elastic tie between the two moments,
                  drawn along the video's own timeline */}
              {thread && dur > 0 && (
                <>
                  <svg className="return-thread" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                    <path
                      d={`M ${((thread.to / dur) * 100).toFixed(2)} 34 Q ${(((thread.to + thread.from) / 2 / dur) * 100).toFixed(2)} 4 ${((thread.from / dur) * 100).toFixed(2)} 34`}
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  <span className="thread-dot" style={{ left: `${((thread.to / dur) * 100).toFixed(2)}%` }} aria-hidden="true" />
                  <span className="thread-dot" style={{ left: `${((thread.from / dur) * 100).toFixed(2)}%` }} aria-hidden="true" />
                </>
              )}
              {thread && (
                <div className="thread-pill" role="status">
                  <span className="thread-knot" aria-hidden="true">⌇</span>
                  <span className="truncate">
                    Thread tied — pulled back to <strong>{fmt(thread.from)}</strong> when this section ends
                  </span>
                  <button className="x shrink-0" aria-label="Untie the return thread" onClick={() => { setThread(null); sfx("tick"); }}>
                    ✕
                  </button>
                </div>
              )}
              {/* the pop-up lives ON the video — unmissable, never docked under it.
                  In cinema it moves above the frame instead. */}
              {live && !cinema && (
                <div className="watch-overlay" aria-live="polite">
                  <div className="dock-pill pill-arrive w-full max-w-full">
                    <button className="flex items-center gap-2.5 flex-1 text-left min-w-0" onClick={() => openAnnotation(live)}>
                      <span className="pulse-dot inline-block w-2 h-2 rounded-full shrink-0" style={{ background: "var(--zest)" }} />
                      <span className="truncate text-[13px] font-semibold">
                        {live.kind === "sim" ? "Open simulation" : live.kind === "article" ? "Read alongside" : "Deeper look"}:
                        {" "}{live.title}
                      </span>
                      <span className="t ml-1 shrink-0" style={{ opacity: 0.65 }}>{fmt(live.t_start)}</span>
                    </button>
                    <button
                      className="x shrink-0"
                      aria-label="Dismiss this pop-up"
                      onClick={(e) => { e.stopPropagation(); setDismissed(live.id); sfx("tick"); }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          )}

          {/* the video owns the route: full screen and the 60/40 reset do not navigate */}
          {!gated && (
            <div className="watch-tools watch-extras">
              <button className="watch-tool" onClick={() => enterCinema()}>
                <span aria-hidden>⟳</span> Cinema 90°
              </button>
              {fsAvailable && (
                <button className="watch-tool" onClick={toggleFullscreen} aria-pressed={isFs}>
                  <span aria-hidden>{isFs ? "⤡" : "⛶"}</span> {isFs ? "Exit full screen" : "Full screen"}
                </button>
              )}
              {wide && panel && (
                <button className="watch-tool" onClick={resetSplit}>
                  <span aria-hidden>◫</span> Reset 60 / 40
                </button>
              )}
              <button className="watch-tool" onClick={openAsk}>
                <span aria-hidden>⌇</span> Ask a question here
              </button>
              <a className="watch-tool" href={`/shares/new?video=${encodeURIComponent(video.id)}`}>
                <span aria-hidden>▤</span> Build a study set
              </a>
              <span className="watch-tool-note">
                {wide ? "Landscape: video 60% · companion 40%" : "Portrait: video on top, companion below"}
              </span>
            </div>
          )}

          {/* idle line only when nothing is live right now */}
          <div className="min-h-[20px] mt-2 watch-extras">
            {!gated && !live && annotations.length > 0 && (
              <p className="text-[12px] muted">Timed notes pop onto the video as the presenter reaches them.</p>
            )}
          </div>

          {/* trail: the whole map, tamper-proof */}
          {!gated && annotations.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 watch-trail watch-extras">
              {annotations.map((a) => (
                <button
                  key={a.id}
                  className="trail-pill"
                  data-live={a === live ? "1" : "0"}
                  onClick={() => seek(a.t_start)}
                  title={`Jump to ${fmt(a.t_start)}`}
                >
                  <span className="t">{fmt(a.t_start)}</span>
                  <span>{a.title}</span>
                </button>
              ))}
            </div>
          )}

          <p className="muted text-[13.5px] mt-5 max-w-[65ch] leading-relaxed watch-blurb watch-extras">{video.blurb}</p>

          <div className="watch-collab watch-extras">
            <CollabResponses kind="video" id={video.id} refreshKey={shareRefresh} />
          </div>
        </div>

        {/* Cinema's 60/40 companion when no sim/article/note is open yet */}
        {cinemaSplit && !panel && (
          <aside className="watch-side cinema-companion" aria-label="Cinema companion">
            <div className="slip p-5 pl-8 relative">
              <button
                type="button"
                className="watch-side-close"
                onClick={closeCompanion}
                aria-label="Close the companion and return to 100% video"
              >
                ✕
              </button>
              <p className="mono text-[10.5px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>
                COMPANION · 40%
              </p>
              <h3 className="display text-[22px] mt-1">The film, with its world beside it</h3>
              <p className="text-[13px] muted mt-1.5 leading-relaxed">
                The video keeps playing. Pick a timed layer: a hands-on board, a reading slice, or the real
                place, person or picture behind the idea.
              </p>
              {firstSim && (
                <button
                  type="button"
                  className="companion-sim-cta"
                  onClick={() => void openAnnotation(firstSim)}
                >
                  <span className="companion-kicker">HANDS-ON · {fmt(firstSim.t_start)}</span>
                  <strong>{firstSim.title}</strong>
                  <span>Open the simulation beside the video →</span>
                </button>
              )}
              <CompanionContext query={`${video.title} ${video.topic_slug.replace(/-/g, " ")}`} kind="note" />
              <div className="mt-3 flex flex-col gap-1.5">
                {annotations.slice(0, 7).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="cinema-companion-link"
                    onClick={() => void openAnnotation(a)}
                  >
                    <span className="mono text-[10px] muted">{fmt(a.t_start)}</span>
                    <span>{a.title}</span>
                  </button>
                ))}
                {annotations.length === 0 && (
                  <p className="text-[12.5px] muted">No timed notes on this video — switch to 100% video.</p>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* draggable divider — only exists in the side-by-side layout, not cinema */}
        {wide && panel && !cinema && (
          <div
            className="watch-divider"
            role="separator"
            aria-orientation="vertical"
            aria-label="Adjust the split between video and companion"
            onPointerDown={onDividerDown}
            onPointerMove={onDividerMove}
            onPointerUp={onDividerUp}
            onPointerCancel={onDividerUp}
          />
        )}

        {/* companion: deeper explanation, a simulation to play with, or an article */}
        {panel && (
          <aside className="watch-side" aria-label="Companion panel">
            <div className="slip p-5 pl-8 sm:p-6 sm:pl-9 pop min-h-[200px]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {(panel.kind === "note" ? panel.note : null) && (
                    <p className="mono text-[11px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>
                      AT {fmt(panel.note!.t_start)} · NOTE
                    </p>
                  )}
                  {panel.kind === "sim" && <p className="mono text-[11px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>SIMULATION</p>}
                  {panel.kind === "article" && <p className="mono text-[11px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>ARTICLE</p>}
                </div>
                <button
                  className="watch-side-close"
                  onClick={closeCompanion}
                  aria-label="Close the companion and return to the video"
                >
                  ✕
                </button>
              </div>

              {panel.kind === "sim" && panel.sim && (
                <div className="mt-4">
                  <h3 className="display text-[20px]">{panel.sim.title}</h3>
                  <p className="text-[13.5px] muted mt-0.5 leading-relaxed">{panel.sim.blurb}</p>
                  <div className="mt-3"><SimView sim={panel.sim} topicSlug={panel.sim.topic_slug} /></div>
                  <a href={`/sims#${panel.sim.slug}`} className="btn btn-secondary !py-1.5 !px-3.5 !text-[12.5px] mt-3">
                    Open in the sims lab →
                  </a>
                </div>
              )}

              {panel.kind === "article" && panel.article && (() => {
                const from = panel.from;
                const anchorKind = from?.article_anchor_kind ?? "full";
                const anchor: Anchor =
                  anchorKind === "quote" && from?.article_anchor
                    ? { type: "quote", quote: from.article_anchor, heading: from.title }
                    : anchorKind === "section" && from?.article_anchor
                      ? { type: "section", heading: from.article_anchor }
                      : { type: "full" };
                const excerpt = articleExcerpt(panel.article.body, anchor);
                return (
                  <div className="mt-3">
                    <h3 className="display text-[20px]">{panel.article.title}</h3>
                    <p className="text-[12.5px] muted mt-0.5">{panel.article.read_min} min read · {anchorKind === "full" ? "full brief" : "connected slice"}</p>
                    {excerpt.quote && (
                      <blockquote className="preview-quote mt-3">
                        <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>THE QUOTE</p>
                        <p className="text-[14px] leading-relaxed mt-1"><MathText text={excerpt.quote} /></p>
                      </blockquote>
                    )}
                    {excerpt.heading && <h4 className="text-[15.5px] font-semibold mt-3">{excerpt.heading}</h4>}
                    <div className="mt-1">
                      {parseArticleBlocks(excerpt.text).map((b, i) =>
                        b.kind === "h2" ? (
                          <h4 key={i} className="mt-3 mb-1 text-[14.5px] font-semibold">{b.text}</h4>
                        ) : b.kind === "ul" ? (
                          <ul key={i} className="ml-5 list-disc text-[14px]">
                            {b.items.map((li, j) => <li key={j} className="mt-0.5"><MathText text={li} /></li>)}
                          </ul>
                        ) : (
                          <p key={i} className="mt-2 text-[14.5px] leading-relaxed"><MathText text={b.text} /></p>
                        )
                      )}
                    </div>
                    <a
                      href={previewHref({ kind: "article", id: panel.article.slug, anchor })}
                      className="btn btn-secondary !py-1.5 !px-3.5 !text-[12.5px] mt-4"
                    >
                      Open the full article →
                    </a>
                  </div>
                );
              })()}

              {panel.kind === "note" && panel.note && (
                <div className="mt-3">
                  <h3 className="display text-[21px]">{panel.note.title}</h3>
                  <div className="mt-2">
                    {panel.note.body.split("\n\n").map((b, i) =>
                      b.startsWith("- ") ? (
                        <ul key={i} className="ml-5 list-disc text-[14.5px] leading-relaxed">
                          {b.split("\n").filter(Boolean).map((li, j) => <li key={j}>{li.slice(2)}</li>)}
                        </ul>
                      ) : (
                        <p key={i} className="mt-2 text-[14.5px] leading-relaxed">{b}</p>
                      )
                    )}
                  </div>
                  <button
                    className="btn btn-secondary !py-1.5 !px-3.5 !text-[12.5px] mt-4"
                    onClick={() => seek(panel.note!.t_start)}
                  >
                    ↺ Jump back to {fmt(panel.note.t_start)}
                  </button>
                  <p className="text-[12px] muted mt-2">The video keeps playing while you stay here.</p>
                </div>
              )}

              {firstSim && panel.kind !== "sim" && (
                <div className="companion-related">
                  <p className="companion-kicker">MORE HANDS-ON</p>
                  <button type="button" className="companion-sim-link" onClick={() => void openAnnotation(firstSim)}>
                    <span className="mono text-[10px] muted">{fmt(firstSim.t_start)}</span>
                    <span>{firstSim.title}</span>
                    <span aria-hidden>→</span>
                  </button>
                  <Link href="/sims" className="companion-links">
                    <span>Open the whole sims lab →</span>
                  </Link>
                </div>
              )}

              <CompanionContext
                query={`${video.title} ${
                  panel.kind === "sim"
                    ? panel.sim?.title ?? ""
                    : panel.kind === "article"
                      ? panel.article?.title ?? ""
                      : panel.note?.title ?? ""
                }`}
                kind={panel.kind}
              />
            </div>
          </aside>
        )}
      </div>

      {cinema && (
        <div className="cinema-controls" role="toolbar" aria-label="Landscape cinema controls">
          <span className="cinema-controls-label">
            <span aria-hidden>⟳</span> CINEMA · {cinema === "left" ? "90°" : "−90°"}
          </span>
          <div className="cinema-seg" role="group" aria-label="Cinema layout">
            <button type="button" data-on={cinemaMode === "video" ? "1" : "0"} onClick={() => chooseCinemaMode("video")}>
              100% video
            </button>
            <button type="button" data-on={cinemaMode === "split" ? "1" : "0"} onClick={() => chooseCinemaMode("split")}>
              60 / 40
            </button>
          </div>
          {!wide && (
            <button type="button" className="cinema-btn" onClick={flipCinema} title="Flip to the other side (F)">
              ⇵ Flip side
            </button>
          )}
          <button type="button" className="cinema-btn is-exit" onClick={exitCinema} title="Back to the page (Esc)">
            ✕ Toggle back
          </button>
        </div>
      )}

      {askSource && (
        <CollabComposer
          source={askSource}
          onClose={() => setAskSource(null)}
          onCreated={() => setShareRefresh((n) => n + 1)}
        />
      )}
    </div>
  );
}
