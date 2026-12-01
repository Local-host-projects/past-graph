"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fmtTime } from "@/lib/connections";

export type DeckClip = {
  t_start: number;
  t_end?: number;
  title: string;
  kind: string;
  sim_slug?: string | null;
  article_slug?: string | null;
};

export type DeckVideo = {
  id: string;
  youtube_id: string;
  title: string;
  channel?: string;
  blurb?: string;
  subject_slug: string;
  topic_slug: string;
  annotations?: number;
  clips?: DeckClip[];
};

function poster(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function embedSrc(id: string, start: number | undefined, origin: string) {
  const p = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: id,
    controls: "0",
    playsinline: "1",
    modestbranding: "1",
    rel: "0",
    enablejsapi: "1",
  });
  if (origin) p.set("origin", origin);
  if (start != null) p.set("start", String(Math.max(0, Math.round(start))));
  return `https://www.youtube.com/embed/${id}?${p.toString()}`;
}

export default function VideoDeck({
  videos,
  activeIndex,
  onActiveChange,
  onChapter,
  onDetails,
  seek,
  onOpenFull,
}: {
  videos: DeckVideo[];
  activeIndex: number;
  onActiveChange: (i: number) => void;
  onChapter: (video: DeckVideo, clip: DeckClip) => void;
  onDetails: (video: DeckVideo) => void;
  seek?: { videoId: string; t: number } | null;
  onOpenFull: (video: DeckVideo) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const rafRef = useRef(0);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const [origin, setOrigin] = useState("");

  const index = Math.max(0, Math.min(activeIndex, Math.max(0, videos.length - 1)));
  const active = videos[index];

  useEffect(() => setOrigin(window.location.origin), []);

  /* a new active card starts fresh: muted autoplay, nothing inherited */
  useEffect(() => {
    setMuted(true);
    setPlaying(true);
  }, [index, seek?.t]);

  const command = useCallback((func: string, args: unknown[] = []) => {
    frameRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "*"
    );
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((p) => {
      command(p ? "pauseVideo" : "playVideo");
      return !p;
    });
  }, [command]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      command(m ? "unMute" : "mute");
      return !m;
    });
  }, [command]);

  /* the film only runs while its slide is actually on screen */
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.35),
      { threshold: [0, 0.35, 0.6] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    setReady(false);
  }, [index, seek?.t]);

  useEffect(() => {
    if (!ready) return;
    command(inView ? "playVideo" : "pauseVideo");
    setPlaying(inView);
  }, [inView, ready, command]);

  /* the card nearest the centre of the rail is the one that plays */
  const onScroll = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const rail = railRef.current;
      if (!rail) return;
      const railRect = rail.getBoundingClientRect();
      const mid = railRect.left + railRect.width / 2;
      let best = index;
      let bestDist = Number.POSITIVE_INFINITY;
      rail.querySelectorAll<HTMLElement>(".vdeck-card").forEach((card, i) => {
        const r = card.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      if (best !== index) onActiveChange(best);
    });
  }, [index, onActiveChange]);

  /* a tap on a dot/arrow or a seek must bring the card fully into view */
  useEffect(() => {
    const rail = railRef.current;
    const card = rail?.querySelectorAll<HTMLElement>(".vdeck-card")[index];
    if (!rail || !card) return;
    const railRect = rail.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const fullyVisible = cardRect.left >= railRect.left - 2 && cardRect.right <= railRect.right + 2;
    if (fullyVisible) return;
    const left = rail.scrollLeft + cardRect.left - railRect.left - (railRect.width - cardRect.width) / 2;
    rail.scrollTo({ left, behavior: "smooth" });
  }, [index]);

  const start = seek && active && seek.videoId === active.id ? seek.t : undefined;
  const frameKey = active ? `${active.id}:${start ?? 0}` : "none";
  const blurBg = useMemo(() => (active ? poster(active.youtube_id) : ""), [active]);

  if (!videos.length) return null;

  return (
    <div className="vdeck" ref={hostRef}>
      {blurBg && (
        <div
          className="vdeck-bg"
          aria-hidden="true"
          style={{ backgroundImage: `url(${blurBg})` }}
        />
      )}

      <div className="vdeck-head">
        <span className="vdeck-eyebrow">WATCH THE GRAPH</span>
        <span className="vdeck-count mono">{index + 1} / {videos.length}</span>
      </div>

      <div className="vdeck-rail" ref={railRef} onScroll={onScroll} aria-label="Video walk">
        {videos.map((v, i) => {
          const isActive = i === index;
          const clips = v.clips ?? [];
          return (
            <article key={v.id} className={`vdeck-card${isActive ? " is-active" : ""}`} aria-label={v.title}>
              <div className="vdeck-frame">
                {isActive ? (
                  <iframe
                    key={frameKey}
                    ref={frameRef}
                    className="vdeck-iframe"
                    src={embedSrc(v.youtube_id, start, origin)}
                    title={v.title}
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    onLoad={() => {
                      setReady(true);
                      if (!inView) command("pauseVideo");
                      if (muted) command("mute");
                    }}
                  />
                ) : (
                  <img
                    className="vdeck-poster"
                    src={poster(v.youtube_id)}
                    alt=""
                    loading={i < 3 ? "eager" : "lazy"}
                    draggable={false}
                  />
                )}

                <span className="vdeck-badge">▶ {v.channel ?? "explainer"}</span>
                <span className="vdeck-topic mono">#{v.topic_slug}</span>

                {!isActive && (
                  <button
                    type="button"
                    className="vdeck-play"
                    onClick={() => onActiveChange(i)}
                    aria-label={`Play ${v.title}`}
                  >
                    ▶
                  </button>
                )}

                {isActive && (
                  <button
                    type="button"
                    className="vdeck-tap"
                    onClick={togglePlay}
                    aria-label={playing ? "Pause video" : "Play video"}
                  />
                )}

                {isActive && (
                  <div className="vdeck-controls">
                    <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
                      {playing ? "❚❚" : "▶"}
                    </button>
                    <button type="button" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
                      {muted ? "🔇" : "🔊"}
                    </button>
                    <button type="button" onClick={() => onDetails(v)} aria-label="Open chapter sheet">
                      Chapters
                    </button>
                  </div>
                )}
              </div>

              <div className="vdeck-body">
                <div className="vdeck-title-row">
                  <h2 className="vdeck-title">{v.title}</h2>
                  {isActive && (
                    <button type="button" className="vdeck-full" onClick={() => onOpenFull(v)}>
                      Full video ↗
                    </button>
                  )}
                </div>
                <p className="vdeck-sub">
                  {v.channel ?? "Explainer"}
                  {v.annotations ? ` · ${v.annotations} timed pop-up${v.annotations === 1 ? "" : "s"}` : ""}
                  {v.topic_slug ? ` · ${v.topic_slug.replace(/-/g, " ")}` : ""}
                </p>

                {isActive && clips.length > 0 && (
                  <div className="vdeck-chapters" aria-label="Timed sections">
                    {clips.slice(0, 5).map((c, k) => (
                      <button
                        key={`${c.t_start}-${k}`}
                        type="button"
                        className="vdeck-chip"
                        onClick={() => onChapter(v, c)}
                      >
                        <span className="t mono">{fmtTime(c.t_start)}</span>
                        <span className="n">{c.title}</span>
                        <span className="k mono">{c.kind === "sim" ? "⌁" : c.kind === "article" ? "¶" : "✎"}</span>
                      </button>
                    ))}
                  </div>
                )}

                {isActive && !clips.length && (
                  <p className="vdeck-empty">
                    {v.annotations ? `${v.annotations} timed notes appear inside the video.` : "An explainer for this topic."}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="vdeck-foot">
        <button
          type="button"
          className="vdeck-arrow"
          onClick={() => onActiveChange(Math.max(0, index - 1))}
          disabled={index === 0}
          aria-label="Previous video"
        >
          ←
        </button>
        <div className="vdeck-dots" aria-label="Video position">
          {videos.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className="vdeck-dot"
              data-on={i === index ? "1" : "0"}
              onClick={() => onActiveChange(i)}
              aria-label={`Video ${i + 1}: ${v.title}`}
              aria-current={i === index ? "true" : undefined}
            />
          ))}
        </div>
        <button
          type="button"
          className="vdeck-arrow"
          onClick={() => onActiveChange(Math.min(videos.length - 1, index + 1))}
          disabled={index === videos.length - 1}
          aria-label="Next video"
        >
          →
        </button>
      </div>

      <p className="vdeck-hint mono">swipe the film · the one in the middle plays</p>
    </div>
  );
}
