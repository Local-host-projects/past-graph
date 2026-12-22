/**
 * Validate and apply the topic expansion packs in scripts/topics/*.mjs.
 *
 * Usage:
 *   node scripts/apply-topics.mjs            # dry run: validate only
 *   node scripts/apply-topics.mjs --go       # write topics + questions to Supabase
 *   node scripts/apply-topics.mjs --go --sql supabase/topics-expansion-2026-12-20.sql
 *
 * Idempotent: topics upsert on slug; questions whose exact stem already exists
 * for that subject are skipped. New questions are written as 2025 (free) with
 * qnum continuing after the subject's current 2025 maximum.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const args = process.argv.slice(2);
const GO = args.includes("--go");
const sqlAt = args.indexOf("--sql");
const SQL_OUT = sqlAt >= 0 ? args[sqlAt + 1] : null;

function readEnv() {
  const raw = fs.readFileSync(path.join(root, ".env.local"), "utf8").replace(/^\uFEFF/, "");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) env[m[1]] = m[2].trim().replace(/^"|"$/g, "");
  }
  return env;
}
const env = readEnv();
const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const key = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const labels = ["A", "B", "C", "D"];
const packDir = path.join(root, "scripts", "topics");
const files = fs.readdirSync(packDir).filter((f) => f.endsWith(".mjs") && !f.startsWith("_")).sort();
const packs = [];
const problems = [];
let keyCursor = 0;

for (const file of files) {
  const mod = await import(pathToFileURL(path.join(packDir, file)).href);
  const pack = mod.default;
  if (!pack?.subject) { problems.push(`${file}: missing default subject pack`); continue; }
  const seenTopics = new Set();
  const seenStems = new Set();
  for (const topic of pack.topics ?? []) {
    if (!/^[a-z0-9-]+$/.test(topic.slug)) problems.push(`${file}: bad topic slug ${topic.slug}`);
    if (seenTopics.has(topic.slug)) problems.push(`${file}: duplicate topic ${topic.slug}`);
    seenTopics.add(topic.slug);
    if (!topic.name || !topic.blurb) problems.push(`${file}/${topic.slug}: name or blurb missing`);
    if (!Array.isArray(topic.questions) || topic.questions.length < 4) {
      problems.push(`${file}/${topic.slug}: expected >= 4 questions`);
    }
    for (const q of topic.questions ?? []) {
      if (!q.stem?.trim() || !q.correct?.trim() || !q.why?.trim()) problems.push(`${file}/${topic.slug}: incomplete question`);
      if (!Array.isArray(q.wrong) || q.wrong.length !== 3) problems.push(`${file}/${topic.slug}: needs 3 wrong options`);
      const opts = [q.correct, ...(q.wrong ?? [])].map((x) => String(x).trim().toLowerCase());
      if (new Set(opts).size !== 4) problems.push(`${file}/${topic.slug}: options not distinct in "${q.stem}"`);
      if (seenStems.has(q.stem)) problems.push(`${file}/${topic.slug}: duplicate stem "${q.stem}"`);
      seenStems.add(q.stem);
      const d = q.difficulty ?? 2;
      if (![1, 2, 3].includes(d)) problems.push(`${file}/${topic.slug}: difficulty ${d} out of range`);
    }
  }
  if (new Set(pack.topics.map((t) => t.slug)).size !== pack.topics.length) problems.push(`${file}: duplicate topics`);
  packs.push(pack);
}

if (problems.length) {
  console.error(`VALIDATION FAILED (${problems.length}):`);
  for (const p of problems.slice(0, 40)) console.error(" - " + p);
  process.exit(1);
}

const packTopics = packs.reduce((n, p) => n + p.topics.length, 0);
const packQuestions = packs.reduce((n, p) => n + p.topics.reduce((m, t) => m + t.questions.length, 0), 0);
console.log(`Packs: ${packs.length} subjects, ${packTopics} new topics, ${packQuestions} new questions.`);

if (!GO) {
  const bySubject = packs.map((p) => `${p.subject}:${p.topics.length}`).join(", ");
  console.log(`Dry run OK (${bySubject}). Re-run with --go to write Supabase.`);
  process.exit(0);
}

async function rest(pathname, init = {}, attempt = 1) {
  const method = (init.method ?? "GET").toUpperCase();
  try {
    const res = await fetch(`${url}/rest/v1/${pathname}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
    if (!res.ok) throw new Error(`${pathname}: ${res.status} ${await res.text()}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } catch (error) {
    /* GETs are safe to retry; writes are not repeated because a lost response
       could hide a committed row. The owner's network is occasionally flaky. */
    if (method === "GET" && attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      return rest(pathname, init, attempt + 1);
    }
    throw error;
  }
}

const existingTopics = await rest("topics?select=slug,subject_slug");
const topicOwner = new Map(existingTopics.map((t) => [t.slug, t.subject_slug]));
for (const pack of packs) {
  for (const topic of pack.topics) {
    if (topicOwner.has(topic.slug) && topicOwner.get(topic.slug) !== pack.subject) {
      throw new Error(`topic ${topic.slug} already belongs to ${topicOwner.get(topic.slug)}`);
    }
  }
}

const sqlRows = [];
const summary = [];

