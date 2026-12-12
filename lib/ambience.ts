"use client";

import { useSyncExternalStore } from "react";

/**
 * Study ambience — an original, procedurally generated room tone.
 *
 * There is no track to license and no stream to buffer: the score is built
 * from slow organ-like voices, a low root, air and occasional single notes.
 * It is deliberately quiet, slow and unresolved enough to sit under reading.
 *
 * Nothing here starts by itself. The UI asks first. The engine only wakes on
 * a real user gesture, and it ducks under any unmuted video that starts.
 */

export type AmbienceContext = "study" | "archive" | "lab" | "court" | "market" | "chamber";
export type AmbienceMood = "focus" | "flow" | "energy" | "classical" | "jazz";
export type AmbienceCategory = "rooms" | "classical" | "jazz" | "deep";

type ModeSpec = {
  label: string;
  /** root of the room, in hertz */
  root: number;
  /** chord voicings, semitones above the root */
  chords: number[][];
  /** available bell notes, semitones above the root */
  scale: number[];
  wave: OscillatorType;
  cutoff: number;
  /** milliseconds spent on each chord */
  pace: number;
  /** colour of the air layer */
  air: number;
  /** level of the pad, before the master */
  pad: number;
  /** level of the single notes */
  bell: number;
  /** optional public-domain motif, MIDI note numbers */
  theme?: number[];
  themeStep?: number;
};

const BASE: Record<AmbienceContext, ModeSpec> = {
  study: {
    label: "Study hall",
    root: 146.83, // D3
    chords: [
      [0, 7, 12, 15],
      [-3, 4, 12, 19],
      [-5, 2, 9, 14],
      [-7, 0, 7, 12],
    ],
    scale: [0, 2, 5, 7, 9, 12, 14],
    wave: "triangle",
    cutoff: 980,
    pace: 17000,
    air: 460,
    pad: 0.045,
    bell: 0.03,
  },
  archive: {
    label: "Archive room",
    root: 110, // A2
    chords: [
      [0, 7, 12, 14],
      [-4, 3, 12, 19],
      [-7, 0, 7, 16],
      [-5, 2, 9, 17],
    ],
    scale: [0, 2, 4, 7, 9, 12, 16],
    wave: "sine",
    cutoff: 760,
    pace: 19000,
    air: 340,
    pad: 0.05,
    bell: 0.026,
  },
  lab: {
    label: "Laboratory",
    root: 130.81, // C3
    chords: [
      [0, 7, 11, 16],
      [-3, 4, 9, 14],
      [-5, 0, 7, 12],
      [-7, 2, 7, 14],
    ],
    scale: [0, 2, 7, 9, 12, 14, 19],
    wave: "sine",
    cutoff: 1320,
    pace: 15000,
    air: 580,
    pad: 0.038,
    bell: 0.032,
  },
  court: {
    label: "Courtroom",
    root: 98, // G2
    chords: [
      [0, 7, 12, 15],
      [-4, 3, 10, 15],
      [-7, 0, 7, 14],
      [-5, 2, 7, 12],
    ],
    scale: [0, 3, 5, 7, 10, 12, 15],
    wave: "triangle",
    cutoff: 700,
    pace: 21000,
    air: 300,
    pad: 0.052,
    bell: 0.024,
  },
  market: {
    label: "Market floor",
    root: 87.31, // F2
    chords: [
      [0, 7, 12, 16],
      [-3, 4, 9, 14],
      [-5, 0, 7, 12],
      [-7, 2, 9, 16],
    ],
    scale: [0, 2, 5, 7, 9, 12, 14],
    wave: "sine",
    cutoff: 880,
    pace: 18000,
    air: 520,
    pad: 0.043,
    bell: 0.028,
  },
  chamber: {
    label: "Chamber",
    root: 82.41, // E2
    chords: [
      [0, 7, 12, 14],
      [-3, 4, 11, 16],
      [-7, 0, 7, 12],
      [-5, 2, 9, 14],
    ],
    scale: [0, 2, 4, 7, 9, 12, 16],
    wave: "triangle",
    cutoff: 820,
    pace: 20000,
    air: 400,
    pad: 0.048,
    bell: 0.026,
  },
};

