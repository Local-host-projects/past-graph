/**
 * Topic clubs: pick a topic from the question bank, join its group, talk in
 * the thread, tag questions from the feed into the group and race to solve
 * them. A group's slug is `<subject>--<topic>` so every topic page is a real
 * shareable URL without needing a new table.
 */

export type ClubGroup = {
  slug: string;
  subject: string;
  subjectName: string;
  topic: string;
  topicName: string;
  count: number;
};

export const SUBJECT_NAMES: Record<string, string> = {
  agric: "Agricultural Science",
  biology: "Biology",
  chemistry: "Chemistry",
  crs: "Christian Religious Studies",
  civic: "Civic Education",
  commerce: "Commerce",
  economics: "Economics",
  english: "English Language",
  accounting: "Financial Accounting",
  geography: "Geography",
  government: "Government",
  literature: "Literature in English",
  mathematics: "Mathematics",
  physics: "Physics",
};

export function groupSlug(subject: string, topic: string): string {
  return `${subject}--${topic}`;
}

export function parseGroupSlug(slug: string): { subject: string; topic: string } | null {
  const i = slug.indexOf("--");
  if (i <= 0) return null;
  const subject = slug.slice(0, i);
  const topic = slug.slice(i + 2);
  if (!/^[a-z0-9-]+$/.test(subject) || !/^[a-z0-9-]+$/.test(topic)) return null;
  return { subject, topic };
}

export function prettyTopic(topic: string): string {
  return topic
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function makeGroup(subject: string, topic: string, topicName: string | null, count: number): ClubGroup {
  return {
    slug: groupSlug(subject, topic),
    subject,
    subjectName: SUBJECT_NAMES[subject] ?? subject,
    topic,
    topicName: topicName?.trim() || prettyTopic(topic),
    count,
  };
}

/** A note, video, question, voice note or authored practice extra attached to a chat message. */
export type ClubExtraType = "trail" | "roleplay" | "reaction" | "sim";

export type ClubAttachment =
  | { kind: "note"; title: string; text: string }
  | { kind: "video"; title: string; url: string; youtubeId?: string }
  | { kind: "question"; questionId: string; stem?: string }
  | { kind: "voice"; mime: string; data: string; durationMs: number }
  | { kind: "extra"; extraType: ClubExtraType; id: string; title: string; href: string };

export const CLUB_VOICE_MIMES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/aac",
] as const;

export const CLUB_VOICE_MAX_MS = 60_000;
export const CLUB_VOICE_MAX_B64 = 360_000;

/** Fixed set of quick reactions the club room can store (validated server-side). */
export const CLUB_REACTIONS = ["👍", "🎯", "🔥", "❓", "✅", "😂"] as const;

export type ClubReaction = {
  emoji: string;
  count: number;
  /** True when the signed-in reader has this reaction on the message. */
  mine: boolean;
};

export type ClubMessage = {
  id: string;
  userId: string | null;
  name: string;
  body: string;
  at: string;
  mine: boolean;
  parentId?: string;
  attachments: ClubAttachment[];
  reactions?: ClubReaction[];
};

export type ClubTag = { questionId: string; by: string; at: string; mine: boolean };

export type ClubSolve = {
  questionId: string;
  userId: string;
  name: string;
  picked: string;
  correct: boolean;
  at: string;
};

export type ClubLeader = {
  userId: string;
  name: string;
  correct: number;
  attempts: number;
  lastAt: string;
  mine: boolean;
};

export type ClubBoardStroke = {
  id: string;
  name: string;
  color: string;
  width: number;
  points: number[][];
  at: string;
};

export type ClubQuestionOption = { label: string; text: string };

export type ClubQuestion = {
  id: string;
  subject_slug: string;
  topic_slug: string;
  year: number;
  qnum: number;
  stem: string;
  options: ClubQuestionOption[];
  kind: string;
  difficulty: number | null;
};

export type ClubSolveResult = {
  questionId: string;
  picked: string;
  correct: boolean;
  answer: string;
  explanation: string;
  alreadySolved?: boolean;
};

