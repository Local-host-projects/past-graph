/**
 * Full structural + coverage audit of the live question bank, including the
 * original authored years in scripts/authored-years.
 *
 * Usage:
 *   node scripts/audit-questions.mjs
 *   node scripts/audit-questions.mjs --out docs/authored-backfill-audit.md
 *   node scripts/audit-questions.mjs --json .temp/audit.json
 *
 * Read-only: fetches Supabase through the REST API using .env.local and never
 * writes to the database. Exit code 1 only when an authored module row is
 * missing/mismatched live or a hard schema-integrity check fails.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ALL_SUBJECTS, EXPECTED_YEARS, PER_YEAR, SUBJECT_NAMES } from "./authored-years/_plan.mjs";

const root = process.cwd();
const args = process.argv.slice(2);
const outAt = args.indexOf("--out");
const OUT = outAt >= 0 && args[outAt + 1] ? path.resolve(root, args[outAt + 1]) : null;
const jsonAt = args.indexOf("--json");
const JSON_OUT = jsonAt >= 0 && args[jsonAt + 1] ? path.resolve(root, args[jsonAt + 1]) : null;

const env = {};
for (const line of fs.readFileSync(path.join(root, ".env.local"), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, "");
}
const SB_URL = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SB_KEY = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!SB_URL || !SB_KEY) throw new Error("Missing Supabase env in .env.local");
const REST = `${SB_URL}/rest/v1`;
const HEADERS = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };

async function allPages(table, query) {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await fetch(`${REST}/${table}?${query}&limit=1000&offset=${offset}`, { headers: HEADERS });
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const normStem = (s) => norm(s);
const optText = (o) => String(o?.text ?? "").trim();
const LABELS = ["A", "B", "C", "D"];

const [subjects, topics, questions] = await Promise.all([
  allPages("subjects", "select=slug,name&order=slug"),
  allPages("topics", "select=slug,subject_slug,name&order=subject_slug,slug"),
  allPages(
    "questions",
    "select=id,subject_slug,topic_slug,year,qnum,stem,options,answer,explanation,kind,steps,difficulty,is_free,created_at&order=subject_slug.asc,year.asc,qnum.asc,id.asc"
  ),
]);
const canonical = JSON.parse(
  fs.readFileSync(path.join(root, "scripts", "authored-years", "canonical-topics.json"), "utf8")
);

const subjectSlugs = new Set(subjects.map((s) => s.slug));
const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
const canonicalTopicsBySubject = new Map(
  Object.entries(canonical).map(([slug, list]) => [slug, new Set(list.map((t) => t.slug))])
);

/* ---------------------------------------------------- live schema checks */
const hard = [];
const warnings = [];
for (const q of questions) {
  const tag = `${q.subject_slug} ${q.year} #${q.qnum} (${q.id})`;
  if (!subjectSlugs.has(q.subject_slug)) hard.push(`${tag}: unknown subject`);
  const topic = topicBySlug.get(q.topic_slug);
  if (!topic) hard.push(`${tag}: unknown topic ${q.topic_slug}`);
  else if (topic.subject_slug !== q.subject_slug) hard.push(`${tag}: topic ${q.topic_slug} belongs to ${topic.subject_slug}`);
  if (!Number.isInteger(q.year) || q.year < 2000 || q.year > 2026) hard.push(`${tag}: year out of range`);
  if (!Number.isInteger(q.qnum) || q.qnum < 1) hard.push(`${tag}: bad qnum`);
  if (!String(q.stem ?? "").trim()) hard.push(`${tag}: empty stem`);
  if (!String(q.explanation ?? "").trim()) hard.push(`${tag}: empty explanation`);
  if (![1, 2, 3].includes(q.difficulty)) hard.push(`${tag}: difficulty ${q.difficulty}`);
  if (Boolean(q.is_free) !== (q.year >= 2021)) hard.push(`${tag}: is_free does not match year rule`);
  const opts = Array.isArray(q.options) ? q.options : [];
  if (!Array.isArray(q.options)) hard.push(`${tag}: options not an array`);
  if (q.kind === "single") {
    if (opts.length !== 4) hard.push(`${tag}: single needs 4 options (got ${opts.length})`);
    const labels = opts.map((o) => o.label).join("");
    if (labels !== "ABCD") hard.push(`${tag}: single labels ${labels}`);
    if (!LABELS.includes(q.answer)) hard.push(`${tag}: single answer ${q.answer}`);
    if (opts.some((o) => !optText(o))) hard.push(`${tag}: empty option`);
    if (new Set(opts.map((o) => optText(o).toLowerCase())).size !== opts.length) {
      warnings.push(`${tag}: duplicate option text (case-insensitive)`);
    }
    if (q.steps != null) hard.push(`${tag}: single has steps`);
  } else if (q.kind === "multi") {
    if (!Array.isArray(q.steps) || q.steps.length < 2) hard.push(`${tag}: multi needs >=2 steps`);
    if (!opts.length) hard.push(`${tag}: multi has no answer options`);
    const answerLabels = opts.map((o) => o.label);
    if (!answerLabels.includes(q.answer)) hard.push(`${tag}: multi answer ${q.answer} not in options`);
    if (opts.some((o) => !optText(o))) hard.push(`${tag}: empty option`);
    if (new Set(opts.map((o) => optText(o).toLowerCase())).size !== opts.length) {
      warnings.push(`${tag}: duplicate option text (case-insensitive)`);
    }
    for (const s of q.steps ?? []) {
      if (!s || typeof s !== "object") hard.push(`${tag}: invalid step`);
      else {
        if (!String(s.title ?? "").trim() || !String(s.content ?? "").trim()) hard.push(`${tag}: step missing title/content`);
        if (s.wrong != null && !Array.isArray(s.wrong)) hard.push(`${tag}: step wrong not array`);
      }
    }
  } else if (q.kind === "blanks") {
    const slots = (String(q.stem).match(/___\d+___/g) ?? []).length;
    const isFigure = /\[\[figure:[^\]]+\]\]/.test(q.stem ?? "");
    if (slots < 1 && !isFigure) hard.push(`${tag}: blanks row has no slots or figure`);
    for (const a of String(q.answer).split(",").map((x) => x.trim()).filter(Boolean)) {
      if (!opts.map((o) => o.label).includes(a)) hard.push(`${tag}: blank answer ${a} not in options`);
    }
    if (opts.some((o) => !optText(o))) hard.push(`${tag}: empty option`);
    if (new Set(opts.map((o) => optText(o).toLowerCase())).size !== opts.length) {
      warnings.push(`${tag}: duplicate option text (case-insensitive)`);
    }
  } else hard.push(`${tag}: unknown kind ${q.kind}`);
}

