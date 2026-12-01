import type { Question } from "./types";

/**
 * Answer-attempt rules (one place, every quiz surface reads it):
 *
 * - single-step questions: one pick, then locked — no retries, ever.
 * - multi-step (constructive) questions: two attempts total — one retry.
 * - blanks are a single construction: one pick, then locked.
 * - Beat My Path is the deliberate exception: unlimited retries, every wrong
 *   pick is counted and shared in the challenge link.
 */
export const MULTI_STEP_TRIES = 2;

type AttemptShape = Pick<Question, "kind" | "steps">;

export function isMultiStep(q: AttemptShape): boolean {
  return q.kind === "multi" && Array.isArray(q.steps) && q.steps.length > 1;
}

export function maxTries(q: AttemptShape): number {
  return isMultiStep(q) ? MULTI_STEP_TRIES : 1;
}

export function isLocked(q: AttemptShape, tries: number, correct: boolean): boolean {
  return correct || tries >= maxTries(q);
}

export function triesLeft(q: AttemptShape, tries: number): number {
  return Math.max(0, maxTries(q) - tries);
}

export type AttemptRecord = {
  letter: string;
  correct: boolean;
  tries: number;
  locked: boolean;
};
