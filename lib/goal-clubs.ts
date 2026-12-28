/**
 * Goal clubs (prompt-driven clubs).
 *
 * A learner types what they want to master. We keep the prompt's meaningful
 * words in a shareable slug (`goal--<words>--<hash>`), then derive 2–3 real
 * topics from the question-bank catalogue and blend complete questions across
 * them. Derivation is deterministic and works on the server with or without
 * a service-role key, so a shared goal link always rebuilds the same club.
 */

import type { ClubGroup, ClubGroupData, ClubQuestion } from "./clubs";
import type { Step } from "./types";

export type GoalTopic = {
  /** stable `<subject>|<topic>` key */
  key: string;
  subject: string;
  subjectName: string;
  topic: string;
  topicName: string;
  count: number;
  /** prompt words that pulled this topic in */
  matched: string[];
};

export type GoalClubGroup = {
  slug: string;
  title: string;
  /** real prompt when known (create response / stored row); else words from the slug */
  prompt: string;
  tokens: string[];
  topics: GoalTopic[];
  questionCount: number;
  /** complete questions blended into this club's playlist */
  blendedCount?: number;
  createdAt?: string;
};

/** A complete question: hidden answer key is shipped so the goal feed can
    mark options and explain at once, like the main practice feed. */
export type GoalClubQuestion = ClubQuestion & {
  answer: string;
  explanation: string;
  steps?: Step[] | null;
  is_free?: boolean;
};

/** GET /api/clubs/group?group=goal--... payload. */
export type GoalClubRoomData = Omit<ClubGroupData, "questions"> & {
  goal: GoalClubGroup;
  questions: GoalClubQuestion[];
};

export type GoalClubQuestionOption = { label: string; text: string };

export const GOAL_SLUG_PREFIX = "goal--";
export const GOAL_MAX_TOPICS = 3;
export const GOAL_WANT_QUESTIONS = 10;

const STOP = new Set([
  "a", "an", "the", "i", "im", "i'm", "me", "my", "we", "our", "you", "your", "it", "its",
  "to", "of", "in", "on", "at", "for", "with", "and", "or", "but", "about", "into", "from",
  "want", "wants", "would", "like", "need", "needs", "help", "please", "can", "could",
  "should", "how", "do", "does", "did", "make", "get", "getting", "got", "better", "good",
  "great", "master", "mastering", "learn", "learning", "study", "studying", "revise",
  "revising", "revision", "practice", "practise", "practicing", "prepare", "preparing",
  "prep", "exam", "exams", "test", "tests", "jamb", "utme", "waec", "neco", "question",
  "questions", "topic", "topics", "subject", "subjects", "class", "course", "thing",
  "things", "really", "very", "some", "more", "most", "all", "also", "just", "that",
  "this", "these", "those", "is", "are", "was", "were", "be", "been", "being", "as",
  "by", "so", "if", "then", "than", "up", "out", "over", "under", "again", "new",
  "understand", "understanding", "improve", "improving", "weak", "strong", "well",
  "start", "starting", "begin", "beginner", "advanced", "basics", "basic", "full",
  "complete", "whole", "entire", "today", "now",
]);

