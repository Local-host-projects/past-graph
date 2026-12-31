/**
 * Import the 2020–2024 JAMB resource pack for the eight newer subjects
 * (accounting, agric, civic, commerce, crs, geography, government, literature).
 *
 * Source: the supplied zip JSON (default
 * `.temp/jamb_resource/jamb_resource/json/questions.json`). The pack has:
 *   - 1,200 single-step MCQs (30 per subject per year, 2020–2024)
 *   - 162 multi-step items (5–6 authored steps each, all 2020–2024)
 *
 * Everything lands in the existing `public.questions` schema:
 *   - single-step -> kind:"single", options A–D, answer letter, explanation
 *   - multi-step  -> kind:"multi", steps[] rewritten to the app's Step shape
 *     ({title, kind, content, note, wrong:[{title,content,why}]}). The final
 *     answer options are the capstone step's authored options, so the app's
 *     "construct, then pick the exam answer" flow works without schema changes.
 *
 * Resource topics are mapped onto the existing 20 expanded topic slugs per
 * subject (see TOPIC_RULES) — no new topics are invented.
 *
 * Usage:
 *   node scripts/apply-resource-2020-2024.mjs                 # dry run / validate
 *   node scripts/apply-resource-2020-2024.mjs --go            # write to Supabase
 *   node scripts/apply-resource-2020-2024.mjs --source <file> # alternate zip JSON
 *   node scripts/apply-resource-2020-2024.mjs --sql <file>    # write SQL dump too
 *
 * The import is idempotent: rows whose exact stem already exists for the
 * subject+year are skipped, and qnums continue after the current maximum.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const args = process.argv.slice(2);
const GO = args.includes("--go");
const sourceAt = args.indexOf("--source");
const sourcePath = path.resolve(
  root,
  sourceAt >= 0 && args[sourceAt + 1]
    ? args[sourceAt + 1]
    : ".temp/jamb_resource/jamb_resource/json/questions.json"
);
const sqlAt = args.indexOf("--sql");
const SQL_OUT = sqlAt >= 0 && args[sqlAt + 1] ? path.resolve(root, args[sqlAt + 1]) : null;

function readEnv() {
  const file = path.join(root, ".env.local");
  const raw = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
  return env;
}

const ENV = readEnv();
const SB_URL = (ENV.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SB_KEY = ENV.SUPABASE_SERVICE_ROLE_KEY ?? "";
const REST = `${SB_URL}/rest/v1`;

const SUBJECT_BY_NAME = {
  "Financial Accounting": "accounting",
  "Agricultural Science": "agric",
  "Civic Education": "civic",
  Commerce: "commerce",
  "Christian Religious Studies": "crs",
  Geography: "geography",
  Government: "government",
  "Literature-in-English": "literature",
};
const SUBJECTS = Object.values(SUBJECT_BY_NAME);
const YEARS = [2020, 2021, 2022, 2023, 2024];
const DIFFICULTY = { easy: 1, medium: 2, hard: 3 };

/* Resource topic -> existing expanded topic slug. First matching rule wins. */
const TOPIC_RULES = {
  accounting: [
    [/bank reconciliation|cash book|petty cash/i, "acc-cash-bank"],
    [/source documents|books of original entry/i, "acc-books-original"],
    [/accounting concepts|accounting equation|nature and significance|accounting cycle/i, "acc-accounting-concepts"],
    [/accounting ratios/i, "acc-accounting-ratios"],
    [/working capital|ratio/i, "acc-accounting-ratios"],
    [/company accounts/i, "acc-company-accounts"],
    [/partnership/i, "acc-partnership"],
    [/not-for-profit|club/i, "acc-not-for-profit"],
    [/manufacturing|cost classification/i, "acc-manufacturing"],
    [/budget variance|cost/i, "acc-cost"],
    [/depreciation/i, "acc-depreciation"],
    [/stock valuation|FIFO|inventory/i, "acc-inventory"],
    [/debtors|bad debt/i, "acc-bad-debts"],
    [/trial balance|errors|suspicious ledger|auditor/i, "acc-errors"],
    [/final accounts|trading account/i, "acc-final-accounts"],
    [/control account|suspense/i, "acc-control-accounts"],
    [/incomplete records|single entry/i, "acc-incomplete-records"],
    [/consignment/i, "acc-consignment"],
    [/branch|departmental/i, "acc-branch"],
    [/public sector|government/i, "acc-public"],
    [/double entry|ledger/i, "acc-double-entry"],
    [/year-end adjustments/i, "acc-final-accounts"],
  ],
  agric: [
    [/soil profile/i, "agr-soil-formation"],
    [/soil pH|compost|fertil|fertility/i, "agr-soil-fertility"],
    [/soil/i, "agr-soil"],
    [/extension|farm survey|farmstead/i, "agr-extension"],
    [/economics|diminishing returns|agro-allied/i, "agr-economics"],
    [/crop classification|ecology and genetics/i, "agr-crop-classification"],
    [/nursery|seedbed|germination|land preparation/i, "agr-nursery"],
    [/plant population|propagation|maize production|planting|rainfall and yield/i, "agr-planting"],
    [/weed/i, "agr-weed"],
    [/pest/i, "agr-pests"],
    [/disease/i, "agr-diseases"],
    [/silage|storage|harvest/i, "agr-harvest-storage"],
    [/feed conversion|feed trial|nutrition/i, "agr-animal-nutrition"],
    [/incubat|reproduc|breeding|brooding/i, "agr-animal-repro"],
    [/anatomy|ruminant|animal production and health|egg production|layer|broiler|piggery|herd|ranch|livestock|poultry/i, "agr-livestock"],
    [/fish|fisheries|apiculture|apiary|bee/i, "agr-livestock"],
    [/farm power|mechani[sz]ation|tool|machinery/i, "agr-tools"],
    [/egg production economics|finance|insurance/i, "agr-finance"],
    [/crop husbandry|general agriculture|crop/i, "agr-crops"],
    [/agricultural technology/i, "agr-tools"],
    [/pig unit|stocking rate/i, "agr-livestock"],
  ],
  civic: [
    [/citizenship|nationalism|naturalization/i, "civ-citizenship"],
    [/human rights/i, "civ-rights"],
    [/democracy/i, "civ-democracy"],
    [/values|morality|integrity/i, "civ-values"],
    [/drug|health|road-accident/i, "civ-health"],
    [/budget/i, "civ-poverty"],
    [/census/i, "civ-poverty"],
    [/election|voting|voter/i, "civ-electoral"],
    [/rule of law|judiciary|judicial|ladder|wrongful detention|law and order/i, "civ-rule-law"],
    [/anti-corruption|fraud|corruption/i, "civ-anti-corruption"],
    [/trafficking|cultism/i, "civ-trafficking"],
    [/community development|cds|corper|civic engagement|participation|petition/i, "civ-civil-society"],
    [/separation of powers|arms|coat of arms|national symbols/i, "civ-arms"],
    [/constitution/i, "civ-constitution"],
    [/federalism/i, "civ-federalism"],
    [/foreign|international/i, "civ-foreign"],
    [/consumer/i, "civ-consumer"],
    [/public service|bureaucracy/i, "civ-public-service"],
    [/culture|integration/i, "civ-culture"],
    [/gender|youth/i, "civ-gender"],
    [/orderliness|peace|national security|crime/i, "civ-values"],
    [/civic duties|engagement/i, "civ-civil-society"],
  ],
  commerce: [
    [/foreign trade|import|export/i, "com-foreign"],
    [/insurance/i, "com-insurance"],
    [/warehous/i, "com-warehousing"],
    [/stock exchange|shares|capital market/i, "com-stock"],
    [/marketing|marketing mix|market share|price and demand/i, "com-marketing"],
    [/advert|sales campaign/i, "com-advertising"],
    [/transport/i, "com-transport"],
    [/communication|ICT/i, "com-communication"],
    [/tourism/i, "com-tourism"],
    [/cooperat/i, "com-coop"],
    [/bank|loan/i, "com-banking"],
    [/finance|interest|turnover|piece-rate/i, "com-finance"],
    [/business units|form of business|limited company|sole proprietorship|partnership|business environment/i, "com-business"],
    [/retail/i, "com-retail"],
    [/wholesal/i, "com-wholesale"],
    [/trade documents|purchase and sale|discount|mark-up|trading calculations/i, "com-business-docs"],
    [/contract|sale of goods|legal aspects/i, "com-contract"],
    [/negotiable/i, "com-negotiable"],
    [/tax/i, "com-tax"],
    [/short-run production|production decisions/i, "com-business"],
    [/aids to trade/i, "com-trade"],
    [/home trade|meaning and scope|trade/i, "com-trade"],
    [/money/i, "com-finance"],
    [/reorder|inventory/i, "com-warehousing"],
  ],
  crs: [
    [/creation|babel|fall/i, "crs-creation"],
    [/noah|patriarch|abraham|isaac|jacob|joseph/i, "crs-patriarchs"],
    [/exodus|wilderness|moses|passover/i, "crs-exodus"],
    [/david|solomon|kings|saul|divided kingdom|josiah|deborah|barak/i, "crs-kings"],
    [/prophet|elijah|elisha|amos|hosea|isaiah|jeremiah|malachi/i, "crs-prophets"],
    [/exile|return|daniel|nehemiah|ezra/i, "crs-exile-return"],
    [/jesus|ministry|parable|sermon|miracle|samaritan|sower/i, "crs-jesus-ministry"],
    [/passion|resurrection|death|via dolorosa/i, "crs-passion"],
    [/pentecost|acts|early church|upper room|peter at pentecost|gentile|saul/i, "crs-pentecost"],
    [/paul|epistle|letter/i, "crs-paul"],
    [/faith|prayer|forgiv/i, "crs-faith"],
    [/marriage|family|sexual/i, "crs-family"],
    [/work|wealth|poverty|greed|gehazi/i, "crs-work-wealth"],
    [/civil|authority|peace|justice/i, "crs-civil"],
    [/ethics|moral/i, "crs-ethics"],
    [/african|traditional/i, "crs-african-tradition"],
    [/church|mission|parish/i, "crs-church"],
    [/covenant/i, "crs-patriarchs"],
    [/leadership|obedience|disobedience/i, "crs-kings"],
    [/great confession/i, "crs-jesus-ministry"],
    [/mount carmel/i, "crs-prophets"],
    [/jerusalem.*walls/i, "crs-exile-return"],
  ],
  geography: [
    [/map|scale|contour|enlarg/i, "geo-mapwork"],
    [/survey|fieldwork|chain survey/i, "geo-fieldwork"],
    [/latitude|longitude|earth|planet|motion/i, "geo-earth-motions"],
    [/volcan|fold mountain|tectonic|earthquake|crust/i, "geo-tectonics"],
    [/rock/i, "geo-rocks"],
    [/denudation|weathering|erosion|mass movement/i, "geo-weathering"],
    [/river|discharge|flood|drainage/i, "geo-rivers"],
    [/coast|marine/i, "geo-coasts"],
    [/desert|arid|glacial/i, "geo-arid-glacial"],
    [/soil/i, "geo-soils"],
    [/vegetation|biome/i, "geo-biomes"],
    [/climate|weather|rainfall|temperature/i, "geo-weather-climate"],
    [/ecotourism|touris/i, "geo-transport-trade"],
    [/population|settlement|urban|census|residential/i, "geo-population"],
    [/economic|trade|industry|mining|dam|irrigation/i, "geo-economic"],
    [/transport/i, "geo-transport-trade"],
    [/nigeria|ecowas/i, "geo-nigeria"],
    [/water body|lake|ocean/i, "geo-physical"],
    [/practical geography/i, "geo-fieldwork"],
    [/water bodies/i, "geo-physical"],
    [/gradient/i, "geo-mapwork"],
  ],
  government: [
    [/constitution|amending/i, "gov-constitution"],
    [/federalism|intergovernmental|revenue/i, "gov-federalism"],
    [/arms|legislature|bill|legislation|judiciary|executive/i, "gov-institutions"],
    [/election|electoral|franchise|voter|poll|party primary|delegate/i, "gov-elections"],
    [/foreign|international|ecowas|president in a foreign/i, "gov-foreign-policy"],
    [/basic concept|sovereignty/i, "gov-basic"],
    [/ideolog/i, "gov-ideologies"],
    [/political culture|sociali[sz]/i, "gov-political-culture"],
    [/civil service|public admin|public corporation|parastatal/i, "gov-public-admin"],
    [/local government|local chairman/i, "gov-local"],
    [/party|political parties/i, "gov-party-systems"],
    [/pressure group|public opinion/i, "gov-pressure"],
    [/military/i, "gov-military"],
    [/colonial|nationalism|decolon|imperial/i, "gov-colonial"],
    [/constitutional development|clifford|lyttelton/i, "gov-constitutional-dev"],
    [/nigeria.*foreign/i, "gov-nigeria-foreign"],
    [/international organi[sz]ation/i, "gov-international"],
    [/democratic|democracy|separation of powers/i, "gov-democracy"],
    [/forms of government/i, "gov-basic"],
    [/proportional seat/i, "gov-electoral-systems"],
    [/section 188|removing a governor/i, "gov-constitution"],
    [/legislative seat/i, "gov-institutions"],
    [/pre-colonial|structures and systems/i, "gov-basic"],
    [/post-independence/i, "gov-colonial"],
    [/citizenship/i, "gov-basic"],
    [/census|opinion poll/i, "gov-electoral-systems"],
  ],
  literature: [
    [/drama|theatre|play|midsummer|fences|soliloquy|production/i, "lit-drama"],
    [/poetry|poem|stanza|scansion|elegy|praise-poet|versification|metre|meter/i, "lit-versification"],
    [/prose|novel|second class|wuthering|plot|narrative/i, "lit-prose"],
    [/figure|device|personification/i, "lit-figures"],
    [/african|oral|griot/i, "lit-african"],
    [/tragedy|tragic/i, "lit-tragedy"],
    [/satire/i, "lit-comedy-satire"],
    [/character/i, "lit-character"],
    [/setting|houses|atmosphere/i, "lit-setting"],
    [/theme/i, "lit-theme"],
    [/critic|unseen/i, "lit-criticism"],
    [/imagery|symbol/i, "lit-imagery"],
    [/sound|rhyme|alliteration/i, "lit-sound"],
    [/irony/i, "lit-irony"],
    [/diction|tone/i, "lit-diction"],
    [/prescribed|text/i, "lit-african"],
    [/let me die alone|chief yoko/i, "lit-drama"],
  ],
};

