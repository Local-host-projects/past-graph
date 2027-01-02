/**
 * Shareable practice extras for club chat + club feeds.
 *
 * These are the authored animated stories, walk-through trails, live 3D
 * reactions and local simulation labs that already live on the site — no
 * generated content. Used to attach them to chat messages and to bring
 * topic-matched extras into a goal club's feed beside its blended questions.
 */
import { TRAIL_ITEMS } from "./step-feed-data";
import { STORY_INDEX } from "./story-index";
import { LIVE_REACTIONS } from "./feed-extras";
import { LOCAL_LABS } from "./local-labs";
import type { ClubAttachment, ClubExtraType } from "./clubs";

export type ShareableExtra = {
  extraType: ClubExtraType;
  id: string;
  title: string;
  href: string;
  /** canonical subject slug when known (empty for local labs) */
  subject: string;
  /** canonical topic slug when known */
  topic: string;
  kicker?: string;
};

export const EXTRA_LABEL: Record<ClubExtraType, string> = {
  trail: "Walk-through",
  story: "Animated story",
  reaction: "Live 3D",
  sim: "Simulation",
};

function authoredExtras(): ShareableExtra[] {
  const out: ShareableExtra[] = [];
  for (const s of STORY_INDEX) {
    out.push({
      extraType: "story",
      id: s.id,
      title: s.title,
      href: `/practice?mode=stories&story=${s.id}&enter=1`,
      subject: s.subject_slug,
      topic: s.topic_slug,
      kicker: "Animated story",
    });
  }
  for (const x of LIVE_REACTIONS) {
    out.push({
      extraType: "reaction",
      id: x.id,
      title: x.title,
      href: "/feed",
      subject: x.subject_slug,
      topic: x.topic_slug,
      kicker: x.kicker,
    });
  }
  for (const t of TRAIL_ITEMS) {
    out.push({
      extraType: "trail",
      id: t.id,
      title: t.title,
      href: "/feed",
      subject: t.subject,
      topic: t.topic,
      kicker: t.kicker,
    });
  }
  return out;
}

const AUTHORED = authoredExtras();

const SIMS: ShareableExtra[] = LOCAL_LABS.map((l) => ({
  extraType: "sim" as const,
  id: l.slug,
  title: l.title,
  href: `/sims#${l.slug}`,
  subject: "",
  topic: "",
  kicker: `${l.subject} — ${l.topic}`,
}));

const ALL: ShareableExtra[] = [...AUTHORED, ...SIMS];

export function allShareableExtras(): ShareableExtra[] {
  return ALL;
}

export function shareableExtra(extraType: string, id: string): ShareableExtra | null {
  return ALL.find((x) => x.extraType === extraType && x.id === id) ?? null;
}

/** Authored story / walk-through / 3D extras matched to topic keys. */
export function extrasForTopics(topicKeys: string[]): ShareableExtra[] {
  const keys = new Set(topicKeys);
  if (!keys.size) return [];
  const out: ShareableExtra[] = [];
  for (const x of AUTHORED) {
    if (!keys.has(`${x.subject}|${x.topic}`)) continue;
    if (out.some((o) => o.extraType === x.extraType && o.id === x.id)) continue;
    out.push(x);
  }
  // Stories first, then live 3D, then walk-throughs — variety on the walk.
  const order: Record<ClubExtraType, number> = { story: 0, reaction: 1, trail: 2, sim: 3 };
  return out.sort((a, b) => order[a.extraType] - order[b.extraType]);
}

export function attachmentForExtra(x: ShareableExtra): ClubAttachment {
  return {
    kind: "extra",
    extraType: x.extraType,
    id: x.id,
    title: x.title,
    href: x.href,
  };
}
