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
      { slug: "gov-basic", name: "Basic Concepts of Government", blurb: "Power, authority, legitimacy, sovereignty and the state." },
      { slug: "gov-ideologies", name: "Political Ideologies", blurb: "Capitalism, socialism, communism, feudalism and fascism." },
      { slug: "gov-political-culture", name: "Political Culture & Socialisation", blurb: "Shared orientations to politics and the agencies that transmit them." },
      { slug: "gov-public-admin", name: "Public Administration & Civil Service", blurb: "Bureaucracy, the civil service and principles of administration." },
      { slug: "gov-local", name: "Local Government Administration", blurb: "The third tier, its functions, reforms and finance." },
      { slug: "gov-party-systems", name: "Political Parties & Party Systems", blurb: "Functions of parties, party systems and party organisation." },
      { slug: "gov-pressure", name: "Pressure Groups & Public Opinion", blurb: "Interest groups, their methods and the role of public opinion." },
      { slug: "gov-electoral-systems", name: "Electoral Systems & Franchise", blurb: "First-past-the-post, proportional representation and the right to vote." },
      { slug: "gov-military", name: "Military Rule & Civil-Military Relations", blurb: "Coups, military regimes and the return to civilian rule." },
      { slug: "gov-colonial", name: "Colonial Administration & Nationalism in Nigeria", blurb: "Indirect rule, crown colony administration and the rise of nationalism." },
      { slug: "gov-constitutional-dev", name: "Constitutional Development in Nigeria", blurb: "From Clifford to the 1999 Constitution." },
      { slug: "gov-intergovernmental", name: "Intergovernmental Relations & Revenue Allocation", blurb: "Federal-state-local relations and fiscal federalism." },
      { slug: "gov-nigeria-foreign", name: "Nigeria's Foreign Policy", blurb: "Afrocentrism, non-alignment and national interests." },
      { slug: "gov-international", name: "International Organisations", blurb: "The UN, AU, ECOWAS, Commonwealth and OPEC." },
      { slug: "gov-democracy", name: "Democracy & Good Governance", blurb: "Features of democracy, accountability and the rule of law." },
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
      { slug: "lit-tragedy", name: "Tragedy & the Tragic Hero", blurb: "Tragic form, hamartia, catharsis and the tragic hero." },
      { slug: "lit-comedy-satire", name: "Comedy & Satire", blurb: "Comic forms, laughter and satirical correction." },
      { slug: "lit-character", name: "Characterisation & Character Types", blurb: "Flat, round, dynamic and foil characters." },
      { slug: "lit-plot", name: "Plot, Structure & Conflict", blurb: "Exposition, rising action, climax, falling action and conflict." },
      { slug: "lit-setting", name: "Setting & Atmosphere", blurb: "Place, time and social environment; mood and atmosphere." },
      { slug: "lit-theme", name: "Theme & Message", blurb: "Central ideas, motifs and the author's meaning." },
      { slug: "lit-narrative", name: "Narrative Techniques & Point of View", blurb: "First-person, omniscient, stream of consciousness and framing." },
      { slug: "lit-figures", name: "Figures of Speech", blurb: "Simile, metaphor, personification, hyperbole and metonymy." },
      { slug: "lit-sound", name: "Sound Devices", blurb: "Alliteration, assonance, onomatopoeia, rhyme and rhythm." },
      { slug: "lit-imagery", name: "Imagery & Symbolism", blurb: "Visual, auditory, tactile and symbolic language." },
      { slug: "lit-diction", name: "Diction, Register & Tone", blurb: "Word choice, formality and the writer's attitude." },
      { slug: "lit-versification", name: "Poetry: Form, Metre & Stanza", blurb: "Sonnet, ballad, ode, blank verse, free verse and stanza forms." },
      { slug: "lit-irony", name: "Irony & Paradox", blurb: "Verbal, situational and dramatic irony." },
      { slug: "lit-oral-forms", name: "Oral Literature", blurb: "Folktales, myths, legends, praise songs and proverbs." },
      { slug: "lit-criticism", name: "Approaching Unseen Prose & Poetry", blurb: "Practical criticism, close reading and evidence-based answers." },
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
      { slug: "geo-earth-motions", name: "The Earth in Space & Motions", blurb: "Rotation, revolution, latitude, longitude and seasons." },
      { slug: "geo-tectonics", name: "Internal Processes & Landforms", blurb: "Plate tectonics, earthquakes, volcanoes and folding." },
      { slug: "geo-rocks", name: "Rocks & Minerals", blurb: "Igneous, sedimentary and metamorphic rocks and the rock cycle." },
      { slug: "geo-weathering", name: "Weathering & Mass Movement", blurb: "Physical, chemical and biological weathering and slope processes." },
      { slug: "geo-rivers", name: "Fluvial Processes & Landforms", blurb: "River erosion, transport, deposition and landforms." },
      { slug: "geo-coasts", name: "Coastal & Marine Processes", blurb: "Wave action, erosion and depositional landforms." },
      { slug: "geo-arid-glacial", name: "Arid & Glacial Landforms", blurb: "Desert and cold-region processes and features." },
      { slug: "geo-soils", name: "Soils & Soil Geography", blurb: "Soil types, profiles and soil conservation." },
      { slug: "geo-biomes", name: "Vegetation & Biomes", blurb: "Major world vegetation types and their characteristics." },
      { slug: "geo-weather-climate", name: "Elements of Weather & Climate", blurb: "Temperature, pressure, wind, humidity and rainfall types." },
      { slug: "geo-nigeria", name: "Geography of Nigeria", blurb: "Location, relief, drainage, climate and resources." },
      { slug: "geo-mining", name: "Mining & Energy Resources", blurb: "Minerals, energy resources and mining methods." },
      { slug: "geo-industry", name: "Industry & Industrial Location", blurb: "Types of industry and factors of industrial location." },
      { slug: "geo-transport-trade", name: "Transport, Trade & Tourism", blurb: "Transport modes, trade patterns and tourism." },
      { slug: "geo-fieldwork", name: "Fieldwork & Statistical Methods", blurb: "Data collection, sampling and statistical mapping." },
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
      { slug: "com-retail", name: "Retail Trade", blurb: "Retailers, their functions and channels of distribution." },
      { slug: "com-wholesale", name: "Wholesale Trade", blurb: "Wholesalers, their functions and the chain of distribution." },
      { slug: "com-foreign", name: "Foreign Trade & Balance of Payments", blurb: "Imports, exports, terms of trade and the balance of payments." },
      { slug: "com-coop", name: "Cooperative Societies", blurb: "Types, principles and advantages of cooperatives." },
      { slug: "com-banking", name: "Banking & Financial Institutions", blurb: "Commercial banks, central banking and non-bank financial institutions." },
      { slug: "com-stock", name: "Stock Exchange & Capital Market", blurb: "Shares, bonds and the functions of the capital market." },
      { slug: "com-advertising", name: "Advertising & Sales Promotion", blurb: "Advertising media, promotion and consumer persuasion." },
      { slug: "com-transport", name: "Transport & Logistics", blurb: "Modes of transport, their advantages and choice of mode." },
      { slug: "com-communication", name: "Business Communication & ICT", blurb: "Communication channels, correspondence and electronic business." },
      { slug: "com-warehousing", name: "Warehousing", blurb: "Functions, types and importance of warehouses." },
      { slug: "com-tourism", name: "Tourism & Hospitality", blurb: "Tourism products, benefits and the hospitality industry." },
      { slug: "com-business-docs", name: "Business Documents & Book-keeping", blurb: "Invoices, receipts, debit/credit notes and basic records." },
      { slug: "com-contract", name: "Contract & Sale of Goods", blurb: "Offer, acceptance, consideration and duties under sale of goods." },
      { slug: "com-negotiable", name: "Negotiable Instruments", blurb: "Cheques, bills of exchange and promissory notes." },
      { slug: "com-tax", name: "Taxation & Business Regulation", blurb: "Taxes, government regulation and business ethics." },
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
      { slug: "acc-books-original", name: "Books of Original Entry", blurb: "Source documents, journals, ledgers and the trial balance." },
      { slug: "acc-accounting-concepts", name: "Accounting Concepts & Conventions", blurb: "Entity, going concern, accrual, prudence and consistency." },
      { slug: "acc-cash-bank", name: "Cash Book & Bank Reconciliation", blurb: "Two- and three-column cash books, contra entries and bank statements." },
      { slug: "acc-control-accounts", name: "Control Accounts & Suspense", blurb: "Sales and purchases ledger control accounts and suspense accounts." },
      { slug: "acc-errors", name: "Errors & Correction of Errors", blurb: "Types of errors, their effect on profit and the suspense account." },
      { slug: "acc-depreciation", name: "Depreciation & Disposal of Fixed Assets", blurb: "Straight-line, reducing-balance and asset disposal." },
      { slug: "acc-bad-debts", name: "Bad Debts & Provision for Doubtful Debts", blurb: "Writing off debts, provisions and recoveries." },
      { slug: "acc-inventory", name: "Inventory Valuation", blurb: "FIFO, LIFO, weighted average and the lower-of-cost rule." },
      { slug: "acc-company-accounts", name: "Company Accounts", blurb: "Share capital, debentures, dividends and reserves." },
      { slug: "acc-not-for-profit", name: "Not-for-Profit Organisations", blurb: "Receipts and payments, income and expenditure and accumulated funds." },
      { slug: "acc-manufacturing", name: "Manufacturing Accounts", blurb: "Prime cost, factory overheads and cost of production." },
      { slug: "acc-incomplete-records", name: "Incomplete Records & Single Entry", blurb: "Statement of affairs, missing figures and conversion to double entry." },
      { slug: "acc-consignment", name: "Consignment Accounts", blurb: "Consignor, consignee, commission and unsold stock." },
      { slug: "acc-branch", name: "Branch & Departmental Accounts", blurb: "Branch accounts, invoicing price and departmental results." },
      { slug: "acc-accounting-ratios", name: "Interpretation of Accounts & Ratios", blurb: "Liquidity, profitability, efficiency and gearing ratios." },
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
      { slug: "agr-soil-formation", name: "Soil Formation & Profile", blurb: "Factors of soil formation, horizons and soil types." },
      { slug: "agr-soil-fertility", name: "Soil Fertility & Fertilizers", blurb: "Nutrients, organic manure, fertilizers and liming." },
      { slug: "agr-water", name: "Water & Irrigation", blurb: "Soil moisture, irrigation methods and drainage." },
      { slug: "agr-crop-classification", name: "Crop Classification & Botany", blurb: "Cereals, legumes, root crops and other groups." },
      { slug: "agr-nursery", name: "Nursery & Seedbed Preparation", blurb: "Raising seedlings, nursery care and transplanting." },
      { slug: "agr-planting", name: "Planting & Cultural Practices", blurb: "Spacing, thinning, mulching, staking and weeding." },
      { slug: "agr-pests", name: "Crop Pests & Control", blurb: "Insect pests, rodents, birds and integrated pest management." },
      { slug: "agr-diseases", name: "Crop & Animal Diseases", blurb: "Causes, spread and control of common diseases." },
      { slug: "agr-weed", name: "Weed Science & Control", blurb: "Common weeds, their effects and control methods." },
      { slug: "agr-harvest-storage", name: "Harvesting, Processing & Storage", blurb: "Maturity, threshing, drying, storage and value addition." },
      { slug: "agr-animal-nutrition", name: "Animal Nutrition & Feeding", blurb: "Nutrients, roughage, concentrates and ration formulation." },
      { slug: "agr-animal-repro", name: "Animal Reproduction & Breeding", blurb: "Oestrus, gestation, breeding systems and parturition." },
      { slug: "agr-animal-health", name: "Animal Health & Parasites", blurb: "Common parasites, diseases, prevention and control." },
      { slug: "agr-tools", name: "Farm Tools & Machinery", blurb: "Simple tools, implements and farm machinery." },
      { slug: "agr-finance", name: "Agricultural Finance & Insurance", blurb: "Farm credit, insurance, budgeting and risk management." },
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
      { slug: "crs-creation", name: "Creation & The Fall", blurb: "The creation account, human dignity and the fall in Genesis." },
      { slug: "crs-patriarchs", name: "The Patriarchs", blurb: "Abraham, Isaac, Jacob and Joseph." },
      { slug: "crs-exodus", name: "Moses, Exodus & The Law", blurb: "Deliverance from Egypt, the covenant and the Ten Commandments." },
      { slug: "crs-kings", name: "Kings & Prophets of Israel", blurb: "Saul, David, Solomon and the divided kingdom." },
      { slug: "crs-prophets", name: "The Prophets & Social Justice", blurb: "Elijah, Amos, Hosea, Isaiah and Jeremiah." },
      { slug: "crs-exile-return", name: "Exile & Return", blurb: "Assyrian and Babylonian exile, Daniel, Ezra and Nehemiah." },
      { slug: "crs-jesus-life", name: "The Birth & Early Life of Jesus", blurb: "Annunciation, nativity, baptism and early years." },
      { slug: "crs-jesus-ministry", name: "Miracles, Parables & Teaching", blurb: "The kingdom of God in Jesus' works and words." },
      { slug: "crs-passion", name: "The Passion, Death & Resurrection", blurb: "From the Last Supper to the empty tomb." },
      { slug: "crs-pentecost", name: "Pentecost & The Early Church", blurb: "The Holy Spirit, the first Christian community and mission." },
      { slug: "crs-paul", name: "Paul's Conversion, Journeys & Letters", blurb: "The apostle to the Gentiles and his writings." },
      { slug: "crs-faith", name: "Faith, Prayer & Forgiveness", blurb: "Core Christian disciplines and virtues." },
      { slug: "crs-family", name: "Marriage, Family & Sexual Ethics", blurb: "Christian teaching on marriage, family life and purity." },
      { slug: "crs-work-wealth", name: "Work, Wealth & Poverty", blurb: "Stewardship, diligence, generosity and justice." },
      { slug: "crs-civil", name: "Civil Authority, Peace & Justice", blurb: "Obedience to lawful authority, peacemaking and justice." },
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
      { slug: "civ-constitution", name: "Constitution & Constitutionalism", blurb: "Types of constitutions, supremacy and amendment." },
      { slug: "civ-federalism", name: "Federalism & Government Tiers", blurb: "Division of powers and the three tiers of government." },
      { slug: "civ-arms", name: "Arms of Government", blurb: "Legislature, executive and judiciary and their functions." },
      { slug: "civ-electoral", name: "Elections, Voter Education & Malpractice", blurb: "Electoral process, voter registration and electoral offences." },
      { slug: "civ-political", name: "Political Parties & Pressure Groups", blurb: "Parties, interest groups and political participation." },
      { slug: "civ-rule-law", name: "Rule of Law & Due Process", blurb: "Equality before the law, fair hearing and remedies." },
      { slug: "civ-civil-society", name: "Civil Society & Popular Participation", blurb: "Civil society organisations, community engagement and accountability." },
      { slug: "civ-anti-corruption", name: "Anti-Corruption & Accountability", blurb: "Corruption, transparency and anti-corruption agencies." },
      { slug: "civ-trafficking", name: "Human Trafficking & Child Protection", blurb: "Trafficking, child abuse and protective measures." },
      { slug: "civ-gender", name: "Gender Equality & Youth Empowerment", blurb: "Equal opportunities, inclusion and youth development." },
      { slug: "civ-poverty", name: "Poverty Alleviation & Social Welfare", blurb: "Poverty, social security and empowerment programmes." },
      { slug: "civ-culture", name: "Culture & National Integration", blurb: "Shared values, tolerance and national unity." },
      { slug: "civ-public-service", name: "Public Service & Bureaucracy", blurb: "Civil service values, efficiency and service delivery." },
      { slug: "civ-foreign", name: "Nigeria & International Organisations", blurb: "Nigeria's role in ECOWAS, AU, UN and the Commonwealth." },
      { slug: "civ-consumer", name: "Consumer Rights & Responsibilities", blurb: "Protecting consumers and fair business practices." },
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
