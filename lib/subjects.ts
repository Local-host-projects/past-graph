/**
 * One canonical subject registry for Pathfinder, Practice and Mock.
 *
 * `lib/curriculum.ts` is the catalogue. This module adds the brochure aliases
 * a JAMB combination row can use, and never silently drops a name it cannot
 * map: the caller receives the unmapped names so the UI can say so plainly.
 */
import { ALL_SUBJECTS, SUBJECT_NAME } from "./curriculum";

const norm = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[().,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Extra spellings that appear in JAMB combination rows. Keep this list
 *  conservative: a near-miss (Further Mathematics vs Mathematics, Business
 *  Studies vs Commerce) is left unmapped on purpose and shown to the reader. */
const EXTRA_ALIASES: Record<string, string[]> = {
  english: ["english language", "use of english", "english"],
  mathematics: ["mathematics", "maths", "math", "general mathematics"],
  physics: ["physics"],
  chemistry: ["chemistry"],
  biology: ["biology"],
  economics: ["economics"],
  government: ["government", "government studies"],
  literature: ["literature", "literature in english", "english literature", "literature-in-english"],
  geography: ["geography"],
  commerce: ["commerce"],
  accounting: ["accounting", "financial accounting", "principles of accounting", "accounts"],
  agric: ["agricultural science", "agriculture", "agric science"],
  crs: ["christian religious studies", "christian religious knowledge", "crs", "crk"],
  civic: ["civic education", "civic", "citizenship education"],
};

export const ALIAS_TO_SLUG: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const subject of ALL_SUBJECTS) {
    map[norm(subject.name)] = subject.slug;
    map[norm(subject.short)] = subject.slug;
  }
  for (const [slug, aliases] of Object.entries(EXTRA_ALIASES)) {
    for (const alias of aliases) map[norm(alias)] = slug;
  }
  return map;
})();

export function subjectSlugFromName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  return ALIAS_TO_SLUG[norm(raw)] ?? null;
}

/** English is compulsory and always leads the mock. */
export const COMBO_ORDER = ["english", ...ALL_SUBJECTS.map((s) => s.slug).filter((s) => s !== "english")];

export const MOCK_SUBJECT_LIMIT = 4;

export type ComboMapping = {
  /** every mapped subject, in the order the combination listed them */
  all: string[];
  /** the four the mock will open, English first */
  mock: string[];
  /** names the registry does not know; never silently discarded */
  unmapped: string[];
};

export function comboToSlugs(subjects: unknown[]): ComboMapping {
  const all: string[] = [];
  const unmapped: string[] = [];
  const source = Array.isArray(subjects) ? subjects : [];
  for (const raw of ["english", ...source]) {
    const slug = subjectSlugFromName(raw);
    if (!slug) {
      const name = typeof raw === "string" ? raw.trim() : String(raw ?? "").trim();
      if (name && norm(name) !== "english" && !unmapped.includes(name)) unmapped.push(name);
      continue;
    }
    if (!all.includes(slug)) all.push(slug);
  }
  return {
    all,
    mock: all.slice(0, MOCK_SUBJECT_LIMIT),
    unmapped,
  };
}

export function comboSubjectNames(slugs: string[]): string[] {
  return slugs.map((slug) => SUBJECT_NAME[slug] ?? slug);
}