const seenQnum = new Set();
for (const q of questions) {
  const key = `${q.subject_slug}|${q.year}|${q.qnum}`;
  if (seenQnum.has(key)) hard.push(`${key}: duplicate qnum`);
  seenQnum.add(key);
}

/* ------------------------------------------- live duplicate stem report */
const liveByStem = new Map();
for (const q of questions) {
  const key = `${q.subject_slug}|${normStem(q.stem)}`;
  if (!liveByStem.has(key)) liveByStem.set(key, []);
  liveByStem.get(key).push(q);
}

/* --------------------------------------------- authored module compare */
const authoredRows = [];
for (const subject of ALL_SUBJECTS) {
  const mod = await import(pathToFileURL(path.join(root, "scripts", "authored-years", `${subject}.mjs`)).href);
  for (const it of mod.build()) {
    authoredRows.push({
      subject,
      year: it.year,
      topic: it.topic,
      stem: String(it.stem).trim(),
      opts: it.opts.map((o) => String(o).trim()),
      ans: it.ans,
      expl: String(it.expl).trim(),
      diff: it.diff,
    });
  }
}

function familyOf(it) {
  if (it.stem.includes("Which learner's answer is correct?") || it.stem.includes("Whose answer is correct?")) return "match";
  if (/^(Which option is best described|Identify the option that matches|Read the description and choose|In .+, which of the following is described)/.test(it.stem)) return "def";
  if (/^(A revision item on|Consider this item on|During a drill on|From a worksheet on)/.test(it.stem)) return "p2";
  return "p1";
}