for (const pack of packs) {
  const { subject } = pack;
  const existingQs = await rest(`questions?select=stem,year,qnum&subject_slug=eq.${subject}&limit=5000`);
  const stems = new Set(existingQs.map((q) => q.stem.trim()));
  let nextQnum = existingQs.filter((q) => q.year === 2025).reduce((m, q) => Math.max(m, q.qnum ?? 0), 0) + 1;

  const newTopics = pack.topics.filter((t) => !topicOwner.has(t.slug));
  if (newTopics.length) {
    await rest("topics?on_conflict=slug", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(newTopics.map((t) => ({ slug: t.slug, subject_slug: subject, name: t.name, blurb: t.blurb }))),
    });
  }

  const rows = [];
  for (const topic of pack.topics) {
    for (const q of topic.questions) {
      const stem = q.stem.trim();
      if (stems.has(stem)) continue;
      stems.add(stem);
      const correctAt = keyCursor++ % 4;
      const options = q.wrong.map((w, i) => ({ text: String(w).trim(), correct: false }));
      options.splice(correctAt, 0, { text: q.correct.trim(), correct: true });
      const labelled = options.map((o, i) => ({ label: labels[i], text: o.text }));
      const answer = labels[correctAt];
      rows.push({
        subject_slug: subject,
        topic_slug: topic.slug,
        year: 2025,
        qnum: nextQnum++,
        stem,
        options: labelled,
        answer,
        explanation: q.why.trim(),
        kind: "single",
        steps: null,
        difficulty: q.difficulty ?? 2,
      });
    }
  }

  for (let i = 0; i < rows.length; i += 150) {
    await rest("questions", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 150)),
    });
  }
  summary.push({ subject, topicsAdded: newTopics.length, questionsAdded: rows.length });
  sqlRows.push(...rows);
}

const totalTopics = packTopics;
const totalQuestions = sqlRows.length;
console.log("Applied:");
for (const s of summary) console.log(`  ${s.subject.padEnd(13)} +${String(s.topicsAdded).padStart(2)} topics  +${String(s.questionsAdded).padStart(3)} questions`);
console.log(`New rows written: ${totalTopics} topics, ${totalQuestions} questions.`);

if (SQL_OUT) {
  /* PostgREST's in.(...) syntax takes bare values, not SQL string literals;
     quoting them makes the filter look for slugs that literally start with '. */
  const sqlList = (arr) => arr.map((s) => String(s)).join(",");
  const slugs = packs.flatMap((p) => p.topics.map((t) => t.slug));
  const topicsDb = [];
  const questionsDb = [];
  for (let i = 0; i < slugs.length; i += 60) {
    const chunk = slugs.slice(i, i + 60);
    topicsDb.push(...(await rest(`topics?select=slug,subject_slug,name,blurb&slug=in.(${sqlList(chunk)})&order=subject_slug,slug`)));
    questionsDb.push(
      ...(await rest(`questions?select=subject_slug,topic_slug,year,qnum,stem,options,answer,explanation,kind,difficulty&topic_slug=in.(${sqlList(chunk)})&order=subject_slug,topic_slug,qnum`)),
    );
  }
  /* Read back only the expansion questions themselves. Other scripts (e.g.
     apply-multistep) may add multi-step rows to the same topic slugs; those
     live in their own snapshot with `steps` included and must not be emitted
     here without it. */
  const packStems = new Set(packs.flatMap((p) => p.topics.flatMap((t) => t.questions.map((q) => q.stem.trim()))));
  const expansionQs = questionsDb.filter((q) => packStems.has(String(q.stem).trim()));
  const esc = (s) => String(s).replace(/'/g, "''");
  const lines = [
    "-- Snapshot of the 2026-12-20 topic expansion, read back from Supabase after apply.",
    `-- ${topicsDb.length} topics, ${expansionQs.length} questions across ${packs.length} subjects.`,
    "-- Generated by scripts/apply-topics.mjs --go --sql; do not edit by hand.",
    "",
    "insert into public.topics (slug, subject_slug, name, blurb) values",
    topicsDb.map((t) => `('${esc(t.slug)}','${esc(t.subject_slug)}',${sqlString(esc(t.name))},${sqlString(esc(t.blurb))})`).join(",\n"),
    "on conflict (slug) do update set name = excluded.name, blurb = excluded.blurb;",
    "",
    "insert into public.questions (subject_slug, topic_slug, year, qnum, stem, options, answer, explanation, kind, difficulty) values",
    expansionQs
      .map(
        (r) =>
          `('${esc(r.subject_slug)}','${esc(r.topic_slug)}',${r.year},${r.qnum},${sqlString(r.stem)},${sqlString(JSON.stringify(r.options))},'${esc(r.answer)}',${sqlString(r.explanation)},'${esc(r.kind)}',${r.difficulty})`,
      )
      .join(",\n"),
    "on conflict (subject_slug, year, qnum) do nothing;",
    "",
  ];
  fs.writeFileSync(path.join(root, SQL_OUT), lines.join("\n"));
  console.log(`SQL snapshot written to ${SQL_OUT} (${topicsDb.length} topics, ${expansionQs.length} questions)`);
}

function sqlString(s) {
  return `$q$${String(s).replace(/\$q\$/g, "$ q $")}$q$`;
}