/** token → topic keys in the bank. Keys are `<subject>|<topic>`. */
const ALIASES: Record<string, string[]> = {
  /* Biology */
  photosynthesis: ["biology|cellular-processes", "biology|systems"],
  respiration: ["biology|systems", "biology|bio-respiration", "biology|cellular-processes"],
  breathing: ["biology|systems", "biology|bio-respiration"],
  gaseous: ["biology|systems", "biology|bio-respiration"],
  digestion: ["biology|systems", "biology|bio-nutrition"],
  nutrition: ["biology|systems", "biology|bio-nutrition"],
  circulation: ["biology|systems"],
  blood: ["biology|systems"],
  heart: ["biology|systems"],
  ecology: ["biology|ecology"],
  ecosystem: ["biology|ecology"],
  environment: ["biology|ecology", "chemistry|chem-environment"],
  succession: ["biology|ecology", "biology|bio-succession"],
  nutrient: ["biology|ecology", "biology|bio-succession"],
  genetics: ["biology|genetics"],
  heredity: ["biology|genetics"],
  inheritance: ["biology|genetics"],
  dna: ["biology|genetics"],
  variation: ["biology|genetics", "biology|evolution"],
  evolution: ["biology|evolution"],
  adaptation: ["biology|evolution"],
  reproduction: ["biology|reproduction"],
  growth: ["biology|reproduction", "biology|bio-growth-development"],
  development: ["biology|reproduction", "biology|bio-growth-development"],
  cell: ["biology|cell-structure", "biology|cellular-processes"],
  cells: ["biology|cell-structure", "biology|cellular-processes"],
  microscopy: ["biology|cell-structure"],
  mitosis: ["biology|cellular-processes", "biology|bio-cell-division"],
  meiosis: ["biology|genetics", "biology|bio-cell-division"],
  enzymes: ["biology|cellular-processes"],
  osmosis: ["biology|cellular-processes", "biology|bio-transport"],
  diffusion: ["biology|cellular-processes", "biology|bio-transport"],
  excretion: ["biology|excretion-nerve"],
  coordination: ["biology|excretion-nerve"],
  nervous: ["biology|excretion-nerve"],
  hormones: ["biology|excretion-nerve", "biology|bio-plant-hormones"],
  homeostasis: ["biology|excretion-nerve", "biology|bio-homeostasis"],
  immunity: ["biology|bio-immunity"],
  microorganisms: ["biology|bio-microorganisms"],
  disease: ["biology|bio-microorganisms"],
  classification: ["biology|bio-classification"],
  biotechnology: ["biology|bio-biotech"],
  "genetic-engineering": ["biology|bio-biotech"],
  transport: ["biology|bio-transport", "biology|systems"],

  /* Chemistry */
  titration: ["chemistry|acids-bases", "chemistry|stoichiometry"],
  acid: ["chemistry|acids-bases"],
  acids: ["chemistry|acids-bases"],
  base: ["chemistry|acids-bases"],
  bases: ["chemistry|acids-bases"],
  salt: ["chemistry|acids-bases"],
  salts: ["chemistry|acids-bases"],
  ph: ["chemistry|acids-bases"],
  neutralisation: ["chemistry|acids-bases"],
  neutralization: ["chemistry|acids-bases"],
  mole: ["chemistry|stoichiometry"],
  moles: ["chemistry|stoichiometry"],
  molarity: ["chemistry|stoichiometry"],
  stoichiometry: ["chemistry|stoichiometry"],
  gas: ["chemistry|stoichiometry", "chemistry|chem-states"],
  gases: ["chemistry|stoichiometry", "chemistry|chem-states"],
  organic: ["chemistry|organic"],
  hydrocarbon: ["chemistry|organic"],
  hydrocarbons: ["chemistry|organic"],
  alkane: ["chemistry|organic"],
  alkanes: ["chemistry|organic"],
  alkene: ["chemistry|organic"],
  alkenes: ["chemistry|organic"],
  alcohol: ["chemistry|organic"],
  alcohols: ["chemistry|organic"],
  isomerism: ["chemistry|organic"],
  redox: ["chemistry|redox-electrochem"],
  kinetics: ["chemistry|rates-equilibrium", "physics|kinematics"],
  thermodynamics: ["chemistry|chem-energetics", "physics|fluids-heat"],
  oxidation: ["chemistry|redox-electrochem"],
  reduction: ["chemistry|redox-electrochem"],
  electrolysis: ["chemistry|redox-electrochem"],
  electrochemistry: ["chemistry|redox-electrochem"],
  electrode: ["chemistry|redox-electrochem"],
  periodic: ["chemistry|periodicity-bonding"],
  periodicity: ["chemistry|periodicity-bonding"],
  bonding: ["chemistry|periodicity-bonding"],
  bond: ["chemistry|periodicity-bonding"],
  atomic: ["chemistry|atomic-structure"],
  atom: ["chemistry|atomic-structure"],
  atoms: ["chemistry|atomic-structure"],
  electron: ["chemistry|atomic-structure"],
  electrons: ["chemistry|atomic-structure"],
  rate: ["chemistry|rates-equilibrium"],
  rates: ["chemistry|rates-equilibrium"],
  equilibrium: ["chemistry|rates-equilibrium"],
  separation: ["chemistry|separation"],
  distillation: ["chemistry|separation"],
  chromatography: ["chemistry|separation"],
  metals: ["chemistry|metals-nonmetals", "chemistry|chem-metals-extraction"],
  metal: ["chemistry|metals-nonmetals"],
  alloys: ["chemistry|chem-metals-extraction"],
  energetics: ["chemistry|chem-energetics"],
  enthalpy: ["chemistry|chem-energetics"],
  radioactivity: ["chemistry|chem-nuclear", "physics|modern-physics"],
  polymers: ["chemistry|chem-polymers"],
  water: ["chemistry|chem-water"],

  /* Physics */
  projectile: ["physics|kinematics"],
  projectiles: ["physics|kinematics"],
  kinematics: ["physics|kinematics"],
  motion: ["physics|kinematics", "physics|phys-gravitation"],
  velocity: ["physics|kinematics"],
  acceleration: ["physics|kinematics"],
  force: ["physics|dynamics"],
  forces: ["physics|dynamics"],
  newton: ["physics|dynamics"],
  dynamics: ["physics|dynamics"],
  friction: ["physics|dynamics"],
  ohms: ["physics|electricity"],
  ohm: ["physics|electricity"],
  circuit: ["physics|electricity"],
  circuits: ["physics|electricity"],
  electricity: ["physics|electricity"],
  resistor: ["physics|electricity"],
  resistors: ["physics|electricity"],
  current: ["physics|electricity"],
  voltage: ["physics|electricity"],
  waves: ["physics|waves-sound"],
  wave: ["physics|waves-sound"],
  sound: ["physics|waves-sound"],
  heat: ["physics|fluids-heat"],
  fluids: ["physics|fluids-heat"],
  pressure: ["physics|fluids-heat", "government|gov-pressure"],
  optics: ["physics|light-optics"],
  light: ["physics|light-optics"],
  lens: ["physics|light-optics"],
  lenses: ["physics|light-optics"],
  mirror: ["physics|light-optics"],
  mirrors: ["physics|light-optics"],
  refraction: ["physics|light-optics"],
  energy: ["physics|work-energy"],
  work: ["physics|work-energy"],
  power: ["physics|work-energy"],
  momentum: ["physics|phys-momentum"],
  impulse: ["physics|phys-momentum"],
  collisions: ["physics|phys-momentum"],
  induction: ["physics|phys-induction"],
  transformer: ["physics|phys-induction"],
  transformers: ["physics|phys-induction"],
  magnetism: ["physics|magnetism"],
  magnetic: ["physics|magnetism"],
  measurement: ["physics|measurement"],
  units: ["physics|measurement"],
  gravitation: ["physics|phys-gravitation"],
  satellites: ["physics|phys-gravitation"],
  elasticity: ["physics|phys-elasticity", "economics|eco-elasticity"],
  hooke: ["physics|phys-elasticity"],
  shm: ["physics|phys-shm"],
  pendulum: ["physics|phys-shm"],
  machines: ["physics|phys-machines"],
  pulley: ["physics|phys-machines"],
  radioactive: ["physics|modern-physics"],
  photoelectric: ["physics|modern-physics"],

  /* Mathematics */
  quadratic: ["mathematics|quadratics"],
  quadratics: ["mathematics|quadratics"],
  polynomial: ["mathematics|quadratics"],
  polynomials: ["mathematics|quadratics"],
  algebra: ["mathematics|quadratics", "mathematics|number-surds"],
  geometry: ["mathematics|geometry"],
  mensuration: ["mathematics|geometry"],
  area: ["mathematics|geometry"],
  volume: ["mathematics|geometry"],
  circle: ["mathematics|geometry"],
  triangle: ["mathematics|geometry"],
  statistics: ["mathematics|statistics"],
  probability: ["mathematics|statistics"],
  mean: ["mathematics|statistics"],
  median: ["mathematics|statistics"],
  mode: ["mathematics|statistics"],
  surd: ["mathematics|number-surds"],
  surds: ["mathematics|number-surds"],
  indices: ["mathematics|indices-logs"],
  index: ["mathematics|indices-logs"],
  logarithm: ["mathematics|indices-logs"],
  logarithms: ["mathematics|indices-logs"],
  sequence: ["mathematics|progressions"],
  sequences: ["mathematics|progressions"],
  series: ["mathematics|progressions"],
  progression: ["mathematics|progressions"],
  progressions: ["mathematics|progressions"],
  trigonometry: ["mathematics|trigonometry"],
  trig: ["mathematics|trigonometry"],
  sine: ["mathematics|trigonometry"],
  cosine: ["mathematics|trigonometry"],
  tangent: ["mathematics|trigonometry"],
  calculus: ["mathematics|calculus"],
  differentiation: ["mathematics|calculus"],
  derivative: ["mathematics|calculus"],
  integration: ["mathematics|calculus"],
  integral: ["mathematics|calculus"],
  coordinate: ["mathematics|mat-coordinate"],
  gradient: ["mathematics|mat-coordinate"],
  sets: ["mathematics|mat-sets"],
  venn: ["mathematics|mat-sets"],
  matrices: ["mathematics|mat-matrices"],
  matrix: ["mathematics|mat-matrices"],
  permutation: ["mathematics|mat-combinatorics"],
  permutations: ["mathematics|mat-combinatorics"],
  combination: ["mathematics|mat-combinatorics"],
  combinations: ["mathematics|mat-combinatorics"],
  vectors: ["mathematics|mat-vectors"],
  inequalities: ["mathematics|mat-inequalities"],
  inequality: ["mathematics|mat-inequalities"],
  functions: ["mathematics|mat-functions"],
  ratio: ["mathematics|mat-ratio", "accounting|acc-accounting-ratios"],
  proportion: ["mathematics|mat-ratio"],

  /* English */
  concord: ["english|eng-concord"],
  agreement: ["english|eng-concord"],
  lexis: ["english|lexis-structure"],
  structure: ["english|lexis-structure"],
  synonym: ["english|antonyms-synonyms"],
  synonyms: ["english|antonyms-synonyms"],
  antonym: ["english|antonyms-synonyms"],
  antonyms: ["english|antonyms-synonyms"],
  oral: ["english|oral-forms"],
  consonant: ["english|oral-forms", "english|eng-consonants"],
  consonants: ["english|oral-forms", "english|eng-consonants"],
  vowel: ["english|oral-forms"],
  stress: ["english|oral-forms", "english|eng-stress"],
  intonation: ["english|oral-forms", "english|eng-stress"],
  novel: ["english|novel"],
  comprehension: ["english|comprehension"],
  passage: ["english|comprehension"],
  idiom: ["english|eng-idioms"],
  idioms: ["english|eng-idioms"],
  preposition: ["english|eng-prepositions"],
  prepositions: ["english|eng-prepositions"],
  punctuation: ["english|eng-punctuation"],
  tense: ["english|eng-tenses"],
  tenses: ["english|eng-tenses"],
  passive: ["english|eng-passive"],
  active: ["english|eng-passive"],
  reported: ["english|eng-reported-speech"],
  conditional: ["english|eng-conditionals"],
  conditionals: ["english|eng-conditionals"],
  conjunction: ["english|eng-conjunctions"],
  conjunctions: ["english|eng-conjunctions"],
  spelling: ["english|eng-spelling"],
  phrasal: ["english|eng-phrasal"],
  collocation: ["english|eng-phrasal"],
  pronoun: ["english|eng-pronouns"],
  pronouns: ["english|eng-pronouns"],
  summary: ["english|eng-summary"],
  cloze: ["english|eng-summary"],
  essay: ["english|lexis-structure", "english|eng-summary"],
  writing: ["english|lexis-structure", "english|eng-summary"],

  /* Literature */
  drama: ["literature|lit-drama"],
  tragedy: ["literature|lit-tragedy", "literature|lit-drama"],
  tragic: ["literature|lit-tragedy"],
  poetry: ["literature|lit-poetry"],
  poem: ["literature|lit-poetry"],
  poems: ["literature|lit-poetry"],
  prose: ["literature|lit-prose"],
  device: ["literature|lit-devices"],
  devices: ["literature|lit-devices"],
  imagery: ["literature|lit-devices", "literature|lit-imagery"],
  symbolism: ["literature|lit-imagery"],
  symbol: ["literature|lit-imagery"],
  african: ["literature|lit-african"],
  character: ["literature|lit-character"],
  characterisation: ["literature|lit-character"],
  characterization: ["literature|lit-character"],
  theme: ["literature|lit-theme"],
  plot: ["literature|lit-plot"],
  conflict: ["literature|lit-plot"],
  setting: ["literature|lit-setting"],
  atmosphere: ["literature|lit-setting"],
  irony: ["literature|lit-irony"],
  paradox: ["literature|lit-irony"],
  narrative: ["literature|lit-narrative"],
  narrator: ["literature|lit-narrative"],
  comedy: ["literature|lit-comedy-satire"],
  satire: ["literature|lit-comedy-satire"],
  diction: ["literature|lit-diction"],
  tone: ["literature|lit-diction"],
  criticism: ["literature|lit-criticism"],
  unseen: ["literature|lit-criticism"],
  versification: ["literature|lit-versification"],
  metre: ["literature|lit-versification"],
  stanza: ["literature|lit-versification"],
  figures: ["literature|lit-figures"],

  /* Government / Civic */
  constitution: ["government|gov-constitution", "civic|civ-constitution"],
  constitutionalism: ["government|gov-constitution", "civic|civ-constitution"],
  election: ["government|gov-elections", "civic|civ-electoral"],
  elections: ["government|gov-elections", "civic|civ-electoral"],
  voting: ["government|gov-elections", "government|gov-electoral-systems"],
  federalism: ["government|gov-federalism", "civic|civ-federalism"],
  federal: ["government|gov-federalism", "civic|civ-federalism"],
  legislature: ["government|gov-institutions"],
  executive: ["government|gov-institutions"],
  judiciary: ["government|gov-institutions"],
  institutions: ["government|gov-institutions"],
  democracy: ["government|gov-democracy", "civic|civ-democracy"],
  governance: ["government|gov-democracy", "civic|civ-democracy"],
  military: ["government|gov-military"],
  coup: ["government|gov-military"],
  electoral: ["government|gov-electoral-systems", "civic|civ-electoral"],
  franchise: ["government|gov-electoral-systems"],
  public: ["government|gov-public-admin", "civic|civ-public-service"],
  administration: ["government|gov-public-admin"],
  civil: ["government|gov-public-admin", "civic|civ-public-service"],
  service: ["government|gov-public-admin", "civic|civ-public-service"],
  ideology: ["government|gov-ideologies"],
  ideologies: ["government|gov-ideologies"],
  international: [
    "government|gov-international",
    "government|gov-foreign-policy",
    "economics|eco-international-trade",
  ],
  foreign: ["government|gov-foreign-policy"],
  colonial: ["government|gov-colonial"],
  colonialism: ["government|gov-colonial"],
  citizenship: ["civic|civ-citizenship"],
  rights: ["civic|civ-rights", "civic|civ-consumer"],
  human: ["civic|civ-rights"],
  rule: ["civic|civ-rights", "civic|civ-rule-law"],
  law: ["civic|civ-rights", "civic|civ-rule-law"],
  values: ["civic|civ-values"],
  integrity: ["civic|civ-values"],
  corruption: ["civic|civ-anti-corruption"],
  accountability: ["civic|civ-anti-corruption"],
  trafficking: ["civic|civ-trafficking"],
  poverty: ["civic|civ-poverty"],
  culture: ["civic|civ-culture"],

  /* Economics */
  demand: ["economics|eco-demand"],
  supply: ["economics|eco-supply"],
  inflation: ["economics|eco-inflation"],
  unemployment: ["economics|eco-inflation"],
  money: ["economics|eco-money-banking"],
  banking: ["economics|eco-money-banking"],
  bank: ["economics|eco-money-banking"],
  market: ["economics|eco-market-structures"],
  monopoly: ["economics|eco-market-structures"],
  production: ["economics|eco-production"],
  cost: ["economics|eco-production", "accounting|acc-cost"],
  costs: ["economics|eco-production", "accounting|acc-cost"],
  population: ["economics|eco-population", "geography|geo-population"],
  labour: ["economics|eco-population"],
  labor: ["economics|eco-population"],
  gdp: ["economics|macro-growth"],
  national: ["economics|macro-growth", "economics|eco-basic"],
  income: ["economics|macro-growth"],
  macroeconomic: ["economics|macro-growth"],
  budget: ["economics|policy", "economics|eco-public-finance"],
  taxation: ["economics|eco-public-finance"],
  tax: ["economics|eco-public-finance"],
  trade: ["economics|eco-international-trade", "commerce|com-trade"],
  planning: ["economics|eco-development"],
  agriculture: ["economics|eco-agriculture"],
  industrial: ["economics|eco-industry"],
  industry: ["economics|eco-industry"],
  petroleum: ["economics|eco-petroleum"],
  oil: ["economics|eco-petroleum"],
  utility: ["economics|eco-consumer"],
  consumer: ["economics|eco-consumer", "civic|civ-consumer"],
  policy: ["economics|policy"],
  economies: ["economics|countries"],

  /* Accounting */
  depreciation: ["accounting|acc-depreciation"],
  disposal: ["accounting|acc-depreciation"],
  partnership: ["accounting|acc-partnership"],
  partnerships: ["accounting|acc-partnership"],
  double: ["accounting|acc-double-entry"],
  ledger: ["accounting|acc-double-entry"],
  ledgers: ["accounting|acc-double-entry"],
  trial: ["accounting|acc-control-accounts"],
  suspense: ["accounting|acc-control-accounts"],
  control: ["accounting|acc-control-accounts"],
  errors: ["accounting|acc-errors"],
  reconciliation: ["accounting|acc-cash-bank"],
  cash: ["accounting|acc-cash-bank"],
  consignment: ["accounting|acc-consignment"],
  company: ["accounting|acc-company-accounts"],
  companies: ["accounting|acc-company-accounts"],
  shares: ["accounting|acc-company-accounts"],
  debenture: ["accounting|acc-company-accounts"],
  branch: ["accounting|acc-branch"],
  departmental: ["accounting|acc-branch"],
  manufacturing: ["accounting|acc-manufacturing"],
  incomplete: ["accounting|acc-incomplete-records"],
  inventory: ["accounting|acc-inventory"],
  valuation: ["accounting|acc-inventory"],
  ratios: ["accounting|acc-accounting-ratios"],
  bad: ["accounting|acc-bad-debts"],
  debts: ["accounting|acc-bad-debts"],
  original: ["accounting|acc-books-original"],
  concepts: ["accounting|acc-accounting-concepts"],
  conventions: ["accounting|acc-accounting-concepts"],

  /* Agric */
  crop: ["agric|agr-crops"],
  crops: ["agric|agr-crops"],
  livestock: ["agric|agr-livestock"],
  cattle: ["agric|agr-livestock"],
  poultry: ["agric|agr-livestock"],
  soil: ["agric|agr-soil"],
  soils: ["agric|agr-soil", "geography|geo-soils"],
  fertility: ["agric|agr-soil-fertility"],
  fertilizer: ["agric|agr-soil-fertility"],
  fertilizers: ["agric|agr-soil-fertility"],
  formation: ["agric|agr-soil-formation"],
  profile: ["agric|agr-soil-formation"],
  extension: ["agric|agr-extension"],
  rural: ["agric|agr-extension"],
  finance: ["agric|agr-finance", "commerce|com-finance"],
  insurance: ["agric|agr-finance", "commerce|com-insurance"],
  parasites: ["agric|agr-animal-health"],
  feeding: ["agric|agr-animal-nutrition"],
  breeding: ["agric|agr-animal-repro"],
  diseases: ["agric|agr-diseases"],
  pests: ["agric|agr-pests"],
  pest: ["agric|agr-pests"],
  tools: ["agric|agr-tools"],
  machinery: ["agric|agr-tools"],
  harvesting: ["agric|agr-harvest-storage"],
  storage: ["agric|agr-harvest-storage"],
  nursery: ["agric|agr-nursery"],
  planting: ["agric|agr-planting"],
  irrigation: ["agric|agr-water"],
  weeds: ["agric|agr-weed"],
  weed: ["agric|agr-weed"],

  /* Commerce */
  marketing: ["commerce|com-marketing"],
  advertising: ["commerce|com-advertising"],
  promotion: ["commerce|com-advertising"],
  communication: ["commerce|com-communication"],
  contract: ["commerce|com-contract"],
  cooperative: ["commerce|com-coop"],
  cooperatives: ["commerce|com-coop"],
  negotiable: ["commerce|com-negotiable"],
  instruments: ["commerce|com-negotiable"],
  retail: ["commerce|com-retail"],
  wholesale: ["commerce|com-wholesale"],
  warehousing: ["commerce|com-warehousing"],
  tourism: ["commerce|com-tourism", "geography|geo-transport-trade"],
  logistics: ["commerce|com-transport"],
  distribution: ["commerce|com-trade"],
  business: ["commerce|com-business", "commerce|com-business-docs"],
  bookkeeping: ["commerce|com-business-docs"],

  /* CRS */
  creation: ["crs|crs-creation"],
  exodus: ["crs|crs-exodus"],
  moses: ["crs|crs-exodus"],
  patriarchs: ["crs|crs-patriarchs"],
  abraham: ["crs|crs-patriarchs"],
  kings: ["crs|crs-kings"],
  prophets: ["crs|crs-kings"],
  exile: ["crs|crs-exile-return"],
  jesus: ["crs|crs-jesus-life", "crs|crs-jesus-ministry"],
  miracles: ["crs|crs-jesus-ministry"],
  parables: ["crs|crs-jesus-ministry"],
  passion: ["crs|crs-passion"],
  resurrection: ["crs|crs-passion"],
  pentecost: ["crs|crs-pentecost"],
  paul: ["crs|crs-paul"],
  faith: ["crs|crs-faith"],
  prayer: ["crs|crs-faith"],
  forgiveness: ["crs|crs-faith"],
  marriage: ["crs|crs-family"],
  family: ["crs|crs-family"],
  ethics: ["crs|crs-ethics"],
  christian: ["crs|crs-ethics"],
  church: ["crs|crs-church"],
  testament: ["crs|crs-old-testament", "crs|crs-new-testament"],
  tradition: ["crs|crs-african-tradition"],

  /* Geography */
  map: ["geography|geo-mapwork"],
  scale: ["geography|geo-mapwork"],
  climate: ["geography|geo-climate", "geography|geo-weather-climate"],
  vegetation: ["geography|geo-climate", "geography|geo-biomes"],
  settlement: ["geography|geo-population"],
  glacial: ["geography|geo-arid-glacial"],
  arid: ["geography|geo-arid-glacial"],
  coastal: ["geography|geo-coasts"],
  coasts: ["geography|geo-coasts"],
  marine: ["geography|geo-coasts"],
  weather: ["geography|geo-weather-climate"],
  fieldwork: ["geography|geo-fieldwork"],
  rivers: ["geography|geo-rivers"],
  fluvial: ["geography|geo-rivers"],
  nigeria: ["geography|geo-nigeria"],
  tectonics: ["geography|geo-tectonics"],
  rocks: ["geography|geo-rocks"],
  minerals: ["geography|geo-rocks"],
  weathering: ["geography|geo-weathering"],
  biomes: ["geography|geo-biomes"],
  earth: ["geography|geo-earth-motions"],
  space: ["geography|geo-earth-motions"],
};

