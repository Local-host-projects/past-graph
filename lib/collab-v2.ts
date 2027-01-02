/**
 * Share v2 — a persistent set of article passages or video moments, each with
 * questions and a shared wall of perspectives. No quiz key, no grading: a
 * respondent may pick an option, write their own view, use an existing answer,
 * or keep both.
 *
 * v1 keeps its single-anchor `events` records untouched. v2 is additive:
 *
 *   kind = "collab_v2_share"  ref = JSON(CollabV2Share)
 *   kind = "collab_v2_state"  ref = JSON({ token, status, updatedAt })
 *   kind = "collab_v2_answer" ref = JSON(CollabV2Answer)
 *
 * The events ledger is used because it is already service-role-only and live
 * in the deployment. `supabase/collab-v2.sql` is the dedicated table version
 * for when the owner runs the migration; the API can move without changing
 * the public shapes below.
 */

export type CollabV2Kind = "article" | "video" | "youtube";

export type CollabV2Target =
  | {
      kind: "article";
      id: string;
      title: string;
      subject?: string;
      topicSlug?: string;
    }
  | {
      kind: "video";
      id: string;
      title: string;
      channel: string;
      youtubeId: string;
      topicSlug?: string;
    }
  | {
      kind: "youtube";
      id: string;
      title: string;
      channel: string;
      youtubeId: string;
    };

export type CollabV2Anchor = {
  id: string;
  kind: "article" | "video";
  label: string;
  /** article selector */
  quote?: string;
  prefix?: string;
  suffix?: string;
  heading?: string;
  blockIndex?: number;
  /** video selector */
  tStart?: number;
  tEnd?: number;
  questionIds: string[];
};

export type CollabV2Share = {
  version: 2;
  token: string;
  owner: string;
  /** privacy-safe display name, never an email */
  fromName: string;
  target: CollabV2Target;
  anchors: CollabV2Anchor[];
  note?: string;
  recipient?: string;
  /** "private" shares only open for the signed-in owner; default is shared. */
  visibility?: "shared" | "private";
  status: "open" | "closed";
  createdAt: string;
  updatedAt: string;
};

export type CollabV2BasedOn = {
  respondentKey: string;
  name: string;
  /** the answer text or option that was borrowed, for transparency */
  picked?: string;
  text?: string;
};

export type CollabV2Answer = {
  version: 2;
  token: string;
  anchorId: string;
  questionId: string;
  /** optional option label — older rows always have one */
  picked?: string;
  /** the respondent's own perspective (may be empty only for legacy rows) */
  text?: string;
  /** set when the respondent explicitly used someone else's answer */
  basedOn?: CollabV2BasedOn;
  /** legacy graded rows: kept in storage shape, never shown or computed */
  correct?: boolean;
  name: string;
  respondentKey: string;
  userId?: string | null;
  revision: number;
  createdAt: string;
};

export type CollabV2QuestionView = {
  id: string;
  stem: string;
  options: { label: string; text: string }[];
  year: number;
  qnum: number;
  topic_slug: string;
  is_free?: boolean;
  /** every respondent's latest answer, newest last; visible to everyone */
  responses?: CollabV2AnswerView[];
  /** the requesting respondent's own latest answer, when one exists */
  mine?: CollabV2AnswerView;
};

export type CollabV2AnswerView = {
  name: string;
  respondentKey: string;
  picked: string;
  text: string;
  basedOn?: CollabV2BasedOn;
  revision: number;
  createdAt: string;
};

export type CollabV2AnchorView = Omit<CollabV2Anchor, "questionIds"> & {
  questions: CollabV2QuestionView[];
};

export type CollabV2ShareView = {
  share: CollabV2Share;
  anchors: CollabV2AnchorView[];
  article?: { title: string; body: string; subject?: string };
  targetTitle: string;
  summary: {
    respondents: number;
    answers: number;
    possible: number;
  };
  isOwner?: boolean;
  gated?: boolean;
};

export const COLLAB_V2_SHARE_KIND = "collab_v2_share";
export const COLLAB_V2_STATE_KIND = "collab_v2_state";
export const COLLAB_V2_ANSWER_KIND = "collab_v2_answer";

export const MAX_ANCHORS = 12;
export const MAX_QUESTIONS_PER_ANCHOR = 5;
export const MAX_TOTAL_QUESTIONS = 30;
export const MAX_ARTICLE_QUOTE = 420;
export const MAX_ANCHOR_LABEL = 160;
export const MAX_ANSWER_TEXT = 1200;
export const MAX_VIDEO_SECONDS = 6 * 60 * 60;
export const MAX_RANGE_SECONDS = 60 * 60;

