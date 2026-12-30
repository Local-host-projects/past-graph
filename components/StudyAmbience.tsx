"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFeatureFlags } from "@/lib/use-features";
import {
  ambienceCategories,
  ambienceModeAttribution,
  ambienceModeLabel,
  ambienceModeMood,
  ambienceReadTrack,
  ambienceReadVolume,
  ambienceSetMode,
  ambienceSetVolume,
  ambienceStart,
  ambienceStop,
  ambienceTrackForContext,
  ambienceTracks,
  useAmbienceState,
  type AmbienceContext,
  type AmbienceMode,
} from "@/lib/ambience";

const SESSION_KEY = "pg_ambience_offered";
const LEARNING = /^\/(practice|feed|beat|videos|articles|sims|pathfinder)(\/|$)/;
/* Full-viewport snap feeds own every pixel: the ambience pill and its
   auto-offer would sit over the slide caption / rail, so they stay off
   those surfaces (music is still opt-in from the Music Room). */
const SNAP_FEED = /^\/(feed|clubs)(\/|$)/;

function contextFor(pathname: string): AmbienceContext {
  if (pathname.startsWith("/articles")) return "archive";
  if (pathname.startsWith("/sims")) return "lab";
  if (pathname.startsWith("/pathfinder")) return "chamber";
  return "study";
}

function modeFor(pathname: string): AmbienceMode {
  return ambienceTrackForContext(contextFor(pathname));
}

function learningSurface(pathname: string) {
  return LEARNING.test(pathname);
}

