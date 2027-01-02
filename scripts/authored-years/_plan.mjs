/**
 * Plan for the original 2000–2019 / 2026 authored practice expansion.
 *
 * The eight newer subjects cover 2020–2025 already; Economics covers 2021–2025.
 * This expansion authors original Past Graph practice items for the missing
 * earlier years plus a 2026 paper for every subject. Questions are practice
 * material, not verbatim JAMB papers.
 */
export const PER_YEAR = 30;

export const CORE_SUBJECTS = ["biology", "chemistry", "english", "mathematics", "physics"];

export const MISSING_YEAR_SUBJECTS = [
  "accounting",
  "agric",
  "civic",
  "commerce",
  "crs",
  "economics",
  "geography",
  "government",
  "literature",
];

export const ALL_SUBJECTS = [
  "accounting",
  "agric",
  "biology",
  "chemistry",
  "civic",
  "commerce",
  "crs",
  "economics",
  "english",
  "geography",
  "government",
  "literature",
  "mathematics",
  "physics",
];

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const YEARS_BY_SUBJECT = Object.fromEntries(
  ALL_SUBJECTS.map((slug) => {
    const years = [];
    if (MISSING_YEAR_SUBJECTS.includes(slug)) {
      if (slug === "economics") years.push(...range(2000, 2020));
      else years.push(...range(2000, 2019));
    }
    years.push(2026);
    return [slug, years];
  })
);

/** Subject slug -> years expected from the authored modules. */
export const EXPECTED_YEARS = YEARS_BY_SUBJECT;

/** Total expected authored rows. */
export const EXPECTED_TOTAL = Object.values(EXPECTED_YEARS).reduce(
  (sum, years) => sum + years.length * PER_YEAR,
  0
);

export const SUBJECT_NAMES = {
  accounting: "Financial Accounting",
  agric: "Agricultural Science",
  biology: "Biology",
  chemistry: "Chemistry",
  civic: "Civic Education",
  commerce: "Commerce",
  crs: "Christian Religious Studies",
  economics: "Economics",
  english: "English Language",
  geography: "Geography",
  government: "Government",
  literature: "Literature in English",
  mathematics: "Mathematics",
  physics: "Physics",
};
