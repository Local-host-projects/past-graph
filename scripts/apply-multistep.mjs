/**
 * Validate and apply the multi-step question packs in scripts/multistep/*.mjs.
 *
 * Usage:
 *   node scripts/apply-multistep.mjs            # dry run: validate only
 *   node scripts/apply-multistep.mjs --go       # write to Supabase
 *   node scripts/apply-multistep.mjs --go --sql supabase/multistep-expansion-2026-12-21.sql
 *
 * Every pack question is a constructive `kind: "multi"` row for 2025 with
 * 3–4 steps. Each step carries the earned transition plus two authored wrong
 * transitions (title, content, why). New rows continue after the subject's
 * current 2025 maximum qnum; questions whose exact stem already exists are
 * skipped, so re-running is safe.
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
const packDir = path.join(root, "scripts", "multistep");
const files = fs.readdirSync(packDir).filter((f) => f.endsWith(".mjs") && !f.startsWith("_")).sort();
const packs = [];
const problems = [];
const seenStems = new Set();
let keyCursor = 0;

function leakFuture(wrongTitle, stepTitle, laterTitles) {
  const title = wrongTitle.toLowerCase();
  if (stepTitle.toLowerCase() === title) return false;
  return laterTitles.some((later) => {
    const t = later.toLowerCase().trim();
    return t.length >= 12 && title.includes(t);
  });
}

for (const file of files) {
  const mod = await import(pathToFileURL(path.join(packDir, file)).href);
  const pack = mod.default;
  if (!pack?.subject) {
    problems.push(`${file}: missing default subject pack`);
    continue;
  }
  if (!Array.isArray(pack.questions) || pack.questions.length === 0) {
    problems.push(`${file}: no questions`);
    continue;
  }
  for (const q of pack.questions) {
    const tag = `${file}/${q.topic ?? "?"}`;
    if (!q.topic?.trim()) problems.push(`${tag}: missing topic`);
    if (!q.stem?.trim()) problems.push(`${tag}: missing stem`);
    if (!q.why?.trim()) problems.push(`${tag}: missing explanation`);
    if (seenStems.has(q.stem)) problems.push(`${tag}: duplicate stem "${q.stem}"`);
    seenStems.add(q.stem);
    if (![1, 2, 3].includes(q.difficulty ?? 2)) problems.push(`${tag}: difficulty out of range`);

    const steps = q.steps ?? [];
    if (steps.length < 3 || steps.length > 4) problems.push(`${tag}: expected 3–4 steps, got ${steps.length}`);
    const titles = steps.map((s) => s.title ?? "");
    if (new Set(titles).size !== titles.length) problems.push(`${tag}: duplicate step titles`);

    steps.forEach((step, i) => {
      const where = `${tag} step ${i + 1}`;
      if (!step.title?.trim()) problems.push(`${where}: missing title`);
      if (!["text", "math", "scene"].includes(step.kind)) problems.push(`${where}: bad kind ${step.kind}`);
      if (!step.content?.trim()) problems.push(`${where}: missing content`);
      if (!step.note?.trim()) problems.push(`${where}: missing note`);
      const wrong = step.wrong ?? [];
      if (wrong.length < 2) problems.push(`${where}: needs at least 2 wrong moves`);
      const wrongTitles = wrong.map((w) => w.title ?? "");
      if (new Set(wrongTitles).size !== wrongTitles.length) problems.push(`${where}: duplicate wrong titles`);
      const wrongContents = wrong.map((w) => (w.content ?? "").trim().toLowerCase());
      if (new Set(wrongContents).size !== wrongContents.length) problems.push(`${where}: duplicate wrong contents`);
      const laterTitles = titles.slice(i + 1);
      wrong.forEach((move, j) => {
        if (!move.title?.trim() || !move.content?.trim() || !move.why?.trim()) {
          problems.push(`${where} wrong ${j + 1}: incomplete move`);
          return;
        }
        if (move.title.trim() === step.title.trim()) problems.push(`${where} wrong ${j + 1}: same title as earned move`);
        if (move.content.trim() === step.content.trim()) problems.push(`${where} wrong ${j + 1}: same content as earned move`);
        if (leakFuture(move.title, step.title, laterTitles)) {
          problems.push(`${where} wrong ${j + 1}: title leaks a later step — "${move.title}"`);
        }
      });
    });

    const opts = [q.options?.correct, ...(q.options?.wrong ?? [])].map((x) => String(x ?? "").trim());
    if (opts.length !== 4 || opts.some((o) => !o)) problems.push(`${tag}: needs one correct and three wrong options`);
    if (new Set(opts.map((o) => o.toLowerCase())).size !== 4) problems.push(`${tag}: options not distinct`);
  }
  packs.push(pack);
}

if (problems.length) {
  console.error(`VALIDATION FAILED (${problems.length}):`);
  for (const p of problems.slice(0, 60)) console.error(" - " + p);
  process.exit(1);
}

const total = packs.reduce((n, p) => n + p.questions.length, 0);
console.log(`Packs: ${packs.length} subjects, ${total} multi-step questions.`);
console.log(`By subject: ${packs.map((p) => `${p.subject}:${p.questions.length}`).join(", ")}`);

if (!GO) {
  console.log("Dry run OK. Re-run with --go to write Supabase.");
  process.exit(0);
}

async function rest(pathname, init = {}) {
  const res = await fetch(`${url}/rest/v1/${pathname}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  if (!res.ok) throw new Error(`${pathname}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function allPages(pathname) {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await rest(`${pathname}${pathname.includes("?") ? "&" : "?"}limit=1000&offset=${offset}`);
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}

const topics = await rest("topics?select=slug,subject_slug&limit=5000");
const topicOwner = new Map(topics.map((t) => [t.slug, t.subject_slug]));
for (const pack of packs) {
  for (const q of pack.questions) {
    if (!topicOwner.has(q.topic)) throw new Error(`missing topic ${q.topic}`);
    if (topicOwner.get(q.topic) !== pack.subject) {
      throw new Error(`topic ${q.topic} belongs to ${topicOwner.get(q.topic)}, not ${pack.subject}`);
    }
  }
}

const summary = [];
const sqlRows = [];

for (const pack of packs) {
  const { subject } = pack;
  const existing = await allPages(`questions?select=stem&subject_slug=eq.${subject}`);
  const stems = new Set(existing.map((q) => q.stem.trim()));
  const y2025 = await allPages(`questions?select=qnum&subject_slug=eq.${subject}&year=eq.2025`);
  let nextQnum = y2025.reduce((m, q) => Math.max(m, q.qnum ?? 0), 0) + 1;

  const rows = [];
  for (const q of pack.questions) {
    const stem = q.stem.trim();
    if (stems.has(stem)) continue;
    stems.add(stem);
    const correctAt = keyCursor++ % 4;
    const options = q.options.wrong.map((text) => ({ text: String(text).trim(), correct: false }));
    options.splice(correctAt, 0, { text: String(q.options.correct).trim(), correct: true });
    const labelled = options.map((o, i) => ({ label: labels[i], text: o.text }));
    const answer = labels[correctAt];
    rows.push({
      subject_slug: subject,
      topic_slug: q.topic,
      year: 2025,
      qnum: nextQnum++,
      stem,
      options: labelled,
      answer,
      explanation: q.why.trim(),
      kind: "multi",
      steps: q.steps,
      difficulty: q.difficulty ?? 3,
    });
  }

  for (let i = 0; i < rows.length; i += 40) {
    await rest("questions", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 40)),
    });
  }
  summary.push({ subject, added: rows.length, skipped: pack.questions.length - rows.length });
  sqlRows.push(...rows);
}

console.log("Applied:");
for (const s of summary) {
  console.log(`  ${s.subject.padEnd(12)} +${String(s.added).padStart(2)} added  ${String(s.skipped).padStart(2)} skipped (already present)`);
}
console.log(`New rows written: ${summary.reduce((n, s) => n + s.added, 0)}.`);

// Read every pack question back and verify the live shape, not just the write.
const liveRows = [];
for (const pack of packs) {
  const live = await allPages(
    `questions?select=id,subject_slug,topic_slug,year,qnum,stem,options,answer,explanation,kind,steps,difficulty&subject_slug=eq.${pack.subject}&year=eq.2025&kind=eq.multi`,
  );
  const wanted = new Set(pack.questions.map((q) => q.stem.trim()));
  const matched = live.filter((row) => wanted.has(row.stem.trim()));
  for (const q of pack.questions) {
    const row = matched.find((r) => r.stem.trim() === q.stem.trim());
    if (!row) throw new Error(`${pack.subject}: missing live row for "${q.stem.slice(0, 60)}…"`);
    if (row.kind !== "multi") throw new Error(`${pack.subject}: ${row.qnum} is not multi`);
    if (!Array.isArray(row.steps) || row.steps.length !== q.steps.length) throw new Error(`${pack.subject}: ${row.qnum} steps mismatch`);
    if (!Array.isArray(row.options) || row.options.length !== 4) throw new Error(`${pack.subject}: ${row.qnum} options mismatch`);
    if (!row.options.some((o) => o.label === row.answer)) throw new Error(`${pack.subject}: ${row.qnum} answer not in options`);
    if (!row.explanation?.trim()) throw new Error(`${pack.subject}: ${row.qnum} empty explanation`);
    for (const [i, step] of row.steps.entries()) {
      if (!step.title || !step.content || !Array.isArray(step.wrong) || step.wrong.length < 2) {
        throw new Error(`${pack.subject}: ${row.qnum} step ${i + 1} incomplete`);
      }
    }
  }
  liveRows.push(...matched);
  console.log(`  verified ${pack.subject}: ${matched.length}/${pack.questions.length}`);
}

if (SQL_OUT) {
  const esc = (s) => String(s).replace(/'/g, "''");
  const lines = [
    "-- Snapshot of the 2026-12-21 multi-step expansion, read back from Supabase after apply.",
    `-- ${liveRows.length} constructive questions across ${packs.length} subjects.`,
    "-- Generated by scripts/apply-multistep.mjs --go --sql; do not edit by hand.",
    "-- Safe to re-run: rows conflict on (subject_slug, year, qnum) and are skipped.",
    "",
    "insert into public.questions (subject_slug, topic_slug, year, qnum, stem, options, answer, explanation, kind, steps, difficulty) values",
    liveRows
      .sort((a, b) => a.subject_slug.localeCompare(b.subject_slug) || a.qnum - b.qnum)
      .map(
        (r) =>
          `('${esc(r.subject_slug)}','${esc(r.topic_slug)}',${r.year},${r.qnum},${sqlString(r.stem)},${sqlString(JSON.stringify(r.options))}::jsonb,'${esc(r.answer)}',${sqlString(r.explanation)},'multi',${sqlString(JSON.stringify(r.steps))}::jsonb,${r.difficulty})`,
      )
      .join(",\n"),
    "on conflict (subject_slug, year, qnum) do nothing;",
    "",
  ];
  fs.writeFileSync(path.join(root, SQL_OUT), lines.join("\n"));
  console.log(`SQL snapshot written to ${SQL_OUT} (${liveRows.length} questions)`);
}

function sqlString(s) {
  return `$q$${String(s).replace(/\$q\$/g, "$ q $")}$q$`;
}
