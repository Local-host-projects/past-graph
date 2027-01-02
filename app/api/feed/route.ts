/**
 * /api/feed — the graph-feed ranker.
 *
 * A small LEV-style scorer: mastery gap (from `attempts`), year freshness,
 * difficulty fit, constructiveness, and a light premium penalty for the
 * archive — blended, then merged with diversity rules (no topic twice in a
 * row, the same type can't pile up). Explains itself per item via `reason`.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { hasPremiumAccess } from "@/lib/entitlements";
import { TRAIL_ITEMS } from "@/lib/step-feed-data";
import { storyFeedItems } from "@/lib/stories";
import { LIVE_REACTIONS } from "@/lib/feed-extras";
import { getDailyFeedSuggestions, type DailyFeedType } from "@/lib/feed-daily";
import { buildGoalClub } from "@/lib/clubs-server";
import { topicKeysForQuery, type GoalClubQuestion } from "@/lib/goal-clubs";
import type { FeedSignalPayload } from "@/lib/feed-signals";

export const dynamic = "force-dynamic";

type QuestionLite = {
  id: string; subject_slug: string; topic_slug: string; year: number; qnum: number;
  kind: string; is_free: boolean; difficulty: number;
};
type VideoRow = { id: string; youtube_id: string; title: string; channel: string; blurb: string; subject_slug: string; topic_slug: string };
type ArticleRow = { slug: string; title: string; summary: string; read_min: number; subject_slug: string; topic_slug: string };
type SimRow = { slug: string; title: string; kind: string; blurb: string | null; topic_slug: string };

type TopicStat = { n: number; correct: number };

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* The bank is larger than one PostgREST page (max 1000 rows). Rank from a
   light index fetched across pages in parallel — never drop questions past
   row 1000 and never pull options/answers/explanations for all 5,000+ rows
   on every walk. Full rows are hydrated only for the ~10 questions picked. */
const Q_PAGE = 1000;
const Q_BATCH = 6;
const Q_CACHE_MS = 5 * 60_000;
const POOLS_CACHE_MS = 5 * 60_000;
const FULL_CACHE_MS = 10 * 60_000;
const RETRY_COOLDOWN_MS = 15_000;
const READ_ATTEMPTS = 3;
const READ_TIMEOUT_MS = 6000;
let qLiteCache: { at: number; rows: QuestionLite[] } | null = null;
let qLiteRefresh: Promise<QuestionLite[]> | null = null;

type ClipRow = {
  video_id: string; t_start: number; t_end: number; title: string; kind: string;
  sim_slug: string | null; article_slug: string | null;
  article_anchor_kind?: "full" | "section" | "quote" | null;
  article_anchor?: string | null;
  sim_anchor?: string | null;
};
type Pools = { videos: VideoRow[]; articles: ArticleRow[]; sims: SimRow[]; annotations: ClipRow[] };
let poolsCache: { at: number; data: Pools } | null = null;
let poolsRefresh: Promise<Pools> | null = null;
const fullQuestionCache = new Map<string, { at: number; row: Record<string, unknown> }>();

/* A transient Supabase/DNS blip must not turn the walk into extras-only.
   Every bank read is retried with a per-attempt ceiling, mirroring the
   practice and clubs readers; a hard failure still degrades to the extras. */
