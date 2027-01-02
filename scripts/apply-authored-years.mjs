/**
 * Apply the original Past Graph authored practice items (scripts/authored-years)
 * to Supabase.
 *
 * Usage:
 *   node scripts/apply-authored-years.mjs                         # dry run
 *   node scripts/apply-authored-years.mjs --go                    # write to Supabase
 *   node scripts/apply-authored-years.mjs --subject accounting    # one subject
 *   node scripts/apply-authored-years.mjs --go --skip-year=2026   # defer 2026 rows
 *
 * The import is idempotent: rows whose normalised stem already exists for the
 * subject (in any year) are skipped, and new qnums continue after the current
 * maximum qnum for that subject/year. Requires the year-2026 constraint
 * migration (supabase/upgrade-year-2026.sql) to have been applied live for the
 * 2026 rows. Uses NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from
 * .env.local; never prints the key.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ALL_SUBJECTS, EXPECTED_YEARS, PER_YEAR } from "./authored-years/_plan.mjs";

const root = process.cwd();
const args = process.argv.slice(2);
const GO = args.includes("--go");
const subjectAt = args.indexOf("--subject");
const requested =
  subjectAt >= 0 && args[subjectAt + 1]
    ? args[subjectAt + 1].split(",").map((s) => s.trim()).filter(Boolean)
    : null;
const subjects = requested ?? ALL_SUBJECTS;
const skipArg = args.find((a) => a.startsWith("--skip-year="));
const skippedYears = new Set(
  (skipArg ? skipArg.slice("--skip-year=".length).split(",") : [])
    .map((y) => Number(y.trim()))
    .filter((y) => Number.isInteger(y))
);
const LABELS = ["A", "B", "C", "D"];

function readEnv() {
  const raw = fs.readFileSync(path.join(root, ".env.local"), "utf8").replace(/^\uFEFF/, "");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
  }
  return env;
}
const ENV = readEnv();
const SB_URL = (ENV.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SB_KEY = ENV.SUPABASE_SERVICE_ROLE_KEY ?? "";
const REST = `${SB_URL}/rest/v1`;
if (!SB_URL || !SB_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

async function rest(pathname, init = {}) {
  const method = init.method ?? "GET";
  let lastErr;
  for (let attempt = 1; attempt <= 5; attempt++) {
    let res;
    try {
      res = await fetch(`${REST}/${pathname}`, {
        ...init,
        signal: AbortSignal.timeout(method === "GET" ? 30000 : 60000),
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${SB_KEY}`,
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
      });
    } catch (err) {
      lastErr = err;
      if (attempt === 5) throw err;
      console.warn(`  retry ${attempt}/5 after ${err?.message ?? err} on ${method} ${pathname}`);
      await new Promise((r) => setTimeout(r, 1000 * attempt * attempt));
      continue;
    }
    const text = await res.text();
    if (res.ok) return text ? JSON.parse(text) : null;
    lastErr = new Error(`${pathname}: ${res.status} ${text}`);
    if ((res.status !== 429 && res.status < 500) || attempt === 5) throw lastErr;
    console.warn(`  retry ${attempt}/5 after HTTP ${res.status} on ${method} ${pathname}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt * attempt));
  }
  throw lastErr ?? new Error(`${pathname}: retries exhausted`);
}

async function allPages(pathname) {
  const out = [];
  const sep = pathname.includes("?") ? "&" : "?";
  for (let offset = 0; ; offset += 1000) {
    const rows = await rest(`${pathname}${sep}limit=1000&offset=${offset}`);
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

const normStem = (s) => String(s).trim().toLowerCase().replace(/\s+/g, " ");

/* ------------------------------------------------- validate local modules */
const canonical = JSON.parse(
  fs.readFileSync(path.join(root, "scripts", "authored-years", "canonical-topics.json"), "utf8")
);
const planned = [];
const allStems = new Set();
for (const subject of subjects) {
  if (!ALL_SUBJECTS.includes(subject)) throw new Error(`Unknown subject ${subject}`);
  const mod = await import(
    pathToFileURL(path.join(root, "scripts", "authored-years", `${subject}.mjs`)).href
  );
  if (typeof mod.build !== "function") throw new Error(`${subject}: missing build()`);
  const items = mod.build();
  const expected = new Set(EXPECTED_YEARS[subject]);
  const validTopics = new Set((canonical[subject] ?? []).map((t) => t.slug));
  const perYear = new Map();
  for (const [idx, it] of items.entries()) {
    const tag = `${subject}[${idx}]`;
    if (!expected.has(it.year)) throw new Error(`${tag}: unexpected year ${it.year}`);
    if (!validTopics.has(it.topic)) throw new Error(`${tag}: unknown topic ${it.topic}`);
    if (!Array.isArray(it.opts) || it.opts.length !== 4) throw new Error(`${tag}: need 4 options`);
    if (!Number.isInteger(it.ans) || it.ans < 0 || it.ans > 3) throw new Error(`${tag}: bad ans`);
    if (![1, 2, 3].includes(it.diff)) throw new Error(`${tag}: bad difficulty`);
    if (!String(it.stem).trim() || !String(it.expl).trim()) throw new Error(`${tag}: empty stem/expl`);
    const opts = it.opts.map((o) => String(o ?? "").trim());
    if (opts.some((o) => !o)) throw new Error(`${tag}: empty option`);
    if (new Set(opts.map((o) => o.toLowerCase())).size !== 4) throw new Error(`${tag}: duplicate options`);
    const stemKey = `${subject}|${normStem(it.stem)}`;
    if (allStems.has(stemKey)) throw new Error(`${tag}: duplicate stem across pack`);
    allStems.add(stemKey);
    perYear.set(it.year, (perYear.get(it.year) ?? 0) + 1);
    planned.push({
      subject_slug: subject,
      topic_slug: it.topic,
      year: it.year,
      stem: String(it.stem).trim(),
      options: opts.map((text, i) => ({ label: LABELS[i], text })),
      answer: LABELS[it.ans],
      explanation: String(it.expl).trim(),
      kind: "single",
      steps: null,
      difficulty: it.diff,
    });
  }
  for (const year of expected) {
    const n = perYear.get(year) ?? 0;
    if (n !== PER_YEAR) throw new Error(`${subject} ${year}: expected ${PER_YEAR}, got ${n}`);
  }
  const extra = [...perYear.keys()].filter((y) => !expected.has(y));
  if (extra.length) throw new Error(`${subject}: unexpected years ${extra.join(",")}`);
}