export default function StudyAmbience() {
  const pathname = usePathname();
  const flags = useFeatureFlags();
  const { playing, mode, volume } = useAmbienceState();
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const dismissed = useRef(false);
  const off = flags?.ambience === false;
  const snapFeed = SNAP_FEED.test(pathname);

  const label = useMemo(() => ambienceModeLabel(mode), [mode]);
  const mood = useMemo(() => ambienceModeMood(mode), [mode]);
  const attribution = useMemo(() => ambienceModeAttribution(mode), [mode]);

  useEffect(() => {
    setMounted(true);
    ambienceSetVolume(ambienceReadVolume());
    ambienceSetMode(ambienceReadTrack() ?? modeFor(window.location.pathname));
    try {
      dismissed.current = window.sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      dismissed.current = false;
    }
  }, []);

  useEffect(() => {
    /* an explicitly chosen track wins over the page default */
    if (off || ambienceReadTrack()) return;
    ambienceSetMode(modeFor(pathname));
  }, [pathname, off]);

  /* The owner can close the whole feature from the admin bar. The floating
     offer and any running audio must obey that switch, not only the nav. */
  useEffect(() => {
    if (!off) return;
    ambienceStop();
    setShown(false);
    setSuggest(false);
    setExpanded(false);
  }, [off]);

  /* Playback can start in the Music Room. Keep the floating player visible
     after that first note, so a pause leaves a paused pill rather than hiding
     the only transport the learner can see. */
  useEffect(() => {
    if (playing && !off) setShown(true);
  }, [playing, off]);

  /* The offer waits until the page has settled; it never starts audio. */
  useEffect(() => {
    if (!mounted || off || snapFeed || !learningSurface(pathname) || dismissed.current || shown) {
      setSuggest(false);
      return;
    }
    const view = window.setTimeout(() => setSuggest(true), 4200);
    return () => window.clearTimeout(view);
  }, [mounted, pathname, shown, off, snapFeed]);

  useEffect(() => {
    if (!shown) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      ambienceStop();
      setShown(false);
      setSuggest(false);
      setExpanded(false);
      dismissed.current = true;
      try { window.sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* private mode */ }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  function start() {
    const started = ambienceStart(mode);
    if (!started) return;
    setShown(true);
    setSuggest(false);
    setExpanded(false);
  }

  function pause() {
    ambienceStop();
    setExpanded(false);
  }

  function close() {
    ambienceStop();
    setShown(false);
    setSuggest(false);
    setExpanded(false);
    dismissed.current = true;
    try { window.sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* private mode */ }
  }

  function notNow() {
    setSuggest(false);
    dismissed.current = true;
    try { window.sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* private mode */ }
  }

  if (!mounted || off || snapFeed) return null;

  if (shown || playing) {
    return (
      <>
      <section className="study-amb" aria-label="Study ambience" data-paused={playing ? "0" : "1"}>
        <button
          type="button"
          className="amb-play"
          onClick={playing ? pause : start}
          aria-label={playing ? "Pause study ambience" : "Resume study ambience"}
          title={playing ? "Pause ambience" : "Resume ambience"}
        >
          <span aria-hidden="true" className={playing ? "amb-pause-icon" : "amb-play-icon"}>
            {playing ? "❚❚" : "▶"}
          </span>
        </button>
        <div className="amb-identity">
          <span className="amb-kicker">STUDY AMBIENCE · {mood.toUpperCase()}</span>
          <span className="amb-name">
            {label}
            {playing ? (
              <span className="amb-bars" aria-hidden="true">
                <i /><i /><i /><i />
              </span>
            ) : (
              <span className="amb-paused">paused</span>
            )}
          </span>
        </div>
        <Link
          href="/music"
          className="amb-mix amb-music-link"
          aria-label="Open the Music Room"
          title="Open the Music Room"
        >
          ♪
        </Link>
        <button
          type="button"
          className="amb-mix"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded ? "Hide the ambience library" : "Open the ambience library"}
          title="Tracks & volume"
        >
          {expanded ? "▾" : "▴"}
        </button>
        <button
          type="button"
          className="amb-close"
          onClick={close}
          aria-label="Stop and hide study ambience"
          title="Stop ambience"
        >
          ✕
        </button>
        <span className="sr-only" aria-live="polite">{label} ambience is {playing ? "playing" : "paused"}</span>
      </section>
      {expanded && (
        <section className="amb-library-panel" aria-label="Ambience library">
          <div className="amb-library-top">
            <div>
              <span className="amb-kicker">THE STUDY LIBRARY · {ambienceTracks.length} RECORDINGS</span>
              <p className="amb-library-sub">Local MP3s · 30 classical + 13 jazz, nothing autoplays</p>
            </div>
            <label className="amb-volume amb-library-volume">
              <span className="sr-only">Ambience volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(event) => ambienceSetVolume(Number(event.target.value))}
                aria-label="Ambience volume"
              />
            </label>
          </div>
          <div className="amb-library-scroll">
            {ambienceCategories.map((group) => {
              const tracks = ambienceTracks.filter((track) => track.category === group.id);
              if (!tracks.length) return null;
              return (
                <div className="amb-group" key={group.id}>
                  <div className="amb-group-head">
                    <span className="amb-group-label">{group.label}</span>
                    <span className="amb-group-blurb">{group.blurb}</span>
                  </div>
                  <div className="amb-tracks">
                    {tracks.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        className="amb-track"
                        data-active={track.id === mode ? "1" : "0"}
                        onClick={() => ambienceSetMode(track.id)}
                        title={track.licence}
                      >
                        <span className="amb-track-name">{track.label}</span>
                        <span className="amb-track-ctx">
                          {track.year ? `${track.composer} · ${track.year}` : track.composer}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="amb-library-foot">
            Playback stays opt-in. {playing ? "This track replaces the current room when chosen." : "Choose a track, then press play."}{" "}
            <Link href="/music" className="underline">Open the full Music Room →</Link>
          </p>
        </section>
      )}
      </>
    );
  }

  if (!suggest) return null;

  return (
    <section className="study-amb-offer" aria-label="Study ambience suggestion">
      <span className="amb-offer-mark" aria-hidden="true">♪</span>
      <div className="amb-offer-copy">
        <span className="amb-kicker">A QUIET ROOM FOR THIS PAGE</span>
        <span className="amb-offer-name">{label} · {attribution}</span>
      </div>
      <button type="button" className="amb-offer-play" onClick={start}>
        Play
      </button>
      <button type="button" className="amb-offer-close" onClick={notNow} aria-label="Dismiss ambience suggestion">
        Not now
      </button>
    </section>
  );
}
