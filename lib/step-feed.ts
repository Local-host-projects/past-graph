/**
 * Step feed engine — deterministic "one legal move at a time" trails.
 *
 * Every item is a state machine. A step is a TRANSITION: the learner taps an
 * option, the option transforms the visible artifact (equation, timeline,
 * essay plan, pseudocode, ledger, national-income table), and a wrong option
 * never advances the state — it stays on the board with the reason it fails.
 * Nothing is skippable, nothing is random; the same taps always produce the
 * same trail and the same score.
 */

export type TrailKind =
  | "equation"
  | "timeline"
  | "essay"
  | "algorithm"
  | "ledger"
  | "national-income";

export type LedgerLine = {
  date: string;
  particulars: string;
  folio?: string;
  debit?: number;
  credit?: number;
  balance: number;
  side: "Dr" | "Cr";
};

export type CalcLine = {
  label: string;
  working: string;
  value: string;
};

export type TrailOption = {
  id: string;
  /** the move, written as an instruction */
  label: string;
  /** the state after the move (working line, timeline entry, pseudocode line) */
  result: string;
  correct: boolean;
  /** why it is right, or exactly why the wrong move fails */
  why: string;
  note?: string;
  /** ledger row filled when this (correct) posting is applied */
  ledger?: LedgerLine;
  /** working-table row filled when this (correct) computation is applied */
  calc?: CalcLine;
};

export type TrailApplied = {
  stageId: string;
  stageTitle: string;
  optionId: string;
  label: string;
  result: string;
  why: string;
  ledger?: LedgerLine;
  calc?: CalcLine;
};

export type TrailContext = {
  item: TrailItem;
  applied: TrailApplied[];
  stageIndex: number;
  /** wrong option ids already tried at this stage */
  triedIds: string[];
  wrongCount: number;
};

export type TrailStage = {
  id: string;
  title: string;
  prompt: string | ((ctx: TrailContext) => string);
  options: TrailOption[] | ((ctx: TrailContext) => TrailOption[]);
};

export type TrailItem = {
  id: string;
  kind: TrailKind;
  subject: string;
  topic: string;
  /** short subject · topic caption, e.g. "Mathematics · Quadratics" */
  kicker: string;
  title: string;
  /** the target outcome, visible before the first tap */
  goal: string;
  /** the starting state shown in the artifact board */
  initial: string;
  steps: TrailStage[];
  finale: { heading: string; body: string };
};

export type TrailProgress = {
  stageIndex: number;
  applied: TrailApplied[];
  /** stageId → wrong option ids tried there (shown in place, never hidden) */
  tried: Record<string, string[]>;
  wrongCount: number;
  status: "open" | "done";
};

export const WRONG_PENALTY = 5;
export const SKIP_PENALTY = 10;

/** FNV-1a 32-bit: deterministic option rotation, no Math.random. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function newTrailProgress(): TrailProgress {
  return { stageIndex: 0, applied: [], tried: {}, wrongCount: 0, status: "open" };
}

export function trailScore(progress: TrailProgress): number {
  return Math.max(0, 100 - progress.wrongCount * WRONG_PENALTY);
}

export function trailStage(item: TrailItem, progress: TrailProgress): TrailStage | null {
  if (progress.status === "done") return null;
  return item.steps[progress.stageIndex] ?? null;
}

export function trailContext(item: TrailItem, progress: TrailProgress): TrailContext {
  const stage = item.steps[progress.stageIndex];
  return {
    item,
    applied: progress.applied,
    stageIndex: progress.stageIndex,
    triedIds: stage ? progress.tried[stage.id] ?? [] : [],
    wrongCount: progress.wrongCount,
  };
}

function resolveOptions(stage: TrailStage, ctx: TrailContext): TrailOption[] {
  return typeof stage.options === "function" ? stage.options(ctx) : stage.options;
}

export function trailPrompt(item: TrailItem, progress: TrailProgress): string {
  const stage = trailStage(item, progress);
  if (!stage) return "";
  const ctx = trailContext(item, progress);
  return typeof stage.prompt === "function" ? stage.prompt(ctx) : stage.prompt;
}

/** Untried options for the current stage, in a stable hash-rotated order. */
export function trailOptions(item: TrailItem, progress: TrailProgress): TrailOption[] {
  const stage = trailStage(item, progress);
  if (!stage) return [];
  const ctx = trailContext(item, progress);
  const tried = new Set(ctx.triedIds);
  return resolveOptions(stage, ctx)
    .filter((option) => !tried.has(option.id))
    .sort((a, b) => {
      const ha = hash(`${item.id}|${stage.id}|${a.id}`);
      const hb = hash(`${item.id}|${stage.id}|${b.id}`);
      return ha - hb;
    });
}

/** Wrong moves already tried at this stage, kept visible with their reasons. */
export function trailTried(item: TrailItem, progress: TrailProgress): TrailOption[] {
  const stage = trailStage(item, progress);
  if (!stage) return [];
  const ctx = trailContext(item, progress);
  const tried = ctx.triedIds;
  const all = resolveOptions(stage, ctx);
  return tried
    .map((id) => all.find((option) => option.id === id))
    .filter((option): option is TrailOption => Boolean(option));
}

export type ApplyOutcome = {
  progress: TrailProgress;
  verdict: "correct" | "wrong";
  option: TrailOption;
  /** true when this correct move finished the item */
  finished: boolean;
};

/**
 * Apply a tap. A wrong option only records the attempt (score −5, reason
 * shown, state untouched). A correct option transforms the state and either
 * moves to the next stage or closes the trail as done.
 */
export function applyTrailOption(
  item: TrailItem,
  progress: TrailProgress,
  optionId: string
): ApplyOutcome | null {
  if (progress.status === "done") return null;
  const stage = trailStage(item, progress);
  if (!stage) return null;
  const ctx = trailContext(item, progress);
  const option = resolveOptions(stage, ctx).find((candidate) => candidate.id === optionId);
  if (!option) return null;

  if (!option.correct) {
    if (ctx.triedIds.includes(optionId)) return null;
    const next: TrailProgress = {
      ...progress,
      tried: { ...progress.tried, [stage.id]: [...ctx.triedIds, optionId] },
      wrongCount: progress.wrongCount + 1,
    };
    return { progress: next, verdict: "wrong", option, finished: false };
  }

  const applied: TrailApplied = {
    stageId: stage.id,
    stageTitle: stage.title,
    optionId: option.id,
    label: option.label,
    result: option.result,
    why: option.why,
    ledger: option.ledger,
    calc: option.calc,
  };
  const nextIndex = progress.stageIndex + 1;
  const done = nextIndex >= item.steps.length;
  const next: TrailProgress = {
    ...progress,
    applied: [...progress.applied, applied],
    stageIndex: nextIndex,
    status: done ? "done" : "open",
  };
  return { progress: next, verdict: "correct", option, finished: done };
}

/** The artifact's current state line: last applied result, or the initial state. */
export function trailCurrent(item: TrailItem, progress: TrailProgress): string {
  if (!progress.applied.length) return item.initial;
  return progress.applied[progress.applied.length - 1].result;
}

export function formatNaira(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}₦${Math.abs(value).toLocaleString("en-NG")}`;
}

/** One-line summary of every move taken — used by the path log / export. */
export function trailLogLine(item: TrailItem, progress: TrailProgress): string {
  const moves = progress.applied.map((step, i) => `${i + 1}. ${step.label} → ${step.result}`).join(" | ");
  return `${item.id} [${progress.status}] score ${trailScore(progress)}: ${moves}`;
}
