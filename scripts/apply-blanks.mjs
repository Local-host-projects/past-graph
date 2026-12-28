/**
 * Apply the 14 authored annotation blanks (kind: "blanks") — the token-tray
 * question kind whose source lives in scripts/content-data/blanks.mjs.
 *
 * Usage:
 *   node scripts/apply-blanks.mjs              # dry run: validate only
 *   node scripts/apply-blanks.mjs --go         # write to Supabase
 *   node scripts/apply-blanks.mjs --go --sql supabase/blanks-expansion-2026-12-26.sql
 *
 * Idempotent: questions whose exact stem already exists for that subject are
 * skipped. New rows are written as 2025 (free, generated column) with qnum
 * continuing after the subject's current 2025 maximum.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const args = process.argv.slice(2);
const GO = args.includes("--go");
const sqlAt = args.indexOf("--sql");
const SQL_OUT = sqlAt >= 0 ? args[sqlAt + 1] : null;

const raw = fs.readFileSync(path.join(root, ".env.local"), "utf8").replace(/^\uFEFF/, "");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
  if (m) env[m[1]] = m[2].trim().replace(/^"|"$/g, "");
}
const url = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const key = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const labels = ["A", "B", "C", "D"];

const mod = await import(pathToFileURL(path.join(root, "scripts", "content-data", "blanks.mjs")).href);
const blanksQs = mod.blanksQs ?? [];

/* ------------------------------------------------------------ validate */
const problems = [];
const seenStems = new Set();
const plan = blanksQs.map((q, idx) => {
  const tag = `blank #${idx + 1} (${q.subject}/${q.topic})`;
  if (!q.subject || !q.topic) problems.push(`${tag}: missing subject/topic`);
  if (!q.stem?.trim()) problems.push(`${tag}: empty stem`);
  if (!q.expl?.trim()) problems.push(`${tag}: empty explanation`);
  const slots = (String(q.stem).match(/___\d+___/g) ?? []).length;
  if (slots < 2) problems.push(`${tag}: expected >= 2 slots, got ${slots}`);
  const opts = Array.isArray(q.opts) ? q.opts : [];
  if (opts.length < 2) problems.push(`${tag}: needs >= 2 option tokens`);
  if (opts.some((t) => !String(t).trim())) problems.push(`${tag}: blank option token`);
  if (new Set(opts.map((t) => String(t).trim().toLowerCase())).size !== opts.length) {
    problems.push(`${tag}: duplicate option tokens`);
  }
  const ans = String(q.ans ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (!ans.length) problems.push(`${tag}: empty answer`);
  for (const a of ans) {
    if (!labels.includes(a) || opts[a.charCodeAt(0) - 65] === undefined) problems.push(`${tag}: answer label ${a} not in option bank`);
  }
  const d = q.difficulty ?? q.d ?? 2;
  if (![1, 2, 3].includes(d)) problems.push(`${tag}: difficulty ${d} out of range`);
  const stem = String(q.stem).trim();
  if (seenStems.has(stem)) problems.push(`${tag}: duplicate stem in pack`);
  seenStems.add(stem);
  return {
    subject: q.subject,
    topic: q.topic,
    stem,
    options: opts.map((text, i) => ({ label: labels[i], text: String(text).trim() })),
    answer: ans.join(","),
    explanation: String(q.expl).trim(),
    kind: "blanks",
    difficulty: d,
    slots,
  };
});

if (problems.length) {
  console.error("Blanks pack problems:");
  for (const p of problems) console.error("  -", p);
  process.exit(1);
}
console.log(`Blanks pack: ${plan.length} questions, all structurally valid.`);
if (!GO) {
  console.log("Dry run OK. Re-run with --go to write Supabase.");
  process.exit(0);
}

/* ------------------------------------------------------------ write */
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
for (const q of plan) {
  if (!topicOwner.has(q.topic)) throw new Error(`missing topic ${q.topic}`);
  if (topicOwner.get(q.topic) !== q.subject) {
    throw new Error(`topic ${q.topic} belongs to ${topicOwner.get(q.topic)}, not ${q.subject}`);
  }
}

const summary = [];
const written = [];
const subjects = [...new Set(plan.map((q) => q.subject))];
for (const subject of subjects) {
  const existing = await allPages(`questions?select=stem&subject_slug=eq.${subject}`);
  const stems = new Set(existing.map((q) => q.stem.trim()));
  const y2025 = await allPages(`questions?select=qnum&subject_slug=eq.${subject}&year=eq.2025`);
  let nextQnum = y2025.reduce((m, q) => Math.max(m, q.qnum ?? 0), 0) + 1;

  const rows = [];
  for (const q of plan.filter((x) => x.subject === subject)) {
    if (stems.has(q.stem)) continue;
    stems.add(q.stem);
    rows.push({
      subject_slug: subject,
      topic_slug: q.topic,
      year: 2025,
      qnum: nextQnum++,
      stem: q.stem,
      options: q.options,
      answer: q.answer,
      explanation: q.explanation,
      kind: "blanks",
      steps: null,
      difficulty: q.difficulty,
    });
  }
  for (let i = 0; i < rows.length; i += 40) {
    await rest("questions", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(rows.slice(i, i + 40)) });
  }
  summary.push({ subject, added: rows.length, skipped: plan.filter((x) => x.subject === subject).length - rows.length });
  written.push(...rows);
}