/* ------------------------------------------------------------------ */
/* Twenty original room scores, tagged focus / flow / energy. There is  */
/* still no audio file to licence: every track is a preset over the     */
/* same generative engine, so the library is code, not a stream.        */
/* ------------------------------------------------------------------ */

type TrackDef = {
  id: string;
  label: string;
  mood: AmbienceMood;
  context: AmbienceContext;
  category?: AmbienceCategory;
  /** semitone lift from the context's base root */
  transpose?: number;
  wave?: OscillatorType;
  cutoff?: number;
  pace?: number;
  air?: number;
  pad?: number;
  bell?: number;
  /** short motif in MIDI note numbers (public-domain compositions) */
  theme?: number[];
  /** seconds between motif notes */
  themeStep?: number;
  composer?: string;
  work?: string;
  year?: number;
  licence?: string;
  source?: string;
};

const ORIGINAL = {
  composer: "Past Graph studio",
  work: "Original procedural score",
  year: 2026,
  licence: "Original — generated locally; no recording is used.",
  source: "Web Audio oscillators and noise, composed in code.",
} as const;

/** Public-domain motifs. Composer death dates are all >70 years ago. */
const THEMES: Record<string, { theme: number[]; themeStep: number; composer: string; work: string; year: number }> = {
  gymnopedie: { theme: [74, 78, 81, 78, 76, 74, 71, 74], themeStep: 0.9, composer: "Erik Satie", work: "Gymnopédie No. 1", year: 1888 },
  "clair-de-lune": { theme: [80, 85, 87, 85, 82, 80, 78], themeStep: 0.8, composer: "Claude Debussy", work: "Clair de Lune", year: 1905 },
  "prelude-c": { theme: [60, 64, 67, 72, 76, 67, 72, 76], themeStep: 0.35, composer: "J. S. Bach", work: "Prelude in C, BWV 846", year: 1722 },
  "fur-elise": { theme: [76, 75, 76, 75, 76, 71, 74, 72, 69], themeStep: 0.45, composer: "Ludwig van Beethoven", work: "Für Elise", year: 1810 },
  "eine-kleine": { theme: [67, 62, 67, 62, 67, 71, 74], themeStep: 0.5, composer: "W. A. Mozart", work: "Eine kleine Nachtmusik", year: 1787 },
  "canon-d": { theme: [62, 66, 69, 67, 66, 62, 67, 69], themeStep: 0.6, composer: "Johann Pachelbel", work: "Canon in D", year: 1680 },
  spring: { theme: [76, 80, 80, 80, 78, 76], themeStep: 0.5, composer: "Antonio Vivaldi", work: "Spring, The Four Seasons", year: 1725 },
  "morning-mood": { theme: [76, 80, 83, 88], themeStep: 0.9, composer: "Edvard Grieg", work: "Morning Mood", year: 1875 },
  sarabande: { theme: [74, 77, 81, 79, 77, 76, 74], themeStep: 0.8, composer: "G. F. Handel", work: "Sarabande, HWV 437", year: 1733 },
  nocturne: { theme: [82, 79, 82, 84, 82, 79, 77], themeStep: 0.65, composer: "Frédéric Chopin", work: "Nocturne Op. 9 No. 2", year: 1832 },
  "maple-leaf": { theme: [69, 74, 77, 81, 79, 77, 74], themeStep: 0.38, composer: "Scott Joplin", work: "Maple Leaf Rag", year: 1899 },
  entertainer: { theme: [74, 75, 76, 72, 76, 72, 69], themeStep: 0.35, composer: "Scott Joplin", work: "The Entertainer", year: 1902 },
  "elite-syncopations": { theme: [72, 76, 79, 82, 81, 79, 76], themeStep: 0.4, composer: "Scott Joplin", work: "Elite Syncopations", year: 1902 },
  charleston: { theme: [72, 76, 79, 81, 79, 76, 72], themeStep: 0.45, composer: "James P. Johnson", work: "Charleston", year: 1923 },
  "carolina-shout": { theme: [79, 76, 72, 69, 72, 76, 79], themeStep: 0.35, composer: "James P. Johnson", work: "Carolina Shout", year: 1923 },
};