/* ------------------------------------------------------- live reference */
const liveTopics = await allPages("topics?select=slug,subject_slug&order=slug.asc");
const topicsBySubject = new Map();
for (const t of liveTopics) {
  if (!topicsBySubject.has(t.subject_slug)) topicsBySubject.set(t.subject_slug, new Set());
  topicsBySubject.get(t.subject_slug).add(t.slug);
}
for (const r of planned) {
  if (!topicsBySubject.get(r.subject_slug)?.has(r.topic_slug)) {
    throw new Error(`Live DB is missing topic ${r.topic_slug} for ${r.subject_slug}`);
  }
}

const existingRows = await allPages(
  "questions?select=id,subject_slug,topic_slug,year,qnum,kind,stem&order=subject_slug.asc,year.asc,qnum.asc,id.asc"
);
const existingStems = new Set();
const cell = new Map();
for (const r of existingRows) {
  existingStems.add(`${r.subject_slug}|${normStem(r.stem)}`);
  const key = `${r.subject_slug}|${r.year}`;
  const c = cell.get(key) ?? { maxQnum: 0, count: 0 };
  c.maxQnum = Math.max(c.maxQnum, Number(r.qnum) || 0);
  c.count += 1;
  cell.set(key, c);
}

/* --------------------------------------------------------- plan inserts */
const rows = [];
const skipped = [];
const deferred = [];
const perSubjectYear = new Map();
const touchedCells = new Set();
for (const r of planned) {
  if (skippedYears.has(r.year)) {
    deferred.push(r);
    continue;
  }
  if (existingStems.has(`${r.subject_slug}|${normStem(r.stem)}`)) {
    skipped.push(r);
    continue;
  }
  const key = `${r.subject_slug}|${r.year}`;
  touchedCells.add(key);
  const c = cell.get(key) ?? { maxQnum: 0, count: 0 };
  // Ensure the next qnum is computed from both live rows and earlier local rows.
  c.maxQnum += 1;
  c.count += 1;
  cell.set(key, c);
  const stat = perSubjectYear.get(key) ?? { added: 0, skipped: 0, before: c.count - 1 };
  stat.added += 1;
  perSubjectYear.set(key, stat);
  rows.push({ ...r, qnum: c.maxQnum });
}
for (const r of skipped) {
  const key = `${r.subject_slug}|${r.year}`;
  const stat = perSubjectYear.get(key) ?? { added: 0, skipped: 0, before: cell.get(key)?.count ?? 0 };
  stat.skipped += 1;
  perSubjectYear.set(key, stat);
}

console.log(`subjects: ${subjects.join(", ")}`);
console.log(`existing questions in live DB: ${existingRows.length}`);
console.log(
  `planned rows: ${planned.length}; to insert: ${rows.length}; skipped (stem already live): ${skipped.length}` +
    (deferred.length ? `; deferred (--skip-year): ${deferred.length}` : "")
);
for (const subject of subjects) {
  const ys = EXPECTED_YEARS[subject];
  const added = ys.map((y) => {
    const c = cell.get(`${subject}|${y}`) ?? { count: 0 };
    return `${y}:${c.count}`;
  });
  console.log(`  ${subject.padEnd(11)} ${added.join(" ")}`);
}
if (!rows.length) {
  console.log("Nothing to insert; live DB is already up to date.");
  process.exit(0);
}
if (!GO) {
  console.log("Dry run only. Pass --go to write to Supabase.");
  process.exit(0);
}

let inserted = 0;
const BATCH = 100;
for (let i = 0; i < rows.length; i += BATCH) {
  const batch = rows.slice(i, i + BATCH);
  await rest("questions", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(batch),
  });
  inserted += batch.length;
  if (inserted % 500 === 0 || inserted === rows.length) {
    console.log(`  inserted ${inserted}/${rows.length}`);
  }
}
console.log(`Done: inserted ${inserted} rows.`);
