/**
 * Collaboration vocabulary — REQ-020.
 *
 * A share is a stable link to one exact moment plus a small set of questions.
 * The record lives in the existing append-only `events` ledger so the feature
 * works against the live database without a schema migration:
 *
 *   kind = "collab_share"     ref = JSON(CollabShare)
 *   kind = "collab_response"  ref = JSON(CollabResponse)
 *
 * `events.ref` is a text column. Tokens are hex, so a `like` lookup on the
 * token is unambiguous. The answer key never enters the share record; it is
 * read from `questions` on the server when a respondent submits.
 */

export type CollabTarget =
  | {
      kind: "video";
      id: string;
      title: string;
      channel: string;
      youtubeId: string;
      /** section the question is attached to (seconds) */
      tStart?: number;
      tEnd?: number;
      sectionTitle?: string;
    }
  | {
      kind: "article";
      id: string;
      title: string;
      subject?: string;
      /** exact heading or quote the question is attached to */
      heading?: string;
      quote?: string;
    }
  | {
      /** an arbitrary public YouTube link, not necessarily in the hall (REQ-034) */
      kind: "youtube";
      /** the 11-character video id, used as the target id */
      id: string;
      title: string;
      channel: string;
      youtubeId: string;
    };

export type CollabShare = {
  token: string;
  owner: string;
  /** a privacy-safe display name, never an email address */
  fromName: string;
  target: CollabTarget;
  questionIds: string[];
  note?: string;
  recipient?: string;
  createdAt: string;
};

export type CollabResponse = {
  token: string;
  questionId: string;
  picked: string;
  correct: boolean;
  name: string;
  respondentKey: string;
  /** signed-in respondent, when there is one (never required) */
  userId?: string | null;
  createdAt: string;
};

export type CollabQuestion = {
  id: string;
  stem: string;
  options: { label: string; text: string }[];
  year: number;
  qnum: number;
  topic_slug: string;
  is_free?: boolean;
};

export type CollabAnswerView = {
  name: string;
  respondentKey: string;
  picked: string;
  correct: boolean;
  createdAt: string;
};

export type CollabQuestionView = CollabQuestion & {
  answer?: string;
  explanation?: string;
  /** only present for the owner; groups one row per respondent */
  responses?: CollabAnswerView[];
};

export type CollabShareView = {
  share: CollabShare;
  questions: CollabQuestionView[];
  summary: {
    respondents: number;
    answers: number;
    correct: number;
    possible: number;
  };
  /** server-side slice of the article a share points at */
  article?: { title: string; excerpt: string; heading?: string; quote?: string };
  isOwner?: boolean;
  /** true when the moment lives on the premium shelf and the viewer is free */
  gated?: boolean;
};

export const COLLAB_SHARE_KIND = "collab_share";
export const COLLAB_RESPONSE_KIND = "collab_response";

export function newShareToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isShareToken(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
}

export function parseShareRef(ref: unknown): CollabShare | null {
  if (typeof ref !== "string") return null;
  try {
    const value = JSON.parse(ref) as CollabShare;
    if (!isShareToken(value?.token)) return null;
    if (value.target?.kind !== "video" && value.target?.kind !== "article" && value.target?.kind !== "youtube") return null;
    if (value.target.kind === "youtube" && !/^[a-zA-Z0-9_-]{11}$/.test(value.target.youtubeId ?? "")) return null;
    if (!Array.isArray(value.questionIds) || value.questionIds.length === 0) return null;
    return value;
  } catch {
    return null;
  }
}

export function parseResponseRef(ref: unknown): CollabResponse | null {
  if (typeof ref !== "string") return null;
  try {
    const value = JSON.parse(ref) as CollabResponse;
    if (!isShareToken(value?.token)) return null;
    if (typeof value.questionId !== "string") return null;
    if (typeof value.name !== "string" || !value.name.trim()) return null;
    return value;
  } catch {
    return null;
  }
}

/** A name that cannot leak the owner's email address into a shared link. */
export function safeDisplayName(email: string | null | undefined, fallback = "A Past Graph learner") {
  if (!email) return fallback;
  const local = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
  if (!local || local.length > 32) return fallback;
  /* drop a +tag / test suffix without turning the name into a handle */
  const cleaned = local.split("+")[0].trim();
  if (!cleaned) return fallback;
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function clampMoment(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.min(24 * 60 * 60, Math.round(n));
}