const PD_LICENCE = "Composition: public domain (composer died more than 70 years ago). This is an original motif transcription, not a recording.";

const TRACK_DEFS = [
  /* 20 original room scores */
  { id: "quiet-desk", label: "Quiet Desk", mood: "focus", context: "study" },
  { id: "paper-margin", label: "Paper Margin", mood: "focus", context: "study", transpose: 2, wave: "sine", pace: 20000 },
  { id: "archive-lamp", label: "Archive Lamp", mood: "focus", context: "archive" },
  { id: "card-catalogue", label: "Card Catalogue", mood: "focus", context: "archive", transpose: -2, cutoff: 820 },
  { id: "cold-bench", label: "Cold Bench", mood: "focus", context: "lab", cutoff: 900 },
  { id: "docket-room", label: "Docket Room", mood: "focus", context: "court" },
  { id: "first-light", label: "First Light", mood: "focus", context: "study", transpose: 5, wave: "sine", pace: 22000 },

  { id: "slow-current", label: "Slow Current", mood: "flow", context: "lab" },
  { id: "glassware", label: "Glassware", mood: "flow", context: "lab", transpose: 3, cutoff: 1150 },
  { id: "chamber-air", label: "Chamber Air", mood: "flow", context: "chamber" },
  { id: "long-corridor", label: "Long Corridor", mood: "flow", context: "chamber", transpose: -3, pace: 24000 },
  { id: "river-ledger", label: "River Ledger", mood: "flow", context: "market", transpose: -5, wave: "triangle", pace: 21000 },
  { id: "evening-prep", label: "Evening Prep", mood: "flow", context: "study", transpose: -3, pace: 19000 },
  { id: "quiet-engine", label: "Quiet Engine", mood: "flow", context: "lab", transpose: -5, cutoff: 720 },
  { id: "harbour-watch", label: "Harbour Watch", mood: "flow", context: "market", transpose: 2, pace: 20500 },

  { id: "market-open", label: "Market Open", mood: "energy", context: "market", pace: 12000 },
  { id: "trading-floor", label: "Trading Floor", mood: "energy", context: "market", transpose: 3, pace: 11000, cutoff: 1100 },
  { id: "final-stretch", label: "Final Stretch", mood: "energy", context: "court", transpose: 2, pace: 12500 },
  { id: "exam-morning", label: "Exam Morning", mood: "energy", context: "study", transpose: 5, pace: 13000, cutoff: 1200 },
  { id: "bright-wire", label: "Bright Wire", mood: "energy", context: "lab", transpose: 7, pace: 11500, cutoff: 1500 },

  /* 10 public-domain classical motifs */
  { id: "gymnopedie", label: "Gymnopédie No. 1", mood: "classical", category: "classical", context: "chamber", pace: 23000, pad: 0.03, bell: 0.05, licence: PD_LICENCE, source: "Satie motif, transcribed for the local engine.", ...THEMES.gymnopedie },
  { id: "clair-de-lune", label: "Clair de Lune", mood: "classical", category: "classical", context: "chamber", transpose: 2, pace: 24000, pad: 0.027, bell: 0.046, licence: PD_LICENCE, source: "Debussy motif, transcribed for the local engine.", ...THEMES["clair-de-lune"] },
  { id: "prelude-c", label: "Prelude in C", mood: "classical", category: "classical", context: "archive", pace: 22000, pad: 0.03, bell: 0.05, licence: PD_LICENCE, source: "Bach arpeggio motif, re-voiced for the local engine.", ...THEMES["prelude-c"] },
  { id: "fur-elise", label: "Für Elise", mood: "classical", category: "classical", context: "study", transpose: 2, pace: 22000, pad: 0.028, bell: 0.05, licence: PD_LICENCE, source: "Beethoven motif, transcribed for the local engine.", ...THEMES["fur-elise"] },
  { id: "eine-kleine", label: "Eine kleine Nachtmusik", mood: "classical", category: "classical", context: "court", pace: 23000, pad: 0.03, bell: 0.048, licence: PD_LICENCE, source: "Mozart motif, transcribed for the local engine.", ...THEMES["eine-kleine"] },
  { id: "canon-d", label: "Canon in D", mood: "classical", category: "classical", context: "chamber", transpose: 2, pace: 24000, pad: 0.028, bell: 0.046, licence: PD_LICENCE, source: "Pachelbel ground, transcribed for the local engine.", ...THEMES["canon-d"] },
  { id: "spring", label: "Spring", mood: "classical", category: "classical", context: "market", pace: 22000, pad: 0.03, bell: 0.05, licence: PD_LICENCE, source: "Vivaldi motif, transcribed for the local engine.", ...THEMES.spring },
  { id: "morning-mood", label: "Morning Mood", mood: "classical", category: "classical", context: "chamber", transpose: 3, pace: 24000, pad: 0.028, bell: 0.048, licence: PD_LICENCE, source: "Grieg motif, transcribed for the local engine.", ...THEMES["morning-mood"] },
  { id: "sarabande", label: "Sarabande", mood: "classical", category: "classical", context: "court", transpose: 2, pace: 24000, pad: 0.03, bell: 0.047, licence: PD_LICENCE, source: "Handel motif, transcribed for the local engine.", ...THEMES.sarabande },
  { id: "nocturne", label: "Nocturne Op. 9", mood: "classical", category: "classical", context: "archive", transpose: 2, pace: 24000, pad: 0.027, bell: 0.048, licence: PD_LICENCE, source: "Chopin motif, transcribed for the local engine.", ...THEMES.nocturne },

  /* 5 public-domain ragtime / early-jazz motifs */
  { id: "maple-leaf", label: "Maple Leaf Rag", mood: "jazz", category: "jazz", context: "market", wave: "triangle", cutoff: 1240, pace: 15000, pad: 0.036, bell: 0.05, licence: PD_LICENCE, source: "Joplin motif, transcribed for the local engine.", ...THEMES["maple-leaf"] },
  { id: "entertainer", label: "The Entertainer", mood: "jazz", category: "jazz", context: "market", transpose: 2, wave: "triangle", cutoff: 1300, pace: 15000, pad: 0.036, bell: 0.05, licence: PD_LICENCE, source: "Joplin motif, transcribed for the local engine.", ...THEMES.entertainer },
  { id: "elite-syncopations", label: "Elite Syncopations", mood: "jazz", category: "jazz", context: "court", wave: "triangle", cutoff: 1180, pace: 15500, pad: 0.034, bell: 0.049, licence: PD_LICENCE, source: "Joplin motif, transcribed for the local engine.", ...THEMES["elite-syncopations"] },
  { id: "charleston", label: "Charleston", mood: "jazz", category: "jazz", context: "market", transpose: 2, wave: "triangle", cutoff: 1260, pace: 14500, pad: 0.035, bell: 0.051, licence: PD_LICENCE, source: "James P. Johnson motif, transcribed for the local engine.", ...THEMES.charleston },
  { id: "carolina-shout", label: "Carolina Shout", mood: "jazz", category: "jazz", context: "court", transpose: 2, wave: "triangle", cutoff: 1200, pace: 15000, pad: 0.034, bell: 0.05, licence: PD_LICENCE, source: "James P. Johnson motif, transcribed for the local engine.", ...THEMES["carolina-shout"] },

  /* 5 deep-work moods, original and quiet */
  { id: "night-reading", label: "Night Reading", mood: "focus", category: "deep", context: "archive", transpose: -5, wave: "sine", cutoff: 640, pace: 26000, pad: 0.04, bell: 0.02, ...ORIGINAL },
  { id: "rain-on-the-catalogue", label: "Rain on the Catalogue", mood: "flow", category: "deep", context: "archive", transpose: 3, wave: "sine", cutoff: 780, pace: 24000, air: 640, pad: 0.04, bell: 0.018, ...ORIGINAL },
  { id: "slow-pulse", label: "Slow Pulse", mood: "flow", category: "deep", context: "lab", transpose: -7, wave: "triangle", cutoff: 600, pace: 22000, pad: 0.042, bell: 0.016, ...ORIGINAL },
  { id: "empty-library", label: "Empty Library", mood: "focus", category: "deep", context: "chamber", transpose: -2, wave: "sine", cutoff: 560, pace: 28000, air: 260, pad: 0.044, bell: 0.014, ...ORIGINAL },
  { id: "blue-hour", label: "Blue Hour", mood: "flow", category: "deep", context: "study", transpose: -5, wave: "triangle", cutoff: 700, pace: 25000, pad: 0.038, bell: 0.02, ...ORIGINAL },
] as const satisfies readonly TrackDef[];