async function readWithRetry<T>(
  label: string,
  run: () => PromiseLike<{ data: T | null; error: { message?: string } | null }>
): Promise<{ data: T | null; ok: boolean; error: string | null }> {
  let last = "";
  for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt++) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${READ_TIMEOUT_MS}ms`)), READ_TIMEOUT_MS);
      });
      const { data, error } = await Promise.race([Promise.resolve(run()), timeout]);
      if (!error) return { data, ok: true, error: null };
      last = error.message ?? `${label} failed`;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (attempt < READ_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
  return { data: null, ok: false, error: last || `${label} unavailable` };
}

const EMPTY_POOLS: Pools = { videos: [], articles: [], sims: [], annotations: [] };
let qLiteRetryAt = 0;
let poolsRetryAt = 0;

async function fetchQuestionLite(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<QuestionLite[]> {
  const getPage = async (n: number): Promise<QuestionLite[]> => {
    const res = await readWithRetry<QuestionLite[]>(`question index page ${n}`, () =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,kind,is_free,difficulty")
        .gte("year", 2014)
        .order("id", { ascending: true })
        .range(n * Q_PAGE, n * Q_PAGE + Q_PAGE - 1)
    );
    if (!res.ok) throw new Error(res.error ?? "question index unavailable");
    return res.data ?? [];
  };
  const first = await Promise.all(Array.from({ length: Q_BATCH }, (_, n) => getPage(n)));
  const pages = [...first];
  while (pages[pages.length - 1]?.length === Q_PAGE) {
    pages.push(await getPage(pages.length));
  }
  return pages.flat();
}

function refreshQuestionLite(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<QuestionLite[]> {
  if (!qLiteRefresh) {
    qLiteRefresh = fetchQuestionLite(sb)
      .then((rows) => {
        if (rows.length) {
          qLiteCache = { at: Date.now(), rows };
          qLiteRetryAt = 0;
          return rows;
        }
        return qLiteCache?.rows ?? [];
      })
      .catch(() => {
        qLiteRetryAt = Date.now() + RETRY_COOLDOWN_MS;
        return qLiteCache?.rows ?? [];
      })
      .finally(() => {
        qLiteRefresh = null;
      });
  }
  return qLiteRefresh;
}

async function loadQuestionLite(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<QuestionLite[]> {
  if (qLiteCache) {
    if (Date.now() - qLiteCache.at < Q_CACHE_MS) return qLiteCache.rows;
    /* stale-while-revalidate: never make a walk wait on a cold index again */
    if (Date.now() >= qLiteRetryAt) void refreshQuestionLite(sb);
    return qLiteCache.rows;
  }
  return refreshQuestionLite(sb);
}

async function fetchPoolsFresh(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<{ data: Pools; flags: Record<keyof Pools, boolean> }> {
  const [vRes, aRes, sRes, annRes] = await Promise.all([
    readWithRetry<VideoRow[]>("videos", () =>
      sb.from("videos").select("id,youtube_id,title,channel,blurb,subject_slug,topic_slug")
    ),
    readWithRetry<ArticleRow[]>("articles", () =>
      sb.from("articles").select("slug,title,summary,read_min,subject_slug,topic_slug")
    ),
    /* `sims` has no subject column; topics are seeded under one subject. */
    readWithRetry<SimRow[]>("sims", () =>
      sb.from("sims").select("slug,title,kind,blurb,topic_slug")
    ),
    readWithRetry<ClipRow[]>("video annotations", () => sb.from("video_annotations").select("*")),
  ]);
  return {
    data: {
      videos: vRes.data ?? [],
      articles: aRes.data ?? [],
      sims: sRes.data ?? [],
      annotations: annRes.data ?? [],
    },
    flags: { videos: vRes.ok, articles: aRes.ok, sims: sRes.ok, annotations: annRes.ok },
  };
}

function refreshPools(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<Pools> {
  if (!poolsRefresh) {
    poolsRefresh = fetchPoolsFresh(sb)
      .then(({ data, flags }) => {
        const prev = poolsCache?.data;
        const merged: Pools = {
          videos: flags.videos ? data.videos : prev?.videos ?? [],
          articles: flags.articles ? data.articles : prev?.articles ?? [],
          sims: flags.sims ? data.sims : prev?.sims ?? [],
          annotations: flags.annotations ? data.annotations : prev?.annotations ?? [],
        };
        const allOk = flags.videos && flags.articles && flags.sims && flags.annotations;
        const anyOk = flags.videos || flags.articles || flags.sims || flags.annotations;
        if (anyOk) {
          poolsCache = {
            at: allOk ? Date.now() : Date.now() - POOLS_CACHE_MS + RETRY_COOLDOWN_MS,
            data: merged,
          };
        }
        poolsRetryAt = allOk ? 0 : Date.now() + RETRY_COOLDOWN_MS;
        return merged;
      })
      .catch(() => {
        poolsRetryAt = Date.now() + RETRY_COOLDOWN_MS;
        return poolsCache?.data ?? EMPTY_POOLS;
      })
      .finally(() => {
        poolsRefresh = null;
      });
  }
  return poolsRefresh;
}

async function loadPools(
  sb: Awaited<ReturnType<typeof createClient>>
): Promise<Pools> {
  if (poolsCache) {
    if (Date.now() - poolsCache.at < POOLS_CACHE_MS) return poolsCache.data;
    if (Date.now() >= poolsRetryAt) void refreshPools(sb);
    return poolsCache.data;
  }
  return refreshPools(sb);
}

export async function POST(req: NextRequest) {
  const sb = await createClient();

  let uid: string | null = null;
  let premium = false;
  {
    const { data: auth } = await sb.auth.getUser();
    if (auth?.user) {
      uid = auth.user.id;
      const { data: p } = await sb.from("profiles").select("is_premium").eq("id", uid).maybeSingle();
      premium = hasPremiumAccess(p, auth.user);
    }
  }

  let seen: string[] = [];
  let rawSignals: Partial<FeedSignalPayload> | null = null;
  try {
    const body = (await req.json()) as { seen?: string[]; signals?: Partial<FeedSignalPayload> };
    if (Array.isArray(body?.seen)) seen = body.seen.slice(0, 60);
    if (body?.signals && typeof body.signals === "object") rawSignals = body.signals;
  } catch {
    /* anonymous first load may send nothing */
  }
  const seenSet = new Set(seen);

  /* ---- mastery state per topic ----------------------------------- */
  const topicStats = new Map<string, TopicStat>();
  let attemptedMap: Record<string, { picked: string; correct: boolean; tries: number }> = {};
  if (uid) {
    const { data: atts } = await sb
      .from("attempts")
      .select("question_id,correct,picked")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(300);
    const rows = (atts as Array<{ question_id: string; correct: boolean }>) ?? [];
    /* prefill for the feed: rows come newest-first, so the first sighting wins.
       `tries` counts every row, because builders get a second attempt. */
    const triesByQ = new Map<string, number>();
    for (const r of rows) triesByQ.set(r.question_id, (triesByQ.get(r.question_id) ?? 0) + 1);
    attemptedMap = {};
    for (const r of rows) {
      if (!attemptedMap[r.question_id]) {
        attemptedMap[r.question_id] = {
          picked: (r as { picked?: string }).picked ?? "",
          correct: Boolean(r.correct),
          tries: triesByQ.get(r.question_id) ?? 1,
        };
      }
    }
    if (rows.length) {
      const ids = [...new Set(rows.map((r) => r.question_id))];
      const { data: qs } = await sb.from("questions").select("topic_slug").in("id", ids);
      const topicOf = new Map<string, string>();
      for (const q of (qs as Array<{ id: string; topic_slug: string }>) ?? []) topicOf.set(q.id, q.topic_slug);
      for (const a of rows) {
        const t = topicOf.get(a.question_id);
        if (!t) continue;
        const s = topicStats.get(t) ?? { n: 0, correct: 0 };
        s.n += 1;
        if (a.correct) s.correct += 1;
        topicStats.set(t, s);
      }
    }
  }

  /* ---- recent Backlog activity (REQ-021) ----------------------------- */
  /* The attempt table says what was graded; the Backlog remembers where the
     learner spent time, which steps slipped, and what they opened but have
     not finished. Those are different signals, and the feed explains them. */
  type RecentTopic = { last: number; seconds: number; wrong: number; opens: number };
  const recentTopics = new Map<string, RecentTopic>();
  if (uid) {
    const since = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString();
    const { data: acts } = await sb
      .from("events")
      .select("ref,created_at")
      .eq("user_id", uid)
      .eq("kind", "activity")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(180);
    for (const row of (acts as Array<{ ref: string; created_at: string }>) ?? []) {
      try {
        const e = JSON.parse(row.ref) as { topic?: string; outcome?: string; seconds?: number };
        if (!e.topic) continue;
        const seen = recentTopics.get(e.topic) ?? { last: 0, seconds: 0, wrong: 0, opens: 0 };
        const at = new Date(row.created_at).getTime();
        seen.last = Math.max(seen.last, at);
        seen.seconds += Math.max(0, Number(e.seconds) || 0);
        if (e.outcome === "wrong") seen.wrong += 1;
        if (e.outcome === "opened") seen.opens += 1;
        recentTopics.set(e.topic, seen);
      } catch {
        /* not a backlog ref */
      }
    }
  }

  const nowMs = Date.now();

  /* ---- interaction signals (client-observed) ----------------------- */
  /* What the learner actually did on this device: the goal they typed
     into Clubs, topics they follow, slides they saved, picks they made,
     explainers/clips they watched and queries they searched. Every one
     adds to a per-topic affinity and supplies the slide's reason, so the
     walk is driven by experience, not a fixed rotation. */
  const cleanList = (value: unknown, max: number, itemMax = 80): string[] =>
    Array.isArray(value)
      ? value
          .filter((x): x is string => typeof x === "string")
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, max)
          .map((x) => x.slice(0, itemMax))
      : [];
  const goalSlugs = cleanList(rawSignals?.goalSlugs, 3, 120).filter((s) => s.startsWith("goal--"));
  const goalTopics = cleanList(rawSignals?.goalTopics, 16, 60).map((t) => t.toLowerCase().replace(/\s+/g, "-"));
  const follows = cleanList(rawSignals?.follows, 20, 60).map((t) => t.toLowerCase().replace(/\s+/g, "-"));
  const searches = cleanList(rawSignals?.searches, 8, 90);

  type SignalEvent = { type: string; topic: string; correct?: boolean; at?: number };
  const signalEvents: SignalEvent[] = [];
  if (Array.isArray(rawSignals?.events)) {
    for (const raw of rawSignals!.events!.slice(-70)) {
      if (!raw || typeof raw !== "object") continue;
      const rec = raw as Record<string, unknown>;
      const type = typeof rec.type === "string" ? rec.type.slice(0, 16) : "";
      const topic = typeof rec.topic === "string" ? rec.topic.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 60) : "";
      if (!type || !topic) continue;
      signalEvents.push({
        type,
        topic,
        correct: typeof rec.correct === "boolean" ? rec.correct : undefined,
        at: typeof rec.at === "number" && Number.isFinite(rec.at) ? rec.at : undefined,
      });
    }
  }

  type SignalAgg = { score: number; top: number; label: string };
  const topicSignals = new Map<string, SignalAgg>();
  const prettyTopic = (topic: string) => topic.replace(/-/g, " ");
  const addSignal = (topic: string, weight: number, label: string) => {
    if (!topic || weight <= 0) return;
    const cur = topicSignals.get(topic) ?? { score: 0, top: 0, label: "" };
    cur.score = Math.min(3.2, cur.score + weight);
    if (weight > cur.top) {
      cur.top = weight;
      cur.label = label;
    }
    topicSignals.set(topic, cur);
  };
  for (const t of goalTopics) {
    addSignal(t, 1.05, `your goal club is on ${prettyTopic(t)} — the thread you asked for`);
  }
  for (const t of follows) {
    addSignal(t, 1.0, `you follow ${prettyTopic(t)} — keeping the thread warm`);
  }
  for (const e of signalEvents) {
    const ageDays = e.at ? Math.max(0, (nowMs - e.at) / 86_400_000) : 0;
    if (ageDays > 30) continue;
    const decay = clamp(1 - ageDays / 21, 0.2, 1);
    const l = prettyTopic(e.topic);
    switch (e.type) {
      case "save":
        addSignal(e.topic, 0.9 * decay, `you saved ${l} — come back and close it`);
        break;
      case "unsave": {
        const cur = topicSignals.get(e.topic);
        if (cur) cur.score = Math.max(0, cur.score - 0.45);
        break;
      }
      case "follow":
        addSignal(e.topic, 1.0 * decay, `you follow ${l} — keeping the thread warm`);
        break;
      case "unfollow": {
        const cur = topicSignals.get(e.topic);
        if (cur) cur.score = Math.max(0, cur.score - 0.5);
        break;
      }
      case "goal":
        addSignal(e.topic, 1.05 * decay, `your goal club is on ${l} — the thread you asked for`);
        break;
      case "pick":
        if (e.correct) addSignal(e.topic, 0.45 * decay, `you cracked ${l} — push the thread`);
        else addSignal(e.topic, 0.8 * decay, `a slip on ${l} — stay for the repair`);
        break;
      case "video":
        addSignal(e.topic, 0.6 * decay, `you watched the ${l} explainer`);
        break;
      case "clip":
        addSignal(e.topic, 0.75 * decay, `you opened a ${l} clip`);
        break;
      case "article":
        addSignal(e.topic, 0.5 * decay, `you read into ${l} — keep the thread`);
        break;
      case "sim":
        addSignal(e.topic, 0.55 * decay, `you played with ${l} — keep the thread`);
        break;
      case "club":
        addSignal(e.topic, 0.7 * decay, `you worked ${l} in a club room`);
        break;
      default:
        break;
    }
  }
  for (const query of searches) {
    for (const key of topicKeysForQuery(query)) {
      const topic = key.split("|")[1];
      if (topic) addSignal(topic, 0.8, `you asked for “${query.slice(0, 40)}” — here is ${prettyTopic(topic)}`);
    }
  }
  const signalOf = (topic: string) => {
    const s = topicSignals.get(topic);
    return s ? clamp(s.score / 2.2) : 0;
  };
  const signalReason = (topic: string) => {
    if (signalOf(topic) < 0.35) return null;
    return topicSignals.get(topic)?.label || null;
  };

  /* Goal-club questions: the server re-derives the blend from each saved
     `goal--...` slug, boosts those questions and guarantees a few slots in
     this walk so a learner's stated goal shows up inside the main feed. */
  type GoalEntry = { title: string; q: GoalClubQuestion };
  const goalMap = new Map<string, GoalEntry>();
  if (goalSlugs.length) {
    const builds = await Promise.all(goalSlugs.map((s) => buildGoalClub(s).catch(() => null)));
    for (const b of builds) {
      if (!b) continue;
      for (const q of b.questions) {
        if (!goalMap.has(q.id)) goalMap.set(q.id, { title: b.goal.title, q });
      }
    }
  }

  const affinityOf = (topic: string) => {
    const seen = recentTopics.get(topic);
    if (!seen) return 0;
    const days = Math.max(0, (nowMs - seen.last) / 86_400_000);
    const recency = clamp(1 - days / 14);
    const minutes = clamp(seen.seconds / 60 / 12);
    const struggle = clamp(seen.wrong / 3);
    return clamp(0.58 * recency + 0.27 * minutes + 0.15 * struggle);
  };
  const warmReason = (topic: string) => {
    const seen = recentTopics.get(topic);
    if (!seen) return null;
    const hours = Math.max(1, Math.round((nowMs - seen.last) / 3_600_000));
    const when = hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
    if (seen.wrong > 0 && seen.opens > 0) return `a step here slipped ${when} — come back to where the thread broke`;
    if (seen.seconds >= 180) return `you spent ${Math.round(seen.seconds / 60)} min on ${topic.replace(/-/g, " ")} ${when} — keep the thread`;
    return `still warm from ${when} — the graph kept this thread for you`;
  };

  /* ---- pools + daily brief ---------------------------------------- */
  const [poolData, questions, daily] = await Promise.all([
    loadPools(sb),
    loadQuestionLite(sb),
    getDailyFeedSuggestions(),
  ]);
  const { videos, articles, sims, annotations: annData } = poolData;
  const dailyBySubject = new Map<string, { type: DailyFeedType; why: string }>();
  for (const s of daily.suggestions) {
    if (!dailyBySubject.has(s.subject)) dailyBySubject.set(s.subject, { type: s.type, why: s.why });
  }
  const dailyBoost = (subject: string, type: string) => {
    const pick = dailyBySubject.get(subject);
    if (!pick) return 0;
    return pick.type === type ? 0.26 : 0.17;
  };
  const annCount = new Map<string, number>();
  const clipsByVideo = new Map<string, ClipRow[]>();
  for (const a of (annData ?? [])) {
    annCount.set(a.video_id, (annCount.get(a.video_id) ?? 0) + 1);
    const list = clipsByVideo.get(a.video_id) ?? [];
    if (list.length < 6) list.push(a);
    clipsByVideo.set(a.video_id, list);
  }

  const gapOf = (topic: string) => {
    const s = topicStats.get(topic);
    if (!s || s.n < 2) return 0.62;
    const acc = clamp(s.correct / Math.max(2, s.n), 0, 1);
    return clamp(1 - acc);
  };

  /* ---- scored candidates ------------------------------------------ */
  type Scored = { score: number; reason: string; item: Record<string, unknown> };
  const out: Scored[] = [];
  const goalScored: Scored[] = [];

  for (const q of questions) {
    if (goalMap.has(q.id)) continue; // goal questions are scored once in the goal loop below
    if (seenSet.has(`q:${q.id}`)) continue;
    /* already spent questions shouldn't keep coming back — the graph
       remembers. Builders get their second try before they retire. */
    const isBuilder = q.kind === "multi";
    const prior = attemptedMap[q.id];
    if (uid && prior && (prior.correct || prior.tries >= (isBuilder ? 2 : 1))) continue;
    const gap = gapOf(q.topic_slug);
    const fresh = clamp((q.year - 2013) / 12);
    const fit = clamp(1 - Math.abs((q.difficulty ?? 2) - 2) / 2);
    const multi = q.kind === "multi";
    const affinity = affinityOf(q.topic_slug);
    const sig = signalOf(q.topic_slug);
    let score = 0.44 * gap + 0.2 * fresh + 0.12 * fit + (multi ? 0.18 : 0) + 0.07 * affinity + 0.05 + 0.2 * sig;
    if (!q.is_free && !premium) score *= 0.78;
    score += dailyBoost(q.subject_slug, "question");
    const s = topicStats.get(q.topic_slug);
    let reason: string;
    if (signalReason(q.topic_slug)) reason = signalReason(q.topic_slug)!;
    else if (multi) reason = "constructive — the answer gets built, not guessed";
    else if (s && s.n >= 3) reason = `${q.topic_slug.replace(/-/g, " ")} sits at ${Math.round((s.correct / Math.max(2, s.n)) * 100)}% — this one pokes the gap`;
    else if (affinity >= 0.42 && warmReason(q.topic_slug)) reason = warmReason(q.topic_slug)!;
    else if (gap > 0.6) reason = `${q.topic_slug.replace(/-/g, " ")} — clean soil, haven't touched it yet`;
    else if (fresh > 0.85) reason = `fresh from ${q.year} — the newest angle on it`;
    else reason = "kept warm for your walk through the graph";
    out.push({ score, reason, item: { ...q, type: "question" } });
  }

  for (const [id, info] of goalMap) {
    if (seenSet.has(`q:${id}`)) continue;
    const q = info.q;
    if (!q.stem || !q.options?.length || !q.answer) continue;
    if (!premium && q.is_free === false) continue;
    const isBuilder = q.kind === "multi";
    const prior = attemptedMap[q.id];
    if (uid && prior && (prior.correct || prior.tries >= (isBuilder ? 2 : 1))) continue;
    const topic = q.topic_slug || "goal";
    const fresh = clamp((q.year - 2013) / 12);
    const fit = clamp(1 - Math.abs((q.difficulty ?? 2) - 2) / 2);
    const sig = signalOf(topic);
    const score =
      clamp(0.64 + 0.12 * fresh + 0.08 * fit + 0.1 * gapOf(topic) + 0.12 * sig, 0, 1.3) +
      dailyBoost(q.subject_slug || topic, "question");
    const reason = `from your goal club “${info.title}” — ${prettyTopic(topic)}`;
    const scored: Scored = {
      score,
      reason,
      item: {
        type: "question",
        id: q.id,
        subject_slug: q.subject_slug,
        topic_slug: q.topic_slug,
        year: q.year,
        qnum: q.qnum,
        kind: q.kind,
        is_free: q.is_free !== false,
        difficulty: q.difficulty ?? 2,
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        steps: q.steps ?? null,
      },
    };
    out.push(scored);
    goalScored.push(scored);
  }

  for (const v of videos) {
    if (seenSet.has(`v:${v.id}`)) continue;
    const gap = gapOf(v.topic_slug);
    const rich = clamp((annCount.get(v.id) ?? 0) / 4);
    const affinity = affinityOf(v.topic_slug);
    const sig = signalOf(v.topic_slug);
    const score =
      clamp(0.5 * gap + 0.22 * rich + 0.08 * affinity + 0.14 + 0.2 * sig, 0, 1.02) +
      dailyBoost(v.subject_slug, "video");
    const n = annCount.get(v.id) ?? 0;
    const reason = signalReason(v.topic_slug) ?? (affinity >= 0.42
      ? warmReason(v.topic_slug) ?? `the explainer for ${v.topic_slug.replace(/-/g, " ")}`
      : n > 0 ? `the explainer for ${v.topic_slug.replace(/-/g, " ")} · ${n} timed pop-up${n === 1 ? "" : "s"}` : `the explainer for ${v.topic_slug.replace(/-/g, " ")}`);
    out.push({ score, reason, item: { ...v, annotations: n, clips: clipsByVideo.get(v.id) ?? [], type: "video" } });
  }

  for (const a of articles) {
    if (seenSet.has(`a:${a.slug}`)) continue;
    const affinity = affinityOf(a.topic_slug);
    const sig = signalOf(a.topic_slug);
    const score =
      clamp(0.5 * gapOf(a.topic_slug) + 0.07 * affinity + 0.2 + 0.2 * sig, 0, 1.02) +
      dailyBoost(a.subject_slug, "article");
    out.push({ score, reason: signalReason(a.topic_slug) ?? (affinity >= 0.42 ? warmReason(a.topic_slug) ?? `${a.read_min} min on ${a.topic_slug.replace(/-/g, " ")}` : `${a.read_min} min on ${a.topic_slug.replace(/-/g, " ")} — short goodwill`), item: { ...a, type: "article" } });
  }

  const topicSubject = new Map<string, string>();
  for (const q of questions) {
    if (!topicSubject.has(q.topic_slug)) topicSubject.set(q.topic_slug, q.subject_slug);
  }
  for (const raw of sims) {
    const s = { ...raw, subject_slug: topicSubject.get(raw.topic_slug) ?? "" };
    if (!s.subject_slug) continue;
    if (seenSet.has(`sim:${s.slug}`)) continue;
    const affinity = affinityOf(s.topic_slug);
    const sig = signalOf(s.topic_slug);
    const score =
      clamp(0.44 * gapOf(s.topic_slug) + 0.08 * affinity + 0.22 + 0.2 * sig, 0, 1.02) +
      dailyBoost(s.subject_slug, "sim");
    out.push({ score, reason: signalReason(s.topic_slug) ?? (affinity >= 0.42 ? warmReason(s.topic_slug) ?? `play ${s.topic_slug.replace(/-/g, " ")} with your own hands` : `play ${s.topic_slug.replace(/-/g, " ")} with your own hands`), item: { ...s, type: "sim" } });
  }

  /* Authored interactive problems live in this same ranked feed, not in a
     separate room: multi-step trails, animated stories and the live 3D
     reaction bench. All are deterministic and work signed out. */
  const extras: Array<{ key: string; item: Record<string, unknown>; base: number }> = [
    ...TRAIL_ITEMS.map((t) => ({
      key: `t:${t.id}`,
      item: {
        type: "trail",
        id: t.id,
        subject_slug: t.subject,
        topic_slug: t.topic,
        title: t.title,
        kicker: t.kicker,
        kind: t.kind,
      },
      base: 0.2,
    })),
    ...storyFeedItems().map(({ key, item }) => ({
      key,
      item: {
        type: "story",
        ...item,
      },
      base: 0.24,
    })),
    ...LIVE_REACTIONS.map((x) => ({
      key: `x:${x.id}`,
      item: {
        type: "reaction",
        id: x.id,
        subject_slug: x.subject_slug,
        topic_slug: x.topic_slug,
        title: x.title,
        kicker: x.kicker,
        kind: "reaction",
      },
      base: 0.24,
    })),
  ];
  for (const extra of extras) {
    if (seenSet.has(extra.key)) continue;
    const topic = String(extra.item.topic_slug);
    const affinity = affinityOf(topic);
    const sig = signalOf(topic);
    const kind = String(extra.item.type);
    const score =
      clamp(0.46 * gapOf(topic) + 0.07 * affinity + extra.base + 0.2 * sig, 0, 1.02) +
      dailyBoost(String(extra.item.subject_slug ?? ""), kind);
    const label = topic.replace(/-/g, " ");
    const reason =
      signalReason(topic) ??
      (affinity >= 0.42
        ? warmReason(topic) ??
          `a ${kind === "story" ? "animated story" : kind === "reaction" ? "live reaction" : "multi-step build"} on ${label}`
        : kind === "story"
          ? `step into an animated story on ${label} — pick what happens next`
          : kind === "reaction"
            ? `a live 3D reaction on ${label} — watch the endpoint, read the caption`
            : `build ${label} one legal move at a time`);
    out.push({ score, reason, item: extra.item });
  }

  /* tiny per-request jitter so "what's next" breathes between refreshes */
  for (const c of out) c.score += Math.random() * 0.1;

  /* ---- diversity merge -------------------------------------------- */
  out.sort((x, y) => y.score - x.score);
  const ALL_TYPES = ["question", "video", "article", "sim", "trail", "story", "reaction"] as const;
  const pools: Record<string, Scored[]> = Object.fromEntries(
    ALL_TYPES.map((key) => [key, out.filter((c) => c.item.type === key)])
  );
  const ptrs: Record<string, number> = Object.fromEntries(ALL_TYPES.map((key) => [key, 0]));
  const interactiveOrder = ["story", "trail", "reaction"] as const;
  let interactiveTake = 0;

  const takeFrom = (order: readonly string[], lastTopic: string | null, recent: string[]): Scored | null => {
    for (const key of order) {
      const pool = pools[key] ?? [];
      let p = ptrs[key] ?? 0;
      while (p < pool.length) {
        const c = pool[p];
        const topic = String(c.item.topic_slug);
        const qWindow = recent.slice(-4).filter((t) => t === "question").length;
        const interactive = key === "trail" || key === "story" || key === "reaction";
        const interactiveWindow = recent.slice(-3).filter((t) => t === "trail" || t === "story" || t === "reaction").length;
        const ok = topic !== lastTopic && (key !== "question" || qWindow < 2) && (!interactive || interactiveWindow < 2);
        if (ok) {
          ptrs[key] = p + 1;
          return c;
        }
        p++;
      }
    }
    return null;
  };

  const takeNext = (lastTopic: string | null, recent: string[]): Scored | null => {
    const done = recent.length;
    const cycle = Math.floor(done / 5);
    const slot = done % 5;
    if (slot === 2 || slot === 4) {
      /* Every five-slide cycle carries two authored interactive slides:
         the first is usually an animated story, the second rotates story →
         trail → live 3D reaction so all three formats sit in the same stream. */
      const rotation = interactiveOrder[interactiveTake % interactiveOrder.length];
      interactiveTake += 1;
      const order = [rotation, ...interactiveOrder.filter((k) => k !== rotation), "question", "video", "article", "sim"];
      const picked = takeFrom(order, lastTopic, recent);
      if (picked) return picked;
    }
    /* Rotate the three regular slots through question, video, article and
       simulation so a full walk shows every format the graph carries. */
    const REGULAR = ["question", "video", "article", "sim"] as const;
    const shift = slot === 0 ? 0 : slot === 1 ? 1 : 2;
    const regularOrder = Array.from({ length: 4 }, (_, n) => REGULAR[(cycle + shift + n) % 4]);
    const picked = takeFrom(
      slot === 2 || slot === 4 ? [...regularOrder] : [...regularOrder, "story", "trail", "reaction"],
      lastTopic,
      recent
    );
    if (picked) return picked;
    /* fall back to absolutely anything left, including unseen extras */
    for (const key of ALL_TYPES) {
      const pool = pools[key];
      const p = ptrs[key];
      if (p < pool.length) {
        const c = pool[p];
        ptrs[key] = p + 1;
        return c;
      }
    }
    return null;
  };

  const items: Array<{ item: Record<string, unknown>; reason: string }> = [];
  const recent: string[] = [];
  let lastTopic: string | null = null;
  while (items.length < 20) {
    const c = takeNext(lastTopic, recent);
    if (!c) break;
    items.push({ item: c.item, reason: c.reason });
    recent.push(String(c.item.type));
    lastTopic = String(c.item.topic_slug);
  }

  /* Guarantee goal-club questions not just a chance to rank: up to three
     slots carry the learner's own blended club questions, with the club
     reason attached. Other questions already in those slots give way. */
  if (goalScored.length) {
    const presentGoalIds = new Set(
      items
        .filter((x) => x.item.type === "question" && goalMap.has(String(x.item.id)))
        .map((x) => String(x.item.id))
    );
    const presentQuestionIds = new Set(
      items.filter((x) => x.item.type === "question").map((x) => String(x.item.id))
    );
    const want = Math.min(3, goalScored.length);
    let need = Math.max(0, want - presentGoalIds.size);
    let gi = 0;
    for (const slot of [1, 6, 11]) {
      if (need <= 0 || gi >= goalScored.length || slot >= items.length) break;
      while (gi < goalScored.length && presentQuestionIds.has(String(goalScored[gi].item.id))) gi++;
      if (gi >= goalScored.length) break;
      const cur = items[slot];
      if (cur.item.type === "question" && goalMap.has(String(cur.item.id))) continue;
      const c = goalScored[gi++];
      items[slot] = { item: c.item, reason: c.reason };
      presentQuestionIds.add(String(c.item.id));
      presentGoalIds.add(String(c.item.id));
      need -= 1;
    }
  }

  /* non-premium walks always meet the archive once — the paywall is part of
     the walk, not an afterthought. Slotted at ~9 so the free flow breathes first. */
  if (!premium) {
    const hasLocked = items.some((x) => x.item.type === "question" && x.item.is_free === false);
    if (!hasLocked) {
      const locked = questions
        .filter((q) => !q.is_free && !seenSet.has(`q:${q.id}`))
        .sort((a, b) => b.year - a.year)[0];
      if (locked) {
        items.splice(Math.min(8, items.length), 0, {
          item: { ...locked, type: "question" } as Record<string, unknown>,
          reason: "guarded by the archive — six months of the graph opens it",
        });
      }
    }
  }

  /* Daily brief reasons: the first matching item from each suggestion (same
     subject, preferring the suggested format) carries the pick's "why". */
  const dailyLabel = daily.source === "gemini" ? "today's Gemini pick" : "today's pick";
  const dailyReasonSlots = new Set<number>();
  for (const suggestion of daily.suggestions) {
    let exact = -1;
    let subjectOnly = -1;
    for (let i = 0; i < items.length; i++) {
      const it = items[i].item;
      if (String(it.subject_slug ?? "") !== suggestion.subject) continue;
      if (it.type === "question" && it.is_free === false && !premium) continue;
      if (it.type === suggestion.type) {
        exact = i;
        break;
      }
      if (subjectOnly < 0) subjectOnly = i;
    }
    const at = exact >= 0 ? exact : subjectOnly;
    if (at < 0 || dailyReasonSlots.has(at)) continue;
    dailyReasonSlots.add(at);
    items[at] = { ...items[at], reason: `${dailyLabel} — ${suggestion.why}` };
  }

  /* Hydrate only the questions that survived the merge with the full row
     (stem, options, answer, explanation, steps). Everything before this point
     ranked on the light index. Hydrated rows are cached by id and stale copies
     are reused, so a Supabase blip never empties the walk or renders a
     question slide with missing content: incomplete rows are dropped. */
  const fullFresh = (id: string) => {
    const hit = fullQuestionCache.get(id);
    return hit && Date.now() - hit.at < FULL_CACHE_MS ? hit.row : null;
  };
  const isComplete = (q: Record<string, unknown>) =>
    typeof q.stem === "string" &&
    q.stem.trim().length > 0 &&
    Array.isArray(q.options) &&
    q.options.length >= 2 &&
    typeof q.answer === "string" &&
    q.answer.trim().length > 0 &&
    typeof q.explanation === "string" &&
    q.explanation.trim().length > 0;
  const itemById = new Map<string, Record<string, unknown>>();
  for (const entry of items) {
    if (entry.item.type === "question" && typeof entry.item.id === "string") {
      itemById.set(entry.item.id, entry.item);
    }
  }
  const chosenQuestionIds = [...itemById.keys()];
  const missingIds = chosenQuestionIds.filter((id) => {
    const own = itemById.get(id);
    return Boolean(own && !isComplete(own) && !fullFresh(id));
  });
  if (missingIds.length) {
    const fullRes = await readWithRetry<Array<Record<string, unknown>>>("question hydration", () =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,kind,is_free,difficulty,options,answer,explanation,steps")
        .in("id", missingIds.slice(0, 60))
    );
    for (const row of fullRes.data ?? []) {
      const id = String(row.id ?? "");
      if (id && isComplete(row)) fullQuestionCache.set(id, { at: Date.now(), row });
    }
  }
  const completeItems: Array<{ item: Record<string, unknown>; reason: string }> = [];
  for (const entry of items) {
    if (entry.item.type !== "question") {
      completeItems.push(entry);
      continue;
    }
    const id = String(entry.item.id ?? "");
    if (isComplete(entry.item)) {
      completeItems.push(entry);
      continue;
    }
    const full = fullFresh(id);
    if (full) completeItems.push({ ...entry, item: { ...full, type: "question" } });
  }

  return NextResponse.json({
    items: completeItems,
    premium,
    signedIn: Boolean(uid),
    attempted: attemptedMap,
    daily: {
      date: daily.date,
      source: daily.source,
      headline: daily.headline,
      note: daily.note,
      suggestions: daily.suggestions,
    },
  });
}