console.log("Applied:");
for (const s of summary) {
  console.log(`  ${s.subject.padEnd(12)} +${String(s.added).padStart(2)} added  ${String(s.skipped).padStart(2)} skipped (already present)`);
}
console.log(`New rows written: ${summary.reduce((n, s) => n + s.added, 0)}.`);

/* Read every blank stem back from the live table and verify its shape. */
const liveRows = [];
for (const subject of subjects) {
  const live = await allPages(
    `questions?select=id,subject_slug,topic_slug,year,qnum,stem,options,answer,explanation,kind,steps,difficulty&subject_slug=eq.${subject}&kind=eq.blanks`,
  );
  const wanted = new Set(plan.filter((q) => q.subject === subject).map((q) => q.stem));
  const matched = live.filter((row) => wanted.has(row.stem.trim()));
  for (const q of plan.filter((x) => x.subject === subject)) {
    const row = matched.find((r) => r.stem.trim() === q.stem);
    if (!row) throw new Error(`${subject}: missing live blank row for "${q.stem.slice(0, 60)}"`);
    if (row.kind !== "blanks") throw new Error(`${subject}: ${row.qnum} is not blanks`);
    if (!Array.isArray(row.options) || row.options.length !== q.options.length) throw new Error(`${subject}: ${row.qnum} options mismatch`);
    if (row.answer !== q.answer) throw new Error(`${subject}: ${row.qnum} answer mismatch`);
    if (!row.explanation?.trim()) throw new Error(`${subject}: ${row.qnum} empty explanation`);
  }
  liveRows.push(...matched);
  console.log(`  verified ${subject}: ${matched.length}/${plan.filter((x) => x.subject === subject).length}`);
}

if (SQL_OUT) {
  const esc = (s) => String(s).replace(/'/g, "''");
  const sqlString = (s) => `$q$${String(s).replace(/\$q\$/g, "$ q $")}$q$`;
  const lines = [
    "-- Snapshot of the annotation blanks (kind: blanks) applied on 2026-12-26,",
    "-- read back from Supabase after apply.",
    `-- ${liveRows.length} token-tray fill-in questions across ${subjects.length} subjects.`,
    "-- Generated by scripts/apply-blanks.mjs --go --sql; do not edit by hand.",
    "-- Safe to re-run: rows conflict on (subject_slug, year, qnum) and are skipped.",
    "",
    "insert into public.questions (subject_slug, topic_slug, year, qnum, stem, options, answer, explanation, kind, steps, difficulty) values",
    liveRows
      .sort((a, b) => a.subject_slug.localeCompare(b.subject_slug) || a.qnum - b.qnum)
      .map(
        (r) =>
          `('${esc(r.subject_slug)}','${esc(r.topic_slug)}',${r.year},${r.qnum},${sqlString(r.stem)},${sqlString(JSON.stringify(r.options))}::jsonb,'${esc(r.answer)}',${sqlString(r.explanation)},'blanks',null,${r.difficulty})`,
      )
      .join(",\n"),
    "on conflict (subject_slug, year, qnum) do nothing;",
    "",
  ];
  fs.writeFileSync(path.join(root, SQL_OUT), lines.join("\n"));
  console.log(`SQL snapshot written to ${SQL_OUT} (${liveRows.length} questions)`);
}
console.log(`Live blank total: ${liveRows.length}.`);
