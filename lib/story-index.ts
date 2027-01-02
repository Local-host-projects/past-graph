/** Lightweight story metadata — safe to import in client components. */
export type StorySummary = {
  id: string;
  title: string;
  subject: string;
  subject_slug: string;
  topic: string;
  topic_slug: string;
  questionCount: number;
};

export const STORY_INDEX: StorySummary[] = [
  {
    "id": "acct-double-entry",
    "title": "The Missing Side",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Double entry and the trial balance",
    "topic_slug": "double-entry-and-the-trial-balance",
    "questionCount": 2
  },
  {
    "id": "acct-depreciation",
    "title": "The Oven Wears Out",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Straight-line depreciation and net book value",
    "topic_slug": "straight-line-depreciation-and-net-book-value",
    "questionCount": 2
  },
  {
    "id": "acct-bank-recon",
    "title": "The Missing Cheque",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Bank reconciliation statement",
    "topic_slug": "bank-reconciliation-statement",
    "questionCount": 2
  },
  {
    "id": "acct-errors",
    "title": "Which Error Shows?",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Errors and the trial balance",
    "topic_slug": "errors-and-the-trial-balance",
    "questionCount": 2
  },
  {
    "id": "acct-final-accounts",
    "title": "Cost of Goods Sold",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Trading and profit and loss account",
    "topic_slug": "trading-and-profit-and-loss-account",
    "questionCount": 2
  },
  {
    "id": "acct-partnership",
    "title": "Sharing the Profit",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Partnership appropriation account",
    "topic_slug": "partnership-appropriation-account",
    "questionCount": 2
  },
  {
    "id": "acct-ratios",
    "title": "Working Capital",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Liquidity ratios and working capital",
    "topic_slug": "liquidity-ratios-and-working-capital",
    "questionCount": 2
  },
  {
    "id": "acct-control",
    "title": "Sales Ledger Control",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Control accounts for debtors",
    "topic_slug": "control-accounts-for-debtors",
    "questionCount": 2
  },
  {
    "id": "acct-suspense",
    "title": "The Suspense Account",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Suspense account and correction of errors",
    "topic_slug": "suspense-account-and-correction-of-errors",
    "questionCount": 2
  },
  {
    "id": "acct-consignment",
    "title": "The Consignment",
    "subject": "Financial Accounting",
    "subject_slug": "accounting",
    "topic": "Consignment accounts and commission",
    "topic_slug": "consignment-accounts-and-commission",
    "questionCount": 2
  },
  {
    "id": "agric-soil-ph",
    "title": "The Sour Plot",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Soil Fertility & Fertilizers",
    "topic_slug": "soil-fertility-and-fertilizers",
    "questionCount": 1
  },
  {
    "id": "agric-fertilizer-npk",
    "title": "The NPK Bag",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Soil Fertility & Fertilizers",
    "topic_slug": "soil-fertility-and-fertilizers",
    "questionCount": 2
  },
  {
    "id": "agric-rotation",
    "title": "The Legume Plan",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Crop Production",
    "topic_slug": "crop-production",
    "questionCount": 2
  },
  {
    "id": "agric-ruminant",
    "title": "Four Chambers",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Livestock Production",
    "topic_slug": "livestock-production",
    "questionCount": 2
  },
  {
    "id": "agric-poultry",
    "title": "Three Hundred Eggs",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Livestock Production",
    "topic_slug": "livestock-production",
    "questionCount": 2
  },
  {
    "id": "agric-mosaic",
    "title": "The Mosaic Leaf",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Crop Pests & Control",
    "topic_slug": "crop-pests-and-control",
    "questionCount": 2
  },
  {
    "id": "agric-storage",
    "title": "Dry Before You Bag",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Harvesting, Processing & Storage",
    "topic_slug": "harvesting-processing-and-storage",
    "questionCount": 2
  },
  {
    "id": "agric-returns",
    "title": "The Fifth Bag",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Farm Economics",
    "topic_slug": "farm-economics",
    "questionCount": 2
  },
  {
    "id": "agric-erosion",
    "title": "Across the Slope",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Soil Science",
    "topic_slug": "soil-science",
    "questionCount": 2
  },
  {
    "id": "agric-seed-test",
    "title": "One Thousand Seeds",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Nursery & Seedbed Preparation",
    "topic_slug": "nursery-and-seedbed-preparation",
    "questionCount": 2
  },
  {
    "id": "agric-tsetse",
    "title": "The Tsetse Fly",
    "subject": "Agricultural Science",
    "subject_slug": "agric",
    "topic": "Animal Health & Parasites",
    "topic_slug": "animal-health-and-parasites",
    "questionCount": 2
  },
  {
    "id": "bio-osmosis",
    "title": "The Thirsty Potato",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Transport in Plants & Animals",
    "topic_slug": "transport-in-plants-and-animals",
    "questionCount": 1
  },
  {
    "id": "bio-photosynthesis",
    "title": "The Starch Test",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Nutrition & Digestion",
    "topic_slug": "nutrition-and-digestion",
    "questionCount": 1
  },
  {
    "id": "bio-mitosis",
    "title": "Twenty-Four Chromosomes",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Cell Division",
    "topic_slug": "cell-division",
    "questionCount": 2
  },
  {
    "id": "bio-genetics",
    "title": "Three to One",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Genetics & Heredity",
    "topic_slug": "genetics-and-heredity",
    "questionCount": 2
  },
  {
    "id": "bio-blood-groups",
    "title": "Four Blood Groups",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Genetics & Heredity",
    "topic_slug": "genetics-and-heredity",
    "questionCount": 2
  },
  {
    "id": "bio-anaerobic",
    "title": "Sealed Flask",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Respiration & Gas Exchange",
    "topic_slug": "respiration-and-gas-exchange",
    "questionCount": 2
  },
  {
    "id": "bio-ecosystem-energy",
    "title": "Ten Percent",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Ecology",
    "topic_slug": "ecology",
    "questionCount": 1
  },
  {
    "id": "bio-kidney",
    "title": "A Hot Afternoon",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Excretion & Homeostasis",
    "topic_slug": "excretion-and-homeostasis",
    "questionCount": 2
  },
  {
    "id": "bio-immunity",
    "title": "A Safe Preview",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Immunity & Health",
    "topic_slug": "immunity-and-health",
    "questionCount": 2
  },
  {
    "id": "bio-classification",
    "title": "Genus First",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Classification of Living Things",
    "topic_slug": "classification-of-living-things",
    "questionCount": 2
  },
  {
    "id": "bio-succession",
    "title": "Life on Bare Rock",
    "subject": "Biology",
    "subject_slug": "biology",
    "topic": "Ecological Succession & Nutrient Cycles",
    "topic_slug": "ecological-succession-and-nutrient-cycles",
    "questionCount": 2
  },
  {
    "id": "chem-mole-water",
    "title": "Counting Moles",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Mole Concept",
    "topic_slug": "mole-concept",
    "questionCount": 2
  },
  {
    "id": "chem-molar-volume-gas",
    "title": "Gas at STP",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Gas Laws and Molar Volume",
    "topic_slug": "gas-laws-and-molar-volume",
    "questionCount": 2
  },
  {
    "id": "chem-boyle-law",
    "title": "Squeezing Gas",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Gas Laws",
    "topic_slug": "gas-laws",
    "questionCount": 2
  },
  {
    "id": "chem-periodic-radius",
    "title": "Size Down the Group",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Periodic Trends",
    "topic_slug": "periodic-trends",
    "questionCount": 2
  },
  {
    "id": "chem-electron-config-12",
    "title": "Twelve Electrons",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Atomic Structure and Electronic Configuration",
    "topic_slug": "atomic-structure-and-electronic-configuration",
    "questionCount": 2
  },
  {
    "id": "chem-ph-strong-acid",
    "title": "The pH Scale",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Acids, Bases and Salts",
    "topic_slug": "acids-bases-and-salts",
    "questionCount": 2
  },
  {
    "id": "chem-redox-electron-loss",
    "title": "Electrons on the Move",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Redox Reactions",
    "topic_slug": "redox-reactions",
    "questionCount": 2
  },
  {
    "id": "chem-alkane-ethane",
    "title": "The Alkane Family",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Organic Chemistry",
    "topic_slug": "organic-chemistry",
    "questionCount": 2
  },
  {
    "id": "chem-empirical-formula",
    "title": "Simplest Ratio",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Stoichiometry and Formula Determination",
    "topic_slug": "stoichiometry-and-formula-determination",
    "questionCount": 2
  },
  {
    "id": "chem-stoichiometry-water",
    "title": "Making Water",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Stoichiometry",
    "topic_slug": "stoichiometry",
    "questionCount": 2
  },
  {
    "id": "chem-isotopes-chlorine",
    "title": "Same Element, New Mass",
    "subject": "Chemistry",
    "subject_slug": "chemistry",
    "topic": "Atomic Structure and Isotopes",
    "topic_slug": "atomic-structure-and-isotopes",
    "questionCount": 2
  },
  {
    "id": "civic-voting-duty",
    "title": "A Voice at the Polls",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Civic duties and political participation",
    "topic_slug": "civic-duties-and-political-participation",
    "questionCount": 2
  },
  {
    "id": "civic-flag",
    "title": "Colours of the Flag",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "National symbols and national identity",
    "topic_slug": "national-symbols-and-national-identity",
    "questionCount": 2
  },
  {
    "id": "civic-efcc-integrity",
    "title": "The Integrity Test",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Integrity and anti-corruption agencies",
    "topic_slug": "integrity-and-anti-corruption-agencies",
    "questionCount": 2
  },
  {
    "id": "civic-ndlea-drugs",
    "title": "Say No to Drugs",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Drug abuse and the NDLEA",
    "topic_slug": "drug-abuse-and-the-ndlea",
    "questionCount": 2
  },
  {
    "id": "civic-road-safety",
    "title": "Where to Cross",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Road safety and traffic rules",
    "topic_slug": "road-safety-and-traffic-rules",
    "questionCount": 2
  },
  {
    "id": "civic-tolerance-integration",
    "title": "Many Peoples, One Nation",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Tolerance, socialization and national integration",
    "topic_slug": "tolerance-socialization-and-national-integration",
    "questionCount": 2
  },
  {
    "id": "civic-rule-of-law",
    "title": "Equal Before the Law",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Rule of law and due process",
    "topic_slug": "rule-of-law-and-due-process",
    "questionCount": 2
  },
  {
    "id": "civic-democracy-consent",
    "title": "Government by Consent",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Democracy and popular participation",
    "topic_slug": "democracy-and-popular-participation",
    "questionCount": 2
  },
  {
    "id": "civic-human-rights-udhr",
    "title": "Rights for Every Human",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Human rights and the UDHR",
    "topic_slug": "human-rights-and-the-udhr",
    "questionCount": 2
  },
  {
    "id": "civic-environment-waste",
    "title": "Cleaner Neighbourhood",
    "subject": "Civic Education",
    "subject_slug": "civic",
    "topic": "Environmental responsibility and sanitation",
    "topic_slug": "environmental-responsibility-and-sanitation",
    "questionCount": 2
  },
  {
    "id": "comm-distribution",
    "title": "Breaking Bulk",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Channels of distribution and the role of the wholesaler",
    "topic_slug": "channels-of-distribution-and-the-role-of-the-wholesaler",
    "questionCount": 2
  },
  {
    "id": "comm-credit",
    "title": "Christmas Stock",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Credit facilities for financing stock",
    "topic_slug": "credit-facilities-for-financing-stock",
    "questionCount": 2
  },
  {
    "id": "comm-insurance",
    "title": "The Fire Claim",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Principles of insurance: indemnity and subrogation",
    "topic_slug": "principles-of-insurance-indemnity-and-subrogation",
    "questionCount": 2
  },
  {
    "id": "comm-export",
    "title": "Export Documents",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Documents used in international trade",
    "topic_slug": "documents-used-in-international-trade",
    "questionCount": 2
  },
  {
    "id": "comm-advertising",
    "title": "The New Bakery",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Advertising media and types of advertising",
    "topic_slug": "advertising-media-and-types-of-advertising",
    "questionCount": 2
  },
  {
    "id": "comm-banking",
    "title": "Standing Order",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Banking services and overdraft",
    "topic_slug": "banking-services-and-overdraft",
    "questionCount": 2
  },
  {
    "id": "comm-consumer",
    "title": "Expired Tinned Milk",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Consumer protection and right to redress",
    "topic_slug": "consumer-protection-and-right-to-redress",
    "questionCount": 2
  },
  {
    "id": "comm-business-org",
    "title": "Partnership Choice",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Forms of business organisation and limited liability",
    "topic_slug": "forms-of-business-organisation-and-limited-liability",
    "questionCount": 2
  },
  {
    "id": "comm-capital-market",
    "title": "Going Public",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Capital market: primary market and shares",
    "topic_slug": "capital-market-primary-market-and-shares",
    "questionCount": 2
  },
  {
    "id": "comm-warehousing",
    "title": "Bonded Warehouse",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Warehousing and foreign trade",
    "topic_slug": "warehousing-and-foreign-trade",
    "questionCount": 2
  },
  {
    "id": "comm-aids",
    "title": "Aids to Trade",
    "subject": "Commerce",
    "subject_slug": "commerce",
    "topic": "Aids to trade and their functions",
    "topic_slug": "aids-to-trade-and-their-functions",
    "questionCount": 2
  },
  {
    "id": "crs-creation-first-day",
    "title": "In the Beginning",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "Creation",
    "topic_slug": "creation",
    "questionCount": 2
  },
  {
    "id": "crs-fall-disobedience",
    "title": "The Broken Garden",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "The Fall",
    "topic_slug": "the-fall",
    "questionCount": 2
  },
  {
    "id": "crs-abraham-covenant",
    "title": "A Sign of Promise",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "Covenant with Abraham",
    "topic_slug": "covenant-with-abraham",
    "questionCount": 2
  },
  {
    "id": "crs-exodus-red-sea",
    "title": "Out of Egypt",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "The Exodus",
    "topic_slug": "the-exodus",
    "questionCount": 2
  },
  {
    "id": "crs-ten-commandments-sabbath",
    "title": "The Law on Stone",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "The Ten Commandments",
    "topic_slug": "the-ten-commandments",
    "questionCount": 2
  },
  {
    "id": "crs-david-goliath",
    "title": "The Unlikely Champion",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "David and Goliath",
    "topic_slug": "david-and-goliath",
    "questionCount": 2
  },
  {
    "id": "crs-solomon-wisdom",
    "title": "The Wise Verdict",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "Solomon's Wisdom",
    "topic_slug": "solomon-s-wisdom",
    "questionCount": 2
  },
  {
    "id": "crs-beatitudes-meek",
    "title": "Blessed Are the Meek",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "The Beatitudes",
    "topic_slug": "the-beatitudes",
    "questionCount": 2
  },
  {
    "id": "crs-good-samaritan",
    "title": "The Good Neighbour",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "Parable of the Good Samaritan",
    "topic_slug": "parable-of-the-good-samaritan",
    "questionCount": 2
  },
  {
    "id": "crs-paul-damascus-road",
    "title": "Light on the Road",
    "subject": "Christian Religious Studies",
    "subject_slug": "crs",
    "topic": "The Conversion of Paul",
    "topic_slug": "the-conversion-of-paul",
    "questionCount": 2
  },
  {
    "id": "econ-elasticity-bread",
    "title": "Bread and Elasticity",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Price elasticity of demand and total revenue",
    "topic_slug": "price-elasticity-of-demand-and-total-revenue",
    "questionCount": 2
  },
  {
    "id": "econ-opportunity-cost",
    "title": "The Tailor's Choice",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Opportunity cost",
    "topic_slug": "opportunity-cost",
    "questionCount": 1
  },
  {
    "id": "econ-multiplier",
    "title": "The Spending Ripple",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "The multiplier",
    "topic_slug": "the-multiplier",
    "questionCount": 2
  },
  {
    "id": "econ-inflation-cpi",
    "title": "The Shrinking Wage",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Inflation and real income",
    "topic_slug": "inflation-and-real-income",
    "questionCount": 2
  },
  {
    "id": "econ-money-store-value",
    "title": "Money Keeps",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Functions and qualities of money",
    "topic_slug": "functions-and-qualities-of-money",
    "questionCount": 2
  },
  {
    "id": "econ-supply-shift",
    "title": "Maize and Fertilizer",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Supply curve: shifts and movements",
    "topic_slug": "supply-curve-shifts-and-movements",
    "questionCount": 2
  },
  {
    "id": "econ-shortage-price",
    "title": "Shortage at ₦400",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Market equilibrium and price adjustment",
    "topic_slug": "market-equilibrium-and-price-adjustment",
    "questionCount": 2
  },
  {
    "id": "econ-per-capita",
    "title": "Income Per Head",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "National income and per capita income",
    "topic_slug": "national-income-and-per-capita-income",
    "questionCount": 2
  },
  {
    "id": "econ-progressive-tax",
    "title": "Two Tax Rates",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Progressive, regressive and proportional taxes",
    "topic_slug": "progressive-regressive-and-proportional-taxes",
    "questionCount": 2
  },
  {
    "id": "econ-oligopoly",
    "title": "Four Big Firms",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Market structures: oligopoly",
    "topic_slug": "market-structures-oligopoly",
    "questionCount": 2
  },
  {
    "id": "econ-average-variable-cost",
    "title": "Cost Per Unit",
    "subject": "Economics",
    "subject_slug": "economics",
    "topic": "Short-run costs and average variable cost",
    "topic_slug": "short-run-costs-and-average-variable-cost",
    "questionCount": 2
  },
  {
    "id": "eng-synonym-ubiquitous",
    "title": "Everywhere at Once",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Vocabulary and Synonyms",
    "topic_slug": "vocabulary-and-synonyms",
    "questionCount": 2
  },
  {
    "id": "eng-antonym-scarce",
    "title": "The Opposite Word",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Antonyms",
    "topic_slug": "antonyms",
    "questionCount": 2
  },
  {
    "id": "eng-concord-neither-nor",
    "title": "Neither and Nor",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Subject-Verb Agreement",
    "topic_slug": "subject-verb-agreement",
    "questionCount": 2
  },
  {
    "id": "eng-future-perfect",
    "title": "By Next Year",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Tenses",
    "topic_slug": "tenses",
    "questionCount": 2
  },
  {
    "id": "eng-passive-voice",
    "title": "Change the Focus",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Active and Passive Voice",
    "topic_slug": "active-and-passive-voice",
    "questionCount": 2
  },
  {
    "id": "eng-reported-speech",
    "title": "He Said He Was Tired",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Reported Speech",
    "topic_slug": "reported-speech",
    "questionCount": 2
  },
  {
    "id": "eng-conditional-were",
    "title": "If I Were You",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Conditionals",
    "topic_slug": "conditionals",
    "questionCount": 2
  },
  {
    "id": "eng-question-tag",
    "title": "A Small Tag",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Question Tags",
    "topic_slug": "question-tags",
    "questionCount": 2
  },
  {
    "id": "eng-preposition-good-at",
    "title": "Good at Maths",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Prepositions",
    "topic_slug": "prepositions",
    "questionCount": 2
  },
  {
    "id": "eng-spelling-accommodation",
    "title": "Winning Spelling",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Spelling",
    "topic_slug": "spelling",
    "questionCount": 2
  },
  {
    "id": "eng-punctuation-exclamation",
    "title": "The Right Mark",
    "subject": "English Language",
    "subject_slug": "english",
    "topic": "Punctuation",
    "topic_slug": "punctuation",
    "questionCount": 2
  },
  {
    "id": "geo-scale",
    "title": "The Scale Bar",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Map Work & Scale",
    "topic_slug": "map-work-and-scale",
    "questionCount": 2
  },
  {
    "id": "geo-bearing",
    "title": "Compass Work",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Map Work & Scale",
    "topic_slug": "map-work-and-scale",
    "questionCount": 2
  },
  {
    "id": "geo-earth-motion",
    "title": "Noon at Thirty East",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "The Earth in Space & Motions",
    "topic_slug": "the-earth-in-space-and-motions",
    "questionCount": 2
  },
  {
    "id": "geo-earthquake",
    "title": "When the Ground Shakes",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Internal Processes & Landforms",
    "topic_slug": "internal-processes-and-landforms",
    "questionCount": 2
  },
  {
    "id": "geo-river",
    "title": "The Cut-Off Meander",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Fluvial Processes & Landforms",
    "topic_slug": "fluvial-processes-and-landforms",
    "questionCount": 2
  },
  {
    "id": "geo-weathering",
    "title": "Ice Splits Rock",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Weathering & Mass Movement",
    "topic_slug": "weathering-and-mass-movement",
    "questionCount": 2
  },
  {
    "id": "geo-climate-nigeria",
    "title": "Two Winds",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Climate & Vegetation",
    "topic_slug": "climate-and-vegetation",
    "questionCount": 2
  },
  {
    "id": "geo-population",
    "title": "Density Check",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Population & Settlement",
    "topic_slug": "population-and-settlement",
    "questionCount": 2
  },
  {
    "id": "geo-vegetation",
    "title": "Buttress Roots",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Vegetation & Biomes",
    "topic_slug": "vegetation-and-biomes",
    "questionCount": 2
  },
  {
    "id": "geo-minerals",
    "title": "Tin and Columbite",
    "subject": "Geography",
    "subject_slug": "geography",
    "topic": "Mining & Energy Resources",
    "topic_slug": "mining-and-energy-resources",
    "questionCount": 2
  },
  {
    "id": "gov-sovereignty",
    "title": "Who Holds Sovereignty?",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Sovereignty and its location",
    "topic_slug": "sovereignty-and-its-location",
    "questionCount": 2
  },
  {
    "id": "gov-checks-balances",
    "title": "Veto and Override",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Separation of powers and checks and balances",
    "topic_slug": "separation-of-powers-and-checks-and-balances",
    "questionCount": 2
  },
  {
    "id": "gov-federalism",
    "title": "Powers Divided",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Federalism and the legislative lists",
    "topic_slug": "federalism-and-the-legislative-lists",
    "questionCount": 2
  },
  {
    "id": "gov-1963-republic",
    "title": "Becoming a Republic",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Nigeria's 1963 Republican Constitution",
    "topic_slug": "nigeria-s-1963-republican-constitution",
    "questionCount": 2
  },
  {
    "id": "gov-indirect-rule",
    "title": "Rule Through Chiefs",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Indirect rule in colonial Nigeria",
    "topic_slug": "indirect-rule-in-colonial-nigeria",
    "questionCount": 2
  },
  {
    "id": "gov-military-rule",
    "title": "Decrees, Not Laws",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Features of military rule",
    "topic_slug": "features-of-military-rule",
    "questionCount": 2
  },
  {
    "id": "gov-pressure-group",
    "title": "Voice, Not Office",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Pressure groups",
    "topic_slug": "pressure-groups",
    "questionCount": 2
  },
  {
    "id": "gov-inec-elections",
    "title": "Who Runs Elections?",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Electoral administration in Nigeria",
    "topic_slug": "electoral-administration-in-nigeria",
    "questionCount": 2
  },
  {
    "id": "gov-civil-service",
    "title": "Permanent and Neutral",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "The civil service",
    "topic_slug": "the-civil-service",
    "questionCount": 2
  },
  {
    "id": "gov-human-rights",
    "title": "Detained Without Trial",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "Fundamental human rights",
    "topic_slug": "fundamental-human-rights",
    "questionCount": 2
  },
  {
    "id": "gov-presidential",
    "title": "One Person, Two Roles",
    "subject": "Government",
    "subject_slug": "government",
    "topic": "The presidential system of government",
    "topic_slug": "the-presidential-system-of-government",
    "questionCount": 2
  },
  {
    "id": "lit-tragedy-hamartia",
    "title": "The Fatal Flaw",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Tragedy",
    "topic_slug": "tragedy",
    "questionCount": 2
  },
  {
    "id": "lit-soliloquy",
    "title": "Alone on Stage",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Drama",
    "topic_slug": "drama",
    "questionCount": 2
  },
  {
    "id": "lit-dramatic-irony",
    "title": "We Know More",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Irony",
    "topic_slug": "irony",
    "questionCount": 2
  },
  {
    "id": "lit-metaphor",
    "title": "Direct Comparison",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Figures of Speech",
    "topic_slug": "figures-of-speech",
    "questionCount": 2
  },
  {
    "id": "lit-alliteration",
    "title": "Opening Sounds",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Sound Devices",
    "topic_slug": "sound-devices",
    "questionCount": 2
  },
  {
    "id": "lit-sonnet",
    "title": "Fourteen Lines",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Poetry",
    "topic_slug": "poetry",
    "questionCount": 2
  },
  {
    "id": "lit-omniscient-narrator",
    "title": "Knows Every Mind",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Narration",
    "topic_slug": "narration",
    "questionCount": 2
  },
  {
    "id": "lit-oxymoron",
    "title": "Opposites Together",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Figures of Speech",
    "topic_slug": "figures-of-speech",
    "questionCount": 2
  },
  {
    "id": "lit-flat-character",
    "title": "Unchanging Role",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Characterisation",
    "topic_slug": "characterisation",
    "questionCount": 2
  },
  {
    "id": "lit-frame-narrative",
    "title": "A Story Inside",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Narrative Structure",
    "topic_slug": "narrative-structure",
    "questionCount": 2
  },
  {
    "id": "lit-oral-literature",
    "title": "Words Carried by Voice",
    "subject": "Literature in English",
    "subject_slug": "literature",
    "topic": "Oral Literature",
    "topic_slug": "oral-literature",
    "questionCount": 2
  },
  {
    "id": "math-quadratic-roots",
    "title": "Two Roots Appear",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Quadratic Equations",
    "topic_slug": "quadratic-equations",
    "questionCount": 2
  },
  {
    "id": "math-simultaneous-elimination",
    "title": "Balanced Equations",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Simultaneous Equations",
    "topic_slug": "simultaneous-equations",
    "questionCount": 2
  },
  {
    "id": "math-ap-nth-term",
    "title": "Steps in a Pattern",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Arithmetic Progressions",
    "topic_slug": "arithmetic-progressions",
    "questionCount": 2
  },
  {
    "id": "math-gp-sum",
    "title": "Doubling Up",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Geometric Progressions",
    "topic_slug": "geometric-progressions",
    "questionCount": 2
  },
  {
    "id": "math-probability-dice",
    "title": "Fair Dice",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Probability",
    "topic_slug": "probability",
    "questionCount": 2
  },
  {
    "id": "math-mean-data",
    "title": "Average Score",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Statistics",
    "topic_slug": "statistics",
    "questionCount": 2
  },
  {
    "id": "math-circle-angle",
    "title": "Angle at the Centre",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Circle Geometry",
    "topic_slug": "circle-geometry",
    "questionCount": 2
  },
  {
    "id": "math-log-value",
    "title": "Powers and Logs",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Logarithms",
    "topic_slug": "logarithms",
    "questionCount": 2
  },
  {
    "id": "math-permutation-books",
    "title": "Order on the Shelf",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Permutations and Combinations",
    "topic_slug": "permutations-and-combinations",
    "questionCount": 2
  },
  {
    "id": "math-differentiate-poly",
    "title": "Slope at a Point",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Differentiation",
    "topic_slug": "differentiation",
    "questionCount": 2
  },
  {
    "id": "math-trig-special",
    "title": "Special Angles",
    "subject": "Mathematics",
    "subject_slug": "mathematics",
    "topic": "Trigonometry",
    "topic_slug": "trigonometry",
    "questionCount": 2
  },
  {
    "id": "phy-newton-second-law",
    "title": "Push the Crate",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Newton's Laws of Motion",
    "topic_slug": "newton-s-laws-of-motion",
    "questionCount": 2
  },
  {
    "id": "phy-ohm-law-current",
    "title": "Lamp Circuit",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Current Electricity",
    "topic_slug": "current-electricity",
    "questionCount": 2
  },
  {
    "id": "phy-density-block",
    "title": "The Heavy Block",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Measurement and Density",
    "topic_slug": "measurement-and-density",
    "questionCount": 2
  },
  {
    "id": "phy-kinetic-energy-ball",
    "title": "Rolling Energy",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Work, Energy and Power",
    "topic_slug": "work-energy-and-power",
    "questionCount": 2
  },
  {
    "id": "phy-projectile-height",
    "title": "Up and Down",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Projectile Motion",
    "topic_slug": "projectile-motion",
    "questionCount": 2
  },
  {
    "id": "phy-wave-speed",
    "title": "Ripples in the Tank",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Waves",
    "topic_slug": "waves",
    "questionCount": 2
  },
  {
    "id": "phy-critical-angle",
    "title": "Bending Light",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Refraction of Light",
    "topic_slug": "refraction-of-light",
    "questionCount": 2
  },
  {
    "id": "phy-heat-capacity-water",
    "title": "Boiling Kettle",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Heat Energy",
    "topic_slug": "heat-energy",
    "questionCount": 2
  },
  {
    "id": "phy-electric-power-heater",
    "title": "Power Rating",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Electrical Energy and Power",
    "topic_slug": "electrical-energy-and-power",
    "questionCount": 2
  },
  {
    "id": "phy-momentum-ball",
    "title": "Catch the Ball",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Momentum and Collisions",
    "topic_slug": "momentum-and-collisions",
    "questionCount": 2
  },
  {
    "id": "phy-half-life-sample",
    "title": "Halving Atoms",
    "subject": "Physics",
    "subject_slug": "physics",
    "topic": "Radioactivity",
    "topic_slug": "radioactivity",
    "questionCount": 2
  }
];

const byId = new Map(STORY_INDEX.map((s) => [s.id, s]));

export function storySummary(id: string): StorySummary | null {
  return byId.get(id) ?? null;
}

export function storyIndexBySubject(subjectSlug?: string | null): StorySummary[] {
  const slug = subjectSlug?.trim();
  if (!slug || slug === "all") return [...STORY_INDEX];
  return STORY_INDEX.filter((s) => s.subject_slug === slug);
}
