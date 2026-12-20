/**
 * Backlog — the activity ledger behind personalization and the recap.
 *
 * The wire layer is deliberately small: a client may queue a handful of
 * coarse events ("opened a video", "spent 90s in a sim", "step was wrong"),
 * and the server stores each one as an append-only `events` row with
 * kind = "activity" and a JSON ref. Attempts keep their own table; the
 * backlog is for everything around the answer.
 *
 * Anonymous visitors may still generate events locally, but nothing is sent:
 * the API returns ok:false and UI stays untouched.
 */

export type ActivityType = "question" | "step" | "sim" | "video" | "article" | "share";

export type ActivityEvent = {
  type: ActivityType;
  /** stable content id: question id, step topic+title, sim/video id, article slug */
  ref?: string;
  subject?: string;
  topic?: string;
  outcome?: "correct" | "wrong" | "opened" | "completed" | "shared";
  /** visible seconds, for sims/videos/articles and reading time */
  seconds?: number;
  detail?: string;
};

export type BacklogDay = {
  date: string;
  minutes: number;
  questions: number;
  correct: number;
  steps: number;
  stepCorrect: number;
  sims: number;
  videos: number;
  articles: number;
};

export type BacklogSubject = {
  slug: string;
  questions: number;
  correct: number;
  accuracy: number;
  minutes: number;
};

export type BacklogMonth = {
  month: string;
  label: string;
  minutes: number;
  questions: number;
  correct: number;
  steps: number;
  stepCorrect: number;
  sims: number;
  videos: number;
  articles: number;
  subjects: BacklogSubject[];
};

export type BacklogSubjectPoint = {
  month: string;
  questions: number;
  correct: number;
  /** null when the learner had no graded work in that subject that month */
  accuracy: number | null;
  minutes: number;
};

export type BacklogSubjectTrend = {
  slug: string;
  questions: number;
  correct: number;
  accuracy: number;
  minutes: number;
  /** current-month accuracy minus the previous month, when both have evidence */
  delta: number | null;
  prior: number | null;
  points: BacklogSubjectPoint[];
};

/** The completed month surfaced at the top of the account page (REQ-037). */
export type BacklogWrapped = {
  month: string;
  monthLabel: string;
  /** true during the first days of the new month, when the wrap is "fresh" */
  fresh: boolean;
  premium: boolean;
  totals: {
    minutes: number;
    questions: number;
    correct: number;
    accuracy: number;
    steps: number;
    stepCorrect: number;
    sims: number;
    videos: number;
    articles: number;
    activeDays: number;
  };
  topSubject?: BacklogSubject;
  /** accuracy against the month before, only when both sides have evidence */
  delta: number | null;
  href: string;
};

export type BacklogRecap = {
  premium: boolean;
  locked?: boolean;
  month: string;
  monthLabel: string;
  /** true when the month being viewed is still in progress */
  isCurrentMonth: boolean;
  /** true when this is the completed month that just closed */
  justClosed: boolean;
  totals: {
    minutes: number;
    questions: number;
    correct: number;
    accuracy: number;
    steps: number;
    stepCorrect: number;
    sims: number;
    videos: number;
    articles: number;
    activeDays: number;
  };
  subjects: BacklogSubject[];
  months: BacklogMonth[];
  days: BacklogDay[];
  strongest?: BacklogSubject;
  weakest?: BacklogSubject;
  improvement?: { subject: string; delta: number; before: number; now: number };
  previousAccuracy?: number;
  /** six-month subject trajectories for the post-JAMB performance view */
  subjectTrends: BacklogSubjectTrend[];
  exam: {
    /** the most recent JAMB window relevant to this six-month slice */
    month: string;
    label: string;
    /** true when that April actually falls inside the six returned months */
    inRange: boolean;
    postExamMonths: number;
  };
  recent: ActivityEvent[];
  /** generated on demand from the real totals above; null when AI is off */
  ai?: { text: string; model: string; generatedAt: string } | null;
  aiReady?: boolean;
  aiError?: string;
  generatedAt: string;
};

/**
 * Queue one or more events. Uses `keepalive` so a closing tab can still send
 * its final "seconds on task" tick. Failure is silent by design: activity is
 * not worth breaking a lesson over.
 */
export function recordActivity(events: ActivityEvent | ActivityEvent[]) {
  if (typeof window === "undefined") return;
  const list = (Array.isArray(events) ? events : [events]).slice(0, 20);
  if (!list.length) return;
  try {
    void fetch("/api/backlog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events: list }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* offline / private mode */
  }
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function pct(n: number, d: number) {
  return d > 0 ? Math.round((n / d) * 100) : 0;
}