export type AmbienceMode = (typeof TRACK_DEFS)[number]["id"];

const MODES = Object.fromEntries(
  TRACK_DEFS.map((def: TrackDef) => {
    const base = BASE[def.context];
    const spec: ModeSpec = {
      ...base,
      label: def.label,
      root: base.root * Math.pow(2, (def.transpose ?? 0) / 12),
      wave: def.wave ?? base.wave,
      cutoff: def.cutoff ?? base.cutoff,
      pace: def.pace ?? base.pace,
      air: def.air ?? base.air,
      pad: def.pad ?? base.pad,
      bell: def.bell ?? base.bell,
      theme: def.theme,
      themeStep: def.themeStep,
    };
    return [def.id, spec];
  })
) as Record<AmbienceMode, ModeSpec>;

const TRACK_BY_ID = Object.fromEntries(TRACK_DEFS.map((def) => [def.id, def])) as Record<
  AmbienceMode,
  TrackDef
>;

function categoryOf(def: TrackDef): AmbienceCategory {
  if (def.category) return def.category;
  if (def.mood === "classical") return "classical";
  if (def.mood === "jazz") return "jazz";
  return "rooms";
}

/** Stable library for the picker. The score is generated; nothing is streamed. */
export const ambienceTracks = TRACK_DEFS.map((def: TrackDef) => {
  const original = categoryOf(def) === "rooms" || categoryOf(def) === "deep";
  return {
    id: def.id as AmbienceMode,
    label: def.label,
    mood: def.mood,
    context: def.context,
    contextLabel: BASE[def.context].label,
    category: categoryOf(def),
    composer: def.composer ?? ORIGINAL.composer,
    work: def.work ?? ORIGINAL.work,
    year: def.year ?? ORIGINAL.year,
    licence: def.licence ?? ORIGINAL.licence,
    source: def.source ?? ORIGINAL.source,
    original,
  };
});