import type { GoalClubGroup } from "./goal-clubs";

export type ClubGroupData = {
  ok: true;
  group: ClubGroup;
  /** Present when the room is a prompt-created goal club (`goal--...`). */
  goal?: GoalClubGroup;
  signedIn: boolean;
  me: string;
  messages: ClubMessage[];
  tags: ClubTag[];
  questions: ClubQuestion[];
  mySolves: Record<string, ClubSolveResult>;
  leaders: ClubLeader[];
  solveCounts: Record<string, number>;
  board: ClubBoardStroke[];
  /** True when the server has no service key, so only question reads work. */
  socialUnavailable?: boolean;
};

/** Client-side room snapshot shared by the workspace, chat and feed. */
export type ClubRoomState = {
  loaded: boolean;
  signedIn: boolean;
  me: string;
  socialUnavailable: boolean;
  messages: ClubMessage[];
  leaders: ClubLeader[];
  tags: ClubTag[];
  error: string | null;
};

export type ClubGroupsResponse = {
  ok: boolean;
  groups?: ClubGroup[];
  error?: string;
};

/** Extract a YouTube id from watch/short/embed URLs, or null. */
export function youtubeIdOf(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = u.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
        const id = parts[1] ?? "";
        if (/^[A-Za-z0-9_-]{11}$/.test(id)) return id;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function cleanAttachment(raw: unknown): ClubAttachment | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  if (a.kind === "note") {
    const title = typeof a.title === "string" ? a.title.trim().slice(0, 100) : "";
    const text = typeof a.text === "string" ? a.text.trim().slice(0, 700) : "";
    if (!text) return null;
    return { kind: "note", title: title || "Note", text };
  }
  if (a.kind === "video") {
    const url = typeof a.url === "string" ? a.url.trim().slice(0, 400) : "";
    if (!/^https?:\/\//i.test(url)) return null;
    const title = typeof a.title === "string" ? a.title.trim().slice(0, 120) : "";
    const youtubeId = youtubeIdOf(url) ?? undefined;
    return { kind: "video", title: title || "Video", url, youtubeId };
  }
  if (a.kind === "question") {
    const questionId = typeof a.questionId === "string" ? a.questionId.trim().slice(0, 80) : "";
    if (!questionId) return null;
    const stem = typeof a.stem === "string" ? a.stem.trim().slice(0, 260) : undefined;
    return { kind: "question", questionId, stem };
  }
  if (a.kind === "voice") {
    const mime = typeof a.mime === "string" ? a.mime.trim().toLowerCase().split(";")[0].trim() : "";
    if (!(CLUB_VOICE_MIMES as readonly string[]).includes(mime)) return null;
    const data = typeof a.data === "string" ? a.data.trim() : "";
    if (data.length < 8 || data.length > CLUB_VOICE_MAX_B64) return null;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return null;
    const dur = Number(a.durationMs);
    if (!Number.isFinite(dur)) return null;
    const durationMs = Math.max(100, Math.min(90_000, Math.round(dur)));
    return { kind: "voice", mime, data, durationMs };
  }
  if (a.kind === "extra") {
    const extraType = typeof a.extraType === "string" ? a.extraType : "";
    if (!["trail", "roleplay", "reaction", "sim"].includes(extraType)) return null;
    const id = typeof a.id === "string" ? a.id.trim().slice(0, 70) : "";
    if (!/^[a-z0-9][a-z0-9-]{0,69}$/.test(id)) return null;
    const title = typeof a.title === "string" ? a.title.trim().slice(0, 140) : "";
    if (!title) return null;
    const href = typeof a.href === "string" ? a.href.trim().slice(0, 200) : "";
    if (!/^\/[A-Za-z0-9#/?=&_.-]*$/.test(href) || href.startsWith("//")) return null;
    return { kind: "extra", extraType: extraType as ClubExtraType, id, title, href };
  }
  return null;
}