function topicSlugFor(subject, topic) {
  const rules = TOPIC_RULES[subject];
  const hit = rules.find(([re]) => re.test(topic));
  if (!hit) throw new Error(`Unmapped topic: ${subject} :: ${topic}`);
  return hit[1];
}

function clip(text, n) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}

function stepTitle(prompt) {
  const cleaned = String(prompt ?? "")
    .replace(/^(?:STEP|STAGE|PHASE)\s+\d+\s*[—–-]\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return clip(cleaned || "Move", 110);
}

function mapSteps(item) {
  const steps = item.steps.map((s) => {
    const options = Array.isArray(s.options) ? s.options : [];
    const correctIdx = Number.isInteger(s.correct_index)
      ? s.correct_index
      : options.findIndex((o) => o.correct);
    const correct = options[correctIdx];
    if (!correct) throw new Error(`${item.id}: step ${s.step_index} has no correct option`);
    const wrongOptions = options
      .filter((_, i) => i !== correctIdx)
      .slice(0, 2)
      .map((o) => {
        const text = clip(o.text, 220);
        return {
          title: clip(o.text, 64),
          content: text,
          why: clip(o.feedback || "This move fails the check for this step.", 420),
        };
      });
    const note = [correct.feedback, s.working]
      .map((x) => String(x ?? "").trim())
      .filter(Boolean)
      .filter((x, i, arr) => i === 0 || !arr[0].includes(x))
      .join(" ");
    return {
      title: stepTitle(s.prompt),
      kind: /[=₦%]|\d/.test(correct.text) ? "math" : "text",
      content: clip(correct.text, 320),
      note: clip(note || "The authored move is earned.", 520),
      wrong: wrongOptions,
    };
  });
  return steps;
}

function finalOptionsFromLastStep(item) {
  const last = item.steps[item.steps.length - 1];
  const options = Array.isArray(last.options) ? last.options : [];
  const labels = ["A", "B", "C", "D"];
  const mapped = options.map((o, i) => ({
    label: labels[i],
    text: clip(o.text, 240),
    correct: Boolean(o.correct),
  }));
  const answer = mapped.find((o) => o.correct)?.label;
  if (!answer) throw new Error(`${item.id}: no correct final option`);
  const correct = options.find((o) => o.correct);
  return {
    options: mapped.map(({ label, text }) => ({ label, text })),
    answer,
    explanation: clip(
      [correct?.feedback, item.on_complete].map((x) => String(x ?? "").trim()).filter(Boolean).join(" "),
      900
    ),
  };
}

function multiRow(item, subjectSlug, topicSlug, year, qnum) {
  const final = finalOptionsFromLastStep(item);
  return {
    subject_slug: subjectSlug,
    topic_slug: topicSlug,
    year,
    qnum,
    stem: String(item.scenario).trim(),
    options: final.options,
    answer: final.answer,
    explanation: final.explanation,
    kind: "multi",
    steps: mapSteps(item),
    difficulty: DIFFICULTY[item.difficulty] ?? 2,
  };
}

function singleRow(item, subjectSlug, topicSlug, year, qnum) {
  const labels = ["A", "B", "C", "D"];
  const options = (Array.isArray(item.options) ? item.options : []).map((text, i) => ({
    label: labels[i],
    text: String(text).trim(),
  }));
  const answer = labels[Number(item.correct_index)];
  if (!answer || !options.some((o) => o.label === answer)) {
    throw new Error(`${item.id}: invalid answer index`);
  }
  return {
    subject_slug: subjectSlug,
    topic_slug: topicSlug,
    year,
    qnum,
    stem: String(item.question).trim(),
    options,
    answer,
    explanation: String(item.explanation).trim(),
    kind: "single",
    steps: null,
    difficulty: DIFFICULTY[item.difficulty] ?? 2,
  };
}

async function rest(pathname, init = {}) {
  if (!SB_URL || !SB_KEY) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local");
  const res = await fetch(`${REST}/${pathname}`, {
    ...init,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`${pathname}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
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

function sqlString(value) {
  if (value == null) return "null";
  const s = String(value);
  if (s.includes("$q$")) return `'${s.replace(/'/g, "''")}'`;
  return `$q$${s}$q$`;
}

function sqlJson(value) {
  return `${sqlString(JSON.stringify(value))}::jsonb`;
}

function sqlRow(r) {
  return `(${sqlString(r.subject_slug)}, ${sqlString(r.topic_slug)}, ${r.year}, ${r.qnum}, ${sqlString(r.stem)}, ${sqlJson(r.options)}, ${sqlString(r.answer)}, ${sqlString(r.explanation)}, ${sqlString(r.kind)}, ${r.steps ? sqlJson(r.steps) : "null"}, ${r.difficulty})`;
}

async function main() {
  if (!fs.existsSync(sourcePath)) throw new Error(`Missing resource zip JSON at ${sourcePath}`);
  const data = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  if (!Array.isArray(data.single_step) || !Array.isArray(data.multi_step)) {
    throw new Error("Source JSON is missing single_step/multi_step arrays");
  }

  /* Validate topic slugs exist in the DB for each subject. */
  const dbTopics = await allPages("topics?select=slug,subject_slug");
  const validTopics = new Map();
  for (const t of dbTopics) {
    if (!validTopics.has(t.subject_slug)) validTopics.set(t.subject_slug, new Set());
    validTopics.get(t.subject_slug).add(t.slug);
  }
  for (const [name, slug] of Object.entries(SUBJECT_BY_NAME)) {
    const rules = TOPIC_RULES[slug] ?? [];
    for (const [, topicSlug] of rules) {
      if (!validTopics.get(slug)?.has(topicSlug)) {
        throw new Error(`Topic slug ${topicSlug} does not exist for subject ${slug}`);
      }
    }
    const items = [...data.single_step, ...data.multi_step].filter((q) => q.subject === name);
    if (!items.length) throw new Error(`No resource rows for ${name}`);
  }

  /* Read existing rows for these subjects/years (and stems for idempotence). */
  const existingRows = [];
  for (const subject of SUBJECTS) {
    const rows = await allPages(
      `questions?select=id,subject_slug,topic_slug,year,qnum,kind,stem&subject_slug=eq.${subject}&year=gte.2020&year=lte.2024&order=year.asc,qnum.asc`
    );
    existingRows.push(...rows);
  }
  const byYear = new Map();
  const existingStems = new Set();
  for (const r of existingRows) {
    const key = `${r.subject_slug}|${r.year}`;
    if (!byYear.has(key)) byYear.set(key, { maxQnum: 0, count: 0 });
    const cell = byYear.get(key);
    cell.maxQnum = Math.max(cell.maxQnum, Number(r.qnum) || 0);
    cell.count += 1;
    existingStems.add(`${r.subject_slug}|${r.year}|${String(r.stem).trim()}`);
  }

  const rows = [];
  const skipped = { single: 0, multi: 0 };
  const perSubjectYear = {};

  for (const subject of SUBJECTS) {
    const subjectName = Object.entries(SUBJECT_BY_NAME).find(([, s]) => s === subject)?.[0];
    if (!subjectName) throw new Error(`Unknown subject slug ${subject}`);
    for (const year of YEARS) {
      const key = `${subject}|${year}`;
      const cell = byYear.get(key) ?? { maxQnum: 0, count: 0 };
      let nextQnum = cell.maxQnum + 1;
      const singles = data.single_step
        .filter((q) => q.subject === subjectName && q.years.includes(year))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));
      const multis = data.multi_step
        .filter((q) => q.subject === subjectName && q.years.includes(year))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)));

      let addedSingle = 0;
      let addedMulti = 0;
      for (const item of singles) {
        const stem = String(item.question).trim();
        if (existingStems.has(`${subject}|${year}|${stem}`)) {
          skipped.single += 1;
          continue;
        }
        const topicSlug = topicSlugFor(subject, item.topic);
        rows.push(singleRow(item, subject, topicSlug, year, nextQnum++));
        existingStems.add(`${subject}|${year}|${stem}`);
        addedSingle += 1;
      }
      for (const item of multis) {
        const stem = String(item.scenario).trim();
        if (existingStems.has(`${subject}|${year}|${stem}`)) {
          skipped.multi += 1;
          continue;
        }
        const topicSlug = topicSlugFor(subject, item.topic);
        rows.push(multiRow(item, subject, topicSlug, year, nextQnum++));
        existingStems.add(`${subject}|${year}|${stem}`);
        addedMulti += 1;
      }
      perSubjectYear[key] = { addedSingle, addedMulti, total: addedSingle + addedMulti };
    }
  }

  const bySubject = {};
  for (const r of rows) {
    bySubject[r.subject_slug] ??= { single: 0, multi: 0 };
    bySubject[r.subject_slug][r.kind] += 1;
  }
  const multiSteps = rows.filter((r) => r.kind === "multi").reduce((n, r) => n + r.steps.length, 0);

  console.log(`source: ${path.relative(root, sourcePath)}`);
  console.log(`existing 2020–2024 rows for 8 subjects: ${existingRows.length}`);
  console.log(`rows to insert: ${rows.length} (step rows: ${multiSteps})`);
  console.log(`skipped duplicates: single ${skipped.single}, multi ${skipped.multi}`);
  for (const s of SUBJECTS) {
    const c = bySubject[s] ?? { single: 0, multi: 0 };
    const years = YEARS.map((y) => `${y}:${perSubjectYear[`${s}|${y}`]?.total ?? 0}`).join(" ");
    console.log(`  ${s.padEnd(11)} single=${String(c.single).padStart(3)} multi=${String(c.multi).padStart(2)}  ${years}`);
  }

  /* Sanity: every year × subject has coverage after import. */
  for (const s of SUBJECTS) {
    for (const y of YEARS) {
      const existingCount = existingRows.filter((r) => r.subject_slug === s && r.year === y).length;
      const added = perSubjectYear[`${s}|${y}`]?.total ?? 0;
      if (existingCount + added < 30) {
        throw new Error(`Coverage gap: ${s} ${y} has only ${existingCount + added} questions`);
      }
    }
  }

  if (SQL_OUT) {
    const lines = [
      "-- 2020–2024 resource pack for the 8 newer subjects.",
      "-- Generated by scripts/apply-resource-2020-2024.mjs; do not edit by hand.",
      "-- Safe to re-run only against a DB without these rows (script skips existing stems).",
      "",
    ];
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      lines.push(
        "insert into public.questions (subject_slug, topic_slug, year, qnum, stem, options, answer, explanation, kind, steps, difficulty) values",
        batch.map(sqlRow).join(",\n") + ";",
        ""
      );
    }
    fs.writeFileSync(SQL_OUT, lines.join("\n"), "utf8");
    console.log(`SQL dump: ${path.relative(root, SQL_OUT)}`);
  }

  if (!GO) {
    console.log("Dry run only. Pass --go to write to Supabase.");
    return;
  }
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 40) {
    const batch = rows.slice(i, i + 40);
    await rest("questions", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(batch),
    });
    inserted += batch.length;
    if (inserted % 200 === 0 || inserted === rows.length) {
      console.log(`  inserted ${inserted}/${rows.length}`);
    }
  }
  console.log(`Done: inserted ${inserted} rows.`);
}

main().catch((err) => {
  console.error(String(err?.stack || err));
  process.exit(1);
});
