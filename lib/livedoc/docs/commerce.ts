import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, naira, trimmed } from "../fmt";

const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

/* ------------------------------------------------------------------ */
/* 1. Channel mark-ups from producer to consumer (com-trade)           */
/* ------------------------------------------------------------------ */
const channelMarkup = defineDoc({
  slug: "channel-markup",
  title: "How mark-ups stack along the chain",
  subject: "commerce",
  topic: "com-trade",
  subtitle: "Producer cost to wholesale price to retail price — and what each link adds",
  blurb: "Set the producer's cost and the two mark-up percentages, then watch the final shelf price and the margin grow.",
  about:
    "A teaching model of a simple distribution channel with two intermediaries. The producer sells to a wholesaler at cost; the wholesaler adds a mark-up on that price to set the wholesale price, and the retailer adds a mark-up on the wholesale price to set the price consumers pay. Because the second mark-up is charged on a price that already contains the first, the mark-ups compound rather than simply adding. The total mark-up is the retail price minus producer cost, the retail margin is total mark-up divided by retail price, and multiplying by units sold gives revenue and the chain's total gross profit. The model ignores VAT, wastage, volume discounts, and the difference between mark-up on cost and margin on selling price.",
  params: {
    cost: P.num("Producer's cost per unit", 1000, 100, 5000, 50, naira(0)),
    wholesaleMarkup: P.num("Wholesaler's mark-up", 20, 5, 50, 1, (v) => `${v.toFixed(0)}% on cost`),
    retailMarkup: P.num("Retailer's mark-up", 35, 5, 80, 1, (v) => `${v.toFixed(0)}% on cost`),
    units: P.num("Units sold", 100, 1, 500, 5, (v) => `${trimmed(v, 0)} units`),
  },
  model: (p) => {
    const cost = Math.max(1, p.cost);
    const wm = clamp(p.wholesaleMarkup, 5, 50);
    const rm = clamp(p.retailMarkup, 5, 80);
    const wholesalePrice = cost * (1 + wm / 100);
    const retailPrice = wholesalePrice * (1 + rm / 100);
    const totalMarkup = retailPrice - cost;
    const marginPct = (totalMarkup / retailPrice) * 100;
    const units = Math.max(0, p.units);
    return {
      retailPrice,
      wholesalePrice,
      totalMarkup,
      marginPct,
      revenue: retailPrice * units,
      chainProfit: totalMarkup * units,
      producerRevenue: cost * units,
      cost,
      units,
      wholesaleMarkup: wm,
      retailMarkup: rm,
    };
  },
  entities: {
    retailPrice: { label: "the retail price", fmt: naira(0) },
    wholesalePrice: { label: "the wholesale price", fmt: naira(0) },
    totalMarkup: { label: "the total mark-up per unit", fmt: naira(0) },
    marginPct: { label: "the retail margin", fmt: (v) => `${v.toFixed(1)}%` },
    revenue: { label: "total sales revenue", fmt: naira(0) },
    chainProfit: { label: "the chain's gross profit", fmt: naira(0) },
    producerRevenue: { label: "the producer's receipts", fmt: naira(0) },
    cost: { label: "producer's cost", fmt: naira(0), param: "cost" },
    wholesaleMarkup: { label: "wholesaler's mark-up", fmt: (v) => `${v.toFixed(0)}%`, param: "wholesaleMarkup" },
    retailMarkup: { label: "retailer's mark-up", fmt: (v) => `${v.toFixed(0)}%`, param: "retailMarkup" },
    units: { label: "units sold", fmt: (v) => `${trimmed(v, 0)} units`, param: "units" },
  },
  moves: [
    {
      id: "now.price",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["retailPrice", "totalMarkup"],
      entities: ["cost", "wholesaleMarkup", "wholesalePrice", "retailMarkup", "retailPrice"],
      say: (c) =>
        `The producer's cost of [[#cost]] gets a [[#wholesaleMarkup]] wholesaler mark-up, giving a wholesale price of [[#wholesalePrice]]. The retailer then adds [[#retailMarkup]], so the shelf price becomes [[#retailPrice]].`,
      unpack: () => [
        "Each link marks up the price it paid, not the original cost: the retailer's percentage applies to the wholesale price, which already includes the wholesaler's profit.",
      ],
    },
    {
      id: "now.margin",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["totalMarkup", "marginPct", "chainProfit"],
      say: (c) =>
        `Between them the two links add [[#totalMarkup]] per unit, which is a retail margin of [[#marginPct]] of the shelf price. Across all units sold, the chain's gross profit is [[#chainProfit]].`,
    },
    {
      id: "mech.compound",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["wholesaleMarkup", "retailMarkup", "retailPrice", "totalMarkup"],
      say: (c) =>
        `The retail price is cost × (1 + wholesaler's rate) × (1 + retailer's rate). That is why [[#wholesaleMarkup]] and [[#retailMarkup]] do not simply add: the second is charged on a base that already contains the first, pushing the shelf price up to [[#retailPrice]] and the total mark-up to [[#totalMarkup]].`,
    },
    {
      id: "mech.margin",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["marginPct", "totalMarkup", "retailPrice", "producerRevenue"],
      say: (c) =>
        `Mark-up and margin are different views of the same gap. Here the gap is [[#totalMarkup]], which is [[#marginPct]] of the [[#retailPrice]] price. Out of the sales revenue, the producer receives [[#producerRevenue]] and the rest covers the intermediaries' mark-ups.`,
    },
    shapMove("retailPrice", (id) =>
      id === "cost"
        ? "the producer's cost"
        : id === "wholesaleMarkup"
          ? "the wholesaler's mark-up"
          : id === "retailMarkup"
            ? "the retailer's mark-up"
            : id === "units"
              ? "units sold"
              : id
    ),
    {
      id: "claim.wm",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["retailPrice"],
      say: (c) => `Raise the wholesaler's mark-up by 10 points (up to 50%) and the shelf price would ${c.claim("wm-up")}.`,
    },
    {
      id: "claim.rm",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["retailPrice"],
      say: (c) => `Raise the retailer's mark-up by 15 points (up to 80%) and the shelf price would ${c.claim("rm-up")}.`,
    },
    {
      id: "claim.units",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["revenue"],
      say: (c) => `Sell 100 more units (up to 500) and sales revenue would ${c.claim("units-up")}.`,
    },
  ],
  claims: [
    {
      id: "wm-up",
      label: "Shelf price with the wholesaler's mark-up 10 points higher",
      mod: (p) => ({ ...p, wholesaleMarkup: clamp(p.wholesaleMarkup + 10, 5, 50) }),
      measure: (_p, s) => s.retailPrice,
      fmt: naira(0),
      why: (c) =>
        c.p.wholesaleMarkup >= 49.999
          ? "The wholesaler's mark-up is already at its 50% ceiling, so the shelf price cannot rise this way."
          : "A bigger wholesaler mark-up raises the wholesale price, and the retailer's percentage is then charged on that larger base, so the shelf price rises by more than the direct increase alone.",
    },
    {
      id: "rm-up",
      label: "Shelf price with the retailer's mark-up 15 points higher",
      mod: (p) => ({ ...p, retailMarkup: clamp(p.retailMarkup + 15, 5, 80) }),
      measure: (_p, s) => s.retailPrice,
      fmt: naira(0),
      why: (c) =>
        c.p.retailMarkup >= 79.999
          ? "The retailer's mark-up is already at its 80% ceiling, so the shelf price stays put."
          : "The retail price is the wholesale price times one plus the retailer's rate, so a higher rate lifts the shelf price in proportion — unless the ceiling cuts the increase.",
    },
    {
      id: "units-up",
      label: "Sales revenue with 100 more units sold",
      mod: (p) => ({ ...p, units: clamp(p.units + 100, 1, 500) }),
      measure: (_p, s) => s.revenue,
      fmt: naira(0),
      why: (c) =>
        c.p.units >= 499.999
          ? "Sales are already at the 500-unit ceiling, so revenue cannot grow further."
          : "Revenue is shelf price times units, and price is unchanged here, so extra units add revenue in proportion.",
    },
  ],
  scenarios: [
    {
      id: "cut-wholesale",
      label: "Halve the wholesaler's mark-up",
      hint: "wholesaleMarkup × 0.5, floor 5%",
      mod: (p) => ({ ...p, wholesaleMarkup: clamp(p.wholesaleMarkup * 0.5, 5, 50) }),
      predict: [
        {
          id: "cw-price",
          q: "The wholesaler's mark-up is halved (not below 5%). What happens to the shelf price?",
          entity: "retailPrice",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — a smaller wholesale margin", flat: "Stays about the same (already at 5%)" }),
          why: () => "A smaller wholesaler mark-up lowers the wholesale price, and the retailer's percentage applies to that lower base, so the shelf price falls unless the mark-up is already at its 5% floor.",
        },
        {
          id: "cw-markup",
          q: "And the total mark-up per unit?",
          entity: "totalMarkup",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 5%)" }),
          why: () => "Total mark-up is shelf price minus producer cost. Cost is unchanged, so the mark-up moves with the shelf price.",
        },
      ],
    },
    {
      id: "premium-retailer",
      label: "Set the retailer's mark-up to 60%",
      hint: "Move the retail mark-up to exactly 60%",
      mod: (p) => ({ ...p, retailMarkup: 60 }),
      predict: [
        {
          id: "pr-price",
          q: "The retailer's mark-up is set to 60%. What happens to the shelf price?",
          entity: "retailPrice",
          opts: dirOpts(0.01, {
            up: "Rises — the old mark-up was below 60%",
            down: "Falls — the old mark-up was above 60%",
            flat: "Stays about the same (already 60%)",
          }),
          why: () => "The retail price rises with the retailer's rate, so moving the mark-up up to 60% raises price if it was lower and lowers it if it was higher. If it was already 60%, nothing changes.",
        },
        {
          id: "pr-margin",
          q: "And the retail margin (mark-up as a share of price)?",
          entity: "marginPct",
          opts: dirOpts(0.005, {
            up: "Rises — a bigger share of the price is mark-up",
            down: "Falls — a smaller share of the price is mark-up",
            flat: "Stays about the same (already 60%)",
          }),
          why: () => "With cost and the wholesaler's mark-up fixed, the retail margin depends only on the retailer's rate: it rises when the rate moves up to 60% from below and falls when it moves down from above.",
        },
      ],
    },
    {
      id: "bulk-order",
      label: "Double the units sold",
      hint: "units × 2, capped at 500",
      mod: (p) => ({ ...p, units: clamp(p.units * 2, 1, 500) }),
      predict: [
        {
          id: "bo-rev",
          q: "Units sold double (up to 500). What happens to sales revenue?",
          entity: "revenue",
          opts: dirOpts(0.01, { up: "Rises — twice the units at the same price", down: "Falls", flat: "Stays about the same (already at 500 units)" }),
          why: () => "Revenue is price times quantity; with the price unchanged, doubling units doubles revenue unless the 500-unit ceiling trims or blocks the increase.",
        },
        {
          id: "bo-profit",
          q: "And the chain's total gross profit?",
          entity: "chainProfit",
          opts: dirOpts(0.01, { up: "Rises in proportion", down: "Falls", flat: "Stays about the same (already at 500 units)" }),
          why: () => "Gross profit per unit is unchanged, so total gross profit moves with the number of units sold.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "markup-margin",
      title: "Mark-up and margin",
      source: "Standard commerce definition",
      gist: "Mark-up is the profit added to cost as a percentage of cost; margin is the same profit as a percentage of selling price. They are related by margin = mark-up ÷ (1 + mark-up).",
      detail:
        "If a retailer buys at ₦100 and marks up 25% on cost, the selling price is ₦125 and the gross profit is ₦25. As a share of cost that is a 25% mark-up; as a share of the ₦125 selling price the margin is only 20%. The bridge is margin = m / (1 + m) where m is the mark-up rate as a decimal, so a 100% mark-up on cost is only a 50% margin. Confusing the two leads to under-pricing: a manager who wants a 25% margin must mark up by 33.3% on cost, not 25%. In a chain, each intermediary applies its own mark-up to the price it paid, so the combined multiplier is the product of the individual multipliers.",
      worked: (c) =>
        `Cost ${c.f("cost")} with a ${c.f("wholesaleMarkup")} wholesaler mark-up gives wholesale price ${c.f("wholesalePrice")}. Adding a ${c.f("retailMarkup")} retailer mark-up gives shelf price ${c.f("retailPrice")} and total mark-up ${c.f("totalMarkup")}, which is a retail margin of ${c.f("marginPct")}.`,
      liveIds: ["wholesalePrice", "retailPrice", "totalMarkup", "marginPct"],
    }),
    noteImport({
      id: "chain-note",
      title: "Why mark-ups compound along a channel",
      source: "Past Graph model note",
      gist: "A 20% mark-up followed by a 35% mark-up multiplies the price by 1.20 × 1.35 = 1.62, not 1.55, because the second mark-up is charged on the first mark-up too.",
      detail:
        "It is tempting to add the percentages along a channel: 20% + 35% = 55%. But the retailer buys at the marked-up wholesale price, so the retailer's 35% applies to cost plus the wholesaler's profit as well as the original cost. The combined multiplier is (1 + 0.20)(1 + 0.35) = 1.62, so the shelf price is 62% above producer cost. This compounding is larger when the mark-ups are larger and when the later link has the higher rate. In the model, changing the wholesaler's mark-up shifts the retail price by the retailer's multiplier as well, and the chain's gross profit per unit is simply the final price minus the producer's cost.",
      worked: (c) =>
        `Combined multiplier here is ${trimmed(c.v("retailPrice") / c.v("cost"), 3)}. On ${c.f("units")} sold, sales revenue is ${c.f("revenue")}, the producer receives ${c.f("producerRevenue")}, and the chain's gross profit is ${c.f("chainProfit")}.`,
      liveIds: ["retailPrice", "revenue", "chainProfit", "producerRevenue"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Producer's cost", value: s.cost, display: naira(0)(s.cost), color: C.sand },
      { label: "Wholesale price", value: s.wholesalePrice, display: naira(0)(s.wholesalePrice), color: C.teal },
      { label: "Retail price", value: s.retailPrice, display: naira(0)(s.retailPrice), color: C.zest },
    ];
    return barScene({
      title: "Price at each link in the chain",
      items,
      fmt: naira(0),
      table: tableOf(c, ["wholesalePrice", "retailPrice", "totalMarkup", "marginPct"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Insurance: premium, expected loss and loading (com-insurance)    */
/* ------------------------------------------------------------------ */
const insuranceRisk = defineDoc({
  slug: "insurance-risk",
  title: "Premiums, risk and the insurer's margin",
  subject: "commerce",
  topic: "com-insurance",
  subtitle: "How an expected loss, a premium rate and an expense loading combine in one policy group",
  blurb: "Set the sum insured, the chance of a loss, the premium rate and the loading to see expected claims and whether the premium covers them.",
  about:
    "A teaching model of how an insurer prices a group of identical policies. The expected loss is the sum insured multiplied by the annual probability of a claim, averaged across the group. The gross premium is the sum insured multiplied by the premium rate, and an administrative loading takes a share of that premium as expenses. The underwriting margin is premium minus expected loss minus administration cost; the loss ratio is expected losses as a percentage of premiums. The model treats risk as a known probability, ignores investment income, reinsurance, claims fluctuation and the difference between frequency and severity of claims. It is arithmetic for understanding why premiums must exceed expected claims plus costs, not actuarial pricing.",
  params: {
    sumInsured: P.num("Sum insured", 1000000, 100000, 5000000, 50000, naira(0)),
    annualRisk: P.num("Chance of a claim this year", 5, 1, 30, 0.5, (v) => `${v.toFixed(1)}%`),
    premiumRate: P.num("Premium rate", 4, 1, 15, 0.5, (v) => `${v.toFixed(1)}% of sum`),
    adminLoad: P.num("Administration loading", 20, 5, 40, 1, (v) => `${v.toFixed(0)}% of premium`),
  },
  model: (p) => {
    const sum = Math.max(1, p.sumInsured);
    const risk = clamp(p.annualRisk, 1, 30);
    const rate = clamp(p.premiumRate, 1, 15);
    const load = clamp(p.adminLoad, 5, 40);
    const expectedLoss = (sum * risk) / 100;
    const premium = (sum * rate) / 100;
    const adminCost = (premium * load) / 100;
    const margin = premium - expectedLoss - adminCost;
    return {
      expectedLoss,
      premium,
      adminCost,
      margin,
      lossRatio: (expectedLoss / premium) * 100,
      payout: sum,
      sumInsured: sum,
      annualRisk: risk,
      premiumRate: rate,
      adminLoad: load,
    };
  },
  entities: {
    expectedLoss: { label: "the expected loss per policy", fmt: naira(0) },
    premium: { label: "the gross premium", fmt: naira(0) },
    adminCost: { label: "administration cost per policy", fmt: naira(0) },
    margin: { label: "the underwriting margin", fmt: naira(0) },
    lossRatio: { label: "the loss ratio", fmt: (v) => `${v.toFixed(1)}%` },
    payout: { label: "the payout if a claim occurs", fmt: naira(0) },
    sumInsured: { label: "sum insured", fmt: naira(0), param: "sumInsured" },
    annualRisk: { label: "chance of a claim", fmt: (v) => `${v.toFixed(1)}%`, param: "annualRisk" },
    premiumRate: { label: "premium rate", fmt: (v) => `${v.toFixed(1)}%`, param: "premiumRate" },
    adminLoad: { label: "administration loading", fmt: (v) => `${v.toFixed(0)}%`, param: "adminLoad" },
  },
  moves: [
    {
      id: "now.price",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["premium", "expectedLoss", "margin"],
      entities: ["sumInsured", "premiumRate", "premium", "expectedLoss"],
      say: (c) =>
        `On a sum insured of [[#sumInsured]], the premium rate sets the gross premium at [[#premium]]. The chance of a claim makes the expected loss [[#expectedLoss]] per policy.`,
      unpack: () => [
        "Expected loss spreads a possible claim across everyone in the group: the full payout multiplied by the probability it happens.",
      ],
    },
    {
      id: "now.margin",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["lossRatio", "adminCost", "margin"],
      say: (c) =>
        `Expected claims take [[#lossRatio]] of the premium, administration takes [[#adminCost]], and the underwriting margin is [[#margin]]. A positive margin means the premium covers expected claims and expenses; a negative one means it does not.`,
    },
    {
      id: "mech.expected",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["payout", "annualRisk", "expectedLoss"],
      say: (c) =>
        `If a claim happens the insurer pays [[#payout]]. Averaged over the group, a [[#annualRisk]] chance of a claim produces an expected loss of [[#expectedLoss]] per policy: rare large claims and common small ones can have the same expected loss but very different risk.`,
    },
    {
      id: "mech.loading",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["premium", "adminLoad", "adminCost", "margin"],
      say: (c) =>
        `The loading is a share of the premium, not of the sum insured: at [[#adminLoad]] of the [[#premium]] premium, administration costs [[#adminCost]]. Whatever is left after expected claims and administration is the underwriting margin of [[#margin]].`,
    },
    shapMove("margin", (id) =>
      id === "sumInsured"
        ? "the sum insured"
        : id === "annualRisk"
          ? "the chance of a claim"
          : id === "premiumRate"
            ? "the premium rate"
            : id === "adminLoad"
              ? "the administration loading"
              : id
    ),
    {
      id: "claim.risk",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["lossRatio"],
      say: (c) => `Raise the chance of a claim by 5 points (up to 30%) and the loss ratio would ${c.claim("risk-up")}.`,
    },
    {
      id: "claim.premium",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["margin"],
      say: (c) => `Cut the premium rate by 1 point (not below 1%) and the underwriting margin would ${c.claim("premium-cut")}.`,
    },
    {
      id: "claim.admin",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["margin"],
      say: (c) => `Raise the administration loading by 10 points (up to 40%) and the underwriting margin would ${c.claim("admin-up")}.`,
    },
  ],
  claims: [
    {
      id: "risk-up",
      label: "Loss ratio with a higher chance of a claim",
      mod: (p) => ({ ...p, annualRisk: clamp(p.annualRisk + 5, 1, 30) }),
      measure: (_p, s) => s.lossRatio,
      fmt: (v) => `${v.toFixed(1)}%`,
      why: (c) =>
        c.p.annualRisk >= 29.999
          ? "The chance of a claim is already at its 30% ceiling, so expected losses and the loss ratio cannot rise."
          : "Expected loss is sum insured times the chance of a claim, while the premium is unchanged, so a higher claim probability raises expected losses and the loss ratio in proportion.",
    },
    {
      id: "premium-cut",
      label: "Underwriting margin with a premium rate 1 point lower",
      mod: (p) => ({ ...p, premiumRate: clamp(p.premiumRate - 1, 1, 15) }),
      measure: (_p, s) => s.margin,
      fmt: naira(0),
      why: (c) =>
        c.p.premiumRate <= 1.001
          ? "The premium rate is already at its 1% floor, so the premium cannot fall further."
          : "A lower rate cuts the premium while expected claims stay the same. Administration falls a little too because it is a share of the premium, but not by enough to offset the drop, so the margin falls.",
    },
    {
      id: "admin-up",
      label: "Underwriting margin with a higher administration loading",
      mod: (p) => ({ ...p, adminLoad: clamp(p.adminLoad + 10, 5, 40) }),
      measure: (_p, s) => s.margin,
      fmt: naira(0),
      why: (c) =>
        c.p.adminLoad >= 39.999
          ? "The administration loading is already at its 40% ceiling, so costs and margin stay put."
          : "Loading is a percentage of the premium, and the premium does not change here, so a higher loading takes more for administration and leaves a smaller underwriting margin.",
    },
  ],
  scenarios: [
    {
      id: "bad-year",
      label: "A bad year for claims",
      hint: "Add 10 points to the chance of a claim, capped at 30%",
      mod: (p) => ({ ...p, annualRisk: clamp(p.annualRisk + 10, 1, 30) }),
      predict: [
        {
          id: "by-loss",
          q: "The chance of a claim rises by 10 points (up to 30%). What happens to the expected loss per policy?",
          entity: "expectedLoss",
          opts: dirOpts(0.02, { up: "Rises — more frequent claims", down: "Falls", flat: "Stays about the same (already at the 30% ceiling)" }),
          why: () => "Expected loss is sum insured times claim probability, so a higher probability raises expected loss unless the ceiling blocks the increase.",
        },
        {
          id: "by-margin",
          q: "And the underwriting margin?",
          entity: "margin",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — expected claims eat into the premium", flat: "Stays about the same (already at the 30% ceiling)" }),
          why: () => "Premium and administration are unchanged by claim probability, so extra expected losses come straight out of the margin — unless the ceiling prevents any change.",
        },
      ],
    },
    {
      id: "rate-rise",
      label: "Raise premium rates by 2 points",
      hint: "premiumRate + 2, capped at 15%",
      mod: (p) => ({ ...p, premiumRate: clamp(p.premiumRate + 2, 1, 15) }),
      predict: [
        {
          id: "rr-premium",
          q: "The premium rate rises by 2 points (up to 15%). What happens to the gross premium?",
          entity: "premium",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 15%)" }),
          why: () => "Premium is the sum insured times the rate, so a higher rate raises the premium unless the rate is already at its ceiling.",
        },
        {
          id: "rr-ratio",
          q: "And the loss ratio?",
          entity: "lossRatio",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — a bigger premium base spreads the same expected loss", flat: "Stays about the same (already at 15%)" }),
          why: () => "Expected losses are unchanged while the premium grows, so the loss ratio (expected loss ÷ premium) falls unless the rate is already capped.",
        },
      ],
    },
    {
      id: "lower-load",
      label: "Set the administration loading to 10%",
      hint: "Move the loading to exactly 10% of premium",
      mod: (p) => ({ ...p, adminLoad: 10 }),
      predict: [
        {
          id: "ll-cost",
          q: "The administration loading is set to 10% of premium. What happens to administration cost per policy?",
          entity: "adminCost",
          opts: dirOpts(0.01, {
            up: "Rises — the old loading was below 10%",
            down: "Falls — the old loading was above 10%",
            flat: "Stays about the same (already 10%)",
          }),
          why: () => "Administration cost is loading times premium, and the premium is unchanged here, so cost moves in the same direction as the loading: down if it was above 10%, up if it was below.",
        },
        {
          id: "ll-margin",
          q: "And the underwriting margin?",
          entity: "margin",
          opts: dirOpts(0.01, {
            up: "Rises — lower administration costs",
            down: "Falls — higher administration costs",
            flat: "Stays about the same (already 10%)",
          }),
          why: () => "With premium and expected losses fixed, a change in administration cost passes straight through to the margin in the opposite direction.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "risk-pooling",
      title: "Risk pooling and expected loss",
      source: "Standard insurance principle",
      gist: "Insurance pools many similar risks; the expected loss per policy is the payout multiplied by the probability of a claim, and premiums must cover expected losses plus expenses.",
      detail:
        "An insurer collects premiums from a large group so that the few who suffer a loss can be paid. The expected loss is not a prediction of any one policy; it is the average payout across the group, equal to the loss amount times the probability of a claim. If each of 1,000 similar properties has a 5% annual chance of a ₦1,000,000 loss, the group expects about 50 claims and ₦50,000,000 of losses, or ₦50,000 per policy. The gross premium must exceed the expected loss plus administration, commission and a margin for uncertainty. Pooling works best when risks are similar and not too correlated; a flood hitting everyone at once breaks the assumption, which is why insurers use reinsurance and capital.",
      worked: (c) =>
        `Sum insured ${c.f("sumInsured")} with a ${c.f("annualRisk")} claim probability gives expected loss ${c.f("expectedLoss")}. The ${c.f("premiumRate")} premium rate charges ${c.f("premium")}, of which administration uses ${c.f("adminCost")}, leaving a margin of ${c.f("margin")} (loss ratio ${c.f("lossRatio")}).`,
      liveIds: ["expectedLoss", "premium", "adminCost", "margin", "lossRatio"],
    }),
    noteImport({
      id: "loss-ratio-note",
      title: "Loss ratio and loading",
      source: "Past Graph model note",
      gist: "The loss ratio is expected claims divided by premiums; the loading is the share of premium used for expenses and margin. A loss ratio near or above 100% means the premium does not cover claims.",
      detail:
        "A loss ratio of 70% means 70 kobo of every naira of premium is expected to go out as claims. Some of the remaining 30% covers administration, commissions and taxes, and what is left is the underwriting margin. In this model the administration loading is simply a fixed percentage of the premium, so margin = premium × (1 − loading) − expected loss. Lowering the premium rate or raising the claim probability pushes the loss ratio up and the margin down. Real insurers also earn investment income on premiums held before claims are paid, and they hold capital against years when claims exceed expectations — both are left out here to keep the arithmetic clear.",
      worked: (c) =>
        `Expected loss ${c.f("expectedLoss")} ÷ premium ${c.f("premium")} gives a loss ratio of ${c.f("lossRatio")}. Administration takes ${c.f("adminCost")}, leaving margin ${c.f("margin")} on each ${c.f("sumInsured")} policy.`,
      liveIds: ["lossRatio", "margin", "adminCost"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Expected loss", value: s.expectedLoss, display: naira(0)(s.expectedLoss), color: C.zest },
      { label: "Administration", value: s.adminCost, display: naira(0)(s.adminCost), color: C.sand },
      { label: "Underwriting margin", value: s.margin, display: naira(0)(s.margin), color: s.margin >= 0 ? C.leafDeep : C.rose },
    ];
    return barScene({
      title: "Where the premium goes (per policy)",
      items,
      fmt: naira(0),
      table: tableOf(c, ["expectedLoss", "premium", "lossRatio", "adminCost", "margin"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 3. The working-capital cycle (com-finance)                          */
/* ------------------------------------------------------------------ */
const workingCapitalCycle = defineDoc({
  slug: "working-capital-cycle",
  title: "The working-capital cycle",
  subject: "commerce",
  topic: "com-finance",
  subtitle: "Inventory days plus receivable days minus payable days — and the cash it ties up",
  blurb: "Change how long stock sits, how slowly customers pay and how long suppliers wait, then see the cash cycle and its financing cost.",
  about:
    "A teaching model of the cash conversion cycle. Inventory days is how long goods sit before sale, receivable days is how long customers take to pay, and payable days is how long the business takes to pay its suppliers. The operating cycle is inventory plus receivables; subtracting payable days gives the cash cycle, the number of days between paying for stock and collecting cash from customers. Multiplying the cycle by daily sales gives the working capital tied up in the cycle, and a financing rate gives an annual cost when that figure is positive. The model assumes steady sales and costs, ignores seasonality and profit margins, and treats a negative cycle as suppliers financing the business (no financing cost is charged on it).",
  params: {
    inventoryDays: P.num("Inventory days", 60, 20, 120, 1, (v) => `${v.toFixed(0)} days`),
    receivableDays: P.num("Receivable days", 45, 10, 90, 1, (v) => `${v.toFixed(0)} days`),
    payableDays: P.num("Payable days", 30, 10, 90, 1, (v) => `${v.toFixed(0)} days`),
    dailySales: P.num("Daily sales", 100000, 10000, 500000, 10000, naira(0)),
    annualRate: P.num("Financing rate", 20, 5, 40, 1, (v) => `${v.toFixed(0)}% a year`),
  },
  model: (p) => {
    const inv = p.inventoryDays;
    const rec = p.receivableDays;
    const pay = p.payableDays;
    const cycle = inv + rec - pay;
    const operatingDays = inv + rec;
    const workingCapital = p.dailySales * cycle;
    const financingCost = (Math.max(0, workingCapital) * p.annualRate) / 100;
    return {
      workingCapital,
      financingCost,
      cycle,
      operatingDays,
      dailySales: p.dailySales,
      annualRate: p.annualRate,
      inventoryDays: inv,
      receivableDays: rec,
      payableDays: pay,
    };
  },
  entities: {
    workingCapital: { label: "working capital tied up in the cycle", fmt: naira(0) },
    financingCost: { label: "the annual financing cost", fmt: naira(0) },
    cycle: { label: "the cash cycle", fmt: (v) => `${v.toFixed(0)} days` },
    operatingDays: { label: "the operating cycle", fmt: (v) => `${v.toFixed(0)} days` },
    inventoryDays: { label: "inventory days", fmt: (v) => `${v.toFixed(0)} days`, param: "inventoryDays" },
    receivableDays: { label: "receivable days", fmt: (v) => `${v.toFixed(0)} days`, param: "receivableDays" },
    payableDays: { label: "payable days", fmt: (v) => `${v.toFixed(0)} days`, param: "payableDays" },
    dailySales: { label: "daily sales", fmt: naira(0), param: "dailySales" },
    annualRate: { label: "financing rate", fmt: (v) => `${v.toFixed(0)}% a year`, param: "annualRate" },
  },
  moves: [
    {
      id: "now.cycle",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["cycle", "operatingDays"],
      entities: ["inventoryDays", "receivableDays", "operatingDays", "payableDays", "cycle"],
      say: (c) =>
        `Goods sit in stock for [[#inventoryDays]] and customers take [[#receivableDays]] to pay, so the operating cycle is [[#operatingDays]]. Suppliers wait [[#payableDays]] for their money, which leaves a cash cycle of [[#cycle]].`,
      unpack: () => [
        "Payables are subtracted because supplier credit is money the business owes but still holds; receivables and inventory are days the business has paid out (or tied up cash) and is waiting to get it back.",
      ],
    },
    {
      id: "now.cash",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["dailySales", "workingCapital", "financingCost"],
      say: (c) =>
        `At [[#dailySales]] of sales a day, each day of the cycle ties up that much cash, so the cycle requires [[#workingCapital]] of working capital. Financing a positive balance at [[#annualRate]] costs [[#financingCost]] a year (a negative balance is supplier finance and is charged nothing here).`,
    },
    {
      id: "mech.levers",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["payableDays", "receivableDays", "inventoryDays", "cycle"],
      say: (c) =>
        `Only three things shorten or lengthen the cycle: holding less stock (inventory days [[#inventoryDays]]), collecting faster (receivable days [[#receivableDays]]), or negotiating longer supplier credit (payable days [[#payableDays]]). The first two add to the cycle, the third subtracts from it.`,
    },
    {
      id: "mech.finance",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["workingCapital", "annualRate", "financingCost"],
      say: (c) =>
        `Working capital is daily sales times the cycle: [[#workingCapital]] now. The financing cost is the positive balance multiplied by the rate [[#annualRate]], giving [[#financingCost]] a year. Cutting one day from the cycle frees a day's sales of cash, which is why retailers chase inventory turns and prompt payment.`,
    },
    shapMove("workingCapital", (id) =>
      id === "inventoryDays"
        ? "inventory days"
        : id === "receivableDays"
          ? "receivable days"
          : id === "payableDays"
            ? "payable days"
            : id === "dailySales"
              ? "daily sales"
              : id === "annualRate"
                ? "the financing rate"
                : id
    ),
    {
      id: "claim.collect",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["cycle"],
      say: (c) => `Collect 10 days faster (down to 10 days) and the cash cycle would ${c.claim("collect-faster")}.`,
    },
    {
      id: "claim.pay",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["cycle"],
      say: (c) => `Negotiate 10 more days of supplier credit (up to 90 days) and the cash cycle would ${c.claim("pay-slower")}.`,
    },
    {
      id: "claim.stock",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["workingCapital"],
      say: (c) => `Cut inventory days by 15 (down to 20 days) and working capital would ${c.claim("stock-cut")}.`,
    },
  ],
  claims: [
    {
      id: "collect-faster",
      label: "Cash cycle with 10 fewer receivable days",
      mod: (p) => ({ ...p, receivableDays: clamp(p.receivableDays - 10, 10, 90) }),
      measure: (_p, s) => s.cycle,
      fmt: (v) => `${v.toFixed(0)} days`,
      why: (c) =>
        c.p.receivableDays <= 10.001
          ? "Receivable days are already at their 10-day floor, so customers cannot be made to pay faster in this model."
          : "Receivable days are added into the cycle, so collecting sooner lowers the cycle by the same number of days (it may make the cycle negative, meaning suppliers finance the business).",
    },
    {
      id: "pay-slower",
      label: "Cash cycle with 10 more payable days",
      mod: (p) => ({ ...p, payableDays: clamp(p.payableDays + 10, 10, 90) }),
      measure: (_p, s) => s.cycle,
      fmt: (v) => `${v.toFixed(0)} days`,
      why: (c) =>
        c.p.payableDays >= 89.999
          ? "Payable days are already at the 90-day ceiling, so supplier credit cannot stretch further here."
          : "Payables are subtracted from the cycle because supplier credit is cash the business keeps for longer, so delaying payment shortens the cycle.",
    },
    {
      id: "stock-cut",
      label: "Working capital with inventory days 15 lower",
      mod: (p) => ({ ...p, inventoryDays: clamp(p.inventoryDays - 15, 20, 120) }),
      measure: (_p, s) => s.workingCapital,
      fmt: naira(0),
      why: (c) =>
        c.p.inventoryDays <= 20.001
          ? "Inventory days are already at their 20-day floor, so stock cannot be cut further in this model."
          : "Working capital is daily sales times the cycle. Lower inventory days shave the cycle by the same amount (or whatever the floor allows), so less cash is tied up — and if the cycle was already negative it becomes more negative.",
    },
  ],
  scenarios: [
    {
      id: "slower-suppliers",
      label: "Suppliers allow 20 more days",
      hint: "payableDays + 20, capped at 90",
      mod: (p) => ({ ...p, payableDays: clamp(p.payableDays + 20, 10, 90) }),
      predict: [
        {
          id: "ss-cycle",
          q: "Supplier credit stretches by 20 days (up to 90). What happens to the cash cycle?",
          entity: "cycle",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — the business holds cash longer", flat: "Stays about the same (already at 90 days)" }),
          why: () => "Payable days are subtracted from the cycle, so more supplier credit lowers the cycle unless the 90-day ceiling blocks the change.",
        },
        {
          id: "ss-wc",
          q: "And the working capital tied up in the cycle?",
          entity: "workingCapital",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — less own cash is tied up", flat: "Stays about the same (already at 90 days)" }),
          why: () => "Working capital is daily sales times the cycle, so it moves with the cycle; a lower cycle means less cash tied up (or a larger negative balance financed by suppliers).",
        },
      ],
    },
    {
      id: "tighter-credit",
      label: "Collect receivables twice as fast",
      hint: "receivableDays × 0.5, floor 10 days",
      mod: (p) => ({ ...p, receivableDays: clamp(p.receivableDays * 0.5, 10, 90) }),
      predict: [
        {
          id: "tc-cycle",
          q: "Receivable days are halved (not below 10). What happens to the cash cycle?",
          entity: "cycle",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — cash comes in sooner", flat: "Stays about the same (already at 10 days)" }),
          why: () => "Halving receivable days cuts the cycle by the days saved, unless the 10-day floor leaves them unchanged.",
        },
        {
          id: "tc-fin",
          q: "And the annual financing cost?",
          entity: "financingCost",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — less working capital to finance", flat: "Stays about the same (already at 10 days, or working capital is zero/negative)" }),
          why: () => "Financing cost is charged only on positive working capital. A shorter cycle lowers working capital and therefore the cost, unless the cycle is already at or below zero (so the cost stays zero) or receivable days are already at the floor.",
        },
      ],
    },
    {
      id: "financing-shock",
      label: "Financing rate jumps 10 points",
      hint: "annualRate + 10, capped at 40%",
      mod: (p) => ({ ...p, annualRate: clamp(p.annualRate + 10, 5, 40) }),
      predict: [
        {
          id: "fs-cost",
          q: "The financing rate rises by 10 points (up to 40%). What happens to the annual financing cost?",
          entity: "financingCost",
          opts: dirOpts(0.01, {
            up: "Rises — borrowing against the cycle costs more",
            down: "Falls",
            flat: "Stays about the same (rate already capped, or working capital is zero/negative so nothing is borrowed)",
          }),
          why: () => "The cost is positive working capital times the rate. With working capital above zero a higher rate costs more unless the rate is already at its ceiling; if working capital is zero or negative the cost stays at zero.",
        },
        {
          id: "fs-cycle",
          q: "And the cash cycle in days?",
          entity: "cycle",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — the rate does not change the days" }),
          why: () => "The cycle depends only on inventory, receivable and payable days; the financing rate changes what the cash costs, not how long it is tied up.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "ccc-note",
      title: "The cash conversion cycle",
      source: "Standard working-capital concept",
      gist: "Cash cycle = inventory days + receivable days − payable days. It measures how long cash is tied up between paying for stock and collecting from customers.",
      detail:
        "Inventory days (also days inventory outstanding) is how long stock is held before sale; receivable days (days sales outstanding) is how long customers take to pay; payable days (days payables outstanding) is how long the business takes to pay suppliers. Adding the first two gives the operating cycle — the time from buying stock to collecting cash from its sale. Subtracting payable days gives the cash conversion cycle: the stretch that must be financed by the business's own cash or borrowing. A negative cycle means customers pay before suppliers are paid, so suppliers effectively finance the business. Short cycles free cash for other uses; long cycles create a funding need that grows with sales.",
      worked: (c) =>
        `Inventory ${c.f("inventoryDays")} + receivables ${c.f("receivableDays")} − payables ${c.f("payableDays")} = cash cycle ${c.f("cycle")}. At ${c.f("dailySales")} of daily sales that is ${c.f("workingCapital")} of working capital and ${c.f("financingCost")} a year in financing cost at ${c.f("annualRate")}.`,
      liveIds: ["cycle", "operatingDays", "workingCapital", "financingCost"],
    }),
    noteImport({
      id: "wc-note",
      title: "Why one day matters",
      source: "Past Graph model note",
      gist: "Each day removed from the cash cycle releases one day's sales in cash; financing cost falls by that amount times the annual rate.",
      detail:
        "Working capital tied up in the cycle is roughly daily sales multiplied by the cycle length. This is why a business growing quickly can run short of cash even while selling at a profit: every extra day of stock or slower payment absorbs more cash. Halving receivable days or negotiating longer supplier credit pulls the cycle down, while stocking up pushes it up. In this model daily sales are constant and the cycle is multiplied by them directly; real statements use cost of goods sold for inventory days and sales for receivable days, and sales growth would scale the cash tied up over time. The financing cost shown applies the annual rate to positive working capital only.",
      worked: (c) =>
        `Current cash cycle ${c.f("cycle")} with operating cycle ${c.f("operatingDays")}. Working capital ${c.f("workingCapital")}; financing cost ${c.f("financingCost")} a year at ${c.f("annualRate")}.`,
      liveIds: ["cycle", "workingCapital", "financingCost"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "receivableDays",
      yEntity: "workingCapital",
      title: "Working capital against receivable days",
      xLabel: "receivable days",
      yLabel: "working capital tied up",
      xFmt: (v) => `${v.toFixed(0)} d`,
      yFmt: (v) => naira(0)(v),
      tableIds: ["cycle", "operatingDays", "workingCapital", "financingCost"],
      markerLabel: `now ${naira(0)(s.workingCapital)}`,
      guides: [{ axis: "y", at: 0, label: "zero", color: C.teal }],
      color: C.zest,
    }),
});

export const commerceDocs = [channelMarkup, insuranceRisk, workingCapitalCycle];
