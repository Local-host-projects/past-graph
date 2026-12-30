"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { Step } from "@/lib/types";
import { buildChoices, type StepChoice } from "@/lib/step-moves";
import { recordActivity } from "@/lib/backlog";
import MathText from "./MathText";
import { sfx } from "@/lib/sfx";

const Stage3D = dynamic(() => import("./Stage3D"), {
  ssr: false,
  loading: () => (
    <div className="stage3d stage3d-loading">
      <span className="mono">raising the stage…</span>
    </div>
  ),
});

/* ---------------------------------------------------------------------------
   StepScene — the constructive core.

   Each step is a CHOICE among three real transitions: the earned move and two
   plausible wrong ways to transform the same state. There are no "jump
   ahead" or "force the answer" tiles. A wrong tile STAYS marked, keeps its
   own explanation, and the world refuses the move.

   The world itself is a real Three.js construction. The topic selects the
   construction family; the landed step selects the chunk that gets built.
   Every step therefore changes geometry, not just a counter.
--------------------------------------------------------------------------- */

type Coach = { kind: "idle" | "ok" | "bad"; msg: string };

/* Every topic in the catalogue gets a construction family that is actually
   about that topic. Bridge/circuit are two builders, not the model. */
const TOPIC_WORLD: Record<string, string> = {
  "physics:kinematics": "arc",
  "physics:dynamics": "force",
  "physics:measurement": "ruler",
  "physics:electricity": "circuit",
  "physics:magnetism": "circuit",
  "physics:waves-sound": "wave",
  "physics:light-optics": "optics",
  "physics:fluids-heat": "fluids",
  "physics:work-energy": "pendulum",
  "physics:modern-physics": "atom",

  "chemistry:stoichiometry": "balance",
  "chemistry:acids-bases": "flask",
  "chemistry:separation": "flask",
  "chemistry:rates-equilibrium": "graph",
  "chemistry:organic": "molecule",
  "chemistry:atomic-structure": "atom",
  "chemistry:periodicity-bonding": "atom",
  "chemistry:metals-nonmetals": "atom",
  "chemistry:redox-electrochem": "circuit",

  "biology:cell-structure": "cell",
  "biology:cellular-processes": "cell",
  "biology:systems": "flow",
  "biology:excretion-nerve": "flow",
  "biology:genetics": "punnett",
  "biology:reproduction": "punnett",
  "biology:ecology": "web",
  "biology:evolution": "web",

  "mathematics:geometry": "shape",
  "mathematics:trigonometry": "shape",
  "mathematics:quadratics": "graph",
  "mathematics:calculus": "graph",
  "mathematics:indices-logs": "graph",
  "mathematics:statistics": "bars",
  "mathematics:progressions": "sequence",
  "mathematics:number-surds": "numberline",

  "english:lexis-structure": "sentence",
  "english:oral-forms": "sentence",
  "english:antonyms-synonyms": "sentence",
  "english:novel": "book",
  "english:comprehension": "book",

  "economics:policy": "market",
  "economics:macro-growth": "market",
  "economics:countries": "market",
};

const TOPIC_LABEL: Record<string, string> = {
  "physics:dynamics": "Forces",
  "physics:measurement": "Scale reading",
  "physics:work-energy": "Energy path",
  "physics:modern-physics": "Energy levels",
  "chemistry:redox-electrochem": "Electron flow",
  "chemistry:rates-equilibrium": "Rate curve",
  "biology:systems": "Body system",
  "biology:excretion-nerve": "Nerve & kidney",
  "biology:reproduction": "Reproduction",
  "biology:evolution": "Selection web",
  "mathematics:progressions": "Progression",
  "mathematics:statistics": "Distribution",
  "english:lexis-structure": "The sentence",
  "english:oral-forms": "The sentence",
  "english:antonyms-synonyms": "The sentence",
  "english:novel": "The passage",
  "english:comprehension": "The passage",
  "economics:policy": "Policy market",
  "economics:macro-growth": "Growth market",
  "economics:countries": "Trade market",
};

