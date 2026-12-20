/**
 * Server-side reads for topic clubs. The question bank lives in Supabase, so
 * the catalogue and question feeds are built here through the service role and
 * cached briefly — never queried with the publishable key in the browser.
 */
import { createAdminClient } from "@/utils/supabase/admin";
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

type TopicRow = { slug: string; name: string | null; subject_slug: string };
type QuestionLite = { subject_slug: string; topic_slug: string };

const CACHE_MS = 60_000;
let groupsCache: { at: number; groups: ClubGroup[]; source: "db" | "fallback" } | null = null;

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

export async function listClubGroups(): Promise<{ groups: ClubGroup[]; source: "db" | "fallback" }> {
  if (groupsCache && Date.now() - groupsCache.at < CACHE_MS) {
    return { groups: groupsCache.groups, source: groupsCache.source };
  }
  try {
    const sb = createAdminClient();
    const [topicsRes, subjectsRes] = await Promise.all([
      sb.from("topics").select("slug,name,subject_slug").limit(1000),
      sb.from("subjects").select("slug,name").limit(100),
    ]);
    if (topicsRes.error) throw new Error(topicsRes.error.message);
    const topics = (topicsRes.data as TopicRow[]) ?? [];
    const subjectNames: Record<string, string> = { ...SUBJECT_NAMES };
    for (const s of (subjectsRes.data as Array<{ slug: string; name: string }>) ?? []) {
      if (s.slug && s.name) subjectNames[s.slug] = s.name;
    }

    const counts: Record<string, number> = {};
    for (let from = 0; from < 20_000; from += 1000) {
      const page = await sb
        .from("questions")
        .select("subject_slug,topic_slug")
        .order("id", { ascending: true })
        .range(from, from + 999);
      if (page.error) throw new Error(page.error.message);
      const rows = (page.data as QuestionLite[]) ?? [];
      for (const r of rows) {
        const key = `${r.subject_slug}|${r.topic_slug}`;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      if (rows.length < 1000) break;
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
    groupsCache = { at: Date.now(), groups, source: "db" };
    return { groups, source: "db" };
  } catch {
    const groups = fallbackGroups();
    groupsCache = { at: Date.now(), groups, source: "fallback" };
    return { groups, source: "fallback" };
  }
}

export async function findClubGroup(slug: string): Promise<ClubGroup | null> {
  const parsed = parseGroupSlug(slug);
  if (!parsed) return null;
  const { groups, source } = await listClubGroups();
  const exact = groups.find((g) => g.slug === groupSlug(parsed.subject, parsed.topic));
  if (exact) return exact;
  if (source === "db") {
    // A valid subject/topic pair that has no questions yet still opens; the
    // topic table is authoritative for names.
    try {
      const sb = createAdminClient();
      const { data } = await sb
        .from("topics")
        .select("slug,name,subject_slug")
        .eq("subject_slug", parsed.subject)
        .eq("slug", parsed.topic)
        .maybeSingle();
      const row = data as TopicRow | null;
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
    const sb = createAdminClient();
    const { data, error } = await sb
      .from("questions")
      .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty")
      .eq("subject_slug", subject)
      .eq("topic_slug", topic)
      .order("year", { ascending: false })
      .order("qnum", { ascending: true })
      .limit(limit);
    if (error) return [];
    return ((data as Array<Record<string, unknown>>) ?? []).map((r) => ({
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
    const sb = createAdminClient();
    const { data, error } = await sb
      .from("questions")
      .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty")
      .in("id", unique);
    if (error) return [];
    return ((data as Array<Record<string, unknown>>) ?? []).map((r) => ({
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
    const sb = createAdminClient();
    const { data, error } = await sb
      .from("questions")
      .select("id,subject_slug,topic_slug,year,qnum,stem,options,kind,difficulty,answer,explanation")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    const r = data as Record<string, unknown>;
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
    const sb = createAdminClient();
    const { data, error } = await sb.from("questions").select("id,answer,explanation").in("id", unique);
    if (error) return {};
    const out: Record<string, { answer: string; explanation: string }> = {};
    for (const r of (data as Array<Record<string, unknown>>) ?? []) {
      out[String(r.id)] = { answer: String(r.answer ?? ""), explanation: String(r.explanation ?? "") };
    }
    return out;
  } catch {
    return {};
  }
}