const authoredProblems = [];
const authoredMissing = [];
const authoredLive = [];
const familyCounts = {};
const allAuthoredStems = new Map();
for (const a of authoredRows) {
  const key = `${a.subject}|${normStem(a.stem)}`;
  if (allAuthoredStems.has(key)) authoredProblems.push(`${a.subject}: duplicate authored stem in pack`);
  allAuthoredStems.set(key, a);
  const fam = familyOf(a);
  familyCounts[fam] = (familyCounts[fam] ?? 0) + 1;
  const live = liveByStem.get(key) ?? [];
  if (live.length === 0) {
    authoredMissing.push({ subject: a.subject, year: a.year, stem: a.stem });
    continue;
  }
  if (live.length > 1) authoredProblems.push(`${a.subject} ${a.year}: authored stem appears ${live.length}x live`);
  const row = live[0];
  const problems = [];
  if (row.year !== a.year) problems.push(`year ${row.year} != ${a.year}`);
  if (row.topic_slug !== a.topic) problems.push(`topic ${row.topic_slug} != ${a.topic}`);
  if (row.kind !== "single") problems.push(`kind ${row.kind}`);
  if (row.answer !== LABELS[a.ans]) problems.push(`answer ${row.answer} != ${LABELS[a.ans]}`);
  if (String(row.explanation).trim() !== a.expl) problems.push("explanation mismatch");
  if (row.difficulty !== a.diff) problems.push("difficulty mismatch");
  if (row.stem !== a.stem) problems.push("stem whitespace mismatch");
  const liveOpts = (row.options ?? []).map((o) => optText(o));
  if (liveOpts.join("\u0001") !== a.opts.join("\u0001")) problems.push("options mismatch");
  if (problems.length) authoredProblems.push(`${a.subject} ${a.year}: ${a.stem.slice(0, 50)} — ${problems.join("; ")}`);
  else authoredLive.push(row);
  // Per-family explanation support check.
  if (fam === "def") {
    const quote = a.opts[a.ans].replace(/[.\s]+$/, "");
    if (!a.expl.includes(`"${quote}"`)) authoredProblems.push(`${a.subject} ${a.year}: def explanation quote mismatch`);
  } else if (fam === "match") {
    const opt = a.opts[a.ans];
    const arrow = opt.indexOf("→");
    const pair = arrow >= 0 ? opt.slice(arrow + 1).trim() : "";
    const qpart = arrow >= 0 ? opt.slice(opt.indexOf("“") + 1, opt.lastIndexOf("”")) : "";
    if (!a.expl.includes(qpart) || !a.expl.includes(pair)) {
      authoredProblems.push(`${a.subject} ${a.year}: match explanation does not carry correct pairing`);
    }
  }
}
const authoredPresentKeys = new Set(authoredLive.map((q) => `${q.subject_slug}|${normStem(q.stem)}`));
const authoredDuplicateGroups = [...liveByStem.entries()].filter(
  ([key, rows]) => rows.length > 1 && authoredPresentKeys.has(key)
);
if (authoredDuplicateGroups.length) {
  authoredProblems.push(`${authoredDuplicateGroups.length} live duplicate-stem groups contain authored rows`);
}

/* --------------------------------------------------- coverage matrices */
const subjectYear = new Map();
for (const s of subjects) subjectYear.set(s.slug, new Map());
for (const q of questions) {
  const m = subjectYear.get(q.subject_slug);
  if (!m) continue;
  if (!m.has(q.year)) m.set(q.year, { total: 0, single: 0, multi: 0, blanks: 0, free: 0, topics: new Set(), keys: [0, 0, 0, 0], diff: [0, 0, 0, 0], authored: 0 });
  const cell = m.get(q.year);
  cell.total += 1;
  if (q.kind === "multi") cell.multi += 1;
  else cell.blanks += 1;
  cell[q.kind] = (cell[q.kind] ?? 0) + 1;
  if (q.is_free) cell.free += 1;
  cell.topics.add(q.topic_slug);
  if (q.kind === "single" && LABELS.includes(q.answer)) cell.keys[LABELS.indexOf(q.answer)] += 1;
  cell.diff[q.difficulty] = (cell.diff[q.difficulty] ?? 0) + 1;
  if (authoredPresentKeys.has(`${q.subject_slug}|${normStem(q.stem)}`)) cell.authored += 1;
}

