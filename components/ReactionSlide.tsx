"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { ReactionFeedItem } from "@/lib/feed-extras";
import { sfx } from "@/lib/sfx";

const Stage3D = dynamic(() => import("./Stage3D"), {
  ssr: false,
  loading: () => (
    <div className="stage3d stage3d-loading">
      <span className="mono">raising the 3D bench…</span>
    </div>
  ),
});

const TOTAL = 4;
const STEP_MS = 1100;

/**
 * Feed-native live 3D reaction. The geometry is built chunk by chunk on the
 * shared Stage3D bench; the caption is always visible, updates with each
 * stage, and is the accessible description of the scene (the canvas itself
 * is aria-hidden). The frame owns its height so the WebGL canvas can never
 * push past the slide or the viewport.
 */
export default function ReactionSlide({ item }: { item: ReactionFeedItem }) {
  const [built, setBuilt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const done = built >= TOTAL;
  const stage = item.stages[Math.min(built, item.stages.length - 1)] ?? item.stages[0];

  useEffect(() => {
    if (!playing) return;
    if (built >= TOTAL) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      sfx("tick");
      setBuilt((b) => {
        const next = Math.min(TOTAL, b + 1);
        if (next >= TOTAL) sfx("correct");
        return next;
      });
    }, STEP_MS);
    return () => window.clearTimeout(id);
  }, [playing, built]);

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (done) setBuilt(0);
    sfx("open");
    setPlaying(true);
  }

  function stepOnce() {
    setPlaying(false);
    setBuilt((b) => Math.min(TOTAL, b + 1));
    sfx("tick");
  }

  function reset() {
    setPlaying(false);
    setBuilt(0);
    sfx("tick");
  }

  return (
    <div className="feed-reaction" data-done={done ? "1" : "0"}>
      <header className="ts-head">
        <div className="ts-head-main">
          <p className="ts-kicker">
            {item.kicker} <span className="ts-tag mono">LIVE 3D REACTION</span>
          </p>
          <h2 className="ts-title">{item.title}</h2>
        </div>
        <div className="ts-score" data-low={!done ? "1" : "0"} aria-label={`Stage ${built} of ${TOTAL}`}>
          <strong>{built}</strong>
          <span>/{TOTAL}</span>
        </div>
      </header>

      <div className="reaction-frame" role="img" aria-label={`${item.title}. ${stage.caption}`}>
        <Stage3D family="reaction" built={built} total={TOTAL} labels={item.labels} complete={done} />
        <div className="reaction-hud">
          <span className="mono reaction-hud-label">{stage.label}</span>
          <span className="segs" aria-hidden="true">
            {Array.from({ length: TOTAL }, (_, i) => (
              <i key={i} className={`seg${built > i ? " seg-full" : i === built ? " seg-cur" : ""}`} />
            ))}
          </span>
        </div>
        {!done && (
          <div className="reaction-tap" aria-hidden="true">
            <span className="mono">{playing ? "RUNNING" : "READY"}</span>
          </div>
        )}
      </div>

      <figure className="reaction-caption">
        <figcaption aria-live="polite">
          <span className="mono reaction-caption-tag">
            {done ? "CAPTION · ENDPOINT REACHED" : `CAPTION · STAGE ${built} OF ${TOTAL}`}
          </span>
          <p className="reaction-caption-text">{stage.caption}</p>
          {done && <p className="reaction-caption-done">{item.doneCaption}</p>}
        </figcaption>
      </figure>

      <div className="reaction-controls">
        <button type="button" className="btn btn-zest reaction-btn" onClick={togglePlay}>
          {playing ? "❚❚ Pause" : done ? "↺ Run it again" : "▶ Play the reaction"}
        </button>
        <button type="button" className="btn btn-secondary reaction-btn" onClick={stepOnce} disabled={done || playing}>
          Step +1
        </button>
        <button type="button" className="btn btn-secondary reaction-btn" onClick={reset} disabled={built === 0 && !playing}>
          Reset
        </button>
        <span className="mono reaction-note">caption stays on screen · stage stays inside the slide</span>
      </div>

      <p className="reaction-summary">{item.caption}</p>
    </div>
  );
}
