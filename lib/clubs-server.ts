/**
 * Server-side reads for topic clubs. The question bank lives in Supabase, so
 * the catalogue and question feeds are built here through the service role and
 * cached briefly — never queried with the publishable key in the browser.
 */
import { createAdminClient, tryCreateAdminClient } from "@/utils/supabase/admin";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  SUBJECT_NAMES,
  groupSlug,
  makeGroup,
  parseGroupSlug,
  prettyTopic,
  type ClubGroup,
  type ClubQuestion,
  type ClubQuestionOption,
} from "./clubs";
import {
  GOAL_WANT_QUESTIONS,
  deriveGoalTopics,
  goalSlugFor,
  goalTitleFromTokens,
  isGoalSlug,
  parseGoalSlug,
  type GoalClubGroup,
  type GoalClubQuestion,
} from "./goal-clubs";
import type { Step } from "./types";

type TopicRow = { slug: string; name: string | null; subject_slug: string };
type QuestionLite = { subject_slug: string; topic_slug: string };

const CACHE_MS = 60_000;
const ATTEMPT_MS = 8000;
const ATTEMPTS_PER_CLIENT = 2;
const INDEX_PAGE = 1000;
const INDEX_BATCH = 6;
let groupsCache: { at: number; groups: ClubGroup[] } | null = null;
let refreshPromise: Promise<ClubGroup[]> | null = null;

type Reader = ReturnType<typeof createAdminClient>;

/**
 * Service role is preferred (one fast read, no RLS surprises), but a Worker
 * without SUPABASE_SERVICE_ROLE_KEY must still be able to read public rows.
 * Mirror /api/practice: try admin, then the committed publishable key.
 */
function readers(): Reader[] {
  const list: Reader[] = [];
  try {
    list.push(createAdminClient());
  } catch {
    /* service key not configured on this deployment */
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    list.push(createSupabaseClient(url, key, { auth: { persistSession: false } }));
  }
  return list;
}

async function readThrough<T>(
  label: string,
  run: (sb: Reader) => PromiseLike<{ data: T | null; error: { message: string } | null }>
): Promise<T> {
  let last = "";
  for (const sb of readers()) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_CLIENT; attempt++) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`${label} timed out after ${ATTEMPT_MS}ms`)), ATTEMPT_MS);
        });
        const { data, error } = await Promise.race([Promise.resolve(run(sb)), timeout]);
        if (!error) return (data ?? []) as T;
        last = error.message;
      } catch (err) {
        last = err instanceof Error ? err.message : String(err);
      } finally {
        if (timer) clearTimeout(timer);
      }
      if (attempt < ATTEMPTS_PER_CLIENT) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }
  throw new Error(`${label}: ${last || "question bank unavailable"}`);
}

/** Small fallback so the page still opens if the bank is unreachable. */
const FALLBACK: Array<[string, string]> = [
  ["biology", "cell-structure"],
  ["chemistry", "acids-bases"],
  ["physics", "kinematics"],
  ["mathematics", "quadratics"],
  ["english", "comprehension"],
  ["economics", "policy"],
  ["government", "gov-elections"],
  ["literature", "lit-drama"],
  ["geography", "geo-mapwork"],
  ["commerce", "com-trade"],
  ["accounting", "acc-cost"],
  ["agric", "agr-crops"],
  ["crs", "crs-ethics"],
  ["civic", "civ-health"],
];

function fallbackGroups(): ClubGroup[] {
  return FALLBACK.map(([subject, topic]) => makeGroup(subject, topic, prettyTopic(topic), 0));
}