/** Common subject names/abbreviations -> canonical subject slug. */
const SUBJECT_ALIASES: Record<string, string[]> = {
  biology: ["biology"],
  bio: ["biology"],
  chemistry: ["chemistry"],
  chem: ["chemistry"],
  physics: ["physics"],
  phys: ["physics"],
  mathematics: ["mathematics"],
  math: ["mathematics"],
  maths: ["mathematics"],
  english: ["english"],
  literature: ["literature"],
  lit: ["literature"],
  government: ["government"],
  gov: ["government"],
  govt: ["government"],
  civic: ["civic"],
  civics: ["civic"],
  economics: ["economics"],
  econ: ["economics"],
  accounting: ["accounting"],
  accounts: ["accounting"],
  commerce: ["commerce"],
  agric: ["agric"],
  agriculture: ["agric"],
  agricultural: ["agric"],
  geography: ["geography"],
  geo: ["geography"],
  crs: ["crs"],
};

/** Split a prompt into meaningful lowercase tokens (deduped, order kept). */
export function promptTokens(prompt: string): string[] {
  const raw = (prompt ?? "")
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of raw) {
    if (t.length < 2 || t.length > 28) continue;
    if (STOP.has(t)) continue;
    if (/^\d+$/.test(t)) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
    if (out.length >= 16) break;
  }
  return out;
}

