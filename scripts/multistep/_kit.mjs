/**
 * Authoring kit for the 2026-12-21 multi-step expansion.
 *
 * A pack is a subject's list of constructive questions. Every step carries the
 * earned transition and two concrete wrong transitions (title, content, why)
 * that StepScene shows as distractors after construction. The apply script
 * rotates the key across A-D and verifies every row before writing Supabase.
 */
export function P(subject, questions) {
  return { subject, questions };
}

export function M(topic, stem, steps, correct, wrong, why, difficulty = 3) {
  return { topic, stem, steps, options: { correct, wrong }, why, difficulty };
}

export function S(title, kind, content, note, wrong) {
  return { title, kind, content, note, wrong };
}

export function W(title, content, why) {
  return { title, content, why };
}
