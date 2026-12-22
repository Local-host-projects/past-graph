"use client";

import { useSyncExternalStore } from "react";
import { MUSIC_TRACKS, type MusicTrack } from "./music-catalog";

/**
 * Study ambience — the supplied MP3 library (30 classical + 13 jazz).
 *
 * Playback is an ordinary HTMLAudioElement, created lazily on a real user
 * gesture. Nothing is synthesized, streamed or fetched on mount. The old
 * exported store and helpers are kept so the floating pill, the Music Room
 * and video ducking share one source of truth.
 */

export type AmbienceContext = "study" | "archive" | "lab" | "court" | "market" | "chamber";
export type AmbienceMood = MusicTrack["mood"];
export type AmbienceCategory = MusicTrack["category"];
export type AmbienceMode = string;

export type AmbienceTrack = {
  id: string;
  label: string;
  mood: AmbienceMood;
  context: AmbienceContext;
  contextLabel: string;
  category: AmbienceCategory;
  composer: string;
  work: string;
  year: number | null;
  durationSec: number;
  licence: string;
  source: string;
  original: false;
  file: string;
  url: string;
  id3Title: string | null;
  id3Artist: string | null;
};

const CONTEXT_LABELS: Record<AmbienceContext, string> = {
  study: "Study hall",
  archive: "Archive room",
  lab: "Laboratory",
  court: "Courtroom",
  market: "Market floor",
  chamber: "Chamber",
};

export const ambienceTracks: AmbienceTrack[] = MUSIC_TRACKS.map((t) => ({
  ...t,
  contextLabel: CONTEXT_LABELS[t.context],
  url: `/music/${t.file}`,
}));

const TRACK_BY_ID = new Map(ambienceTracks.map((t) => [t.id, t]));

export const ambienceCategories: { id: AmbienceCategory; label: string; blurb: string }[] = [
  {
    id: "classical",
    label: "Classical",
    blurb: "Thirty solo piano recordings supplied in Night_Study_Audio_1–4. Composer and work come from the filenames and ID3 tags.",
  },
  {
    id: "jazz",
    label: "Jazz",
    blurb: "Thirteen slow jazz lead-sheet backings supplied in Jazz_Night_Slow. Credits and public-domain notes come from its CREDITS.txt.",
  },
];

export function ambienceModeAttribution(m: AmbienceMode): string {
  const track = TRACK_BY_ID.get(m);
  if (!track) return "";
  return track.year ? `${track.composer} · ${track.year}` : track.composer;
}

export function ambienceTrackForContext(context: AmbienceContext): AmbienceMode {
  return ambienceTracks.find((t) => t.context === context)?.id ?? ambienceTracks[0].id;
}

export function ambienceModeMood(m: AmbienceMode): AmbienceMood {
  return TRACK_BY_ID.get(m)?.mood ?? "classical";
}

export function ambienceModeLabel(m: AmbienceMode) {
  return TRACK_BY_ID.get(m)?.label ?? ambienceTracks[0].label;
}

export function ambienceModeContext(m: AmbienceMode): AmbienceContext {
  return TRACK_BY_ID.get(m)?.context ?? "study";
}

export function ambienceTrack(m: AmbienceMode): AmbienceTrack {
  return TRACK_BY_ID.get(m) ?? ambienceTracks[0];
}

/* ------------------------------------------------------------------ */
/* Shared player state                                                */
/* ------------------------------------------------------------------ */

export type AmbienceState = {
  mode: AmbienceMode;
  playing: boolean;
  volume: number;
};

let mode: AmbienceMode = ambienceTracks[0].id;
let playing = false;
let volume = 0.62;
let audio: HTMLAudioElement | null = null;
let duckCount = 0;
let listenersReady = false;
const playingVideos = new Set<HTMLVideoElement>();

let stateSnapshot: AmbienceState = { mode, playing, volume };
const stateListeners = new Set<() => void>();

const serverSnapshot: AmbienceState = Object.freeze({
  mode: ambienceTracks[0].id,
  playing: false,
  volume: 0.62,
});

function publishState() {
  stateSnapshot = { mode, playing, volume };
  for (const listener of stateListeners) listener();
}

export function ambienceSnapshot(): AmbienceState {
  return stateSnapshot;
}