/** Words that survive into the URL: short, alphanumeric, de-duped. */
export function goalSlugTokens(tokens: string[]): string[] {
  const out: string[] = [];
  let room = 70;
  for (const t of tokens) {
    const clean = t.replace(/[^a-z0-9]/g, "");
    if (clean.length < 2) continue;
    if (clean.length + 2 > room && out.length) break;
    out.push(clean.slice(0, 22));
    room -= clean.length + 1;
    if (out.length >= 9) break;
  }
  return out;
}

function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(5, "0").slice(-5);
}

/** `goal--<prompt words>--<hash>` — deterministic for the same prompt. */
export function goalSlugFor(prompt: string): string | null {
  const tokens = promptTokens(prompt);
  const words = goalSlugTokens(tokens);
  if (!words.length) return null;
  const norm = (prompt ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  return `${GOAL_SLUG_PREFIX}${words.join("-")}--${fnv1a(norm)}`;
}

export function parseGoalSlug(slug: string | null | undefined): { tokens: string[]; hash: string } | null {
  if (!slug || !slug.startsWith(GOAL_SLUG_PREFIX)) return null;
  const m = /^goal--([a-z0-9]+(?:-[a-z0-9]+)*)--([a-z0-9]{4,8})$/.exec(slug);
  if (!m) return null;
  const tokens = m[1].split("-").filter(Boolean);
  if (!tokens.length) return null;
  return { tokens, hash: m[2] };
}

export function isGoalSlug(slug: string | null | undefined): boolean {
  return Boolean(parseGoalSlug(slug));
}

export function goalTitleFromTokens(tokens: string[]): string {
  const words = tokens.slice(0, 9).map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return words.join(" ");
}

function stemKey(w: string): string {
  return w
    .replace(/ies$/, "y")
    .replace(/(ations|ation|ions|ion|ings|ing|ed|es|s)$/, "")
    .replace(/e$/, "");
}

const INFLECTIONS = new Set([
  "s", "es", "ed", "d", "ing", "ings", "ly", "y", "ies", "al", "als", "ic", "ics",
  "ical", "er", "ers", "or", "ors", "est", "ion", "ions", "tion", "tions",
  "ation", "ations", "ment", "ments", "ness", "ity", "ities", "ance", "ances",
  "ence", "ences", "ant", "ants", "ent", "ents", "ive", "ives", "able",
  "ables", "ible", "ibles", "ist", "ists", "ism", "isms", "ise", "ises",
  "ised", "ising", "ize", "izes", "ized", "izing", "ous", "ful", "less",
  "ary", "ory", "ate", "ates", "ated", "ating", "fy", "fies", "fied", "fying",
]);

function tokenHit(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  const short = a.length <= b.length ? a : b;
  const long = a.length <= b.length ? b : a;
  if (long.startsWith(short)) {
    /* Only accept real English inflections, never arbitrary prefixes:
       "titrations"/"titration" and "waves"/"wave" hit, while
       "quantum"/"quant" (a false positive for Quantitative Analysis) does not. */
    const extra = long.slice(short.length);
    if (INFLECTIONS.has(extra)) return true;
  }
  const sa = stemKey(a);
  const sb = stemKey(b);
  return sa.length >= 4 && sb.length >= 4 && sa === sb;
}

const ZERO = new Set<string>();

function wordsOf(text: string): string[] {
  return (text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(/\s+/).filter(Boolean);
}

/**
 * Derive 2–3 topics for a club from prompt tokens against the real catalogue.
 * Direct topic-name matches weigh most; the alias table catches syllabus words
 * ("titration", "photosynthesis", "concord") that are not in the topic slug;
 * subject names fill in high-yield topics for broad goals ("master biology").
 */
export function deriveGoalTopics(tokens: string[], groups: ClubGroup[]): GoalTopic[] {
  if (!tokens.length || !groups.length) return [];
  const byKey = new Map<string, ClubGroup>();
  for (const g of groups) byKey.set(`${g.subject}|${g.topic}`, g);

  type Acc = { score: number; matched: Set<string>; direct: number };
  const scores = new Map<string, Acc>();
  const add = (key: string, amount: number, word: string | null, direct = 0) => {
    if (!byKey.has(key)) return;
    const cur = scores.get(key) ?? { score: 0, matched: new Set<string>(), direct: 0 };
    cur.score += amount;
    cur.direct += direct;
    if (word) cur.matched.add(word);
    scores.set(key, cur);
  };

  const aliasHits = new Map<string, string[]>();
  for (const token of tokens) {
    for (const [alias, keys] of Object.entries(ALIASES)) {
      if (token === alias || tokenHit(token, alias)) {
        aliasHits.set(token, keys);
      }
    }
  }

  for (const g of groups) {
    const key = `${g.subject}|${g.topic}`;
    const nameWords = wordsOf(g.topicName);
    const slugWords = g.topic.split("-").filter((w) => w.length > 1);
    const subjectWords = wordsOf(g.subjectName).concat(g.subject.split("-"));
    let subjectWord: string | null = null;
    for (const token of tokens) {
      if (subjectWord === null) {
        if (
          subjectWords.some((w) => tokenHit(token, w)) ||
          (SUBJECT_ALIASES[token]?.includes(g.subject) ?? false)
        ) {
          subjectWord = token;
        }
      }
      if (nameWords.some((w) => tokenHit(token, w))) add(key, 3.0, token, 1);
      else if (slugWords.some((w) => tokenHit(token, w))) add(key, 2.4, token, 1);
      for (const aliasKey of aliasHits.get(token) ?? []) {
        if (aliasKey === key) add(key, 3.1, token, 1);
      }
    }
    if (subjectWord) add(key, 1.05, subjectWord, 0);
  }

  const ranked = [...scores.entries()]
    .map(([key, acc]) => ({ key, ...acc, group: byKey.get(key)! }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.group.count - a.group.count ||
        a.group.subjectName.localeCompare(b.group.subjectName) ||
        a.group.topicName.localeCompare(b.group.topicName)
    );

  if (!ranked.length) return [];

  const picked: typeof ranked = [];
  const seen = new Set<string>();
  for (const r of ranked) {
    if (picked.length >= GOAL_MAX_TOPICS) break;
    if (seen.has(r.key)) continue;
    seen.add(r.key);
    picked.push(r);
  }

  /* Blend: a one-topic goal still gets a sibling topic so the club feels
     like a club, not a single drill. Siblings come from the same subject and
     must be real topics with questions. */
  if (picked.length < 2) {
    const subject = picked[0]?.group.subject;
    if (subject) {
      const siblings = groups
        .filter((g) => g.subject === subject && !seen.has(`${g.subject}|${g.topic}`) && g.count > 0)
        .sort((a, b) => b.count - a.count || a.topicName.localeCompare(b.topicName))
        .slice(0, 2);
      for (const g of siblings) {
        if (picked.length >= 2) break;
        const key = `${g.subject}|${g.topic}`;
        seen.add(key);
        picked.push({
          key,
          score: 0.5,
          matched: new Set<string>(),
          direct: 0,
          group: g,
        });
      }
    }
  }

  return picked.slice(0, GOAL_MAX_TOPICS).map((p) => ({
    key: p.key,
    subject: p.group.subject,
    subjectName: p.group.subjectName,
    topic: p.group.topic,
    topicName: p.group.topicName,
    count: p.group.count,
    matched: [...p.matched].slice(0, 4),
  }));
}

/** Topic keys a typed query points at, without needing the catalogue. */
export function topicKeysForQuery(query: string, availableKeys?: Set<string>): string[] {
  const tokens = promptTokens(query);
  const out = new Set<string>();
  for (const token of tokens) {
    for (const [alias, keys] of Object.entries(ALIASES)) {
      if (token === alias || tokenHit(token, alias)) {
        for (const key of keys) out.add(key);
      }
    }
  }
  if (availableKeys) {
    for (const key of availableKeys) {
      const topic = key.split("|")[1] ?? "";
      const words = topic.split("-").filter((w) => w.length > 2);
      if (tokens.some((t) => words.some((w) => tokenHit(t, w)))) out.add(key);
    }
  }
  return [...out];
}

export function emptySet(): Set<string> {
  return new Set(ZERO);
}
