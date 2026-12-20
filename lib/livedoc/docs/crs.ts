import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, trimmed } from "../fmt";

const grains = (v: number) => `${trimmed(v, 0)} grains`;
const nk = (v: number) => `₦${trimmed(v, 0)}k`;
const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

/* ------------------------------------------------------------------ */
/* 1. The Parable of the Sower: seed, soil and yield (crs-old-testament) */
/* ------------------------------------------------------------------ */
const sowerYield = defineDoc({
  slug: "sower-yield",
  title: "The Sower: seed, soil and harvest",
  subject: "crs",
  topic: "crs-old-testament",
  subtitle: "An illustrative arithmetic model of the parable's four soils and its thirty, sixty and hundredfold yield",
  blurb: "Set the seed sown, the share that lands on good soil and the yield per seed, then see how the harvest changes — and what the parable says each part means.",
  about:
    "An illustrative teaching model built on the Parable of the Sower (Matthew 13:3–9, 18–23; Mark 4:3–9, 20). Seed falls on four kinds of ground: the path where birds eat it, rocky ground where it springs up quickly but withers, thorny ground where thorns choke it, and good soil where it bears fruit — in the parable's words, some thirty, some sixty, some a hundredfold. For the arithmetic, seed on the first three soils is grouped as 'other soils' and yields no harvest; seed on good soil yields the chosen fold. The model is a simple illustration of the parable's proportions, not an agricultural yield prediction or a formula for spiritual reward. The parable's point is the condition of the soil — the response to the word — and the generous, varied fruitfulness that follows.",
  params: {
    seed: P.num("Seed sown", 400, 100, 1000, 25, grains),
    goodShare: P.num("Share falling on good soil", 25, 10, 80, 1, (v) => `${v.toFixed(0)}%`),
    fold: P.num("Yield on good soil", 60, 30, 100, 10, (v) => `${v.toFixed(0)}fold`),
  },
  model: (p) => {
    const seed = Math.max(0, p.seed);
    const share = clamp(p.goodShare, 10, 80);
    const fold = clamp(p.fold, 30, 100);
    const goodSeed = (seed * share) / 100;
    const otherSeed = seed - goodSeed;
    const harvest = goodSeed * fold;
    const potential = seed * fold;
    const shortfall = potential - harvest;
    return {
      harvest,
      goodSeed,
      otherSeed,
      harvestPerSown: seed > 0 ? harvest / seed : 0,
      potential,
      shortfall,
      seed,
      goodShare: share,
      fold,
    };
  },
  entities: {
    harvest: { label: "the harvest from good soil", fmt: grains },
    goodSeed: { label: "seed on good soil", fmt: grains },
    otherSeed: { label: "seed on the other soils", fmt: grains },
    harvestPerSown: { label: "harvest per seed sown", fmt: (v) => `${trimmed(v, 1)} grains` },
    potential: { label: "harvest if all seed landed on good soil", fmt: grains },
    shortfall: { label: "harvest lost on the other soils", fmt: grains },
    seed: { label: "seed sown", fmt: grains, param: "seed" },
    goodShare: { label: "share on good soil", fmt: (v) => `${v.toFixed(0)}%`, param: "goodShare" },
    fold: { label: "yield on good soil", fmt: (v) => `${v.toFixed(0)}fold`, param: "fold" },
  },
  moves: [
    {
      id: "now.harvest",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["harvest", "goodSeed"],
      entities: ["seed", "goodShare", "goodSeed", "otherSeed", "harvest"],
      say: (c) =>
        `Of [[#seed]] sown, [[#goodShare]] falls on good soil — that is [[#goodSeed]] — while [[#otherSeed]] falls on the path, the rocks and among thorns. The good soil produces [[#harvest]] at a yield of [[#fold]] per seed.`,
      unpack: () => [
        "In the parable the same seed falls on four soils and only the good soil bears fruit. This model adds up the harvest from good soil and counts the rest as yielding nothing.",
      ],
    },
    {
      id: "now.proportion",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["harvestPerSown", "potential", "shortfall"],
      say: (c) =>
        `Across all the seed sown, the average harvest is [[#harvestPerSown]] per seed. If every seed had landed on good soil the harvest would have been [[#potential]], so the other soils account for a shortfall of [[#shortfall]].`,
    },
    {
      id: "mech.soils",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["goodShare", "goodSeed", "harvest"],
      say: (c) =>
        `The parable names four soils: the path where birds snatch the seed, the rocky places with no depth of earth, the thorny ground where thorns choke it, and the good soil that bears fruit (Matthew 13:4–8, 19–23). Here [[#goodShare]] of the seed lands on good soil, and the harvest scales with that share and with the fold.`,
    },
    {
      id: "mech.fold",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["fold", "harvest", "goodSeed"],
      say: (c) =>
        `The parable says good soil bears fruit "some thirtyfold, some sixtyfold, some an hundredfold" (Matthew 13:8, 23; Mark 4:8, 20). The yield setting [[#fold]] stands in for that fruitfulness. The point is not a uniform return: the same seed and the same soil produce different amounts, and all of it is fruit.`,
    },
    shapMove("harvest", (id) =>
      id === "seed" ? "the seed sown" : id === "goodShare" ? "the share on good soil" : id === "fold" ? "the yield on good soil" : id
    ),
    {
      id: "claim.good",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["harvest"],
      say: (c) => `If 10 more of every 100 seeds landed on good soil (up to 80%) the harvest would ${c.claim("good-up")}.`,
    },
    {
      id: "claim.fold",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["harvest"],
      say: (c) => `Raise the yield on good soil by 20 (up to 100fold) and the harvest would ${c.claim("fold-up")}.`,
    },
    {
      id: "claim.seed",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["harvest"],
      say: (c) => `Sow 200 more seeds (up to 1,000) and the harvest would ${c.claim("seed-up")}.`,
    },
  ],
  claims: [
    {
      id: "good-up",
      label: "Harvest with 10 points more seed on good soil",
      mod: (p) => ({ ...p, goodShare: clamp(p.goodShare + 10, 10, 80) }),
      measure: (_p, s) => s.harvest,
      fmt: grains,
      why: (c) =>
        c.p.goodShare >= 79.999
          ? "The share on good soil is already at the model's 80% ceiling, so the harvest cannot rise this way."
          : "The harvest is seed × good-soil share × fold. With seed and fold fixed, a larger share on good soil raises the harvest in proportion — a picture of how the condition of the soil limits the fruit.",
    },
    {
      id: "fold-up",
      label: "Harvest with the good-soil yield 20 higher",
      mod: (p) => ({ ...p, fold: clamp(p.fold + 20, 30, 100) }),
      measure: (_p, s) => s.harvest,
      fmt: grains,
      why: (c) =>
        c.p.fold >= 99.999
          ? "The yield is already at the model's hundredfold ceiling."
          : "A higher yield per seed on good soil multiplies the good-soil harvest directly; the seed on the other soils still yields nothing in this model.",
    },
    {
      id: "seed-up",
      label: "Harvest with 200 more seeds sown",
      mod: (p) => ({ ...p, seed: clamp(p.seed + 200, 100, 1000) }),
      measure: (_p, s) => s.harvest,
      fmt: grains,
      why: (c) =>
        c.p.seed >= 999.999
          ? "The seed sown is already at the model's 1,000-seed ceiling, so the harvest stays put."
          : "More seed means more falls on good soil in proportion, so the harvest rises unless the ceiling trims the sowing.",
    },
  ],
  scenarios: [
    {
      id: "share-halved",
      label: "Half as much seed on good soil",
      hint: "goodShare × 0.5, floor 10%",
      mod: (p) => ({ ...p, goodShare: clamp(p.goodShare * 0.5, 10, 80) }),
      predict: [
        {
          id: "sh-harvest",
          q: "The share falling on good soil is halved (not below 10%). What happens to the harvest?",
          entity: "harvest",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — less seed reaches good soil", flat: "Stays about the same (already at the 10% floor)" }),
          why: () => "The harvest depends on how much seed lands on good soil, so halving that share halves its contribution (or falls by whatever the 10% floor allows).",
        },
        {
          id: "sh-other",
          q: "And the seed on the other soils?",
          entity: "otherSeed",
          opts: dirOpts(0.02, { up: "Rises — more seed falls on the path, rocks and thorns", down: "Falls", flat: "Stays about the same (already at the 10% floor)" }),
          why: () => "Seed not on good soil is on the other soils, so as the good-soil share falls the rest rises by the same amount.",
        },
      ],
    },
    {
      id: "hundredfold",
      label: "Set the yield to a hundredfold",
      hint: "fold = 100, the largest figure the parable names",
      mod: (p) => ({ ...p, fold: 100 }),
      predict: [
        {
          id: "hf-harvest",
          q: "The yield on good soil is set to 100fold. What happens to the harvest?",
          entity: "harvest",
          opts: dirOpts(0.01, { up: "Rises — a larger yield per seed", down: "Falls", flat: "Stays about the same (already 100fold)" }),
          why: () => "The harvest from good soil is good-soil seed times the fold, so moving the yield up to 100 raises the harvest if it was lower, and leaves it unchanged if it was already 100.",
        },
        {
          id: "hf-per",
          q: "And the harvest per seed sown?",
          entity: "harvestPerSown",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same (already 100fold)" }),
          why: () => "Harvest per seed sown is the good-soil share times the fold, so it follows the fold in the same direction.",
        },
      ],
    },
    {
      id: "double-seed",
      label: "Sow twice as much seed",
      hint: "seed × 2, capped at 1,000 grains",
      mod: (p) => ({ ...p, seed: clamp(p.seed * 2, 100, 1000) }),
      predict: [
        {
          id: "ds-harvest",
          q: "The seed sown doubles (up to 1,000 grains). What happens to the harvest?",
          entity: "harvest",
          opts: dirOpts(0.02, { up: "Rises — twice the seed on each soil", down: "Falls", flat: "Stays about the same (already at the 1,000-grain ceiling)" }),
          why: () => "With the good-soil share and the fold unchanged, the good-soil seed and therefore the harvest scale with the total sown — unless the ceiling blocks the increase.",
        },
        {
          id: "ds-other",
          q: "And the seed on the other soils?",
          entity: "otherSeed",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at the 1,000-grain ceiling)" }),
          why: () => "The other soils keep their fixed share of the sowing, so more seed sown also means more seed on the path, rocks and thorns.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "sower-text",
      title: "The Parable of the Sower in Matthew 13",
      source: "Bible, Matthew 13:3–9 and 18–23; Mark 4:3–9, 20",
      gist: "A sower scatters seed; some falls on the path, some on rocky ground, some among thorns, and some on good soil. Only the good soil bears fruit — some thirty, some sixty, some a hundred times what was sown.",
      detail:
        "In Matthew 13:3–9 the sower goes out to sow. Some seed falls along the path and birds eat it; some falls on rocky places with little soil, springs up quickly, then withers when the sun rises because it has no deep root; some falls among thorns that grow up and choke it; and some falls on good soil and produces a crop, 'some a hundred times, some sixty, some thirty' (NIV wording; KJV: 'some an hundredfold, some sixtyfold, some thirtyfold'). Jesus explains the parable in Matthew 13:18–23: the seed is the message of the kingdom, the soils are different responses to it — the evil one snatches away what was sown in the heart, trouble or persecution tests the shallow, worries and wealth choke the word, and the good soil is the one who hears and understands and produces fruit. Mark 4:3–9, 20 and Luke 8:4–15 record the same parable; Mark 4:8 gives the yields as thirty, sixty and a hundred.",
      worked: (c) =>
        `With ${c.f("seed")} sown and ${c.f("goodShare")} on good soil, ${c.f("goodSeed")} grains land on good soil, the rest (${c.f("otherSeed")}) on the other soils. At a ${c.f("fold")} yield the good soil returns ${c.f("harvest")} — ${c.f("harvestPerSown")} per seed sown.`,
      liveIds: ["goodSeed", "harvest", "harvestPerSown"],
    }),
    noteImport({
      id: "sower-meaning",
      title: "Reading the parable's numbers",
      source: "Past Graph study note",
      gist: "The parable's harvest figures picture generous fruitfulness that varies from person to person; the model's arithmetic is a teaching aid, not the parable's message.",
      detail:
        "The parable is not an agricultural manual or a promise of identical returns. Its focus is the soil: the same seed produces nothing on the path, little and short-lived growth on the rocks, stunted growth among thorns, and fruit on good soil. Even on good soil the harvest varies — thirty, sixty, a hundredfold — which readers have often taken as reassurance that different amounts of fruit are all genuine, and that fruitfulness is abundant rather than minimal. The numbers in this page are illustrative: grouping the three unfruitful soils together and assigning a single fold keeps the arithmetic simple, but the parable itself names four soils and three harvest figures. Use the controls to see how the share of good soil and the yield shape the harvest, and read the passages above for what the parable actually teaches.",
      worked: (c) =>
        `Current values: harvest ${c.f("harvest")} from good-soil seed ${c.f("goodSeed")}, out of ${c.f("seed")} sown. If all the seed had landed on good soil the harvest would have been ${c.f("potential")}; the other soils account for the ${c.f("shortfall")} difference.`,
      liveIds: ["harvest", "goodSeed", "potential", "shortfall"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Seed sown", value: s.seed, display: grains(s.seed), color: C.sand },
      { label: "Seed on good soil", value: s.goodSeed, display: grains(s.goodSeed), color: C.teal },
      { label: "Harvest", value: s.harvest, display: grains(s.harvest), color: C.zest },
    ];
    return barScene({
      title: "Seed, good soil and harvest",
      items,
      fmt: grains,
      table: tableOf(c, ["goodSeed", "otherSeed", "harvest", "harvestPerSown", "potential"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. A stewardship budget (crs-ethics)                                */
/* ------------------------------------------------------------------ */
const stewardshipBudget = defineDoc({
  slug: "stewardship-budget",
  title: "A stewardship budget",
  subject: "crs",
  topic: "crs-ethics",
  subtitle: "Giving, saving, repaying debt and wants — and how a savings buffer grows over the months",
  blurb: "Set monthly income and the shares for giving, saving and debt repayment, then watch the budget and the months of cover your buffer builds.",
  about:
    "A teaching model of household budgeting as an exercise in stewardship: using income wisely rather than only spending it. Monthly income is divided by chosen percentages for giving, saving and debt repayment; whatever remains is available for wants and day-to-day spending. After a set number of months the monthly savings accumulate into a buffer, and dividing that buffer by essential monthly expenses shows how many months of essentials it would cover. The percentages are capped so they can never exceed income together. The model is arithmetic for planning, not financial advice, and it does not account for interest, inflation, irregular income or unexpected emergencies; the teaching point is simply that small, steady allocations repeated over time build capacity to give, to repay and to withstand shocks.",
  params: {
    income: P.num("Monthly income", 200, 50, 1000, 10, nk),
    givingPct: P.num("Giving", 10, 0, 30, 1, (v) => `${v.toFixed(0)}%`),
    savingsPct: P.num("Saving", 15, 0, 30, 1, (v) => `${v.toFixed(0)}%`),
    debtPct: P.num("Repaying debt", 5, 0, 30, 1, (v) => `${v.toFixed(0)}%`),
    expenses: P.num("Essential monthly expenses", 120, 30, 800, 10, nk),
    months: P.num("Months saving", 6, 0, 24, 1, (v) => `${v.toFixed(0)} months`),
  },
  model: (p) => {
    const income = Math.max(1, p.income);
    const givingPct = clamp(p.givingPct, 0, 30);
    const savingsPct = clamp(p.savingsPct, 0, 30);
    const debtPct = clamp(p.debtPct, 0, 30);
    const giving = (income * givingPct) / 100;
    const savings = (income * savingsPct) / 100;
    const debt = (income * debtPct) / 100;
    const wants = income - giving - savings - debt;
    const months = Math.max(0, Math.round(p.months));
    const savingsPot = savings * months;
    const expenses = Math.max(1, p.expenses);
    const coverMonths = savingsPot / expenses;
    return {
      coverMonths,
      savingsPot,
      giving,
      savings,
      debt,
      wants,
      expenses,
      income,
      months,
      givingPct,
      savingsPct,
      debtPct,
    };
  },
  entities: {
    coverMonths: { label: "months of essentials your buffer covers", fmt: (v) => `${trimmed(v, 1)} months` },
    savingsPot: { label: "the savings buffer built up", fmt: nk },
    giving: { label: "monthly giving", fmt: nk },
    savings: { label: "monthly saving", fmt: nk },
    debt: { label: "monthly debt repayment", fmt: nk },
    wants: { label: "left for wants and other spending", fmt: nk },
    expenses: { label: "essential monthly expenses", fmt: nk, param: "expenses" },
    income: { label: "monthly income", fmt: nk, param: "income" },
    givingPct: { label: "share given", fmt: (v) => `${v.toFixed(0)}%`, param: "givingPct" },
    savingsPct: { label: "share saved", fmt: (v) => `${v.toFixed(0)}%`, param: "savingsPct" },
    debtPct: { label: "share to debt repayment", fmt: (v) => `${v.toFixed(0)}%`, param: "debtPct" },
    months: { label: "months saving", fmt: (v) => `${v.toFixed(0)} months`, param: "months" },
  },
  moves: [
    {
      id: "now.budget",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["giving", "savings", "wants"],
      entities: ["income", "givingPct", "giving", "savings", "debt", "wants"],
      say: (c) =>
        `From [[#income]] a month, [[#givingPct]] is set aside for giving — [[#giving]]. Saving takes [[#savings]], debt repayment takes [[#debt]], and [[#wants]] is left for wants and other day-to-day spending.`,
      unpack: () => [
        "The budget starts by deciding shares of income deliberately — giving, saving and repaying debt — and the remainder is what is available for wants.",
      ],
    },
    {
      id: "now.buffer",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["months", "savingsPot", "expenses", "coverMonths"],
      say: (c) =>
        `After [[#months]] of saving, the monthly amount has built a buffer of [[#savingsPot]]. Against essential expenses of [[#expenses]] a month, that covers [[#coverMonths]].`,
    },
    {
      id: "mech.steady",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["savings", "months", "savingsPot", "income"],
      say: (c) =>
        `The buffer grows by steady addition: [[#savings]] each month for [[#months]] months gives [[#savingsPot]]. Saving a fixed percentage of [[#income]] makes saving automatic, so the amount grows when income grows and does not depend on what is left at month end.`,
    },
    {
      id: "mech.cover",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["expenses", "coverMonths", "giving", "debt"],
      say: (c) =>
        `Months of cover is the buffer divided by essential expenses [[#expenses]]. It rises if you save more or spend less on essentials, and it is unaffected by giving or debt repayment directly except through what remains to save. Prudent planning often keeps giving, saving and debt repayment as first claims on income — like the principle of setting aside a portion first rather than giving from leftovers.`,
    },
    shapMove("coverMonths", (id) =>
      id === "income"
        ? "monthly income"
        : id === "givingPct"
          ? "the giving share"
          : id === "savingsPct"
            ? "the saving share"
            : id === "debtPct"
              ? "the debt repayment share"
              : id === "expenses"
                ? "essential expenses"
                : id === "months"
                  ? "the number of months"
                  : id
    ),
    {
      id: "claim.give",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["giving"],
      say: (c) => `Raise giving by 5 points (up to 30%) and monthly giving would ${c.claim("give-up")}.`,
    },
    {
      id: "claim.save",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["coverMonths"],
      say: (c) => `Raise saving by 5 points (up to 30%) and months of cover would ${c.claim("save-up")}.`,
    },
    {
      id: "claim.spend",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["coverMonths"],
      say: (c) => `Essential expenses rise by ₦50k a month (up to ₦800k) and months of cover would ${c.claim("spend-up")}.`,
    },
  ],
  claims: [
    {
      id: "give-up",
      label: "Monthly giving with the giving share 5 points higher",
      mod: (p) => ({ ...p, givingPct: clamp(p.givingPct + 5, 0, 30) }),
      measure: (_p, s) => s.giving,
      fmt: nk,
      why: (c) =>
        c.p.givingPct >= 29.999
          ? "Giving is already at the model's 30% ceiling, so monthly giving cannot rise further."
          : "Giving is a fixed percentage of monthly income, so a higher percentage raises the amount given; the extra comes out of what was available for wants.",
    },
    {
      id: "save-up",
      label: "Months of cover with the saving share 5 points higher",
      mod: (p) => ({ ...p, savingsPct: clamp(p.savingsPct + 5, 0, 30) }),
      measure: (_p, s) => s.coverMonths,
      fmt: (v) => `${trimmed(v, 1)} months`,
      why: (c, truth) => {
        if (c.p.savingsPct >= 29.999) return "Saving is already at the model's 30% ceiling, so the buffer cannot grow faster this way.";
        if (c.p.months <= 0) return "No months of saving have passed yet, so the buffer is still zero whatever the saving rate — start the months counter to see the effect.";
        if (truth === "flat") return "The change is too small to show at one decimal place here.";
        return "More saved each month means a larger buffer after the same number of months, and dividing by unchanged essential expenses gives more months of cover.";
      },
    },
    {
      id: "spend-up",
      label: "Months of cover with essential expenses ₦50k higher",
      mod: (p) => ({ ...p, expenses: clamp(p.expenses + 50, 30, 800) }),
      measure: (_p, s) => s.coverMonths,
      fmt: (v) => `${trimmed(v, 1)} months`,
      why: (c) =>
        c.p.expenses >= 799.999
          ? "Essential expenses are already at the model's ₦800k ceiling, so the cover does not change."
          : "Months of cover is the savings buffer divided by essential monthly expenses. A bigger denominator means the same buffer would last fewer months (or it stays at zero if nothing has been saved yet).",
    },
  ],
  scenarios: [
    {
      id: "give-ten",
      label: "Give 10 points more",
      hint: "givingPct + 10, capped at 30%",
      mod: (p) => ({ ...p, givingPct: clamp(p.givingPct + 10, 0, 30) }),
      predict: [
        {
          id: "gt-giving",
          q: "The giving share rises by 10 points (up to 30%). What happens to monthly giving?",
          entity: "giving",
          opts: dirOpts(0.01, { up: "Rises — a bigger share of income is given", down: "Falls", flat: "Stays about the same (already at 30%)" }),
          why: () => "Monthly giving is income times the giving percentage, so it rises with the share unless the 30% ceiling blocks the increase.",
        },
        {
          id: "gt-wants",
          q: "And the amount left for wants and other spending?",
          entity: "wants",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — the extra giving comes out of what remains", flat: "Stays about the same (already at 30%)" }),
          why: () => "Income is fixed and saving and debt repayment are unchanged, so more given leaves less for wants — unless giving is already at its cap.",
        },
      ],
    },
    {
      id: "buffer-five",
      label: "Save 5 points more",
      hint: "savingsPct + 5, capped at 30%",
      mod: (p) => ({ ...p, savingsPct: clamp(p.savingsPct + 5, 0, 30) }),
      predict: [
        {
          id: "bf-cover",
          q: "The saving share rises by 5 points (up to 30%). What happens to the months of essentials your buffer covers?",
          entity: "coverMonths",
          opts: dirOpts(0.01, { up: "Rises — the buffer builds faster", down: "Falls", flat: "Stays about the same (already at 30%, or no months have passed yet)" }),
          why: () => "A bigger monthly saving grows the buffer faster, so it covers more months of essentials unless saving is already at its ceiling or no time has passed yet.",
        },
        {
          id: "bf-pot",
          q: "And the savings buffer built up so far?",
          entity: "savingsPot",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 30%, or no months have passed yet)" }),
          why: () => "The buffer is monthly saving times months elapsed, so it rises with the saving rate unless capped or no months have passed.",
        },
      ],
    },
    {
      id: "lean-month",
      label: "Cut essential expenses by ₦40k",
      hint: "expenses − ₦40k, floor ₦30k",
      mod: (p) => ({ ...p, expenses: clamp(p.expenses - 40, 30, 800) }),
      predict: [
        {
          id: "lm-cover",
          q: "Essential expenses fall by ₦40k (not below ₦30k). What happens to the months of cover?",
          entity: "coverMonths",
          opts: dirOpts(0.01, { up: "Rises — the same buffer lasts longer", down: "Falls", flat: "Stays about the same (expenses already at the floor, or buffer is still empty)" }),
          why: () => "Cover is the buffer divided by essential expenses. A smaller denominator stretches the same buffer over more months, unless expenses are already at the floor or the buffer is zero (nothing saved yet).",
        },
        {
          id: "lm-wants",
          q: "And the monthly income split?",
          entity: "wants",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — expenses are not one of the percentage buckets" }),
          why: () => "Wants is income minus the giving, saving and debt percentages; essential expenses affect how far savings go, not how income is split.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "stewardship-note",
      title: "Stewardship and planning in Christian teaching",
      source: "Bible, Proverbs 21:20; Luke 14:28; 1 Corinthians 4:2",
      gist: "Christian teaching on stewardship presents money and resources as entrusted gifts to be managed wisely — including foresight, saving and generosity — rather than owned absolutely or spent carelessly.",
      detail:
        "The idea of stewardship is that everything we have is entrusted to us to use faithfully (1 Corinthians 4:2 speaks of being found faithful). The wisdom literature of the Old Testament repeatedly pictures wise saving and provision: Proverbs 21:20 contrasts the wise who store up choice food and oil with the foolish who consume everything; Proverbs 6:6–8 points to the ant storing food in summer; Proverbs 13:22 speaks of a good person leaving an inheritance. In the Gospels Jesus teaches counting the cost and planning ahead (Luke 14:28–30) while also warning against greed and anxiety about possessions (Luke 12:15–21). Paul encourages generosity and systematic setting aside (1 Corinthians 16:2; 2 Corinthians 9:6–8). This page's budget is one practical way to put those themes into arithmetic: decide first what to give, save and repay, and live on the rest.",
      worked: (c) =>
        `On ${c.f("income")} a month: giving ${c.f("giving")} (${c.f("givingPct")}), saving ${c.f("savings")} (${c.f("savingsPct")}) and debt repayment ${c.f("debt")} (${c.f("debtPct")}), leaving ${c.f("wants")} for wants.`,
      liveIds: ["income", "giving", "savings", "debt", "wants"],
    }),
    noteImport({
      id: "buffer-note",
      title: "Why a buffer matters",
      source: "Past Graph study note",
      gist: "A savings buffer converts steady monthly saving into months of protection against losing income or facing an unexpected bill; the arithmetic is simple but the habit is the point.",
      detail:
        "If you save a fixed part of your income every month, the total grows by addition: monthly saving times the number of months. Dividing that total by your essential monthly expenses turns it into a language people can act on — how long could I cover rent, food and transport if income stopped? Saving 15% of a steady income for six months builds roughly one month of essentials, so it takes time to reach a three- or six-month cushion. The model starts saving from zero and ignores interest and inflation, and it treats savings as untouched; in real life, the buffer is drawn down in an emergency and then rebuilt. The same steady habit funds giving and debt repayment: small percentages decided in advance, repeated month after month, do most of the work.",
      worked: (c) =>
        `Saving ${c.f("savings")} a month for ${c.f("months")} builds ${c.f("savingsPot")}. With essential expenses at ${c.f("expenses")} a month, that is ${c.f("coverMonths")} of cover.`,
      liveIds: ["savings", "months", "savingsPot", "coverMonths"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Giving", value: s.giving, display: nk(s.giving), color: C.teal },
      { label: "Saving", value: s.savings, display: nk(s.savings), color: C.leafDeep },
      { label: "Debt repayment", value: s.debt, display: nk(s.debt), color: C.sky },
      { label: "Wants and other", value: s.wants, display: nk(s.wants), color: C.zest },
    ];
    return barScene({
      title: "Where each month's income goes",
      items,
      fmt: nk,
      table: tableOf(c, ["coverMonths", "savingsPot", "giving", "savings", "debt", "wants"]),
    });
  },
});

export const crsDocs = [sowerYield, stewardshipBudget];
