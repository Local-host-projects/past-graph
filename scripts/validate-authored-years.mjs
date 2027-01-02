/**
 * Structural validator for scripts/authored-years/<subject>.mjs.
 *
 * Usage:
 *   node scripts/validate-authored-years.mjs                 # all existing modules
 *   node scripts/validate-authored-years.mjs --subject accounting
 *   node scripts/validate-authored-years.mjs --subject accounting,economics
 *
 * Each module must export a function `build()` returning:
 *   { year, topic, stem, opts: [4 strings], ans: 0..3, expl, diff: 1..3 }
 *
 * Checks: expected years × 30 items, valid canonical topic slugs, every
 * canonical topic covered overall and at least six distinct topics in each
 * year, unique stems, valid four distinct options, answer/explanation,
 * balanced answer letters and difficulty spread per year.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ALL_SUBJECTS, EXPECTED_YEARS, PER_YEAR } from "./authored-years/_plan.mjs";

const args = process.argv.slice(2);
const subjAt = args.indexOf("--subject");
const requested =
  subjAt >= 0 && args[subjAt + 1]
    ? args[subjAt + 1].split(",").map((s) => s.trim()).filter(Boolean)
    : null;

const subjectSlugs = requested ?? ALL_SUBJECTS;
const root = process.cwd();
const authoredDir = path.join(root, "scripts", "authored-years");

const BANNED_PATTERNS = [
  /\bTODO\b/i,
  /\bplaceholder\b/i,
  /\blorem ipsum\b/i,
  /\bexample\.com\b/i,
  /^option\s+[abcd]$/i,
];

function normStem(stem) {
  return String(stem).trim().toLowerCase().replace(/\s+/g, " ");
}

function optText(o) {
  return String(o ?? "").trim();
}

const CANONICAL = JSON.parse(fs.readFileSync(path.join(authoredDir, "canonical-topics.json"), "utf8"));

function loadTopics(slug) {
  const topics = CANONICAL[slug] ?? [];
  return new Set(topics.map((t) => t.slug));
}

async function validateSubject(slug) {
  const errors = [];
  const warnings = [];
  const file = path.join(authoredDir, `${slug}.mjs`);
  if (!fs.existsSync(file)) {
    return { slug, errors: [`missing module: ${path.relative(root, file)}`], warnings, count: 0 };
  }

  let mod;
  try {
    mod = await import(`${pathToFileURL(file).href}?v=${Date.now()}`);
  } catch (err) {
    return { slug, errors: [`module failed to load: ${err.message}`], warnings, count: 0 };
  }
  if (typeof mod.build !== "function") {
    return { slug, errors: ["module must export a function `build()`"], warnings, count: 0 };
  }

  let items;
  try {
    items = mod.build();
  } catch (err) {
    return { slug, errors: [`build() threw: ${err.stack || err.message}`], warnings, count: 0 };
  }
  if (!Array.isArray(items)) {
    return { slug, errors: ["build() must return an array"], warnings, count: 0 };
  }

  const expectedYears = EXPECTED_YEARS[slug] ?? [];
  const expectedYearSet = new Set(expectedYears);
  const validTopics = loadTopics(slug);
  if (validTopics.size === 0) errors.push(`no topics found for subject ${slug}`);
  const seenStems = new Map();
  const byYear = new Map();
  const answerTotal = [0, 0, 0, 0];
  const topicTotal = new Map();

  for (const [idx, item] of items.entries()) {
    const where = `${slug} item[${idx}]` + (item?.year ? ` (${item.year})` : "");
    if (!item || typeof item !== "object") {
      errors.push(`${where}: not an object`);
      continue;
    }
    const year = Number(item.year);
    if (!Number.isInteger(year) || !expectedYearSet.has(year)) {
      errors.push(`${where}: unexpected year ${JSON.stringify(item.year)}`);
      continue;
    }
    if (!Array.isArray(byYear.get(year))) byYear.set(year, []);
    byYear.get(year).push(item);

    if (!validTopics.has(item.topic)) {
      errors.push(`${where}: unknown topic slug ${JSON.stringify(item.topic)}`);
    } else {
      topicTotal.set(item.topic, (topicTotal.get(item.topic) ?? 0) + 1);
    }

    const stem = typeof item.stem === "string" ? item.stem.trim() : "";
    if (stem.length < 10) errors.push(`${where}: stem must be at least 10 characters`);
    if (stem.length > 620) warnings.push(`${where}: stem is ${stem.length} characters (long)`);
    const nk = normStem(stem);
    if (seenStems.has(nk)) errors.push(`${where}: duplicate stem (also item ${seenStems.get(nk)})`);
    else seenStems.set(nk, idx);
    for (const re of BANNED_PATTERNS) {
      if (re.test(stem)) errors.push(`${where}: stem matches banned pattern ${re}`);
    }

    if (!Array.isArray(item.opts) || item.opts.length !== 4) {
      errors.push(`${where}: opts must be an array of exactly 4 strings`);
    } else {
      const opts = item.opts.map(optText);
      if (opts.some((o) => o.length === 0)) errors.push(`${where}: empty option text`);
      if (opts.some((o) => o.length > 520)) warnings.push(`${where}: option longer than 520 chars`);
      if (new Set(opts.map((o) => o.toLowerCase())).size !== 4) {
        errors.push(`${where}: options must be four distinct texts`);
      }
      for (const o of opts) {
        for (const re of BANNED_PATTERNS) {
          if (re.test(o)) errors.push(`${where}: option matches banned pattern ${re}`);
        }
      }
    }

    const ans = item.ans;
    if (!Number.isInteger(ans) || ans < 0 || ans > 3) {
      errors.push(`${where}: ans must be an integer 0..3`);
    } else {
      answerTotal[ans] += 1;
    }

    const expl = typeof item.expl === "string" ? item.expl.trim() : "";
    if (expl.length < 15) errors.push(`${where}: expl must be at least 15 characters`);
    if (expl.length > 700) warnings.push(`${where}: explanation is ${expl.length} characters (long)`);
    for (const re of BANNED_PATTERNS) {
      if (re.test(expl)) errors.push(`${where}: explanation matches banned pattern ${re}`);
    }

    const diff = item.diff;
    if (!Number.isInteger(diff) || diff < 1 || diff > 3) {
      errors.push(`${where}: diff must be an integer 1..3`);
    }
  }

  for (const year of expectedYears) {
    const list = byYear.get(year) ?? [];
    if (list.length !== PER_YEAR) {
      errors.push(`${slug} ${year}: expected ${PER_YEAR} items, got ${list.length}`);
    }
    if (list.length !== PER_YEAR) continue;

    const yearTopics = new Set(list.map((q) => q.topic));
    const minTopics = Math.min(6, validTopics.size);
    if (yearTopics.size < minTopics) {
      errors.push(`${slug} ${year}: only ${yearTopics.size} distinct topics (need at least ${minTopics})`);
    }
    const keyCounts = [0, 0, 0, 0];
    const diffCounts = { 1: 0, 2: 0, 3: 0 };
    for (const q of list) {
      if (Number.isInteger(q.ans) && q.ans >= 0 && q.ans <= 3) keyCounts[q.ans] += 1;
      if (q.diff in diffCounts) diffCounts[q.diff] += 1;
    }
    if (Math.min(...keyCounts) < 6) {
      errors.push(`${slug} ${year}: answer keys too unbalanced A-D=${keyCounts.join("/")}`);
    }
    for (const d of [1, 2, 3]) {
      if (diffCounts[d] < 5) errors.push(`${slug} ${year}: need at least 5 difficulty ${d} items (got ${diffCounts[d]})`);
    }
  }

  for (const year of new Set(items.map((q) => Number(q.year)))) {
    if (!expectedYearSet.has(year)) {
      errors.push(`${slug}: contains unexpected year ${year}`);
    }
  }

  for (const t of validTopics) {
    if (!topicTotal.has(t)) errors.push(`${slug}: canonical topic missing across all years: ${t}`);
  }

  const expectedCount = expectedYears.length * PER_YEAR;
  if (items.length !== expectedCount) {
    errors.push(`${slug}: expected ${expectedCount} total items, got ${items.length}`);
  }

  return { slug, errors, warnings, count: items.length, years: expectedYears.length, answerTotal, topicTotal };
}

let failed = 0;
for (const slug of subjectSlugs) {
  const res = await validateSubject(slug);
  if (!res.errors.length) {
    console.log(
      `PASS ${slug.padEnd(11)} ${String(res.count).padStart(4)} items across ${res.years} years; keys A-D=${res.answerTotal.join("/")}`
    );
    for (const w of res.warnings.slice(0, 10)) console.log(`  warn: ${w}`);
    if (res.warnings.length > 10) console.log(`  ... ${res.warnings.length - 10} more warnings`);
  } else {
    failed += 1;
    console.log(`FAIL ${slug.padEnd(11)} ${res.errors.length} error(s)`);
    for (const e of res.errors.slice(0, 40)) console.log(`  - ${e}`);
    if (res.errors.length > 40) console.log(`  ... ${res.errors.length - 40} more errors`);
  }
}
if (failed) {
  console.error(`\n${failed} subject module(s) failed validation.`);
  process.exit(1);
}
console.log(`\nAll ${subjectSlugs.length} subject module(s) passed.`);