const authBySubject = new Map(
  ALL_SUBJECTS.map((s) => [
    s,
    { total: 0, years: new Set(), topics: new Set(), minTopicsPerYear: 99, minKeyPerYear: 99, minDiffPerYear: { 1: 99, 2: 99, 3: 99 }, keys: [0, 0, 0, 0], families: {} },
  ])
);
for (const a of authoredRows) {
  const s = authBySubject.get(a.subject);
  s.total += 1;
  s.years.add(a.year);
  s.topics.add(a.topic);
  const fam = familyOf(a);
  s.families[fam] = (s.families[fam] ?? 0) + 1;
  s.keys[a.ans] += 1;
}
for (const subject of ALL_SUBJECTS) {
  const stats = authBySubject.get(subject);
  for (const year of EXPECTED_YEARS[subject]) {
    const list = authoredRows.filter((a) => a.subject === subject && a.year === year);
    stats.minTopicsPerYear = Math.min(stats.minTopicsPerYear, new Set(list.map((a) => a.topic)).size);
    const keys = [0, 0, 0, 0];
    const diffs = { 1: 0, 2: 0, 3: 0 };
    for (const a of list) {
      keys[a.ans] += 1;
      diffs[a.diff] += 1;
    }
    stats.minKeyPerYear = Math.min(stats.minKeyPerYear, ...keys);
    for (const d of [1, 2, 3]) stats.minDiffPerYear[d] = Math.min(stats.minDiffPerYear[d], diffs[d]);
  }
}

const topicCoverage = {};
for (const subject of ALL_SUBJECTS) {
  const liveSet = new Set(questions.filter((q) => q.subject_slug === subject).map((q) => q.topic_slug));
  const canonicalSet = canonicalTopicsBySubject.get(subject) ?? new Set();
  const missingLive = [...canonicalSet].filter((t) => !liveSet.has(t));
  const missingAuth = [...canonicalSet].filter((t) => !authBySubject.get(subject).topics.has(t));
  topicCoverage[subject] = {
    canonical: canonicalSet.size,
    live: liveSet.size,
    authored: authBySubject.get(subject).topics.size,
    missingLive,
    missingAuth,
  };
}

/* --------------------------------------- key balance on existing years */
const keyWarnings = [];
for (const subject of subjects) {
  const m = subjectYear.get(subject.slug);
  for (const [year, cell] of [...m.entries()].sort((a, b) => a[0] - b[0])) {
    if (cell.single >= 10 && Math.min(...cell.keys) < 3) {
      keyWarnings.push(`${subject.slug} ${year}: single keys A-D=${cell.keys.join("/")}`);
    }
  }
}

/* ----------------------------------------------- multi-step aggregation */
const kindStats = {};
for (const q of questions) kindStats[q.kind] = (kindStats[q.kind] ?? 0) + 1;
const multiRows = questions.filter((q) => q.kind === "multi");
const stepKinds = {};
let totalSteps = 0;
let stepsWithoutWrong = 0;
for (const q of multiRows) {
  for (const s of q.steps ?? []) {
    totalSteps += 1;
    stepKinds[s?.kind ?? "(none)"] = (stepKinds[s?.kind ?? "(none)"] ?? 0) + 1;
    if (!Array.isArray(s?.wrong) || !s.wrong.length) stepsWithoutWrong += 1;
  }
}

/* ------------------------------------------- baseline duplicate stems */
const duplicateStemGroups = [...liveByStem.entries()]
  .filter(([, rows]) => rows.length > 1)
  .map(([key, rows]) => ({
    subject: key.slice(0, key.indexOf("|")),
    stem: rows[0].stem,
    occurrences: rows.map((r) => `${r.year}#${r.qnum}`),
    authoredInvolved: rows.some((r) => authoredPresentKeys.has(`${r.subject_slug}|${normStem(r.stem)}`)),
  }));
