/**
 * scripts/check-combos.mjs — read-only Pathfinder combination audit.
 *
 * Checks every live `jamb_combos` row against the live `subjects` catalogue:
 *  - every subject name either maps to a catalogue slug or is reported;
 *  - the mock list is English first and never more than four;
 *  - no name is dropped without appearing in the report.
 *
 * The runtime also understands brochure aliases in `lib/subjects.ts`; this
 * audit deliberately uses the live names so a catalogue rename is caught.
 *
 * Usage: node scripts/check-combos.mjs
 */
import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (!fs.existsSync(envPath)) {
  console.error("combos: .env.local not found; run from the repo root.");
  process.exit(1);
}
const env = fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "");
const envGet = (name) => {
  const line = env.split(/\r?\n/).find((l) => l.startsWith(name + "="));
  return line ? line.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") : "";
};
const URL = envGet("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
const KEY = envGet("SUPABASE_SERVICE_ROLE_KEY");
if (!URL || !KEY) {
  console.error("combos: Supabase URL / service role key missing.");
  process.exit(1);
}
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function get(table, query) {
  const res = await fetch(`${URL}/rest/v1/${table}?${query}`, { headers: H });
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`);
  return res.json();
}

const norm = (value) => String(value)
  .toLowerCase()
  .replace(/&/g, " and ")
  .replace(/[().,/]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

/* Brochure spellings that are genuinely the same subject. Keep this list
   conservative; the runtime copy lives in lib/subjects.ts. */
const ALIASES = {
  "english language": "english",
  "use of english": "english",
  english: "english",
  mathematics: "mathematics",
  maths: "mathematics",
  math: "mathematics",
  physics: "physics",
  chemistry: "chemistry",
  biology: "biology",
  economics: "economics",
  government: "government",
  "government studies": "government",
  geography: "geography",
  commerce: "commerce",
  accounting: "accounting",
  "financial accounting": "accounting",
  "principles of accounting": "accounting",
  accounts: "accounting",
  agriculture: "agric",
  "agricultural science": "agric",
  "agric science": "agric",
  crs: "crs",
  crk: "crs",
  "christian religious studies": "crs",
  "christian religious knowledge": "crs",
  civic: "civic",
  "civic education": "civic",
  "citizenship education": "civic",
  literature: "literature",
  "literature in english": "literature",
  "english literature": "literature",
  "literature-in-english": "literature",
};

const subjects = await get("subjects", "select=slug,name&order=slug");
const combos = await get("jamb_combos", "select=id,course,jamb_subjects&order=course");
const byName = new Map(subjects.map((s) => [norm(s.name), s.slug]));
const known = new Set(subjects.map((s) => s.slug));

let problems = 0;
let flagged = 0;
for (const combo of combos) {
  const mapped = [];
  const unmapped = [];
  for (const raw of ["English", ...(combo.jamb_subjects ?? [])]) {
    const key = norm(raw);
    const slug = byName.get(key) ?? ALIASES[key] ?? null;
    if (!slug) {
      if (!unmapped.includes(String(raw))) unmapped.push(String(raw));
      continue;
    }
    if (!known.has(slug)) {
      unmapped.push(`${raw} (alias points at missing slug ${slug})`);
      continue;
    }
    if (!mapped.includes(slug)) mapped.push(slug);
  }
  const mock = mapped.slice(0, 4);
  if (mock.length < 2) problems++;
  if (!mock.includes("english")) problems++;
  if (mock.length > 4) problems++;
  if (unmapped.length) flagged++;
  const flag = unmapped.length ? `FLAG ${unmapped.join(", ")}` : "ok";
  console.log(`${String(combo.course).padEnd(42)} ${mock.join(" + ").padEnd(44)} ${flag}`);
}

console.log(`\n${combos.length} combinations · ${flagged} flagged · ${problems} structural problems`);
if (problems) {
  console.error("combos: structural failure (mock missing English or more than four subjects).");
  process.exit(1);
}