export function ambienceSubscribe(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function useAmbienceState(): AmbienceState {
  return useSyncExternalStore(ambienceSubscribe, ambienceSnapshot, () => serverSnapshot);
}

function clampVolume(v: number) {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

function targetVolume() {
  return clampVolume(volume) * (duckCount > 0 ? 0.14 : 1);
}

function applyAudioVolume() {
  if (!audio) return;
  try {
    audio.volume = targetVolume();
  } catch {
    /* element may be mid-teardown */
  }
}

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (audio) return audio;
  const el = new Audio();
  el.preload = "none";
  el.loop = true;
  el.setAttribute("data-pg-ambience", "1");
  audio = el;
  return el;
}

function scanVideos() {
  if (typeof document === "undefined") return;
  playingVideos.clear();
  document.querySelectorAll("video").forEach((video) => {
    if (!video.paused && !video.muted && video.volume > 0) playingVideos.add(video);
  });
  duckCount = playingVideos.size;
  applyAudioVolume();
}

function attachVideoDucking() {
  if (listenersReady || typeof document === "undefined") return;
  listenersReady = true;

  const recompute = () => {
    duckCount = playingVideos.size;
    applyAudioVolume();
  };
  const onPlay = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.muted || video.volume === 0) return;
    playingVideos.add(video);
    recompute();
  };
  const onPause = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement)) return;
    playingVideos.delete(video);
    recompute();
  };

  document.addEventListener("play", onPlay, true);
  document.addEventListener("pause", onPause, true);
  document.addEventListener("ended", onPause, true);
  document.addEventListener(
    "volumechange",
    (event) => {
      const video = event.target;
      if (!(video instanceof HTMLVideoElement)) return;
      if (video.muted || video.volume === 0) playingVideos.delete(video);
      else if (!video.paused) playingVideos.add(video);
      recompute();
    },
    true
  );
}

export function ambienceStart(nextMode: AmbienceMode = mode): boolean {
  if (typeof window === "undefined") return false;
  const track = TRACK_BY_ID.get(nextMode) ?? ambienceTracks[0];
  mode = track.id;
  const el = ensureAudio();
  if (!el) return false;

  attachVideoDucking();
  scanVideos();

  if (el.dataset.track !== track.id || !el.src.endsWith(track.url)) {
    el.src = track.url;
    el.dataset.track = track.id;
    try {
      el.currentTime = 0;
    } catch {
      /* metadata not loaded yet */
    }
  } else if (el.ended) {
    try {
      el.currentTime = 0;
    } catch {
      /* ignore */
    }
  }
  applyAudioVolume();
  playing = true;
  publishState();

  try {
    const result = el.play();
    if (result && typeof result.catch === "function") {
      result.catch(() => {
        if (mode === track.id && el.paused) {
          playing = false;
          publishState();
        }
      });
    }
  } catch {
    playing = false;
    publishState();
    return false;
  }
  return true;
}

export function ambienceStop() {
  if (typeof window === "undefined") return;
  playing = false;
  if (audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      /* ignore */
    }
  }
  publishState();
}

export function ambienceSetMode(next: AmbienceMode) {
  if (!TRACK_BY_ID.has(next)) return;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("pg_ambience_track", next);
    } catch {
      /* private mode */
    }
  }
  if (next === mode) return;
  mode = next;
  publishState();
  if (playing) ambienceStart(next);
}

export function ambienceReadTrack(): AmbienceMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("pg_ambience_track");
    if (!raw) return null;
    if (TRACK_BY_ID.has(raw)) return raw;
    /* migrate the old first score id so a saved choice isn't silently lost */
    if (raw === "gymnopedie") return "satie-gymnopedie-no-1";
    return null;
  } catch {
    return null;
  }
}

export function ambienceSetVolume(next: number) {
  volume = clampVolume(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("pg_ambience_volume", String(volume));
    } catch {
      /* private mode */
    }
  }
  applyAudioVolume();
  publishState();
}

export function ambienceReadVolume() {
  if (typeof window === "undefined") return 0.62;
  try {
    const raw = window.localStorage.getItem("pg_ambience_volume");
    if (raw == null) return 0.62;
    const value = Number(raw);
    return Number.isFinite(value) ? clampVolume(value) : 0.62;
  } catch {
    return 0.62;
  }
}

export function ambienceIsPlaying() {
  return playing;
}

export function ambienceCurrentMode() {
  return mode;
}

/* Pause while the tab is hidden; resume on return only if the user left it playing. */
function handleVisibility() {
  if (!audio || !playing) return;
  if (document.hidden) {
    try {
      audio.pause();
    } catch {
      /* ignore */
    }
  } else {
    try {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      /* ignore */
    }
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", handleVisibility);
}