export function newShareV2Token(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function newAnchorId(): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isShareV2Token(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
}

export function isPrivateShare(share: Pick<CollabV2Share, "visibility">): boolean {
  return share.visibility === "private";
}

export function isShareV2Kind(value: unknown): value is CollabV2Kind {
  return value === "article" || value === "video" || value === "youtube";
}

export function clampVideoMoment(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_VIDEO_SECONDS) return undefined;
  return Math.round(n * 10) / 10;
}

export function fmtShareTime(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

const norm = (s: string) =>
  s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

/** Check a quote against the article body; returns the normalized form used. */
export function quoteExists(body: string, quote: string): boolean {
  return norm(body).includes(norm(quote));
}

export function anchorLabel(anchor: Omit<CollabV2Anchor, "id" | "questionIds">): string {
  if (anchor.label) return anchor.label.slice(0, MAX_ANCHOR_LABEL);
  if (anchor.kind === "article") {
    if (anchor.heading) return anchor.heading.slice(0, MAX_ANCHOR_LABEL);
    if (anchor.quote) {
      return `“${anchor.quote.length > 100 ? `${anchor.quote.slice(0, 99)}…` : anchor.quote}”`;
    }
    return "Article passage";
  }
  if (anchor.tStart == null) return "Video moment";
  if (anchor.tEnd != null && anchor.tEnd > anchor.tStart) {
    return `${fmtShareTime(anchor.tStart)}–${fmtShareTime(anchor.tEnd)}`;
  }
  return fmtShareTime(anchor.tStart);
}

export function parseShareV2Ref(ref: unknown): CollabV2Share | null {
  if (typeof ref !== "string") return null;
  try {
    const value = JSON.parse(ref) as CollabV2Share;
    if (value?.version !== 2 || !isShareV2Token(value.token)) return null;
    if (!isShareV2Kind(value.target?.kind)) return null;
    if (!Array.isArray(value.anchors) || value.anchors.length < 1) return null;
    if (value.anchors.length > MAX_ANCHORS) return null;
    const ids = new Set<string>();
    let total = 0;
    for (const anchor of value.anchors) {
      if (!anchor || typeof anchor.id !== "string" || ids.has(anchor.id)) return null;
      ids.add(anchor.id);
      if (anchor.kind !== "article" && anchor.kind !== "video") return null;
      if (!Array.isArray(anchor.questionIds) || anchor.questionIds.length < 1) return null;
      if (anchor.questionIds.length > MAX_QUESTIONS_PER_ANCHOR) return null;
      total += anchor.questionIds.length;
      if (total > MAX_TOTAL_QUESTIONS) return null;
    }
    if (value.target.kind === "youtube" && !/^[a-zA-Z0-9_-]{11}$/.test(value.target.youtubeId ?? "")) {
      return null;
    }
    if (value.target.kind === "video" && !/^[a-zA-Z0-9_-]{11}$/.test(value.target.youtubeId ?? "")) {
      return null;
    }
    if (value.status !== "open" && value.status !== "closed") return null;
    return value;
  } catch {
    return null;
  }
}

export function parseAnswerV2Ref(ref: unknown): CollabV2Answer | null {
  if (typeof ref !== "string") return null;
  try {
    const value = JSON.parse(ref) as CollabV2Answer;
    if (value?.version !== 2 || !isShareV2Token(value.token)) return null;
    if (typeof value.anchorId !== "string" || typeof value.questionId !== "string") return null;
    if (typeof value.name !== "string" || !value.name.trim()) return null;
    if (typeof value.respondentKey !== "string") return null;
    const hasPicked = typeof value.picked === "string" && value.picked.trim().length > 0;
    const hasText = typeof value.text === "string" && value.text.trim().length > 0;
    if (!hasPicked && !hasText) return null;
    return value;
  } catch {
    return null;
  }
}

export function totalQuestions(share: Pick<CollabV2Share, "anchors">): number {
  return share.anchors.reduce((sum, anchor) => sum + anchor.questionIds.length, 0);
}

export function uniqueQuestionIds(share: Pick<CollabV2Share, "anchors">): string[] {
  return [...new Set(share.anchors.flatMap((anchor) => anchor.questionIds))];
}