export const ambienceCategories: { id: AmbienceCategory; label: string; blurb: string }[] = [
  { id: "rooms", label: "Rooms", blurb: "Original generated room scores for a place in the graph." },
  { id: "classical", label: "Classical", blurb: "Short public-domain motifs, transcribed as note data." },
  { id: "jazz", label: "Jazz & ragtime", blurb: "Public-domain ragtime and early-jazz motifs." },
  { id: "deep", label: "Deep work", blurb: "Slow original moods for long, quiet reading." },
];

export function ambienceModeAttribution(m: AmbienceMode): string {
  const def = TRACK_BY_ID[m];
  if (categoryOf(def) === "rooms" || categoryOf(def) === "deep") return "original score";
  return `${def.composer ?? "public domain"} · ${def.year ?? ""}`.trim();
}

export function ambienceTrackForContext(context: AmbienceContext): AmbienceMode {
  return (TRACK_DEFS.find((def) => def.context === context)?.id ?? TRACK_DEFS[0].id) as AmbienceMode;
}

export function ambienceModeMood(m: AmbienceMode): AmbienceMood {
  return TRACK_BY_ID[m].mood;
}

type Graph = {
  master: GainNode;
  compressor: DynamicsCompressorNode;
  wet: GainNode;
  reverb: ConvolverNode;
  padBus: GainNode;
  bellBus: GainNode;
  airBus: GainNode;
  noise: AudioBufferSourceNode | null;
  lfos: OscillatorNode[];
};

let ctx: AudioContext | null = null;
let graph: Graph | null = null;
let mode: AmbienceMode = "quiet-desk";
let playing = false;
let volume = 0.62;
let chordTimer: ReturnType<typeof setTimeout> | null = null;
let bellTimer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;
let chordIndex = 0;
let duckCount = 0;
let listenersReady = false;
const playingVideos = new Set<HTMLVideoElement>();

