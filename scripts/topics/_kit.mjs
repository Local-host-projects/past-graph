/**
 * Tiny authoring kit for the 2026-12-20 topic expansion.
 *
 * Every topic carries original Past Graph practice items (not verbatim JAMB
 * questions) keyed to a JAMB-relevant syllabus topic. The apply script rotates
 * the key across A-D and enforces structural checks before writing Supabase.
 */
export function T(slug, name, blurb, questions) {
  return { slug, name, blurb, questions };
}

export function Q(stem, correct, wrong, why, difficulty = 2) {
  return { stem, correct, wrong, why, difficulty };
}

export const NEW_TOPICS_PER_SUBJECT = 20;