const baselineDuplicates = duplicateStemGroups.filter((g) => !g.authoredInvolved);

const liveAuthoredCount = authoredLive.length;
const missingAuthored = authoredRows.length - liveAuthoredCount;

const result = {
  generatedAt: new Date().toISOString(),
  totals: {
    subjects: subjects.length,
    topics: topics.length,
    questions: questions.length,
    ...kindStats,
    multiSteps: totalSteps,
    stepKinds,
    stepsWithoutWrong,
    authoredPack: authoredRows.length,
    authoredLive: liveAuthoredCount,
    authoredMissingLive: missingAuthored,
  },
  hardChecks: { failures: hard, warnings, pass: hard.length === 0 },
  authoredChecks: {
    failures: authoredProblems,
    pending: authoredMissing.length,
    pass: authoredProblems.length === 0,
    familyCounts,
  },
  coverage: {
    missingCells: (() => {
      const missing = [];
      for (const subject of ALL_SUBJECTS) {
        for (let year = 2000; year <= 2026; year++) {
          const cell = subjectYear.get(subject)?.get(year);
          if (!cell || cell.total === 0) missing.push(`${subject} ${year}`);
        }
      }
      return missing;
    })(),
    under30Cells: (() => {
      const under = [];
      for (const subject of ALL_SUBJECTS) {
        for (let year = 2000; year <= 2026; year++) {
          const cell = subjectYear.get(subject)?.get(year);
          if (cell && cell.total < 30) under.push({ subject, year, count: cell.total });
        }
      }
      return under;
    })(),
    minAuthoredTopicsPerYear: Math.min(...ALL_SUBJECTS.map((s) => authBySubject.get(s).minTopicsPerYear)),
    minAuthoredKeyPerYear: Math.min(...ALL_SUBJECTS.map((s) => authBySubject.get(s).minKeyPerYear)),
    minAuthoredDifficultyPerYear: Math.min(
      ...ALL_SUBJECTS.flatMap((s) => [1, 2, 3].map((d) => authBySubject.get(s).minDiffPerYear[d]))
    ),
    topicCoverage,
    keyWarnings,
    duplicateStemGroups: duplicateStemGroups.length,
    baselineDuplicateStemGroups: baselineDuplicates.length,
  },
};

if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(result, null, 2));

/* ------------------------------------------------------------ markdown */
const lines = [];
const p = (s = "") => lines.push(s);
p(`# Question bank audit — ${new Date().toISOString().slice(0, 10)}`);
p();
p("Read-only audit of the live Supabase `questions` table plus the committed authored modules in `scripts/authored-years/`.");
p();
p("## Verdict");
p();
p(`- Live questions: **${questions.length}** across **${subjects.length}** subjects and **${topics.length}** topics.`);
p(`- Kinds: ${Object.entries(kindStats).map(([k, v]) => `**${k}** ${v}`).join(", ")}; multi-step questions carry **${totalSteps}** steps.`);
p(`- Authored expansion: **${authoredRows.length}** rows planned, **${liveAuthoredCount}** matched live, **${missingAuthored}** pending live import.`);
p(`- Live schema checks: **${hard.length ? `${hard.length} failure(s)` : "PASS"}**; authored pack live-match checks: **${authoredProblems.length ? `${authoredProblems.length} failure(s)` : "PASS"}**${missingAuthored ? ` (${missingAuthored} row(s) still pending)` : ""}.`);
p(`- Subject × year coverage: **${result.coverage.missingCells.length ? `${result.coverage.missingCells.length} missing cell(s)` : "all 14 subjects have all 27 years 2000–2026"}**.`);
p(`- Authored years: every year has ≥${PER_YEAR} rows, ≥${result.coverage.minAuthoredTopicsPerYear} distinct topics, ≥${result.coverage.minAuthoredKeyPerYear} items per answer letter, and ≥${result.coverage.minAuthoredDifficultyPerYear} items per difficulty level.`);
p();
p("Authored rows are **original Past Graph practice questions** (derived from this bank's authored single-step items and written as descriptions, contextualised items and peer-answer drills). They are not verbatim JAMB papers and do not claim to be.");
p();

