/**
 * Daily feed brief — one Gemini call per UTC day, cached in-process.
 *
 * The feed route gets three subject/format suggestions (with a short "why")
 * that gently boost matching candidates and surface as readable reasons.
 * Gemini is optional: with no key, a timeout, a bad response or an upstream
 * error the walk still gets a deterministic daily rotation from the same
 * subject catalogue. Server-only — never import from a client component.
 */
import { aiReady, geminiGenerate } from "./ai";
import { ALL_SUBJECTS, SUBJECT_NAME } from "./curriculum";

export const DAILY_FEED_TYPES = [
  "question",
  "video",
  "article",
  "sim",
  "story",
  "trail",
  "reaction",
] as const;

export type DailyFeedType = (typeof DAILY_FEED_TYPES)[number];

export type DailyFeedSuggestion = {
  subject: string;
  subject_name: string;
  type: DailyFeedType;
  why: string;
};

export type DailyFeedBrief = {
  date: string;
  source: "gemini" | "daily";
  headline: string;
  note: string;
  suggestions: DailyFeedSuggestion[];
};

const TYPE_SET = new Set<string>(DAILY_FEED_TYPES);
const SUBJECT_NAMES = new Map<string, string>(ALL_SUBJECTS.map((s) => [s.slug, s.name]));

const FALLBACK_WHY: Record<DailyFeedType, string> = {
  question: "start with one question and read the explanation either way",
  video: "watch a short explainer, then try one question on it",
  article: "read a focused brief and connect the main ideas",
  sim: "play with the model and test one claim",
  story: "step into an animated story and pick what happens next",
  trail: "build the idea one legal move at a time",
  reaction: "watch a live reaction and read the caption",
};

function dayNumber(dateKey: string): number {
  const ms = Date.parse(`${dateKey}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) : Math.floor(Date.now() / 86_400_000);
}

export function fallbackDailyBrief(dateKey: string): DailyFeedBrief {
  const day = dayNumber(dateKey);
  const count = ALL_SUBJECTS.length;
  const suggestions: DailyFeedSuggestion[] = [];
  for (let i = 0; i < 3; i++) {
    const subject = ALL_SUBJECTS[(day * 5 + i * 4) % count];
    const type = DAILY_FEED_TYPES[(day + i * 2) % DAILY_FEED_TYPES.length];
    suggestions.push({
      subject: subject.slug,
      subject_name: subject.name,
      type,
      why: FALLBACK_WHY[type],
    });
  }
  return {
    date: dateKey,
    source: "daily",
    headline: `${suggestions[0].subject_name}, ${suggestions[1].subject_name} and ${suggestions[2].subject_name}`,
    note: "Three short stops picked to keep your graph warm today — follow the thread or jump where it pulls.",
    suggestions,
  };
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function extractJson(raw: string): unknown | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    /* try the outermost object below */
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  return null;
}

export function parseDailyBrief(dateKey: string, raw: string): DailyFeedBrief | null {
  const parsed = extractJson(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  const list = Array.isArray(obj.suggestions) ? obj.suggestions.slice(0, 6) : [];
  const seen = new Set<string>();
  const suggestions: DailyFeedSuggestion[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const subject = cleanText(rec.subject, 40).toLowerCase();
    const name = SUBJECT_NAMES.get(subject);
    if (!name || seen.has(subject)) continue;
    const type = cleanText(rec.type, 20).toLowerCase();
    if (!TYPE_SET.has(type)) continue;
    const why = cleanText(rec.why, 130);
    if (why.length < 8) continue;
    suggestions.push({ subject, subject_name: name, type: type as DailyFeedType, why });
    seen.add(subject);
    if (suggestions.length >= 3) break;
  }
  if (suggestions.length < 2) return null;
  const headline = cleanText(obj.headline, 64) || "Today's walk through the graph";
  const note = cleanText(obj.note, 160);
  return {
    date: dateKey,
    source: "gemini",
    headline,
    note: note || "Three fresh stops picked for today's walk.",
    suggestions,
  };
}

function systemPrompt(): string {
  const subjects = ALL_SUBJECTS.map((s) => `${s.slug} (${s.name}, ${s.group})`).join("; ");
  return [
    "You are the daily study planner for Past Graph, a Nigerian JAMB/UTME preparation app.",
    "The app has a 2000–2026 practice question bank across 14 subjects plus explainer videos, articles, sims, animated stories, step trails and live reactions.",
    "Plan one friendly daily walk of three stops. Return strict JSON only — no markdown, no commentary — in exactly this shape:",
    '{"headline":"...","note":"...","suggestions":[{"subject":"<slug>","type":"<type>","why":"..."}]}',
    "Rules:",
    "- Exactly 3 suggestions, each on a DIFFERENT subject from the list below.",
    "- Mix formats when sensible; type must be one of: question, video, article, sim, story, trail, reaction.",
    "- why: one concrete, encouraging sentence (max 110 chars) saying what to do. Never invent facts, scores, news or claims about the learner.",
    "- headline: max 48 chars, warm and specific. note: max 140 chars.",
    "- Rotate the mix across Science, Commercial, Arts, Social science and Agriculture across days.",
    `Subjects: ${subjects}.`,
  ].join("\n");
}

const FAIL_COOLDOWN_MS = 10 * 60_000;

let geminiCache: { date: string; value: DailyFeedBrief } | null = null;
let inflight: { date: string; promise: Promise<DailyFeedBrief> } | null = null;
let failedDate = "";
let failedUntil = 0;

export async function getDailyFeedSuggestions(now: Date = new Date()): Promise<DailyFeedBrief> {
  const dateKey = now.toISOString().slice(0, 10);
  if (geminiCache?.date === dateKey) return geminiCache.value;

  const fallback = fallbackDailyBrief(dateKey);
  if (!aiReady()) return fallback;
  if (failedDate === dateKey && Date.now() < failedUntil) return fallback;
  if (inflight?.date === dateKey) return inflight.promise;

  const promise = (async () => {
    try {
      const raw = await geminiGenerate(
        systemPrompt(),
        [{ role: "user", parts: [{ text: `Today is ${dateKey} (UTC). Plan today's walk.` }] }],
        { temperature: 0.85, maxOutputTokens: 420, timeoutMs: 4500 }
      );
      const parsed = parseDailyBrief(dateKey, raw);
      if (!parsed) throw new Error("Gemini returned an unusable daily brief");
      geminiCache = { date: dateKey, value: parsed };
      failedDate = "";
      failedUntil = 0;
      return parsed;
    } catch {
      failedDate = dateKey;
      failedUntil = Date.now() + FAIL_COOLDOWN_MS;
      return fallback;
    } finally {
      if (inflight?.date === dateKey) inflight = null;
    }
  })();
  inflight = { date: dateKey, promise };
  return promise;
}
