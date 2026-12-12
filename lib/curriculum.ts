/**
 * The expanded catalogue map.
 *
 * The six original subjects (biology, chemistry, economics, English,
 * mathematics, physics) keep their unprefixed topic slugs. The eight new
 * subjects use a short subject prefix so a topic slug is globally unique —
 * `topics.slug` is a primary key, not a (subject, slug) pair.
 *
 * This file is the single source of truth for the UI's subject ordering,
 * colours and short descriptions. `supabase/curriculum-v2.sql` carries the
 * same records to Postgres; if you add a subject here, add it there too.
 */

export type CurriculumSubject = {
  slug: string;
  name: string;
  short: string;
  blurb: string;
  color: string;
  group: "Science" | "Arts" | "Commercial" | "Social science" | "Agriculture";
  topics: { slug: string; name: string; blurb: string }[];
};

export const NEW_SUBJECTS: CurriculumSubject[] = [
  {
    slug: "government",
    name: "Government",
    short: "Govt",
    blurb: "Constitutions, federalism, institutions, elections and the foreign-policy map.",
    color: "#7c5cff",
    group: "Social science",
    topics: [
      { slug: "gov-constitution", name: "Constitution & Constitutionalism", blurb: "Rigid and flexible constitutions, amendments, supremacy." },
      { slug: "gov-federalism", name: "Federalism & Local Government", blurb: "Division of powers, state creation, revenue allocation." },
      { slug: "gov-institutions", name: "Institutions of Government", blurb: "Legislature, executive, judiciary, separation of powers." },
      { slug: "gov-elections", name: "Elections & Political Parties", blurb: "INEC, voting systems, party systems, pressure groups." },
      { slug: "gov-foreign-policy", name: "Foreign Policy & International Organisations", blurb: "ECOWAS, AU, the UN and Nigeria's Africa-centred doctrine." },
    ],
  },
  {
    slug: "literature",
    name: "Literature in English",
    short: "Lit",
    blurb: "Drama, poetry, prose, literary devices and the African oral tradition.",
    color: "#d94f70",
    group: "Arts",
    topics: [
      { slug: "lit-drama", name: "Drama", blurb: "Tragedy, comedy, soliloquy, chorus and stagecraft." },
      { slug: "lit-poetry", name: "Poetry", blurb: "Metre, rhyme, imagery, tone and the closed reading." },
      { slug: "lit-prose", name: "Prose", blurb: "Narrative voice, plot, character, setting and theme." },
      { slug: "lit-devices", name: "Literary Devices", blurb: "Metaphor, irony, metonymy, alliteration and effect." },
      { slug: "lit-african", name: "African Literature & Oral Tradition", blurb: "Folktales, praise poetry, proverbs and the African stage." },
    ],
  },
  {
    slug: "geography",
    name: "Geography",
    short: "Geo",
    blurb: "Map work, landforms, climate, population and the geography of Nigeria.",
    color: "#1f9d8b",
    group: "Social science",
    topics: [
      { slug: "geo-mapwork", name: "Map Work & Scale", blurb: "Scale, gradient, contours, bearings and cross-sections." },
      { slug: "geo-physical", name: "Physical Geography", blurb: "Plate tectonics, weathering, rivers, coasts and landforms." },
      { slug: "geo-climate", name: "Climate & Vegetation", blurb: "Latitude, pressure belts, winds and Nigerian seasons." },
      { slug: "geo-population", name: "Population & Settlement", blurb: "Pyramids, migration, density, urbanisation and land use." },
      { slug: "geo-economic", name: "Economic & Regional Geography", blurb: "Agriculture, minerals, industry, trade and resources." },
    ],
  },
  {
    slug: "commerce",
    name: "Commerce",
    short: "Comm",
    blurb: "Trade, business units, finance, insurance and the marketing mix.",
    color: "#b7791f",
    group: "Commercial",
    topics: [
      { slug: "com-trade", name: "Trade & Distribution", blurb: "Home and foreign trade, wholesalers, retailers, channels." },
      { slug: "com-business", name: "Business Units", blurb: "Sole proprietorship, partnership, companies and cooperatives." },
      { slug: "com-finance", name: "Business Finance", blurb: "Capital, working capital, cash books and credit." },
      { slug: "com-insurance", name: "Insurance & Risk", blurb: "Indemnity, insurable interest, marine, fire and life." },
      { slug: "com-marketing", name: "Marketing", blurb: "The four Ps, segmentation, branding and consumer choice." },
    ],
  },
  {
    slug: "accounting",
    name: "Financial Accounting",
    short: "Accounts",
    blurb: "Double entry, final accounts, partnerships, cost and public-sector accounts.",
    color: "#4b7bec",
    group: "Commercial",
    topics: [
      { slug: "acc-double-entry", name: "Double Entry & Ledgers", blurb: "Debits, credits, the accounting equation and the trial balance." },
      { slug: "acc-final-accounts", name: "Final Accounts", blurb: "Trading, profit and loss, depreciation and the balance sheet." },
      { slug: "acc-partnership", name: "Partnership Accounts", blurb: "Appropriation, capital and current accounts, admission." },
      { slug: "acc-cost", name: "Cost & Management Accounting", blurb: "Prime cost, overheads, break-even and marginal costing." },
      { slug: "acc-public", name: "Public Sector Accounting", blurb: "Fund accounting, budgets, recurrent and capital expenditure." },
    ],
  },
  {
    slug: "agric",
    name: "Agricultural Science",
    short: "Agric",
    blurb: "Soil, crops, livestock, farm economics and extension practice.",
    color: "#5a9e3a",
    group: "Agriculture",
    topics: [
      { slug: "agr-soil", name: "Soil Science", blurb: "Texture, pH, humus, erosion and soil conservation." },
      { slug: "agr-crops", name: "Crop Production", blurb: "Germination, spacing, rotation, pests and harvesting." },
      { slug: "agr-livestock", name: "Livestock Production", blurb: "Ruminant digestion, breeding, health and housing." },
      { slug: "agr-economics", name: "Farm Economics", blurb: "Records, costs, revenue, diminishing returns and marketing." },
      { slug: "agr-extension", name: "Extension & Rural Development", blurb: "Demonstration, diffusion, cooperatives and rural credit." },
    ],
  },
  {
    slug: "crs",
    name: "Christian Religious Studies",
    short: "CRS",
    blurb: "Old and New Testament themes, Christian ethics and African religious context.",
    color: "#8e6bbf",
    group: "Arts",
    topics: [
      { slug: "crs-old-testament", name: "Old Testament", blurb: "Covenant, law, prophets, kings and the exile." },
      { slug: "crs-new-testament", name: "New Testament", blurb: "The Gospels, parables, passion, Pentecost and Paul." },
      { slug: "crs-ethics", name: "Christian Ethics", blurb: "Love, forgiveness, stewardship, work and justice." },
      { slug: "crs-african-tradition", name: "African Traditional Religion", blurb: "Supreme Being, ancestors, libation, divination and marriage." },
      { slug: "crs-church", name: "Church History & Mission", blurb: "Pentecost, martyrdom, councils, missions and growth." },
    ],
  },
  {
    slug: "civic",
    name: "Civic Education",
    short: "Civic",
    blurb: "Citizenship, rights, democracy, national values and public health.",
    color: "#e07a2f",
    group: "Social science",
    topics: [
      { slug: "civ-citizenship", name: "Citizenship", blurb: "Birth, registration, naturalisation and civic duties." },
      { slug: "civ-rights", name: "Human Rights & Rule of Law", blurb: "Fundamental rights, limitations, UDHR and remedies." },
      { slug: "civ-democracy", name: "Democracy & Governance", blurb: "Elections, separation of powers, accountability." },
      { slug: "civ-values", name: "National Values & Integrity", blurb: "Honesty, discipline, patriotism and social responsibility." },
      { slug: "civ-health", name: "Public Health & Safety", blurb: "HIV/AIDS, malaria, drug abuse, first aid and road safety." },
    ],
  },
];