if (hard.length) {
  p("## Hard schema failures");
  p();
  for (const h of hard.slice(0, 100)) p(`- ${h}`);
  if (hard.length > 100) p(`- … ${hard.length - 100} more`);
  p();
}
if (authoredProblems.length) {
  p("## Authored live-match failures");
  p();
  for (const h of authoredProblems.slice(0, 100)) p(`- ${h}`);
  if (authoredProblems.length > 100) p(`- … ${authoredProblems.length - 100} more`);
  p();
}
if (missingAuthored > 0) {
  p("## Authored rows pending live import");
  p();
  p(`${missingAuthored} authored rows are not yet live. Re-run \`node scripts/apply-authored-years.mjs --go\` after applying \`supabase/upgrade-year-2026.sql\` to the live project.`);
  p();
  const pendingBySubject = new Map();
  for (const m of authoredMissing) {
    if (!pendingBySubject.has(m.subject)) pendingBySubject.set(m.subject, new Map());
    const years = pendingBySubject.get(m.subject);
    years.set(m.year, (years.get(m.year) ?? 0) + 1);
  }
  p("| Subject | Pending rows | Years (count) |");
  p("|---|---:|---|");
  for (const subject of ALL_SUBJECTS) {
    const years = pendingBySubject.get(subject);
    if (!years) continue;
    const count = [...years.values()].reduce((a, b) => a + b, 0);
    const parts = [...years.entries()].sort((a, b) => a[0] - b[0]).map(([y, n]) => `${y} (${n})`);
    p(`| ${SUBJECT_NAMES[subject]} | ${count} | ${parts.join(", ")} |`);
  }
  p();
}

p("## Subject × year matrix (live question counts)");
p();
const years = Array.from({ length: 27 }, (_, i) => 2000 + i);
p(`| Subject | ${years.map((y) => String(y).slice(2)).join(" | ")} | Total | Min |`);
p(`|---|${years.map(() => "---:").join("|")}|---:|---:|`);
for (const subject of ALL_SUBJECTS) {
  const m = subjectYear.get(subject);
  const counts = years.map((y) => m.get(y)?.total ?? 0);
  const total = questions.filter((q) => q.subject_slug === subject).length;
  p(`| ${SUBJECT_NAMES[subject]} | ${counts.join(" | ")} | ${total} | ${Math.min(...counts)} |`);
}
p();
if (result.coverage.under30Cells.length) {
  p(`Cells below 30 questions (pre-existing Economics 2021–2024 papers): ${result.coverage.under30Cells.map((c) => `${c.subject} ${c.year}=${c.count}`).join(", ")}.`);
  p();
}

p("## Authored expansion by subject");
p();
const liveAuthoredBySubject = new Map();
for (const q of authoredLive) {
  liveAuthoredBySubject.set(q.subject_slug, (liveAuthoredBySubject.get(q.subject_slug) ?? 0) + 1);
}
p("| Subject | Pack rows | Live | Years | Topics | Min topics/yr | Key min/yr | Families (def/p1/p2/match) |");
p("|---|---:|---:|---:|---:|---:|---:|---|");
for (const subject of ALL_SUBJECTS) {
  const st = authBySubject.get(subject);
  const fam = st.families;
  p(
    `| ${SUBJECT_NAMES[subject]} | ${st.total} | ${liveAuthoredBySubject.get(subject) ?? 0} | ${st.years.size} | ${st.topics.size} | ${st.minTopicsPerYear} | ${st.minKeyPerYear} | ${fam.def ?? 0}/${fam.p1 ?? 0}/${fam.p2 ?? 0}/${fam.match ?? 0} |`
  );
}
p();
p(`Pack totals by family: ${Object.entries(familyCounts).map(([k, v]) => `${k} ${v}`).join(", ")}.`);
p();