/* ------------------------------------------------------------------ */
/* Shared player state                                                */
/*                                                                    */
/* The floating StudyAmbience pill and the Music Room are two views    */
/* of one engine. Keeping React state in each tree would let them      */
/* disagree about what is playing, so the engine owns a tiny external  */
/* store and both surfaces subscribe to it.                           */
/* ------------------------------------------------------------------ */

export type AmbienceState = {
  mode: AmbienceMode;
  playing: boolean;
  volume: number;
};

let stateSnapshot: AmbienceState = { mode, playing, volume };
const stateListeners = new Set<() => void>();

/* Hydration must start from what the server rendered. The layout effect can
   restore a stored track before a streamed page (such as /music) hydrates, so
   the live snapshot may already name a different score. Returning a frozen
   server value keeps the first client render identical; useSyncExternalStore
   then re-renders with the restored track. */
const serverSnapshot: AmbienceState = Object.freeze({
  mode: "quiet-desk",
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

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function makeImpulse(context: AudioContext, seconds = 2.8) {
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      /* a soft, dark tail — not a cathedral, a quiet room */
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.7;
    }
  }
  return buffer;
}

function makeAir(context: AudioContext) {
  const seconds = 4;
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.2;
    }
  }
  return buffer;
}

function buildGraph(context: AudioContext): Graph {
  const master = context.createGain();
  master.gain.value = 0.0001;

  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -28;
  compressor.knee.value = 26;
  compressor.ratio.value = 2.4;
  compressor.attack.value = 0.14;
  compressor.release.value = 0.7;

  const reverb = context.createConvolver();
  reverb.buffer = makeImpulse(context);
  const wet = context.createGain();
  wet.gain.value = 0.34;

  const padBus = context.createGain();
  padBus.gain.value = 1;
  const bellBus = context.createGain();
  bellBus.gain.value = 1;
  const airBus = context.createGain();
  airBus.gain.value = 1;

  padBus.connect(master);
  padBus.connect(reverb);
  bellBus.connect(master);
  bellBus.connect(reverb);
  airBus.connect(master);
  reverb.connect(wet);
  wet.connect(master);

  master.connect(compressor);
  compressor.connect(context.destination);

  const noiseSource = context.createBufferSource();
  noiseSource.buffer = makeAir(context);
  noiseSource.loop = true;
  const noiseFilter = context.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = MODES[mode].air;
  noiseFilter.Q.value = 0.55;
  const noiseGain = context.createGain();
  noiseGain.gain.value = 0.012;
  noiseSource.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(airBus);
  noiseSource.start();

  return {
    master,
    compressor,
    wet,
    reverb,
    padBus,
    bellBus,
    airBus,
    noise: noiseSource,
    lfos: [],
  };
}

function frequency(root: number, semitones: number) {
  return root * Math.pow(2, semitones / 12);
}

function schedulePad(context: AudioContext, g: Graph, spec: ModeSpec, chord: number[], when: number, duration: number) {
  for (let i = 0; i < chord.length; i++) {
    const f = frequency(spec.root, chord[i]);
    /* the root sits lower and quieter; upper voices carry the room */
    const level = spec.pad * (i === 0 ? 0.9 : i === 1 ? 0.75 : 0.5) * (1 + (i % 2) * 0.04);
    const voiceGain = context.createGain();
    voiceGain.gain.setValueAtTime(0.0001, when);
    voiceGain.gain.linearRampToValueAtTime(level, when + (i === 0 ? 3.4 : 2.6));
    voiceGain.gain.setValueAtTime(level, when + Math.max(0.2, duration - 3.8));
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(spec.cutoff * 0.7, when);
    filter.frequency.linearRampToValueAtTime(spec.cutoff, when + 4.2);
    filter.Q.value = 0.35;

    for (const detune of [-4, 0, 5]) {
      const osc = context.createOscillator();
      osc.type = spec.wave;
      osc.frequency.value = f;
      osc.detune.value = detune;
      osc.connect(voiceGain);
      osc.start(when);
      osc.stop(when + duration + 0.08);
    }

    const send = context.createGain();
    send.gain.value = 0.55;
    voiceGain.connect(filter);
    filter.connect(g.padBus);
    filter.connect(send);
    send.connect(g.reverb);
  }

  /* one low, clean root an octave below the voicing */
  const rootOsc = context.createOscillator();
  rootOsc.type = "sine";
  rootOsc.frequency.value = frequency(spec.root, chord[0]) / 2;
  const rootGain = context.createGain();
  rootGain.gain.setValueAtTime(0.0001, when);
  rootGain.gain.linearRampToValueAtTime(spec.pad * 0.4, when + 3.8);
  rootGain.gain.setValueAtTime(spec.pad * 0.4, when + Math.max(0.2, duration - 4.4));
  rootGain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  rootOsc.connect(rootGain);
  rootGain.connect(g.padBus);
  rootOsc.start(when);
  rootOsc.stop(when + duration + 0.08);
}

