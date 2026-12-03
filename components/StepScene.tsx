"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Step } from "@/lib/types";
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

   Each step is a CHOICE among three tiles: one real move, two traps (jump
   ahead / force the answer). A wrong tile STAYS marked — the world explains
   the dependency in the coach line and refuses the move.

   The world itself is a real Three.js construction. The topic selects the
   construction family; the landed step selects the chunk that gets built.
   Every step therefore changes geometry, not just a counter.
--------------------------------------------------------------------------- */

type Coach = { kind: "idle" | "ok" | "bad"; msg: string };
type Choice = { key: string; title: string; math: string; correct: boolean; why: string };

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

/* ---------------------------------------------------------------------------
   The decoy engine — three tiles per step: the true move plus TWO authored
   distractors: "jump ahead to a record not yet earned" and "force the
   answer / recall the result without building".
--------------------------------------------------------------------------- */

function buildChoices(steps: Step[], i: number): Choice[] {
  const step = steps[i];
  const correct: Choice = {
    key: "right",
    title: step.title,
    math: short(step.content, 64),
    correct: true,
    why: step.note ? step.note.replace(/^#\s*/, "") : "The record stands — this move is earned.",
  };

  const others = steps
    .map((s, j) => ({ s, j }))
    .filter((o) => o.j !== i && o.s.title !== step.title);

  const traps: Choice[] = [];
  if (others.length) {
    const next = others.find((o) => o.j === i + 1) ?? others.find((o) => o.j === i - 1) ?? others[0];
    const where = next.j > i ? `the very next record — step ${next.j + 1}` : `a later record — step ${next.j + 1}`;
    traps.push({
      key: "trap-step",
      title: `Jump to “${short(next.s.title, 40)}”`,
      math: `skip ahead → step ${next.j + 1}`,
      correct: false,
      why: `“${short(next.s.title, 36)}” is ${where} — the construction collapses without step ${i + 1} first${step.note ? `: ${step.note.replace(/^#\s*/, "")}` : "."}`,
    });
  }
  traps.push({
    key: "trap-force",
    title: "Force the answer now",
    math: "assume the result and move on",
    correct: false,
    why: step.note
      ? `No forcing — ${step.note.replace(/^#\s*/, "")}`
      : `There is no skipping the build — ${step.title.toLowerCase()} is the move that earns the result.`,
  });

  const all = [correct, ...traps];
  const order = (step.content.length + i * 2) % 3;
  const rotated = order === 1 ? [all[1], all[0], all[2]] : order === 2 ? [all[2], all[0], all[1]] : all;
  return rotated;
}

export default function StepScene({ steps, subjectSlug = "mathematics", topicSlug, triesLeft, onConstructed, onRestart }: {
  steps: Step[];
  subjectSlug?: string;
  topicSlug?: string;
  /** attempts remaining on the exam options, shown beside the step label */
  triesLeft?: number;
  onConstructed?: () => void;
  /** replay un-earns the construction, so the answer gate closes again */
  onRestart?: () => void;
}) {
  const [built, setBuilt] = useState(0);
  const [tried, setTried] = useState<Record<string, boolean>>({});
  const [slips, setSlips] = useState(0);
  const [coach, setCoach] = useState<Coach>({ kind: "idle", msg: "Tap the next step. The world rebuilds as you go." });
  const [ringMiss, setRingMiss] = useState(false);
  const [pulse, setPulse] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);

  const complete = built >= steps.length;
  const slipped = Object.keys(tried).length > 0;
  const currentStep = steps[Math.min(built, steps.length - 1)];
  const choices = useMemo(() => (complete ? [] : buildChoices(steps, Math.min(built, steps.length - 1))), [built, steps, complete]);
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

  function land(c: Choice) {
    if (c.correct) {
      setTried({});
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
      sfx("wrong");
      setTried((t) => ({ ...t, [c.key]: true }));
      setSlips((s) => s + 1);
      setCoach({ kind: "bad", msg: c.why });
      setRingMiss(true);
      setPulse((p) => p + 1);
    }
  }

  function replay() {
    firedRef.current = false;
    setBuilt(0);
    setTried({});
    setSlips(0);
    setCoach({ kind: "idle", msg: "Tap the next step. The world rebuilds as you go." });
    setRingMiss(false);
    onRestart?.();
  }

  return (
    <div className={`stepcard${complete ? " is-complete" : ""}`}>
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
            const bad = !complete && ringMiss && i === built && slipped;
            return (
              <div key={i} className={`cell${built > i ? " cell-ok" : bad ? " cell-bad" : ""}`}>
                <div className="l">{short(s.title, 12)}</div>
                <div className="v">{built > i ? short(s.content, 18) : bad ? "✗" : "?"}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`stepcoach${coach.kind === "ok" ? " s-ok" : coach.kind === "bad" ? " s-bad" : ""}`} role="status" aria-live="polite">
        <span className="dot" aria-hidden />
        <span>{coach.msg}</span>
      </div>

      {complete ? (
        <div className="solved card">
          <span className="solved-lead">Constructed ✓</span>
          <span className="solved-line">
            The construction stands — the exam options below are earned. Built in {steps.length} step{steps.length === 1 ? "" : "s"} with {slips === 1 ? "1 slip" : `${slips} slips`}.
          </span>
          <div className="build-chips" aria-hidden>
            {steps.map((s, i) => (
              <span key={i} className={`bchip${i === steps.length - 1 ? " bwin" : ""}`}>{short(s.title, 22)}</span>
            ))}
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
                className={`s-opt${tried[c.key] ? " s-tried" : ""}`}
                disabled={!!tried[c.key]}
                onClick={() => land(c)}
              >
                <span className="t">
                  {c.title}
                  {tried[c.key] && <span className="tag">Not quite</span>}
                </span>
                <span className="m">{c.correct ? <MathText text={c.math} /> : c.math}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