/** The original six, in the order the product has always used. */
export const CORE_SUBJECTS = [
  { slug: "biology", name: "Biology", color: "#30b0c7" },
  { slug: "chemistry", name: "Chemistry", color: "#34c759" },
  { slug: "economics", name: "Economics", color: "#c8f55b" },
  { slug: "english", name: "English Language", color: "#ff9500" },
  { slug: "mathematics", name: "Mathematics", color: "#5e5ce6" },
  { slug: "physics", name: "Physics", color: "#0071e3" },
] as const;

export const ALL_SUBJECTS = [
  ...CORE_SUBJECTS.map((s) => ({ ...s, short: s.name, group: "Science" as const })),
  ...NEW_SUBJECTS.map((s) => ({ slug: s.slug, name: s.name, short: s.short, color: s.color, group: s.group })),
];

export const SUBJECT_NAME: Record<string, string> = Object.fromEntries(
  ALL_SUBJECTS.map((s) => [s.slug, s.name])
);

/** Subjects whose constructive questions are read as a reasoning path, not a 3D build. */
export const TEXT_STEP_SUBJECTS = new Set([
  "government",
  "literature",
  "commerce",
  "accounting",
  "crs",
  "civic",
]);

/** Human-friendly group order for the landing page and filters. */
export const GROUP_ORDER = ["Science", "Social science", "Commercial", "Arts", "Agriculture"] as const;

export function subjectGroup(slug: string): string {
  return ALL_SUBJECTS.find((s) => s.slug === slug)?.group ?? "Science";
}

export function subjectColor(slug: string): string {
  return ALL_SUBJECTS.find((s) => s.slug === slug)?.color ?? "#0071e3";
}
