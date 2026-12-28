/**
 * Learner interaction signals (client-side, localStorage-backed).
 *
 * The practice feed is ranked from what the learner actually does — picks,
 * watched explainers/clips, saved slides, followed topics, searches and the
 * goal they typed into Clubs — not from a static interleave. Signals are
 * stored locally (no account or service key needed) and posted with the
 * `/api/feed` request; the server folds them into its affinity score and
 * explains every boosted slide with a `reason`.
 */

export type FeedSignalType =
  | "pick"
  | "video"
  | "clip"
  | "article"
  | "sim"
  | "save"
  | "unsave"
  | "follow"
  | "unfollow"
  | "goal"
  | "search";

export type FeedSignalEvent = {
  type: FeedSignalType;
  topic: string;
  subject?: string;
  correct?: boolean;
  at: number;
};

export type FeedSignalPayload = {
  /** goal-club slugs the learner built or opened (server re-derives topics) */
  goalSlugs: string[];
  /** topic slugs from those goal clubs */
  goalTopics: string[];
  /** followed topic slugs */
  follows: string[];
  /** recent interaction events, newest last */
  events: Array<{ type: string; topic: string; subject?: string; correct?: boolean; at?: number }>;
  /** recent typed queries (Clubs prompt / search intent) */
  searches: string[];
};

export type GoalClubSaved = {
  slug: string;
  prompt: string;
  title: string;
  /** `<subject>|<topic>` keys */
  topics: string[];
  at: number;
};

const SIGNALS_KEY = "pg_feed_signals";
const GOALS_KEY = "pg_goal_clubs";
const SEARCH_KEY = "pg_feed_searches";
const FOLLOWS_KEY = "pg_feed_follows";

function readRaw<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return parsed == null ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

function writeRaw(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: signals simply stay in memory for this page */
  }
}

/** Record one interaction on a topic (slug like `photosynthesis`). */
export function recordFeedSignal(
  type: FeedSignalType,
  topic: string,
  subject?: string,
  correct?: boolean
) {
  const clean = (topic ?? "").trim().toLowerCase().replace(/\s+/g, "-").slice(0, 60);
  if (!clean) return;
  const list = readRaw<FeedSignalEvent[]>(SIGNALS_KEY, []);
  const next: FeedSignalEvent[] = [
    ...(Array.isArray(list) ? list : []),
    {
      type,
      topic: clean,
      subject: subject ? subject.slice(0, 40) : undefined,
      correct: typeof correct === "boolean" ? correct : undefined,
      at: Date.now(),
    },
  ].slice(-90);
  writeRaw(SIGNALS_KEY, next);
}

/** Remember a typed query so the feed can infer topic intent even before a club exists. */
export function recordFeedSearch(query: string) {
  const q = (query ?? "").replace(/\s+/g, " ").trim().slice(0, 90);
  if (q.length < 2) return;
  const prev = readRaw<string[]>(SEARCH_KEY, []);
  const next = [q, ...(Array.isArray(prev) ? prev : []).filter((x) => x !== q)].slice(0, 10);
  writeRaw(SEARCH_KEY, next);
}

export function readGoalClubs(): GoalClubSaved[] {
  const raw = readRaw<GoalClubSaved[]>(GOALS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (g) =>
      g &&
      typeof g.slug === "string" &&
      g.slug.startsWith("goal--") &&
      Array.isArray(g.topics)
  );
}

/**
 * Save/open a goal club on this device. First save also drops a `goal`
 * signal for every derived topic so the main feed surfaces that thread.
 */
export function saveGoalClub(entry: {
  slug: string;
  prompt: string;
  title: string;
  topics: string[];
}): GoalClubSaved[] {
  const prev = readGoalClubs();
  const existed = prev.some((g) => g.slug === entry.slug);
  const record: GoalClubSaved = {
    slug: entry.slug,
    prompt: (entry.prompt ?? "").replace(/\s+/g, " ").trim().slice(0, 240),
    title: (entry.title ?? "").trim().slice(0, 120),
    topics: [...new Set(entry.topics ?? [])].slice(0, 6),
    at: Date.now(),
  };
  const next = [record, ...prev.filter((g) => g.slug !== entry.slug)].slice(0, 8);
  writeRaw(GOALS_KEY, next);
  if (!existed) {
    for (const key of record.topics) {
      const [subject, topic] = key.split("|");
      if (topic) recordFeedSignal("goal", topic, subject || undefined);
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("pg:goal-clubs", { detail: record }));
    } catch {
      /* no CustomEvent in some test runtimes */
    }
  }
  return next;
}

/** Snapshot posted with each `/api/feed` request. */
export function buildFeedSignalPayload(): FeedSignalPayload {
  const goals = readGoalClubs();
  const goalSlugs: string[] = [];
  const goalTopics = new Set<string>();
  for (const g of goals) {
    if (goalSlugs.length >= 3) break;
    if (!goalSlugs.includes(g.slug)) goalSlugs.push(g.slug);
    for (const key of g.topics) {
      const topic = key.split("|")[1];
      if (topic) goalTopics.add(topic);
    }
  }

  const followsMap = readRaw<Record<string, boolean>>(FOLLOWS_KEY, {});
  const follows =
    followsMap && typeof followsMap === "object"
      ? Object.entries(followsMap)
          .filter(([k, on]) => on && k.startsWith("t:"))
          .map(([k]) => k.slice(2))
          .slice(0, 16)
      : [];

  const rawEvents = readRaw<FeedSignalEvent[]>(SIGNALS_KEY, []);
  const events = (Array.isArray(rawEvents) ? rawEvents : [])
    .filter((e) => e && typeof e.topic === "string" && e.topic.length > 0)
    .slice(-60)
    .map((e) => ({
      type: String(e.type),
      topic: e.topic,
      subject: e.subject,
      correct: typeof e.correct === "boolean" ? e.correct : undefined,
      at: Number.isFinite(e.at) ? e.at : undefined,
    }));

  const rawSearches = readRaw<string[]>(SEARCH_KEY, []);
  const searches = (Array.isArray(rawSearches) ? rawSearches : [])
    .filter((s) => typeof s === "string" && s.trim().length > 1)
    .slice(0, 8);

  return {
    goalSlugs,
    goalTopics: [...goalTopics].slice(0, 12),
    follows,
    events,
    searches,
  };
}