const MOTIF_LABEL: Record<string, string> = {
  droplets: "Emulsification",
  mesh: "Clot mesh",
  osmosis: "Osmosis",
  punnett: "Punnett square",
  circuit: "Circuit",
  flask: "Titration",
  cell: "The cell",
  arc: "Trajectory",
  bridge: "The bridge",
  wave: "Wave",
  atom: "Atom",
  shape: "Geometry",
  bars: "Distribution",
  molecule: "Molecule",
  web: "Food web",
  force: "Free body",
  flow: "Pathway",
  fluids: "Upthrust & pressure",
  thermo: "Heat balance",
  ruler: "Scale reading",
  market: "Market",
  graph: "Graph",
  numberline: "Number line",
  sentence: "The sentence",
  sequence: "The progression",
  book: "The passage",
  pendulum: "The pendulum",
  decay: "Half-life chain",
  balance: "The balance",
  optics: "Ray diagram",
};

const SUBJECT_FALLBACK: Record<string, string> = {
  mathematics: "graph",
  physics: "arc",
  chemistry: "flask",
  biology: "cell",
  english: "sentence",
  economics: "market",
};

const SUBJECT_LABEL: Record<string, string> = {
  mathematics: "The graph",
  physics: "Motion",
  chemistry: "Reaction",
  biology: "The cell",
  english: "The sentence",
  economics: "The market",
};

