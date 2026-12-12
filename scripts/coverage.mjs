/**
 * scripts/coverage.mjs — read-only content coverage.
 *
 * Reads the live question/topic/article/video/sim tables through the Supabase
 * REST API and writes one CSV with subject, topic and year rows. It never
 * writes to the database and never invents a count: if a table cannot be read,
 * the script exits non-zero and leaves the last CSV alone.
 *
 * Usage:
 *   node scripts/coverage.mjs                 # write docs/coverage-2026-12-11.csv
 *   node scripts/coverage.mjs --out=x.csv     # custom path
 *   node scripts/coverage.mjs --no-write      # print the summary only
 */
import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (!fs.existsSync(envPath)) {
  console.error("coverage: .env.local not found; run from the repo root.");
  process.exit(1);
}
const env = fs.readFileSync(envPath, "utf8");
const envGet = (name) => {
  const line = env.split(/\r?\n/).find((l) => l.replace(/^\uFEFF/, "").startsWith(name + "="));
  return line ? line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") : "";
};

const SUPABASE_URL = envGet("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
const SERVICE = envGet("SUPABASE_SERVICE_ROLE_KEY");
if (!SUPABASE_URL || !SERVICE) {
  console.error("coverage: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing from .env.local.");
  process.exit(1);
}
const REST = `${SUPABASE_URL}/rest/v1`;
const HEADERS = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` };

const outArg = process.argv.find((a) => a.startsWith("--out="));
const OUT = outArg ? outArg.slice("--out=".length) : "docs/coverage-2026-12-11.csv";
const NO_WRITE = process.argv.includes("--no-write");

async function restAll(table, query) {
  const pageSize = 1000;
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const url = `${REST}/${table}?${query}&limit=${pageSize}&offset=${offset}`;
    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`${table}: HTTP ${res.status} ${body.slice(0, 200)}`);
    }
    const page = await res.json();
    if (!Array.isArray(page)) throw new Error(`${table}: expected an array`);
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

const zero = () => ({ questions: 0, free: 0, multi: 0, steps: 0, articles: 0, videos: 0, sims: 0 });
const bump = (bucket, patch) => Object.assign(bucket, patch);

function csv(value) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function main() {
  const [subjects, topics, questions, articles, videos, sims] = await Promise.all([
    restAll("subjects", "select=slug,name&order=slug"),
    restAll("topics", "select=slug,subject_slug,name&order=subject_slug,slug"),
    restAll("questions", "select=subject_slug,topic_slug,year,kind,is_free,steps&order=subject_slug,year,qnum"),
    restAll("articles", "select=slug,subject_slug,topic_slug&order=subject_slug,slug"),
    restAll("videos", "select=id,subject_slug,topic_slug&order=subject_slug,title"),
    restAll("sims", "select=slug,topic_slug&order=topic_slug,slug"),
  ]);

  const topicSubject = new Map(topics.map((t) => [t.slug, t.subject_slug]));
  const subjectName = new Map(subjects.map((s) => [s.slug, s.name]));
  const bySubject = new Map(subjects.map((s) => [s.slug, zero()]));
  const byTopic = new Map(topics.map((t) => [t.slug, zero()]));
  const byYear = new Map(); // `${subject}|${year}` -> zero()

  const topicCounts = new Map(subjects.map((s) => [s.slug, 0]));
  for (const topic of topics) topicCounts.set(topic.subject_slug, (topicCounts.get(topic.subject_slug) ?? 0) + 1);

  const subjectBucket = (slug) => {
    if (!bySubject.has(slug)) bySubject.set(slug, zero());
    return bySubject.get(slug);
  };
  const topicBucket = (slug) => {
    if (!byTopic.has(slug)) byTopic.set(slug, zero());
    return byTopic.get(slug);
  };

  for (const q of questions) {
    const steps = Array.isArray(q.steps) ? q.steps.length : 0;
    const multi = q.kind === "multi" && steps > 1 ? 1 : 0;
    const free = q.is_free ? 1 : 0;
    const sb = subjectBucket(q.subject_slug);
    bump(sb, { questions: sb.questions + 1, free: sb.free + free, multi: sb.multi + multi, steps: sb.steps + steps });
    if (q.topic_slug) {
      const tb = topicBucket(q.topic_slug);
      bump(tb, { questions: tb.questions + 1, free: tb.free + free, multi: tb.multi + multi, steps: tb.steps + steps });
    }
    const yearKey = `${q.subject_slug}|${q.year}`;
    if (!byYear.has(yearKey)) byYear.set(yearKey, zero());
    const yb = byYear.get(yearKey);
    bump(yb, { questions: yb.questions + 1, free: yb.free + free, multi: yb.multi + multi, steps: yb.steps + steps });
  }

  for (const a of articles) {
    const sb = subjectBucket(a.subject_slug);
    bump(sb, { articles: sb.articles + 1 });
    if (a.topic_slug) {
      const tb = topicBucket(a.topic_slug);
      bump(tb, { articles: tb.articles + 1 });
    }
  }
  for (const v of videos) {
    const sb = subjectBucket(v.subject_slug);
    bump(sb, { videos: sb.videos + 1 });
    if (v.topic_slug) {
      const tb = topicBucket(v.topic_slug);
      bump(tb, { videos: tb.videos + 1 });
    }
  }
  for (const s of sims) {
    const subject = topicSubject.get(s.topic_slug);
    if (!subject) continue;
    const sb = subjectBucket(subject);
    bump(sb, { sims: sb.sims + 1 });
    const tb = topicBucket(s.topic_slug);
    bump(tb, { sims: tb.sims + 1 });
  }

  /* Swallow tiny differences if a topic points at a subject with no catalogue row. */
  const knownSubjects = subjects.map((s) => s.slug);
  const generatedAt = new Date().toISOString();
  const header = [
    "generated_at", "row_type", "subject_slug", "subject_name", "topic_slug", "topic_name", "year",
    "topics", "questions", "free_questions", "multistep_questions", "steps", "articles", "videos", "sims",
  ];
  const lines = [header.join(",")];

  const push = (row) => lines.push(header.map((h) => csv(row[h])).join(","));

  for (const subject of subjects) {
    const b = bySubject.get(subject.slug) ?? zero();
    push({
      generated_at: generatedAt,
      row_type: "subject",
      subject_slug: subject.slug,
      subject_name: subjectName.get(subject.slug) ?? subject.name,
      topics: topicCounts.get(subject.slug) ?? 0,
      questions: b.questions,
      free_questions: b.free,
      multistep_questions: b.multi,
      steps: b.steps,
      articles: b.articles,
      videos: b.videos,
      sims: b.sims,
    });
  }

  for (const topic of topics) {
    const b = byTopic.get(topic.slug) ?? zero();
    push({
      generated_at: generatedAt,
      row_type: "topic",
      subject_slug: topic.subject_slug,
      subject_name: subjectName.get(topic.subject_slug) ?? topic.subject_slug,
      topic_slug: topic.slug,
      topic_name: topic.name,
      questions: b.questions,
      free_questions: b.free,
      multistep_questions: b.multi,
      steps: b.steps,
      articles: b.articles,
      videos: b.videos,
      sims: b.sims,
    });
  }

  for (const subject of knownSubjects) {
    for (let year = 2000; year <= 2025; year++) {
      const b = byYear.get(`${subject}|${year}`) ?? zero();
      push({
        generated_at: generatedAt,
        row_type: "year",
        subject_slug: subject,
        subject_name: subjectName.get(subject) ?? subject,
        year,
        questions: b.questions,
        free_questions: b.free,
        multistep_questions: b.multi,
        steps: b.steps,
      });
    }
  }

  const total = subjects.reduce((acc, s) => {
    const b = bySubject.get(s.slug) ?? zero();
    acc.questions += b.questions;
    acc.free += b.free;
    acc.multi += b.multi;
    acc.steps += b.steps;
    acc.articles += b.articles;
    acc.videos += b.videos;
    acc.sims += b.sims;
    acc.topics += topicCounts.get(s.slug) ?? 0;
    return acc;
  }, { topics: 0, questions: 0, free: 0, multi: 0, steps: 0, articles: 0, videos: 0, sims: 0 });

  const pad = (value, width) => String(value).padEnd(width);
  const num = (value, width) => String(value).padStart(width);
  console.log(`${pad("Subject", 22)}${num("Topics", 7)}${num("Qs", 7)}${num("Free", 7)}${num("Multi", 7)}${num("Articles", 10)}${num("Videos", 8)}${num("Sims", 6)}`);
  for (const subject of subjects) {
    const b = bySubject.get(subject.slug) ?? zero();
    console.log(
      `${pad(subject.name.slice(0, 21), 22)}${num(topicCounts.get(subject.slug) ?? 0, 7)}${num(b.questions, 7)}${num(b.free, 7)}${num(b.multi, 7)}${num(b.articles, 10)}${num(b.videos, 8)}${num(b.sims, 6)}`
    );
  }
  console.log(
    `${pad("TOTAL", 22)}${num(total.topics, 7)}${num(total.questions, 7)}${num(total.free, 7)}${num(total.multi, 7)}${num(total.articles, 10)}${num(total.videos, 8)}${num(total.sims, 6)}`
  );
  const empty = subjects.filter((s) => (bySubject.get(s.slug) ?? zero()).questions === 0).map((s) => s.slug);
  if (empty.length) console.log(`\nZero-question subjects: ${empty.join(", ")}`);

  /* A topic can have questions but nothing to watch or read, or nothing at
     all. Report both so an empty connected shelf is a known fact, not a
     surprise. The schema links articles/videos/sims by topic slug; there is no
     separate content_connections edge table to count. */
  const bare = topics.filter((t) => {
    const b = byTopic.get(t.slug) ?? zero();
    return b.questions === 0 && b.articles === 0 && b.videos === 0 && b.sims === 0;
  });
  if (bare.length) {
    console.log(`\nTopics with no question, article, video or sim (${bare.length}):`);
    console.log(`  ${bare.map((t) => t.slug).join(", ")}`);
  }

  if (NO_WRITE) {
    console.log("\n--no-write: CSV not written.");
    return;
  }
  const outPath = path.resolve(process.cwd(), OUT);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join("\n") + "\n", "utf8");
  console.log(`\nWrote ${lines.length - 1} rows to ${path.relative(process.cwd(), outPath)}`);
}

main().catch((error) => {
  console.error(`coverage: ${error.message}`);
  process.exit(1);
});
