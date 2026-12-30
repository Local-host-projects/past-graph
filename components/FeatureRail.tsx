"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { FEATURE_DEFS, type FeatureVideo } from "@/lib/features";
import { useFeatureVideos } from "@/lib/use-features";

function featureLabel(id?: string) {
  if (!id) return "The whole graph";
  return FEATURE_DEFS.find((feature) => feature.id === id)?.label ?? "A new surface";
}

function when(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

function thumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function Player({ video, onClose }: { video: FeatureVideo; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="feature-player-backdrop" role="presentation" onClick={onClose}>
      <div
        className="feature-player"
        role="dialog"
        aria-modal="true"
        aria-label={video.title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="feature-player-head">
          <div>
            <p className="feature-player-kicker">{featureLabel(video.featureId)}</p>
            <p className="feature-player-title">{video.title}</p>
          </div>
          <button type="button" className="preview-close !w-10 !h-10" onClick={onClose} aria-label="Close video">
            ✕
          </button>
        </div>
        <div className="feature-player-frame">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        {video.description && <p className="feature-player-desc">{video.description}</p>}
        <a
          className="btn btn-secondary !py-2 !px-4 !text-[13px] mt-3"
          href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
          target="_blank"
          rel="noreferrer"
        >
          Open on YouTube ↗
        </a>
      </div>
    </div>
  );
}

/**
 * Homepage feature-video rail (REQ-030).
 * The newest feature walkthrough is the hero; everything older lives in the
 * horizontal archive. With no videos, the rail is an honest affordance — no
 * invented thumbnails, no broken embed.
 */
export default function FeatureRail() {
  const { videos, loaded } = useFeatureVideos();
  const [watching, setWatching] = useState<FeatureVideo | null>(null);
  const latest = videos[0];
  const archive = videos.slice(1);

  return (
    <section className="feature-rail" aria-labelledby="feature-rail-title">
      <div className="feature-rail-inner">
        <header className="feature-rail-head">
          <div>
            <p className="feature-rail-kicker">PAST GRAPH · THE FEATURE FILM</p>
            <h2 id="feature-rail-title" className="display text-[30px] sm:text-[40px]">
              See the graph move.
            </h2>
            <p className="feature-rail-sub">
              A short walkthrough of the newest surface — then the archive, sideways.
            </p>
          </div>
          {loaded && videos.length > 0 && (
            <span className="feature-rail-count">
              {videos.length} walkthrough{videos.length === 1 ? "" : "s"}
            </span>
          )}
        </header>

        {!loaded ? (
          <div className="feature-rail-loading" aria-hidden="true" />
        ) : latest ? (
          <>
            <button type="button" className="feature-hero" onClick={() => setWatching(latest)}>
              <span className="feature-hero-media">
                <img src={thumb(latest.youtubeId)} alt="" loading="lazy" />
                <span className="feature-play" aria-hidden="true">▶</span>
                <span className="feature-hero-tag">LATEST · {featureLabel(latest.featureId)}</span>
              </span>
              <span className="feature-hero-copy">
                <span className="feature-hero-date">{when(latest.createdAt)}</span>
                <span className="feature-hero-title">{latest.title}</span>
                {latest.description && <span className="feature-hero-desc">{latest.description}</span>}
                <span className="feature-hero-cta">Play the walkthrough →</span>
              </span>
            </button>

            {archive.length > 0 && (
              <div className="feature-archive">
                <p className="feature-archive-label">THE ARCHIVE · SCROLL SIDEWAYS</p>
                <div className="feature-archive-rail">
                  {archive.map((video) => (
                    <button
                      type="button"
                      className="feature-card"
                      key={video.id}
                      onClick={() => setWatching(video)}
                    >
                      <span className="feature-card-media">
                        <img src={thumb(video.youtubeId)} alt="" loading="lazy" />
                        <span className="feature-play is-small" aria-hidden="true">▶</span>
                      </span>
                      <span className="feature-card-title">{video.title}</span>
                      <span className="feature-card-meta">
                        {featureLabel(video.featureId)} · {when(video.createdAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="feature-empty">
            <div className="feature-empty-slate">
              <span className="feature-empty-number">01</span>
              <span className="feature-empty-play" aria-hidden="true">▶</span>
              <span className="feature-empty-caption">THE FIRST WALKTHROUGH LANDS HERE</span>
            </div>
            <div className="feature-empty-copy">
              <p className="feature-empty-title">A real video will sit in this frame.</p>
              <p className="feature-empty-text">
                Each release gets a short walkthrough: the new surface, one honest example, and the
                first thing worth trying. Until then, walk the product yourself — the rail will not
                fake a thumbnail.
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Link href="/practice" className="btn btn-primary !py-2 !px-4 !text-[13.5px]">
                  Walk the product →
                </Link>
                <Link href="/videos" className="btn btn-secondary !py-2 !px-4 !text-[13.5px]">
                  Watch the explainers
                </Link>
              </div>
              <div className="feature-empty-slots" aria-hidden="true">
                <span>02 · next feature</span>
                <span>03 · next feature</span>
                <span>04 · next feature</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {watching && <Player video={watching} onClose={() => setWatching(null)} />}
    </section>
  );
}