function short(s: string, n: number) {
  const t = s.trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/* An explicit bridge/truss/suspension question keeps its bridge. Everything
   else uses the family that belongs to its topic — never a keyword accident. */
function isBridgeQuestion(steps: Step[]) {
  const hay = steps
    .map((s) => `${s.title} ${s.content} ${s.note ?? ""}`)
    .join(" ")
    .toLowerCase();
  return /\b(bridge|truss|suspension)\b/.test(hay);
}

/* A half-life question is a decay chain, not a generic atom; everything else
   in modern physics keeps the energy-level atom. */
function isDecayQuestion(steps: Step[]) {
  const hay = steps
    .map((s) => `${s.title} ${s.content} ${s.note ?? ""}`)
    .join(" ")
    .toLowerCase();
  return /\b(half[- ]life|radioactive|radioactivity|decay|daughter|parent nucleus)\b/.test(hay);
}

/* Heat calculations belong on a calorimeter, not in a titration rig; buoyancy
   and pressure questions keep the immersed-block vessel. */
function isHeatQuestion(steps: Step[]) {
  const hay = steps
    .map((s) => `${s.title} ${s.content} ${s.note ?? ""}`)
    .join(" ")
    .toLowerCase();
  return /\b(ice|steam|latent|specific heat|heat capacity|thermal|temperature|boiling|melt|vapori[sz]|calorimeter)\b/.test(hay);
}

/* Osmosis experiments are about the membrane, not the organelles; the
   thistle-funnel and red-cell questions use the dedicated osmosis bench. */
function isOsmosisQuestion(steps: Step[]) {
  const hay = steps
    .map((s) => `${s.title} ${s.content} ${s.note ?? ""}`)
    .join(" ")
    .toLowerCase();
  return /\b(osmosis|osmotic|thistle funnel|semi-?permeable|plasmolys|turgid|water potential|distilled water)\b/.test(hay);
}

export default function StepScene({ steps, subjectSlug = "mathematics", topicSlug, stem, triesLeft, questionId, onConstructed, onRestart, onSlip, compact = false, side }: {
  steps: Step[];
  subjectSlug?: string;
  topicSlug?: string;
  /** the opening state — used only when a step needs a fallback transition */
  stem?: string;
  /** attempts remaining on the exam options, shown beside the step label */
  triesLeft?: number;
  /** ties a step move to its question for the Backlog */
  questionId?: string;
  onConstructed?: () => void;
  /** replay un-earns the construction, so the answer gate closes again */
  onRestart?: () => void;
  /** a wrong step move; Beat My Path counts these toward the challenge score */
  onSlip?: () => void;
  /** feed density: compact solved state + optional side slot (the earned options) */
  compact?: boolean;
  /** rendered in the action column after the step choices (or after completion) */
  side?: ReactNode;
}) {
  const idleCoach = compact
    ? "Tap the next step."
    : "Tap the next step. The world rebuilds as you go.";
  const [built, setBuilt] = useState(0);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [slips, setSlips] = useState(0);
  const [coach, setCoach] = useState<Coach>({ kind: "idle", msg: idleCoach });
  const [ringMiss, setRingMiss] = useState(false);
  const [pulse, setPulse] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);
  const shakeTimer = useRef<number | null>(null);

  const complete = built >= steps.length;
  const currentStep = steps[Math.min(built, steps.length - 1)];
  const choices = useMemo(
    () => (complete ? [] : buildChoices(steps, Math.min(built, steps.length - 1), stem, { subject: subjectSlug, topic: topicSlug })),
    [built, steps, complete, stem, subjectSlug, topicSlug]
  );
  const labels = useMemo(() => steps.map((s) => s.title), [steps]);

  const topicKey = `${subjectSlug}:${topicSlug ?? ""}`;
  const family = subjectSlug === "physics" && isBridgeQuestion(steps)
    ? "bridge"
    : topicKey === "physics:modern-physics" && isDecayQuestion(steps)
      ? "decay"
      : topicKey === "physics:fluids-heat" && isHeatQuestion(steps)
        ? "thermo"
        : (topicKey === "biology:cell-structure" || topicKey === "biology:cellular-processes") && isOsmosisQuestion(steps)
          ? "osmosis"
          : TOPIC_WORLD[topicKey] ?? SUBJECT_FALLBACK[subjectSlug] ?? "default";
  const worldLabel =
    (family === "decay" ? MOTIF_LABEL.decay : family === "thermo" ? MOTIF_LABEL.thermo : TOPIC_LABEL[topicKey]) ??
    MOTIF_LABEL[family] ??
    SUBJECT_LABEL[subjectSlug] ??
    "The world";

  function land(c: StepChoice) {
    recordActivity({
      type: "step",
      ref: questionId ?? `${subjectSlug}:${topicSlug ?? ""}:${currentStep.title}`,
      subject: subjectSlug,
      topic: topicSlug,
      outcome: c.correct ? "correct" : "wrong",
      detail: currentStep.title,
    });
    if (shakeTimer.current) {
      window.clearTimeout(shakeTimer.current);
      shakeTimer.current = null;
    }
    if (c.correct) {
      setWrongKey(null);
      setRingMiss(false);
      setCoach({ kind: "ok", msg: c.why });
      const next = built + 1;
      setBuilt(next);
      setPulse((p) => p + 1);
      sfx("tick");
      if (next >= steps.length && !firedRef.current) {
        firedRef.current = true;
        sfx("correct");
        onConstructed?.();
      }
    } else {
      if (wrongKey === c.key) return;
      sfx("wrong");
      setWrongKey(c.key);
      setSlips((s) => s + 1);
      setCoach({ kind: "bad", msg: c.why });
      setRingMiss(true);
      setPulse((p) => p + 1);
      onSlip?.();
      /* Wrong moves shake, explain, then return to normal so the learner can
         retry the same step without a permanent red scar. */
      shakeTimer.current = window.setTimeout(() => {
        setWrongKey(null);
        setRingMiss(false);
        shakeTimer.current = null;
      }, 520);
    }
  }

  function replay() {
    if (shakeTimer.current) {
      window.clearTimeout(shakeTimer.current);
      shakeTimer.current = null;
    }
    firedRef.current = false;
    setBuilt(0);
    setWrongKey(null);
    setSlips(0);
    setCoach({ kind: "idle", msg: idleCoach });
    setRingMiss(false);
    onRestart?.();
  }

  return (
    <div className={`stepcard${complete ? " is-complete" : ""}${compact ? " stepcard-compact" : ""}`}>
      <div className="step-visual">
      <div className="stage">
        <div className="stage-head">
          <span className="stage-label">{worldLabel}</span>
          <div className="segs" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`seg${built > i ? " seg-full" : i === built ? " seg-cur" : ""}`} />
            ))}
          </div>
        </div>
        <div ref={stageRef} className="stage-box" aria-live="polite">
          <Stage3D
            family={family}
            built={built}
            total={steps.length}
            labels={labels}
            miss={ringMiss ? pulse : 0}
            complete={complete}
          />
        </div>
        <div className="cells">
          {steps.map((s, i) => {
            const bad = !complete && ringMiss && i === built;
            return (
              <div key={i} className={`cell${built > i ? " cell-ok" : bad ? " cell-bad" : ""}`}>
                <div className="l">{short(s.title, 12)}</div>
                <div className="v">{built > i ? short(s.content, 18) : bad ? "✗" : "?"}</div>
              </div>
            );
          })}
        </div>
      </div>

      {!complete && (
        <div className="step-terminal" aria-label="Worked steps so far" aria-live="polite">
          <div className="step-terminal-head">
            <span className="dot" aria-hidden />
            <span>Worked steps</span>
            <span className="step-terminal-count">{built}/{steps.length}</span>
          </div>
          <div className="step-terminal-log">
            {steps.slice(0, built).map((s, i) => (
              <div key={i} className="step-terminal-row">
                <span className="step-terminal-prompt">$ step {i + 1}</span>
                <span className="step-terminal-title">{s.title}</span>
                <span className="step-terminal-out">= <MathText text={s.content} /></span>
              </div>
            ))}
            {built === 0 ? (
              <div className="step-terminal-row step-terminal-idle">
                <span className="step-terminal-prompt">$</span>
                <span>pick the move that works on {currentStep.title.toLowerCase()}…</span>
              </div>
            ) : (
              <div className="step-terminal-row step-terminal-idle">
                <span className="step-terminal-prompt">$</span>
                <span className="step-terminal-caret" aria-hidden>▍</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={`stepcoach${coach.kind === "ok" ? " s-ok" : coach.kind === "bad" ? " s-bad" : ""}`} role="status" aria-live="polite">
        <span className="dot" aria-hidden />
        <span>{coach.msg}</span>
      </div>

      {complete && compact && (
        <div className="s-solved-compact">
          <span className="solved-lead">Constructed ✓</span>
          <span className="s-solved-count">
            {steps.length} step{steps.length === 1 ? "" : "s"}
            {slips > 0 ? ` · ${slips === 1 ? "1 slip" : `${slips} slips`}` : ""}
          </span>
          <button type="button" className="s-replay-btn" onClick={replay}>
            Replay
          </button>
        </div>
      )}
      </div>

      <div className="step-action">
      {complete ? compact ? null : (
        <div className="solved card">
          <span className="solved-lead">Constructed ✓</span>
          <span className="solved-line">
            The construction stands — the exam options below are earned. Built in {steps.length} step{steps.length === 1 ? "" : "s"} with {slips === 1 ? "1 slip" : `${slips} slips`}.
          </span>
          <div className="path-log">
            <div className="path-log-head">
              <span>Path log</span>
              <span className="path-log-count">{steps.length}/{steps.length}</span>
            </div>
            <ol className="path-trace" aria-label="Every step you selected, in order">
              {steps.map((s, i) => (
                <li key={i} className="path-step">
                  <span className="path-i" aria-hidden>{i + 1}</span>
                  <span className="path-body">
                    <span className="path-title">{s.title}</span>
                    <span className="path-art"><MathText text={s.content} /></span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {slips > 0 && (
            <span className="solved-slip">The steps you slipped on will come back later in your feed.</span>
          )}
          <button className="btn btn-secondary s-replay" onClick={replay} style={{ cursor: "pointer" }}>
            Try the build again
          </button>
        </div>
      ) : (
        <div className="lane">
          <div className="lane-label">
            <span>{`Step ${Math.min(built + 1, steps.length)} of ${steps.length} · ${currentStep.title}`}</span>
            {triesLeft !== undefined && (
              <span className="lane-left">{triesLeft} {triesLeft === 1 ? "try" : "tries"} left</span>
            )}
          </div>
          <div className="s-opts">
            {choices.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`s-opt${wrongKey === c.key ? " s-shake" : ""}`}
                onClick={() => land(c)}
              >
                <span className="t">{c.title}</span>
                <span className="m">{c.correct ? <MathText text={c.content} /> : c.content}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {side}
      </div>
    </div>
  );
}