function scheduleBell(context: AudioContext, g: Graph, spec: ModeSpec, when: number) {
  const semi = spec.scale[Math.floor(Math.random() * spec.scale.length)];
  const f = frequency(spec.root, semi + 12);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(spec.bell, when + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 4.6);

  const osc = context.createOscillator();
  osc.type = "sine";
  osc.frequency.value = f;
  osc.connect(gain);
  gain.connect(g.bellBus);

  const overtone = context.createOscillator();
  overtone.type = "sine";
  overtone.frequency.value = f * 2.01;
  const overtoneGain = context.createGain();
  overtoneGain.gain.value = 0.18;
  overtone.connect(overtoneGain);
  overtoneGain.connect(gain);

  osc.start(when);
  osc.stop(when + 4.8);
  overtone.start(when);
  overtone.stop(when + 4.8);
}

function scheduleTheme(context: AudioContext, g: Graph, spec: ModeSpec, start: number) {
  const theme = spec.theme;
  if (!theme?.length) return;
  const step = Math.max(0.28, spec.themeStep ?? 0.65);
  theme.forEach((midi, index) => {
    const when = start + 0.75 + index * step;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const gain = context.createGain();
    const level = spec.bell * 1.25;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.9, step * 2.6));

    const osc = context.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const overtone = context.createOscillator();
    overtone.type = "sine";
    overtone.frequency.value = freq * 2.004;
    const overtoneGain = context.createGain();
    overtoneGain.gain.value = 0.14;
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    osc.connect(gain);
    gain.connect(g.bellBus);

    const send = context.createGain();
    send.gain.value = 0.24;
    gain.connect(send);
    send.connect(g.reverb);

    osc.start(when);
    osc.stop(when + Math.max(1.4, step * 3.2));
    overtone.start(when);
    overtone.stop(when + Math.max(1.4, step * 3.2));
  });
}

function scheduleNext(context: AudioContext, g: Graph, spec: ModeSpec, myGeneration: number) {
  if (!playing || myGeneration !== generation) return;
  const chord = spec.chords[chordIndex % spec.chords.length];
  chordIndex += 1;
  const start = context.currentTime + 0.08;
  schedulePad(context, g, spec, chord, start, spec.pace / 1000 + 4.6);
  scheduleTheme(context, g, spec, start);

  chordTimer = setTimeout(() => scheduleNext(context, g, spec, myGeneration), spec.pace);
}

function scheduleNextBell(context: AudioContext, g: Graph, spec: ModeSpec, myGeneration: number) {
  if (!playing || myGeneration !== generation) return;
  scheduleBell(context, g, spec, context.currentTime + 0.2);
  const gap = 17000 + Math.random() * 14000;
  bellTimer = setTimeout(() => scheduleNextBell(context, g, spec, myGeneration), gap);
}

function clearTimers() {
  if (chordTimer) clearTimeout(chordTimer);
  if (bellTimer) clearTimeout(bellTimer);
  chordTimer = null;
  bellTimer = null;
}

function targetLevel() {
  return Math.max(0, Math.min(1, volume)) * (duckCount > 0 ? 0.07 : 0.28);
}

function applyLevel(context: AudioContext, g: Graph) {
  g.master.gain.cancelScheduledValues(context.currentTime);
  g.master.gain.setTargetAtTime(Math.max(0.0001, targetLevel()), context.currentTime, 0.55);
}