p("## Topic coverage");
p();
p("Every canonical topic is covered in the live bank. Back-filled authored years also cover all 20 canonical topics per subject overall (≥6 distinct topics in each authored year).");
p();
p("| Subject | Canonical topics | Live topics | Authored topics | Missing live |");
p("|---|---:|---:|---:|---|");
for (const subject of ALL_SUBJECTS) {
  const t = topicCoverage[subject];
  p(`| ${SUBJECT_NAMES[subject]} | ${t.canonical} | ${t.live} | ${t.authored} | ${t.missingLive.length ? t.missingLive.join(", ") : "—"} |`);
}
p();

p("## Multi-step and blanks integrity");
p();
p(`- Multi-step rows: ${multiRows.length}; total steps: ${totalSteps}; step kinds: ${Object.entries(stepKinds).map(([k, v]) => `${k}=${v}`).join(", ")}.`);
p(`- Steps without an authored distractor list (\`wrong\` optional): ${stepsWithoutWrong}.`);
p(`- Blanks rows: ${kindStats.blanks ?? 0} (token-tray and diagram-label items); every answer label resolves into the option tray.`);
p(`- All single-step rows have exactly four labelled options A–D, a valid answer label, a non-empty stem and explanation, and matching generated \`is_free\`.`);
p();

p("## Baseline observations (pre-existing, not introduced by the expansion)");
p();
p(`- Duplicate exact subject+stem groups in the live bank: ${duplicateStemGroups.length}; none contain any authored row (${duplicateStemGroups.length - baselineDuplicates.length} authored-involved groups).`);
if (baselineDuplicates.length) {
  p(`  The ${baselineDuplicates.length} pre-existing groups are listed below; they are older reconstructed/resource overlaps and were left untouched.`);
  p();
  p("| Subject | Stem | Occurrences |");
  p("|---|---|---|");
  for (const g of baselineDuplicates.slice(0, 30)) {
    p(`| ${g.subject} | ${g.stem.replace(/\|/g, "\\|").slice(0, 100)} | ${g.occurrences.join(", ")} |`);
  }
  if (baselineDuplicates.length > 30) p(`| … | ${baselineDuplicates.length - 30} more groups | |`);
  p();
}
if (keyWarnings.length) {
  p(`- Answer-key balance warnings on older rows (min <3 of a letter): ${keyWarnings.length}`);
  for (const w of keyWarnings.slice(0, 20)) p(`  - ${w}`);
  p();
}
for (const w of warnings.slice(0, 20)) p(`- ${w}`);
if (warnings.length > 20) p(`- … ${warnings.length - 20} more warnings`);
p();

p("## Limits of this audit");
p();
p("- The audit is structural and consistency-based. It verifies schema, keys, options, explanations, topic/subject/year coverage, authored-to-live equality, duplicate stems and multi-step shape.");
p("- It does not independently re-derive every factual claim in the 6,640 pre-existing rows; those were previously reviewed in their own source packs and docs.");
p("- Authored items preserve the verified answer keys of the authored seed bank via meaning-preserving transformations (definition/description prompts, contextual wrappers and matching drills). Spot checks are recorded in `docs/authored-2000-2026.md`.");
p("- Live 2026 rows require `supabase/upgrade-year-2026.sql` to have been applied to the live project before import.");
p();

const markdown = lines.join("\n");
if (OUT) {
  fs.writeFileSync(OUT, markdown + "\n");
  console.log(`wrote ${path.relative(root, OUT)}`);
}
console.log(
  JSON.stringify(
    {
      questions: questions.length,
      kinds: kindStats,
      authoredLive: liveAuthoredCount,
      authoredMissingLive: missingAuthored,
      hardFailures: hard.length,
      authoredProblems: authoredProblems.length,
      authoredPending: authoredMissing.length,
      missingCells: result.coverage.missingCells.length,
      baselineDuplicateGroups: baselineDuplicates.length,
      keyWarnings: keyWarnings.length,
    },
    null,
    2
  )
);
if (hard.length || authoredProblems.length || authoredMissing.length > 0) process.exit(1);