async function readGroupsFromDb(): Promise<ClubGroup[]> {
  const [topics, subjectRows] = await Promise.all([
    readThrough<TopicRow[]>("topics", (sb) =>
      sb.from("topics").select("slug,name,subject_slug").limit(1000)
    ),
    readThrough<Array<{ slug: string; name: string }>>("subjects", (sb) =>
      sb.from("subjects").select("slug,name").limit(100)
    ).catch(() => []),
  ]);
  const subjectNames: Record<string, string> = { ...SUBJECT_NAMES };
  for (const s of subjectRows ?? []) {
    if (s.slug && s.name) subjectNames[s.slug] = s.name;
  }

  /* Count questions across the whole bank. Pages are read in parallel so a
     cold room never waits on six sequential PostgREST round-trips. */
  const counts: Record<string, number> = {};
  const countPage = (n: number) =>
    readThrough<QuestionLite[]>("question index", (sb) =>
      sb
        .from("questions")
        .select("subject_slug,topic_slug")
        .order("id", { ascending: true })
        .range(n * INDEX_PAGE, n * INDEX_PAGE + INDEX_PAGE - 1)
    );
  const pages = await Promise.all(Array.from({ length: INDEX_BATCH }, (_, n) => countPage(n)));
  while (pages.length && pages[pages.length - 1].length === INDEX_PAGE) {
    pages.push(await countPage(pages.length));
  }
  for (const rows of pages) {
    for (const r of rows) {
      const key = `${r.subject_slug}|${r.topic_slug}`;
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }

  const groups: ClubGroup[] = topics
    .filter((t) => t.slug && t.subject_slug)
    .map((t) => {
      const g = makeGroup(t.subject_slug, t.slug, t.name, counts[`${t.subject_slug}|${t.slug}`] ?? 0);
      g.subjectName = subjectNames[t.subject_slug] ?? g.subjectName;
      return g;
    })
    .filter((g) => g.count > 0);

  if (!groups.length) throw new Error("empty topic list");
  groups.sort((a, b) => b.count - a.count || a.subjectName.localeCompare(b.subjectName) || a.topicName.localeCompare(b.topicName));
  return groups;
}

/** Deduplicated refresh so concurrent cold requests share one bank read. */
function refreshGroups(): Promise<ClubGroup[]> {
  if (!refreshPromise) {
    refreshPromise = readGroupsFromDb()
      .then((groups) => {
        groupsCache = { at: Date.now(), groups };
        return groups;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function listClubGroups(): Promise<{ groups: ClubGroup[]; source: "db" | "fallback" }> {
  if (groupsCache) {
    if (Date.now() - groupsCache.at >= CACHE_MS) {
      /* Stale-while-revalidate: keep showing the last good catalogue and let
         the next request pick up the refreshed one. A transient bank blip
         must never replace real clubs with an empty starter list. */
      void refreshGroups().catch(() => {});
    }
    return { groups: groupsCache.groups, source: "db" };
  }
  try {
    const groups = await refreshGroups();
    return { groups, source: "db" };
  } catch {
    return { groups: fallbackGroups(), source: "fallback" };
  }
}

export async function findClubGroup(slug: string): Promise<ClubGroup | null> {
  /* Prompt-created goal clubs are stateless: the slug carries the prompt
     words, so a shared link re-derives its topics and blended questions. */
  if (isGoalSlug(slug)) {
    const build = await buildGoalClub(slug);
    return build ? build.group : null;
  }
  const parsed = parseGroupSlug(slug);
  if (!parsed) return null;
  const { groups, source } = await listClubGroups();
  const exact = groups.find((g) => g.slug === groupSlug(parsed.subject, parsed.topic));
  if (exact) return exact;
  if (source === "db") {
    // A valid subject/topic pair that has no questions yet still opens; the
    // topic table is authoritative for names.
    try {
      const row = await readThrough<TopicRow | null>("topic", async (sb) => {
        const res = await sb
          .from("topics")
          .select("slug,name,subject_slug")
          .eq("subject_slug", parsed.subject)
          .eq("slug", parsed.topic)
          .maybeSingle();
        return { data: res.data as TopicRow | null, error: res.error };
      });
      if (row) {
        const g = makeGroup(row.subject_slug, row.slug, row.name, 0);
        if (SUBJECT_NAMES[row.subject_slug]) g.subjectName = SUBJECT_NAMES[row.subject_slug];
        return g;
      }
    } catch {
      /* fall through */
    }
    return null;
  }
  if (!SUBJECT_NAMES[parsed.subject]) return null;
  return makeGroup(parsed.subject, parsed.topic, prettyTopic(parsed.topic), 0);
}

export async function getTopicQuestions(subject: string, topic: string, limit = 30): Promise<ClubQuestion[]> {
  try {
    const data = await readThrough<Array<Record<string, unknown>>>("topic questions", (sb) =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty")
        .eq("subject_slug", subject)
        .eq("topic_slug", topic)
        .order("year", { ascending: false })
        .order("qnum", { ascending: true })
        .limit(limit)
    );
    return (data ?? []).map((r) => ({
      id: String(r.id),
      subject_slug: String(r.subject_slug ?? subject),
      topic_slug: String(r.topic_slug ?? topic),
      year: Number(r.year ?? 0),
      qnum: Number(r.qnum ?? 0),
      stem: String(r.stem ?? ""),
      options: Array.isArray(r.options) ? (r.options as ClubQuestionOption[]) : [],
      kind: String(r.kind ?? "single"),
      difficulty: typeof r.difficulty === "number" ? r.difficulty : null,
    }));
  } catch {
    return [];
  }
}

export async function getQuestionsByIds(ids: string[]): Promise<ClubQuestion[]> {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 80);
  if (!unique.length) return [];
  try {
    const data = await readThrough<Array<Record<string, unknown>>>("questions by id", (sb) =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty")
        .in("id", unique)
    );
    return (data ?? []).map((r) => ({
      id: String(r.id),
      subject_slug: String(r.subject_slug ?? ""),
      topic_slug: String(r.topic_slug ?? ""),
      year: Number(r.year ?? 0),
      qnum: Number(r.qnum ?? 0),
      stem: String(r.stem ?? ""),
      options: Array.isArray(r.options) ? (r.options as ClubQuestionOption[]) : [],
      kind: String(r.kind ?? "single"),
      difficulty: typeof r.difficulty === "number" ? r.difficulty : null,
    }));
  } catch {
    return [];
  }
}

export type QuestionRecord = ClubQuestion & { answer: string; explanation: string };

export async function getQuestionRecord(id: string): Promise<QuestionRecord | null> {
  if (!id) return null;
  try {
    const r = await readThrough<Record<string, unknown> | null>("question record", async (sb) => {
      const res = await sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty,answer,explanation")
        .eq("id", id)
        .maybeSingle();
      return { data: res.data as Record<string, unknown> | null, error: res.error };
    });
    if (!r) return null;
    return {
      id: String(r.id),
      subject_slug: String(r.subject_slug ?? ""),
      topic_slug: String(r.topic_slug ?? ""),
      year: Number(r.year ?? 0),
      qnum: Number(r.qnum ?? 0),
      stem: String(r.stem ?? ""),
      options: Array.isArray(r.options) ? (r.options as ClubQuestionOption[]) : [],
      kind: String(r.kind ?? "single"),
      difficulty: typeof r.difficulty === "number" ? r.difficulty : null,
      answer: String(r.answer ?? ""),
      explanation: String(r.explanation ?? ""),
    };
  } catch {
    return null;
  }
}

export async function getQuestionAnswers(ids: string[]): Promise<Record<string, { answer: string; explanation: string }>> {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 80);
  if (!unique.length) return {};
  try {
    const data = await readThrough<Array<Record<string, unknown>>>("question answers", (sb) =>
      sb.from("questions").select("id,answer,explanation").in("id", unique)
    );
    const out: Record<string, { answer: string; explanation: string }> = {};
    for (const r of data ?? []) {
      out[String(r.id)] = { answer: String(r.answer ?? ""), explanation: String(r.explanation ?? "") };
    }
    return out;
  } catch {
    return {};
  }
}

/* ================================================================== */
/* Goal clubs (prompt-driven groups)                                   */
/* ================================================================== */

export type GoalClubBuild = {
  group: ClubGroup;
  goal: GoalClubGroup;
  questions: GoalClubQuestion[];
};

const GOAL_CACHE_MS = 60_000;
const goalCache = new Map<string, { at: number; build: GoalClubBuild }>();

function goalCoverGroup(goal: GoalClubGroup, blended: number): ClubGroup {
  const subjects = [...new Set(goal.topics.map((t) => t.subjectName).filter(Boolean))];
  const subjectName = subjects.length
    ? `${subjects.slice(0, 2).join(" + ")}${subjects.length > 2 ? ` +${subjects.length - 2}` : ""}`
    : "Goal club";
  return {
    slug: goal.slug,
    subject: "goal",
    subjectName,
    topic: goal.tokens.slice(0, 4).join("-") || "goal",
    topicName: goal.title,
    count: blended,
  };
}

function completeGoalQuestion(r: Record<string, unknown>): GoalClubQuestion {
  return {
    id: String(r.id),
    subject_slug: String(r.subject_slug ?? ""),
    topic_slug: String(r.topic_slug ?? ""),
    year: Number(r.year ?? 0),
    qnum: Number(r.qnum ?? 0),
    stem: String(r.stem ?? ""),
    options: Array.isArray(r.options) ? (r.options as ClubQuestionOption[]) : [],
    kind: String(r.kind ?? "single"),
    difficulty: typeof r.difficulty === "number" ? r.difficulty : null,
    answer: String(r.answer ?? ""),
    explanation: String(r.explanation ?? ""),
    steps: Array.isArray(r.steps) && r.steps.length ? (r.steps as Step[]) : null,
    is_free: r.is_free !== false,
  };
}

function usableQuestion(q: GoalClubQuestion): boolean {
  return Boolean(q.id && q.stem.trim() && q.answer.trim() && q.options && q.options.length >= 2);
}

/** Hydrate full rows (answer, explanation, steps) for a list of ids, in the
    caller's order. Used by both the goal blend and tagged extras. */
export async function getCompleteQuestions(ids: string[]): Promise<GoalClubQuestion[]> {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 60);
  if (!unique.length) return [];
  try {
    const data = await readThrough<Array<Record<string, unknown>>>("goal questions", (sb) =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty,is_free,answer,explanation,steps")
        .in("id", unique)
    );
    const byId = new Map<string, GoalClubQuestion>();
    for (const r of data ?? []) {
      const q = completeGoalQuestion(r);
      if (usableQuestion(q)) byId.set(q.id, q);
    }
    return unique.map((id) => byId.get(id)).filter((q): q is GoalClubQuestion => Boolean(q));
  } catch {
    return [];
  }
}

/**
 * Complete, kind-varied questions for a single topic room — the club feed
 * equivalent of getCompleteQuestions for topic clubs (`subject--topic`).
 */
export async function getCompleteTopicQuestions(
  subject: string,
  topic: string,
  limit = 24
): Promise<GoalClubQuestion[]> {
  if (!subject || !topic) return [];
  const cap = Math.max(1, Math.min(48, Math.floor(limit)));
  try {
    const data = await readThrough<Array<Record<string, unknown>>>("topic club questions", (sb) =>
      sb
        .from("questions")
        .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty,is_free,answer,explanation,steps")
        .eq("subject_slug", subject)
        .eq("topic_slug", topic)
        .order("year", { ascending: false })
        .order("qnum", { ascending: true })
        .limit(cap)
    );
    const rows = (data ?? [])
      .map(completeGoalQuestion)
      .filter(usableQuestion);
    if (!rows.length) return [];
    return varyQuestions(rows, cap);
  } catch {
    return [];
  }
}

/**
 * Round-robin across kinds so a blended playlist varies its question formats:
 * builders (multi), fill-the-blank (blanks), multi-step (steps) and regular
 * single-choice — instead of ten identical rows from one year.
 */
function varyQuestions(rows: GoalClubQuestion[], want: number): GoalClubQuestion[] {
  const buckets = new Map<string, GoalClubQuestion[]>();
  for (const q of rows) {
    const key = q.steps && q.steps.length ? `${q.kind}:steps` : q.kind;
    const list = buckets.get(key) ?? [];
    list.push(q);
    buckets.set(key, list);
  }
  const keys = [...buckets.keys()];
  const pref = ["multi", "blanks", "single", "multi:steps", "single:steps", "blanks:steps"];
  const ordered = [
    ...pref.filter((k) => buckets.has(k)),
    ...keys.filter((k) => !pref.includes(k)).sort(),
  ];
  const out: GoalClubQuestion[] = [];
  const used = new Set<string>();
  let added = true;
  while (out.length < want && added) {
    added = false;
    for (const key of ordered) {
      const list = buckets.get(key)!;
      while (list.length && used.has(list[0].id)) list.shift();
      const next = list.shift();
      if (next && !used.has(next.id)) {
        used.add(next.id);
        out.push(next);
        added = true;
        if (out.length >= want) break;
      }
    }
  }
  return out;
}

async function persistGoalClub(goal: GoalClubGroup): Promise<void> {
  const admin = tryCreateAdminClient();
  if (!admin) return;
  try {
    /* Optional table (`supabase/prompt-clubs.sql`). When the migration has
       not been applied the club still works from its shareable slug. */
    await admin.from("prompt_clubs").upsert(
      {
        slug: goal.slug,
        prompt: goal.prompt.slice(0, 240),
        title: goal.title,
        tokens: goal.tokens,
        topics: goal.topics.map((t) => t.key),
        created_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
  } catch {
    /* optional persistence */
  }
}

/**
 * Build (or re-derive) a goal club from its `goal--<words>--<hash>` slug.
 * Topics come from the live topic catalogue; questions are complete rows
 * blended across those topics (round-robin, then varied by kind).
 */
export async function buildGoalClub(slug: string, opts?: { prompt?: string }): Promise<GoalClubBuild | null> {
  const parsed = parseGoalSlug(slug);
  if (!parsed) return null;
  const cached = goalCache.get(slug);
  if (cached && Date.now() - cached.at < GOAL_CACHE_MS) {
    if (!opts?.prompt) return cached.build;
    return { ...cached.build, goal: { ...cached.build.goal, prompt: opts.prompt.slice(0, 240) } };
  }

  const { groups } = await listClubGroups();
  if (!groups.length) return null;
  const topics = deriveGoalTopics(parsed.tokens, groups);
  if (!topics.length) return null;

  const perTopic = await Promise.all(topics.map((t) => getTopicQuestions(t.subject, t.topic, 28)));

  /* Interleave topics round-robin so no single topic dominates the blend. */
  const ids: string[] = [];
  const seenIds = new Set<string>();
  const maxLen = Math.max(0, ...perTopic.map((list) => list.length));
  for (let round = 0; round < maxLen && ids.length < 36; round++) {
    for (const list of perTopic) {
      const q = list[round];
      if (q && !seenIds.has(q.id)) {
        seenIds.add(q.id);
        ids.push(q.id);
      }
      if (ids.length >= 36) break;
    }
  }

  const full = await getCompleteQuestions(ids);
  /* Goal clubs are shareable and usable signed-out, so blend only the free
     shelf (2021+). Archive rows stay behind the paywall in practice/feed. */
  const free = full.filter((q) => q.is_free !== false);
  const blended = varyQuestions(free, GOAL_WANT_QUESTIONS);

  const title = goalTitleFromTokens(parsed.tokens);
  const goal: GoalClubGroup = {
    slug,
    title,
    prompt: opts?.prompt?.trim().slice(0, 240) || parsed.tokens.join(" "),
    tokens: parsed.tokens,
    topics,
    questionCount: topics.reduce((n, t) => n + t.count, 0),
    blendedCount: blended.length,
  };
  const build: GoalClubBuild = { group: goalCoverGroup(goal, blended.length), goal, questions: blended };
  if (blended.length) {
    goalCache.set(slug, { at: Date.now(), build });
    return build;
  }
  /* Bank blip while rebuilding an already-known club: keep serving the last
     complete blend instead of turning a shared goal link into an empty room. */
  if (cached) {
    const prompt = opts?.prompt?.trim().slice(0, 240) || cached.build.goal.prompt;
    return { ...cached.build, goal: { ...cached.build.goal, prompt } };
  }
  return build;
}

/** Prompt → shareable goal club. Returns null when no bank topic matches. */
export async function createGoalClub(prompt: string): Promise<GoalClubBuild | null> {
  const clean = prompt.replace(/\s+/g, " ").trim().slice(0, 240);
  const slug = goalSlugFor(clean);
  if (!slug) return null;
  const build = await buildGoalClub(slug, { prompt: clean });
  if (!build) return null;
  build.goal.createdAt = new Date().toISOString();
  void persistGoalClub(build.goal);
  return build;
}

/** Complete questions for the goal playlist, e.g. for feed injection. */
export async function goalQuestionsForSlug(slug: string): Promise<GoalClubQuestion[]> {
  const build = await buildGoalClub(slug);
  return build ? build.questions : [];
}