function scanVideos(context: AudioContext) {
  if (typeof document === "undefined") return;
  playingVideos.clear();
  document.querySelectorAll("video").forEach((video) => {
    if (!video.paused && !video.muted && video.volume > 0) playingVideos.add(video);
  });
  duckCount = playingVideos.size;
  if (graph && playing) applyLevel(context, graph);
}

function attachVideoDucking(context: AudioContext) {
  if (listenersReady || typeof document === "undefined") return;
  listenersReady = true;

  const recompute = () => {
    duckCount = playingVideos.size;
    if (graph && playing) applyLevel(context, graph);
  };

  const onPlay = (event: Event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.muted) return;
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

  /* a muted video should never hold the ambience down */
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

function disposeGraph(g: Graph) {
  try {
    g.noise?.stop();
  } catch {
    /* already stopped */
  }
  g.master.disconnect();
  g.wet.disconnect();
  g.reverb.disconnect();
  g.padBus.disconnect();
  g.bellBus.disconnect();
  g.airBus.disconnect();
}

export function ambienceModeLabel(m: AmbienceMode) {
  return MODES[m].label;
}

export function ambienceModeContext(m: AmbienceMode): AmbienceContext {
  return TRACK_BY_ID[m].context;
}

export function ambienceStart(nextMode: AmbienceMode = mode): boolean {
  if (typeof window === "undefined") return false;
  const context = getContext();
  if (!context) return false;
  if (context.state === "suspended") void context.resume();

  mode = nextMode;
  if (graph) {
    /* changing rooms (or resuming): fade the old graph out, then dispose it */
    const old = graph;
    const now = context.currentTime;
    old.master.gain.cancelScheduledValues(now);
    old.master.gain.setTargetAtTime(0.0001, now, 0.25);
    window.setTimeout(() => disposeGraph(old), 1100);
    clearTimers();
  }

  playing = true;
  generation += 1;
  const myGeneration = generation;
  graph = buildGraph(context);
  const spec = MODES[mode];
  chordIndex = 0;
  attachVideoDucking(context);
  scanVideos(context);
  applyLevel(context, graph);
  scheduleNext(context, graph, spec, myGeneration);
  scheduleNextBell(context, graph, spec, myGeneration);
  publishState();
  return true;
}

export function ambienceStop() {
  if (typeof window === "undefined") return;
  playing = false;
  generation += 1;
  clearTimers();
  publishState();
  const context = ctx;
  const g = graph;
  if (context && g) {
    const now = context.currentTime;
    g.master.gain.cancelScheduledValues(now);
    g.master.gain.setTargetAtTime(0.0001, now, 0.35);
    window.setTimeout(() => {
      if (playing) return;
      if (graph === g) {
        disposeGraph(g);
        graph = null;
      }
    }, 900);
  }
}

export function ambienceSetMode(next: AmbienceMode) {
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem("pg_ambience_track", next); } catch { /* private mode */ }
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
    return raw && raw in TRACK_BY_ID ? (raw as AmbienceMode) : null;
  } catch {
    return null;
  }
}

export function ambienceSetVolume(next: number) {
  volume = Math.max(0, Math.min(1, next));
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem("pg_ambience_volume", String(volume)); } catch { /* private mode */ }
  }
  if (ctx && graph && playing) applyLevel(ctx, graph);
  publishState();
}

export function ambienceReadVolume() {
  if (typeof window === "undefined") return 0.62;
  try {
    const raw = window.localStorage.getItem("pg_ambience_volume");
    if (raw == null) return 0.62;
    const value = Number(raw);
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.62;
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

/* Suspend and stop scheduling while the tab is hidden. On return, restart the
   scheduler from the live clock; otherwise frozen timers would pile chords up
   at the same instant and release them all on resume. */
function handleVisibility() {
  const context = ctx;
  if (!context || !playing) return;

  if (document.hidden) {
    clearTimers();
    generation += 1;
    if (context.state === "running") void context.suspend();
    return;
  }

  void context.resume().then(() => {
    if (!playing || !graph) return;
    const myGeneration = generation;
    const spec = MODES[mode];
    scheduleNext(context, graph, spec, myGeneration);
    scheduleNextBell(context, graph, spec, myGeneration);
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", handleVisibility);
}
