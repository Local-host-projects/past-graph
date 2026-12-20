import { defineDoc, P } from "../simple";
import { barScene, plotScene, prim, sample, scene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts } from "../patterns";
import { clamp, naira, num, pct, signedPct } from "../fmt";

const signed2 = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;

/* ------------------------------------------------------------------ */
/* 1. Demand, supply and a controlled price                            */
/* ------------------------------------------------------------------ */
const marketEquilibrium = defineDoc({
  slug: "market-equilibrium",
  title: "Where demand meets supply",
  subject: "economics",
  topic: "policy",
  subtitle: "Linear demand and supply, a controlled price, and the gap it opens",
  blurb: "Slide the curves and the cap: watch the market clear, or queue and ration.",
  about:
    "A teaching model of a single competitive market with linear demand Qd = a − bP and supply Qs = c + dP. The free-market equilibrium solves Qd = Qs. A controlled price Pc is then compared with that equilibrium: below it creates a shortage, above it a surplus, and the market can only trade the short side, min(Qd, Qs). Quantities are clamped at zero so the straight lines are never extrapolated into negative output. Consumer and producer surplus are measured at the quantity actually traded.",
  params: {
    demandIntercept: P.num("Demand intercept a", 100, 60, 120, 5, (v) => `${v.toFixed(0)} units`),
    demandSlope: P.num("Demand slope b", 2, 1, 3, 0.1, (v) => v.toFixed(1)),
    supplyIntercept: P.num("Supply intercept c", 10, 0, 30, 1, (v) => `${v.toFixed(0)} units`),
    supplySlope: P.num("Supply slope d", 1, 0.5, 2.5, 0.1, (v) => v.toFixed(1)),
    controlPrice: P.num("Controlled price", 20, 0, 100, 1, naira(0)),
  },
  model: (p) => {
    const b = Math.max(0.1, p.demandSlope);
    const d = Math.max(0.1, p.supplySlope);
    const price = clamp((p.demandIntercept - p.supplyIntercept) / (b + d), 0, 200);
    const quantity = Math.max(0, p.demandIntercept - b * price);
    const pc = clamp(p.controlPrice, 0, 100);
    const qd = Math.max(0, p.demandIntercept - b * pc);
    const qs = Math.max(0, p.supplyIntercept + d * pc);
    const shortage = Math.max(0, qd - qs);
    const surplus = Math.max(0, qs - qd);
    const traded = Math.min(qd, qs);
    const cs = traded * 0.5 * Math.max(0, p.demandIntercept / b - pc);
    const ps = traded * 0.5 * Math.max(0, pc + p.supplyIntercept / d);
    return { price, quantity, controlPrice: pc, shortage, surplus, cs, ps, totalSurplus: cs + ps };
  },
  entities: {
    price: { label: "the equilibrium price", fmt: naira(0) },
    quantity: { label: "the equilibrium quantity", fmt: num(0, "units") },
    controlPrice: { label: "the controlled price", fmt: naira(0) },
    shortage: { label: "the shortage", fmt: num(0, "units") },
    surplus: { label: "the surplus", fmt: num(0, "units") },
    cs: { label: "consumer surplus", fmt: naira(0) },
    ps: { label: "producer surplus", fmt: naira(0) },
    totalSurplus: { label: "total surplus", fmt: naira(0) },
  },
  naive: ["price", "quantity", "shortage", "totalSurplus"],
  moves: [
    {
      id: "now.balance",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["price", "quantity", "shortage", "surplus"],
      entities: ["price", "quantity", "shortage", "surplus"],
      say: (c) => {
        const sh = c.v("shortage");
        const su = c.v("surplus");
        const state = sh > 0.5 ? `a shortage of [[#shortage]]` : su > 0.5 ? `a surplus of [[#surplus]]` : `no gap at all`;
        return `At a controlled price of [[#controlPrice]] there is ${state}. Left alone, the same market clears at [[#price]] with [[#quantity]] traded.`;
      },
      unpack: () => [
        "The controlled price does not move the curves; it picks a different point on them. The short side of the market decides how much actually changes hands, which is why a shortage and a surplus are not mirror-image success stories.",
      ],
    },
    {
      id: "now.control",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["controlPrice", "price"],
      say: (c) => {
        const pc = c.v("controlPrice");
        const eq = c.v("price");
        if (Math.abs(pc - eq) < 0.5) return `The control sits almost exactly on the equilibrium price, so it is not binding: the market behaves as if there were no control at all.`;
        return pc < eq
          ? `The control is a ceiling below equilibrium. Buyers want more than sellers offer, so the queue does the rationing instead of the price.`
          : `The control is a floor above equilibrium. Sellers offer more than buyers want, so unsold stock does the rationing instead of the price.`;
      },
    },
    {
      id: "now.surplus",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["cs", "ps", "totalSurplus"],
      say: (c) =>
        `Only the short side trades, so consumer surplus is [[#cs]] and producer surplus is [[#ps]]. Their sum, [[#totalSurplus]], is the welfare the market actually delivers at this controlled price.`,
    },
    {
      id: "mech.slopes",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["price", "quantity"],
      say: (c) =>
        `Equilibrium is where a − bP equals c + dP, so P* = (a − c)/(b + d). The slopes share the adjustment: a steeper demand curve or a flatter supply curve both push the clearing price [[#price]] and quantity [[#quantity]] to a new balance.`,
    },
    {
      id: "mech.gap",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["shortage", "surplus"],
      say: (c) =>
        `Away from equilibrium the gap is (b + d) times the distance between the controlled price and P*. Below equilibrium that gap is a shortage ([[#shortage]] now); above it, a surplus ([[#surplus]] now).`,
    },
    {
      id: "mech.welfare",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["totalSurplus", "quantity"],
      say: (c) =>
        `Total surplus is the area between the two curves up to the quantity traded. A binding control shrinks that quantity, so [[#totalSurplus]] falls below what the same curves deliver at [[#quantity]] — the classic deadweight loss.`,
    },
    shapMove("totalSurplus", (id) =>
      id === "demandIntercept" ? "demand" : id === "demandSlope" ? "demand elasticity" : id === "supplyIntercept" ? "supply" : id === "supplySlope" ? "supply elasticity" : "the controlled price"
    ),
    {
      id: "claim.tighten",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["shortage"],
      say: (c) => `Tighten the controlled price by 10 and the shortage would ${c.claim("tighten-shortage")}.`,
    },
    {
      id: "claim.remove",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["totalSurplus"],
      say: (c) => `Lift the control to the equilibrium price and total surplus would ${c.claim("remove-control")}.`,
    },
  ],
  claims: [
    {
      id: "tighten-shortage",
      label: "Shortage with a tighter control",
      mod: (p) => ({ ...p, controlPrice: clamp(p.controlPrice - 10, 0, 100) }),
      measure: (p, s) => s.shortage,
      fmt: num(0, "units"),
      why: (c) =>
        c.p.controlPrice <= 0
          ? "The controlled price is already at zero, the bottom of the slider, so it cannot be tightened further."
          : c.v("shortage") <= 0.5
            ? "The controlled price is at or above equilibrium, so there is no shortage to widen. Only a ceiling below equilibrium creates one."
            : "A ceiling below equilibrium makes quantity demanded exceed quantity supplied; a lower cap widens that gap by the sum of the two slopes.",
    },
    {
      id: "remove-control",
      label: "Total surplus at the equilibrium price",
      mod: (p) => ({
        ...p,
        controlPrice: clamp((p.demandIntercept - p.supplyIntercept) / (Math.max(0.1, p.demandSlope) + Math.max(0.1, p.supplySlope)), 0, 100),
      }),
      measure: (p, s) => s.totalSurplus,
      fmt: naira(0),
      why: (c) =>
        Math.abs(c.p.controlPrice - c.v("price")) < 0.5
          ? "The control already sits at equilibrium, so moving it there changes nothing."
          : "At equilibrium every mutually beneficial trade happens. A binding control leaves some of those trades unmade, so lifting it raises total surplus.",
    },
  ],
  scenarios: [
    {
      id: "lift",
      label: "Lift the control",
      hint: "Set the controlled price to the free-market equilibrium",
      mod: (p) => ({
        ...p,
        controlPrice: clamp((p.demandIntercept - p.supplyIntercept) / (Math.max(0.1, p.demandSlope) + Math.max(0.1, p.supplySlope)), 0, 100),
      }),
      predict: [
        {
          id: "lift-shortage",
          q: "The controlled price is moved to the free-market equilibrium. What happens to the shortage?",
          entity: "shortage",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays at zero" }),
          why: (c) =>
            c.v("shortage") < 0.5
              ? "At equilibrium quantity demanded equals quantity supplied, so the shortage is zero."
              : "The control was binding; at equilibrium the gap closes.",
        },
        {
          id: "lift-total",
          q: "And total surplus?",
          entity: "totalSurplus",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            c.v("shortage") < 0.5 && c.v("surplus") < 0.5
              ? "The control was already non-binding, so the market was already at equilibrium."
              : "Lifting a binding control restores the trades it was blocking, so total surplus rises.",
        },
      ],
    },
    {
      id: "demand-boom",
      label: "Demand boom",
      hint: "Demand intercept +20 units (clamped)",
      mod: (p) => ({ ...p, demandIntercept: clamp(p.demandIntercept + 20, 60, 120) }),
      predict: [
        {
          id: "boom-price",
          q: "Demand rises by 20 units at every price. What happens to the equilibrium price?",
          entity: "price",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.demandIntercept >= 120
              ? "The demand intercept is already at its ceiling, so this experiment is a no-op."
              : "P* = (a − c)/(b + d); a larger intercept a raises the numerator, so the clearing price rises.",
        },
        {
          id: "boom-quantity",
          q: "And the equilibrium quantity?",
          entity: "quantity",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.demandIntercept >= 120
              ? "The demand intercept is already at its ceiling, so nothing moves."
              : "The equilibrium quantity is (ad + bc)/(b + d); a higher demand intercept raises it whenever the supply slope is positive.",
        },
      ],
    },
    {
      id: "steeper-supply",
      label: "Steeper supply",
      hint: "Supply slope +1 (clamped)",
      mod: (p) => ({ ...p, supplySlope: clamp(p.supplySlope + 1, 0.5, 2.5) }),
      predict: [
        {
          id: "steep-price",
          q: "Supply becomes steeper. What happens to the equilibrium price?",
          entity: "price",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.supplySlope >= 2.5
              ? "The supply slope is already at its maximum, so this is a no-op."
              : "A steeper supply curve raises the denominator b + d, so the same demand intercept clears at a lower price.",
        },
        {
          id: "steep-shortage",
          q: "At the fixed controlled price, what happens to the shortage?",
          entity: "shortage",
          opts: dirOpts(0.02, { up: "Widens", down: "Narrows", flat: "Stays at zero" }),
          why: (c) =>
            c.p.supplySlope >= 2.5
              ? "The supply slope is already at its maximum, so nothing moves."
              : "At a fixed price a steeper supply curve means more is offered, so any shortage narrows.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "price-controls",
      title: "Price controls and the short side",
      source: "Standard price-theory result",
      gist: "A binding ceiling holds price below equilibrium, so quantity demanded exceeds quantity supplied.",
      detail:
        "With Qd = a − bP and Qs = c + dP, the gap at a controlled price is (b + d)(P* − Pc) when Pc is below P*. The market trades min(Qd, Qs). The model clamps both quantities at zero, so the straight lines are not extrapolated into negative output.",
      worked: (c) =>
        `The free market clears at ${c.f("price")} with ${c.f("quantity")} traded. At the controlled price the model reports a shortage of ${c.f("shortage")} and a surplus of ${c.f("surplus")}.`,
      liveIds: ["price", "quantity", "shortage", "surplus", "controlPrice"],
    }),
    noteImport({
      id: "deadweight",
      title: "Surplus and deadweight loss",
      source: "Standard welfare-economics result",
      gist: "A binding control shrinks the quantity traded and destroys some total surplus.",
      detail:
        "Consumer surplus is the area under demand above the price, up to the quantity traded; producer surplus is the area above supply below the price. Their sum is largest at the competitive equilibrium. The model uses the short side of the market as the traded quantity.",
      worked: (c) =>
        `At the current settings consumer surplus is ${c.f("cs")}, producer surplus is ${c.f("ps")}, and total surplus is ${c.f("totalSurplus")}.`,
      liveIds: ["cs", "ps", "totalSurplus", "quantity"],
    }),
  ],
  artifact: (s, c) => {
    const b = Math.max(0.1, c.p.demandSlope);
    const d = Math.max(0.1, c.p.supplySlope);
    const pc = clamp(c.p.controlPrice, 0, 100);
    const xMax = Math.max(20, Math.min(120, Math.max(c.p.demandIntercept / b, pc) * 1.05));
    const yMax = Math.max(c.p.demandIntercept, c.p.supplyIntercept + d * xMax, 10) * 1.08;
    const demand = sample((x) => Math.max(0, c.p.demandIntercept - b * x), 0, Math.min(xMax, c.p.demandIntercept / b), 80);
    const supply = sample((x) => Math.max(0, c.p.supplyIntercept + d * x), 0, xMax, 80);
    const qd = Math.max(0, c.p.demandIntercept - b * pc);
    const qs = Math.max(0, c.p.supplyIntercept + d * pc);
    return plotScene({
      title: "Demand, supply and the controlled price",
      x: { min: 0, max: xMax },
      y: { min: 0, max: yMax },
      xLabel: "Price",
      yLabel: "Quantity",
      xFmt: (v) => `₦${Math.round(v)}`,
      yFmt: (v) => `${Math.round(v)}`,
      series: [
        { points: demand, color: C.zest, width: 2.6, label: "Demand" },
        { points: supply, color: C.teal, width: 2.6, label: "Supply" },
      ],
      markers: [
        { x: s.price, y: s.quantity, color: C.ink, r: 5, label: `P* ${c.f("price")}`, side: "r" },
        { x: pc, y: qd, color: C.zest, r: 4, hollow: true, label: "Qd", side: "t" },
        { x: pc, y: qs, color: C.teal, r: 4, hollow: true, label: "Qs", side: "b" },
      ],
      guides: [{ axis: "x", at: pc, label: `control ${c.f("controlPrice")}`, color: C.rose }],
      handles: [{ x: pc, y: 0, param: "controlPrice", label: "Controlled price", min: 0, max: 100, step: 1, fmt: c.cfg.params.controlPrice.fmt }],
      table: tableOf(c, ["price", "quantity", "shortage", "surplus", "totalSurplus"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Nominal growth, inflation and real purchasing power              */
/* ------------------------------------------------------------------ */
const compoundInterestInflation = defineDoc({
  slug: "compound-interest-inflation",
  title: "Growth that inflation eats",
  subject: "economics",
  topic: "macro-growth",
  subtitle: "Nominal compounding, exact real returns and the Fisher shortcut",
  blurb: "Set a rate, an inflation rate and a horizon: see the nominal pile and the real one.",
  about:
    "A teaching model of compound growth and purchasing power. Nominal value = principal × (1 + nominal rate)^years. Real value divides that by (1 + inflation)^years, so it is measured in today's money. The exact real rate is (1 + n)/(1 + i) − 1. The Fisher shortcut n − i is an approximation that ignores the cross term; the model reports both and their gap. No risk, tax or changing rates are modelled.",
  params: {
    principal: P.num("Principal", 100000, 10000, 1000000, 10000, naira(0)),
    nominalRate: P.num("Nominal rate", 12, 0, 25, 0.5, pct(1)),
    inflation: P.num("Inflation rate", 9, 0, 25, 0.5, pct(1)),
    years: P.num("Years", 10, 1, 30, 1, (v) => `${v.toFixed(0)} y`),
  },
  model: (p) => {
    const n = p.nominalRate / 100;
    const i = p.inflation / 100;
    const nominalValue = p.principal * Math.pow(1 + n, p.years);
    const realValue = nominalValue / Math.pow(1 + i, p.years);
    const realRate = (1 + n) / (1 + i) - 1;
    const approxRate = n - i;
    return { nominalValue, realValue, realRate, approxRate, fisherGap: realRate - approxRate, lossPct: 1 - 1 / Math.pow(1 + i, p.years) };
  },
  entities: {
    nominalValue: { label: "the nominal value", fmt: naira(0) },
    realValue: { label: "the real value in today's money", fmt: naira(0) },
    realRate: { label: "the exact real rate", fmt: signedPct(1) },
    approxRate: { label: "the Fisher approximation n − i", fmt: signedPct(1) },
    fisherGap: { label: "the exact-minus-approximate gap", fmt: signedPct(2) },
    lossPct: { label: "the purchasing power lost to inflation", fmt: pct(1) },
  },
  naive: ["nominalValue", "realValue", "realRate", "lossPct"],
  moves: [
    {
      id: "now.values",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["nominalValue", "realValue", "lossPct"],
      entities: ["nominalValue", "realValue", "lossPct"],
      say: (c) =>
        `The nominal pile grows to [[#nominalValue]] after the full horizon, but in today's money it is only [[#realValue]]. Inflation has erased [[#lossPct]] of the purchasing power of each naira along the way.`,
      unpack: () => [
        "Nominal and real values answer different questions. Nominal asks what the statement will say; real asks what that statement will buy. Dividing by (1 + i)^years converts the first into the second.",
      ],
    },
    {
      id: "now.rates",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["realRate", "approxRate", "fisherGap"],
      say: (c) =>
        `The exact real rate is [[#realRate]]. The Fisher shortcut n − i gives [[#approxRate]], and the exact-minus-approximate gap is [[#fisherGap]]: the shortcut ignores the cross term and is only close when rates are small.`,
    },
    {
      id: "now.sign",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["realRate"],
      say: (c) => {
        const r = c.v("realRate");
        if (Math.abs(r) < 0.0005) return `The nominal rate and inflation are effectively equal, so the real rate is zero: the pile grows in name only.`;
        return r > 0
          ? `The nominal rate is above inflation, so the real rate is positive and the pile gains purchasing power.`
          : `Inflation is above the nominal rate, so the real rate is negative: the pile loses purchasing power even as its nominal number grows.`;
      },
    },
    {
      id: "mech.compound",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["nominalValue"],
      say: (c) =>
        `Compounding multiplies the principal by (1 + n) once per year. Each year's interest joins the base, so the nominal curve bends upward and [[#nominalValue]] is not a straight-line total.`,
    },
    {
      id: "mech.inflation",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["realValue", "lossPct"],
      say: (c) =>
        `Inflation does not subtract a fixed amount; it divides. Real value = nominal value ÷ (1 + i)^years, so the same nominal pile buys [[#realValue]] today and the erosion compounds to [[#lossPct]].`,
    },
    {
      id: "mech.fisher",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["realRate", "approxRate"],
      say: (c) =>
        `The exact Fisher relation is 1 + r = (1 + n)/(1 + i). Subtracting n − i drops the −n·i/(1 + i) cross term, which is why [[#approxRate]] and [[#realRate]] part company as rates rise.`,
    },
    shapMove("realValue", (id) =>
      id === "principal" ? "the principal" : id === "nominalRate" ? "the nominal rate" : id === "inflation" ? "inflation" : id === "years" ? "the horizon" : id
    ),
    {
      id: "claim.inflation",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["realRate"],
      say: (c) => `Cut inflation by 3 points and the real rate would ${c.claim("lower-inflation")}.`,
    },
    {
      id: "claim.match",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["realRate"],
      say: (c) => `Set inflation equal to the nominal rate and the real rate would ${c.claim("match-inflation")}.`,
    },
  ],
  claims: [
    {
      id: "lower-inflation",
      label: "Real rate with lower inflation",
      mod: (p) => ({ ...p, inflation: clamp(p.inflation - 3, 0, 25) }),
      measure: (p, s) => s.realRate,
      fmt: signedPct(1),
      why: (c) =>
        c.p.inflation <= 0
          ? "Inflation is already at zero, so this experiment cannot lower it further."
          : "Lower inflation shrinks the denominator (1 + i), so the same nominal rate buys a higher real rate.",
    },
    {
      id: "match-inflation",
      label: "Real rate when inflation matches the nominal rate",
      mod: (p) => ({ ...p, inflation: clamp(p.nominalRate, 0, 25) }),
      measure: (p, s) => s.realRate,
      fmt: signedPct(1),
      words: { up: "rise toward zero", down: "fall toward zero", flat: "stay at zero" },
      why: (c) =>
        Math.abs(c.p.inflation - c.p.nominalRate) < 0.001
          ? "Inflation already equals the nominal rate, so the exact real rate is zero."
          : "When (1 + n)/(1 + i) = 1, the real rate is exactly zero. Moving inflation to the nominal rate removes the gap, from whichever side it was on.",
    },
  ],
  scenarios: [
    {
      id: "high-inflation",
      label: "Inflation shock",
      hint: "Inflation set 5 points above the nominal rate (clamped at 25%)",
      mod: (p) => ({ ...p, inflation: clamp(p.nominalRate + 5, 0, 25) }),
      predict: [
        {
          id: "shock-real",
          q: "Inflation is pushed five points above the nominal rate, as far as the slider allows. What is the sign of the exact real rate?",
          entity: "realRate",
          opts: levelOpts([
            { id: "neg", label: "Negative", test: (after) => after < -0.0005 },
            { id: "zero", label: "Zero", test: (after) => Math.abs(after) <= 0.0005 },
            { id: "pos", label: "Positive", test: (after) => after > 0.0005 },
          ]),
          why: (c) =>
            Math.abs(c.p.inflation - c.p.nominalRate) < 0.001
              ? "The inflation slider was already at 25%, so it could not rise above a 25% nominal rate; the two match and the real rate is zero."
              : "With inflation above the nominal rate, (1 + n)/(1 + i) is below 1, so the real rate is negative.",
        },
        {
          id: "shock-value",
          q: "And the real value compared with the original principal?",
          entity: "realValue",
          opts: levelOpts([
            { id: "below", label: "Below the principal", test: (after, d, before) => after < before - 0.5 },
            { id: "same", label: "About the principal", test: (after, d, before) => Math.abs(after - before) <= 0.5 },
            { id: "above", label: "Above the principal", test: (after, d, before) => after > before + 0.5 },
          ]),
          why: (c) =>
            c.v("realRate") < -0.0005
              ? "A negative real rate compounds downward, so the real value ends below the principal."
              : "A zero real rate leaves the real value at the principal.",
        },
      ],
    },
    {
      id: "zero-inflation",
      label: "Zero inflation",
      hint: "Inflation set to 0%",
      mod: (p) => ({ ...p, inflation: 0 }),
      predict: [
        {
          id: "zero-real",
          q: "Inflation falls to zero. What happens to the exact real rate?",
          entity: "realRate",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            c.p.inflation <= 0
              ? "Inflation is already zero, so the real rate is already the nominal rate."
              : "With i = 0 the exact formula collapses to the nominal rate, so the real rate rises to it.",
        },
        {
          id: "zero-loss",
          q: "And the purchasing power lost to inflation?",
          entity: "lossPct",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls to zero", flat: "Stays at zero" }),
          why: (c) =>
            c.p.inflation <= 0
              ? "There is no inflation, so no purchasing power is lost."
              : "With zero inflation the divisor is 1 every year, so the loss disappears.",
        },
      ],
    },
    {
      id: "long-horizon",
      label: "Longer horizon",
      hint: "Add 10 years (clamped at 30)",
      mod: (p) => ({ ...p, years: clamp(p.years + 10, 1, 30) }),
      predict: [
        {
          id: "long-nominal",
          q: "The horizon is stretched by ten years. What happens to the nominal value?",
          entity: "nominalValue",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.years >= 30
              ? "The horizon is already at its maximum, so this experiment is a no-op."
              : "More years mean more compounding at the nominal rate, so the nominal value rises.",
        },
        {
          id: "long-real",
          q: "And the real value?",
          entity: "realValue",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.years >= 30
              ? "The horizon is already at its maximum, so nothing moves."
              : c.v("realRate") > 0.0005
                ? "The real rate is positive, so more years compound real value upward."
                : c.v("realRate") < -0.0005
                  ? "The real rate is negative, so more years compound real value downward."
                  : "The real rate is zero, so extra years leave real value at the principal.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "fisher",
      title: "The Fisher relation",
      source: "Standard Fisher relation",
      gist: "Exact real rate: (1 + n)/(1 + i) − 1. The shortcut n − i is an approximation.",
      detail:
        "The exact relation is 1 + r = (1 + n)/(1 + i). Rearranging gives r = (n − i)/(1 + i). The familiar n − i drops the 1/(1 + i) factor and the cross term; it is close only when n and i are small. The model reports both, so the gap is visible rather than hidden.",
      worked: (c) =>
        `The exact real rate is ${c.f("realRate")} and the shortcut gives ${c.f("approxRate")}; the gap is ${c.f("fisherGap")}.`,
      liveIds: ["realRate", "approxRate", "fisherGap"],
    }),
    noteImport({
      id: "real-value",
      title: "Real versus nominal value",
      source: "Standard purchasing-power result",
      gist: "Divide a future nominal sum by (1 + inflation)^years to express it in today's money.",
      detail:
        "If prices rise by i each year, one naira buys 1/(1 + i)^years of what it used to. A nominal sum V therefore has real value V/(1 + i)^years. The purchasing-power loss is 1 − 1/(1 + i)^years, which depends on inflation and the horizon, not on the nominal rate.",
      worked: (c) =>
        `The nominal value is ${c.f("nominalValue")} and the real value is ${c.f("realValue")}; the purchasing power lost is ${c.f("lossPct")}.`,
      liveIds: ["nominalValue", "realValue", "lossPct"],
    }),
  ],
  artifact: (s, c) => {
    const yearsMax = 30;
    const n = c.p.nominalRate / 100;
    const i = c.p.inflation / 100;
    const nominal = sample((y) => c.p.principal * Math.pow(1 + n, y), 0, yearsMax, 60);
    const real = sample((y) => (c.p.principal * Math.pow(1 + n, y)) / Math.pow(1 + i, y), 0, yearsMax, 60);
    const top = Math.max(c.p.principal * Math.pow(1 + n, yearsMax), c.p.principal) * 1.05;
    return plotScene({
      title: "Nominal and real value over time",
      x: { min: 0, max: yearsMax },
      y: { min: 0, max: top },
      xLabel: "Years",
      yLabel: "Value",
      xFmt: (v) => `${Math.round(v)}`,
      yFmt: (v) => naira(0)(v),
      series: [
        { points: nominal, color: C.zest, width: 2.6, label: "Nominal" },
        { points: real, color: C.teal, width: 2.6, label: "Real" },
      ],
      markers: [
        { x: c.p.years, y: s.nominalValue, color: C.zest, r: 4.5, label: c.f("nominalValue"), side: "t" },
        { x: c.p.years, y: s.realValue, color: C.teal, r: 4.5, label: c.f("realValue"), side: "b" },
      ],
      guides: [{ axis: "y", at: c.p.principal, label: "principal", color: C.muted }],
      handles: [{ x: c.p.years, y: s.realValue, param: "years", label: "Years", min: 1, max: 30, step: 1, fmt: c.cfg.params.years.fmt }],
      table: tableOf(c, ["nominalValue", "realValue", "realRate", "approxRate", "fisherGap", "lossPct"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 3. The simple Keynesian multiplier with open-economy leakages       */
/* ------------------------------------------------------------------ */
const multiplierGap = defineDoc({
  slug: "multiplier-gap",
  title: "The multiplier and its leaks",
  subject: "economics",
  topic: "macro-growth",
  subtitle: "A simple Keynesian spending multiplier with taxes and imports",
  blurb: "One injection, several rounds of spending, and three leaks that shrink the bang.",
  about:
    "A deliberately simple teaching model of the Keynesian multiplier. Each extra naira of income is partly saved, partly taxed and partly spent on imports; only the domestic spending survives into the next round. With MPC c, tax rate t and marginal propensity to import m, the multiplier is 1/(1 − c(1 − t) + m). Output is multiplier × autonomous spending, and an injection raises income by multiplier × injection. This is a one-sector, fixed-price model: it ignores capacity, expectations, interest rates and feedback from the rest of the world.",
  params: {
    mpc: P.num("Marginal propensity to consume", 0.75, 0, 0.95, 0.05, (v) => v.toFixed(2)),
    mpm: P.num("Marginal propensity to import", 0.1, 0, 0.5, 0.05, (v) => v.toFixed(2)),
    tax: P.num("Income tax rate", 0.15, 0, 0.5, 0.05, pct(0)),
    autonomous: P.num("Autonomous spending", 200, 50, 500, 10, naira(0)),
    potential: P.num("Potential output", 1000, 500, 2000, 50, naira(0)),
    injection: P.num("Spending injection", 100, 10, 500, 10, naira(0)),
  },
  model: (p) => {
    const leak = 1 - p.mpc * (1 - p.tax) + p.mpm;
    const multiplier = 1 / leak;
    const output = multiplier * p.autonomous;
    const outputGap = p.potential - output;
    const deltaIncome = multiplier * p.injection;
    return { multiplier, outputGap, deltaIncome, leakageRate: leak, remainingGap: outputGap - deltaIncome };
  },
  entities: {
    multiplier: { label: "the multiplier", fmt: num(2) },
    leakageRate: { label: "the marginal leakage rate", fmt: pct(1) },
    outputGap: { label: "the output gap", fmt: naira(0) },
    deltaIncome: { label: "the income from the injection", fmt: naira(0) },
    remainingGap: { label: "the gap left after the injection", fmt: naira(0) },
  },
  naive: ["multiplier", "outputGap", "deltaIncome", "remainingGap"],
  moves: [
    {
      id: "now.multiplier",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["multiplier", "leakageRate"],
      entities: ["multiplier", "leakageRate"],
      say: (c) =>
        `Of each extra naira of income, [[#leakageRate]] leaks into saving, tax and imports. What survives is recycled, so the multiplier is [[#multiplier]]: a one-naira injection eventually becomes that many naira of income.`,
      unpack: () => [
        "The multiplier is not a free lunch. It is the arithmetic of a chain of spending rounds; each round is smaller because some income is saved, taxed or spent abroad.",
      ],
    },
    {
      id: "now.gap",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["outputGap", "deltaIncome", "remainingGap"],
      say: (c) =>
        `Autonomous spending puts output [[#outputGap]] away from potential. The proposed injection would add [[#deltaIncome]] of income and leave [[#remainingGap]] of gap.`,
    },
    {
      id: "now.read",
      section: "now",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["outputGap"],
      say: (c) => {
        const g = c.v("outputGap");
        if (Math.abs(g) < 10) return `Output is essentially at potential: the gap is [[#outputGap]], so there is no slack to close.`;
        return g > 0
          ? `The gap is positive ([[#outputGap]]), so the economy is below potential and an injection has room to raise output.`
          : `The gap is negative ([[#outputGap]]), so output is above potential: this simple model is overheating rather than underperforming.`;
      },
    },
    {
      id: "mech.rounds",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["multiplier"],
      say: (c) =>
        `Round one spends the injection. Part of that becomes income, and the part not leaked is spent again. The surviving fraction is c(1 − t) − m, so the total is a geometric series whose sum is [[#multiplier]] times the first injection.`,
    },
    {
      id: "mech.leak",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["leakageRate", "multiplier"],
      say: (c) =>
        `Leakage rate = 1 − c(1 − t) + m. Saving, tax and imports all add to it, and the multiplier is simply its reciprocal. Here the rate is [[#leakageRate]], which is why the multiplier is [[#multiplier]].`,
    },
    {
      id: "mech.gap",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["deltaIncome", "remainingGap"],
      say: (c) =>
        `The injection's effect is multiplier × injection = [[#deltaIncome]]. Subtracting that from the existing gap leaves [[#remainingGap]]; the model does not assume the injection is large enough to close it.`,
    },
    shapMove("outputGap", (id) =>
      id === "mpc" ? "the spending propensity" : id === "mpm" ? "import leakage" : id === "tax" ? "the tax rate" : id === "autonomous" ? "autonomous spending" : id === "potential" ? "potential output" : id
    ),
    {
      id: "claim.mpc",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["multiplier"],
      say: (c) => `Raise the marginal propensity to consume by 0.10 and the multiplier would ${c.claim("mpc-up")}.`,
    },
    {
      id: "claim.mpm",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["multiplier"],
      say: (c) => `Raise the marginal propensity to import by 0.10 and the multiplier would ${c.claim("mpm-up")}.`,
    },
  ],
  claims: [
    {
      id: "mpc-up",
      label: "Multiplier with a higher MPC",
      mod: (p) => ({ ...p, mpc: clamp(p.mpc + 0.1, 0, 0.95) }),
      measure: (p, s) => s.multiplier,
      fmt: num(2),
      why: (c) =>
        c.p.mpc >= 0.95
          ? "The MPC is already at its ceiling, so this experiment is a no-op."
          : "A higher MPC means more of each extra naira is spent at home, so less leaks into saving and the denominator falls; the multiplier rises.",
    },
    {
      id: "mpm-up",
      label: "Multiplier with more imports",
      mod: (p) => ({ ...p, mpm: clamp(p.mpm + 0.1, 0, 0.5) }),
      measure: (p, s) => s.multiplier,
      fmt: num(2),
      why: (c) =>
        c.p.mpm >= 0.5
          ? "The import propensity is already at its ceiling, so nothing moves."
          : "Imports are a leakage: a higher MPM raises the denominator, so each round of domestic spending is smaller and the multiplier falls.",
    },
  ],
  scenarios: [
    {
      id: "high-mpc",
      label: "Spendthrift households",
      hint: "MPC +0.20 (clamped at 0.95)",
      mod: (p) => ({ ...p, mpc: clamp(p.mpc + 0.2, 0, 0.95) }),
      predict: [
        {
          id: "high-mult",
          q: "Households spend a larger share of extra income. What happens to the multiplier?",
          entity: "multiplier",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.mpc >= 0.95
              ? "The MPC is already at its ceiling, so this experiment cannot raise it further."
              : "More of each round is spent at home, so the leakage rate falls and the multiplier rises.",
        },
        {
          id: "high-gap",
          q: "And the gap left after the injection?",
          entity: "remainingGap",
          opts: dirOpts(0.02, { up: "Widens", down: "Narrows", flat: "Barely moves" }),
          why: (c) =>
            c.p.mpc >= 0.95
              ? "The MPC is already at its ceiling, so the injection's effect is unchanged."
              : "A larger multiplier turns the same injection into more income, so it closes more of the gap.",
        },
      ],
    },
    {
      id: "import-leak",
      label: "Import leak",
      hint: "MPM +0.20 (clamped at 0.50)",
      mod: (p) => ({ ...p, mpm: clamp(p.mpm + 0.2, 0, 0.5) }),
      predict: [
        {
          id: "leak-mult",
          q: "Imports take a larger share of extra spending. What happens to the multiplier?",
          entity: "multiplier",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.mpm >= 0.5
              ? "The import propensity is already at its ceiling, so this is a no-op."
              : "More of each round leaves the domestic economy, so the leakage rate rises and the multiplier falls.",
        },
        {
          id: "leak-gap",
          q: "And the gap left after the injection?",
          entity: "remainingGap",
          opts: dirOpts(0.02, { up: "Widens", down: "Narrows", flat: "Barely moves" }),
          why: (c) =>
            c.p.mpm >= 0.5
              ? "The import propensity is already at its ceiling, so nothing changes."
              : "A smaller multiplier means the same injection produces less income, so more of the gap remains.",
        },
      ],
    },
    {
      id: "tax-cut",
      label: "Tax cut",
      hint: "Income tax −10 points (clamped at 0)",
      mod: (p) => ({ ...p, tax: clamp(p.tax - 0.1, 0, 0.5) }),
      predict: [
        {
          id: "tax-mult",
          q: "The income tax rate is cut by ten points. What happens to the multiplier?",
          entity: "multiplier",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.tax <= 0
              ? "The tax rate is already zero, so this experiment is a no-op."
              : "Lower tax leaves more disposable income, so more of each round is spent at home and the multiplier rises.",
        },
        {
          id: "tax-income",
          q: "And the income generated by the injection?",
          entity: "deltaIncome",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.tax <= 0
              ? "The tax rate is already zero, so nothing moves."
              : "The injection is multiplied by a larger multiplier, so it generates more income.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "keynesian-multiplier",
      title: "The simple Keynesian multiplier",
      source: "Standard macroeconomics result",
      gist: "In a closed economy with no tax, the multiplier is 1/(1 − MPC); leaks make it smaller.",
      detail:
        "With a proportional income tax t and imports proportional to income at rate m, the denominator becomes 1 − c(1 − t) + m. The formula assumes fixed prices, spare capacity and a one-sector economy. It is a teaching device for the arithmetic of spending rounds, not a forecast of any real economy.",
      worked: (c) =>
        `The leakage rate is ${c.f("leakageRate")} and the multiplier is ${c.f("multiplier")}, so the injection becomes ${c.f("deltaIncome")} of income.`,
      liveIds: ["leakageRate", "multiplier", "deltaIncome"],
    }),
    noteImport({
      id: "leakages-injections",
      title: "Leakages and injections",
      source: "Standard national-income identity",
      gist: "At equilibrium, planned leakages equal planned injections.",
      detail:
        "Saving, taxes and imports are leakages from the circular flow; investment, government spending and exports are injections. The multiplier formula is the marginal version of that identity: the share of an extra naira that leaks away is 1 − c(1 − t) + m, and the reciprocal turns a one-off injection into total income.",
      worked: (c) =>
        `Here the marginal leakage rate is ${c.f("leakageRate")}, so a ${c.f("deltaIncome")} income response is what the current injection supports.`,
      liveIds: ["leakageRate", "multiplier", "outputGap", "remainingGap"],
    }),
  ],
  artifact: (s, c) =>
    barScene({
      title: "Spending, the gap and the injection",
      items: [
        { label: "Autonomous spend", value: c.p.autonomous, color: C.sand },
        { label: "Injection", value: c.p.injection, color: C.zestSoft },
        { label: "Income from injection", value: s.deltaIncome, color: C.leaf },
        { label: "Output gap", value: s.outputGap, color: C.rose },
        { label: "Gap after injection", value: s.remainingGap, color: C.teal },
      ],
      fmt: naira(0),
      table: tableOf(c, ["multiplier", "leakageRate", "outputGap", "deltaIncome", "remainingGap"]),
    }),
});

/* ------------------------------------------------------------------ */
/* 4. Comparative advantage and the terms-of-trade band                */
/* ------------------------------------------------------------------ */
const comparativeAdvantage = defineDoc({
  slug: "comparative-advantage",
  title: "Who should make what?",
  subject: "economics",
  topic: "countries",
  subtitle: "Two countries, two goods, and a band of mutually acceptable prices",
  blurb: "Change labour requirements and watch the comparative advantage switch countries.",
  about:
    "A two-country, two-good Ricardian teaching model. Each country has the same total hours. Labour hours per unit determine opportunity cost: country A's cost of one X is aX/aY units of Y, and similarly for B. The country with the lower opportunity cost has the comparative advantage in X. With specialisation, each country makes only its comparative-advantage good. Any trade price of X between the two opportunity costs leaves both countries better off than making X themselves; the width of that band is the room for a deal. The model assumes constant costs, full employment and no transport costs.",
  params: {
    aX: P.num("A: hours per X", 2, 0.5, 5, 0.1, (v) => `${v.toFixed(1)} h`),
    aY: P.num("A: hours per Y", 4, 0.5, 8, 0.1, (v) => `${v.toFixed(1)} h`),
    bX: P.num("B: hours per X", 6, 0.5, 8, 0.1, (v) => `${v.toFixed(1)} h`),
    bY: P.num("B: hours per Y", 3, 0.5, 6, 0.1, (v) => `${v.toFixed(1)} h`),
    hours: P.num("Total hours per country", 1200, 400, 2400, 100, (v) => `${v.toFixed(0)} h`),
  },
  model: (p) => {
    const ocAX = p.aX / Math.max(0.1, p.aY);
    const ocBX = p.bX / Math.max(0.1, p.bY);
    const caEdge = ocBX - ocAX;
    const aGood = caEdge >= 0 ? "X" : "Y";
    const bGood = caEdge >= 0 ? "Y" : "X";
    const outputA = p.hours / Math.max(0.1, caEdge >= 0 ? p.aX : p.aY);
    const outputB = p.hours / Math.max(0.1, caEdge >= 0 ? p.bY : p.bX);
    return { ocAX, ocBX, caEdge, range: Math.abs(caEdge), termsMid: (ocAX + ocBX) / 2, outputA, outputB, aGood, bGood };
  },
  entities: {
    ocAX: { label: "A's opportunity cost of X (Y per X)", fmt: (v) => v.toFixed(2) },
    ocBX: { label: "B's opportunity cost of X (Y per X)", fmt: (v) => v.toFixed(2) },
    caEdge: { label: "the edge in X (B minus A)", fmt: signed2 },
    range: { label: "the terms-of-trade band", fmt: (v) => `${v.toFixed(2)} Y per X` },
    termsMid: { label: "the middle of the band", fmt: (v) => `${v.toFixed(2)} Y per X` },
    outputA: { label: "A's specialisation output", fmt: num(0, "units") },
    outputB: { label: "B's specialisation output", fmt: num(0, "units") },
  },
  naive: ["ocAX", "ocBX", "caEdge", "outputA"],
  moves: [
    {
      id: "now.oc",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["ocAX", "ocBX", "caEdge"],
      entities: ["ocAX", "ocBX"],
      say: (c) =>
        `In country A one X costs [[#ocAX]] of Y; in country B one X costs [[#ocBX]]. The lower of those two is the comparative advantage: ${c.s.aGood === "X" ? "A" : "B"} has it in X, so ${c.s.bGood === "Y" ? "B" : "A"} has it in Y.`,
      unpack: () => [
        "Absolute productivity can mislead. What matters is the ratio at which one good trades for the other inside each country, because that is the price at which the country gives up its own production.",
      ],
    },
    {
      id: "now.spec",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["outputA", "outputB"],
      say: (c) =>
        `Specialising fully, A can make [[#outputA]] of ${c.s.aGood} and B can make [[#outputB]] of ${c.s.bGood}. Those are the quantities that enter the trade, before any price is agreed.`,
    },
    {
      id: "now.band",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["range", "termsMid"],
      say: (c) =>
        `A trade price of X anywhere between the two opportunity costs leaves both sides better off than making X at home. That band is [[#range]] wide, centred on [[#termsMid]].`,
    },
    {
      id: "mech.ratio",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["ocAX", "ocBX"],
      say: (c) =>
        `Opportunity cost is a ratio of labour requirements, not a productivity level. A country can be slower at both goods and still have the lower cost in one, because what counts is what it must give up, not how many hours it spends.`,
    },
    {
      id: "mech.band",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["range"],
      say: (c) =>
        `The band is the gap between the two opportunity costs. A wide band ([[#range]] here) means there is a lot of room to split the gains; a narrow band means the deal is close to one side's fallback.`,
    },
    {
      id: "mech.output",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["outputA", "outputB"],
      say: (c) =>
        `Specialisation output is total hours divided by hours per unit. With the same hours in each country, the country with the lower labour requirement in its good produces more of it: [[#outputA]] against [[#outputB]].`,
    },
    shapMove("outputA", (id) =>
      id === "aX" ? "A's labour per X" : id === "aY" ? "A's labour per Y" : id === "bX" ? "B's labour per X" : id === "bY" ? "B's labour per Y" : "total hours"
    ),
    {
      id: "claim.bx",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["ocBX"],
      say: (c) => `Cut B's labour per X by one hour and B's opportunity cost of X would ${c.claim("bx-oc")}.`,
    },
    {
      id: "claim.ay",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["ocAX"],
      say: (c) => `Cut A's labour per Y by one hour and A's opportunity cost of X would ${c.claim("ay-oc")}.`,
    },
  ],
  claims: [
    {
      id: "bx-oc",
      label: "B's opportunity cost of X with faster X work",
      mod: (p) => ({ ...p, bX: clamp(p.bX - 1, 0.5, 8) }),
      measure: (p, s) => s.ocBX,
      fmt: (v) => v.toFixed(2),
      why: (c) =>
        c.p.bX <= 0.5
          ? "B's labour per X is already at its minimum, so this experiment is a no-op."
          : "B's opportunity cost of X is bX/bY. Fewer hours per X lowers the numerator, so the cost falls.",
    },
    {
      id: "ay-oc",
      label: "A's opportunity cost of X with faster Y work",
      mod: (p) => ({ ...p, aY: clamp(p.aY - 1, 0.5, 8) }),
      measure: (p, s) => s.ocAX,
      fmt: (v) => v.toFixed(2),
      why: (c) =>
        c.p.aY <= 0.5
          ? "A's labour per Y is already at its minimum, so nothing moves."
          : "A's opportunity cost of X is aX/aY. Making Y take fewer hours lowers the denominator, so one X costs more Y than before.",
    },
  ],
  scenarios: [
    {
      id: "b-improves-x",
      label: "B gets faster at X",
      hint: "B's hours per X −2 (clamped at 0.5)",
      mod: (p) => ({ ...p, bX: clamp(p.bX - 2, 0.5, 8) }),
      predict: [
        {
          id: "b-edge",
          q: "B becomes more productive in X. What happens to the signed edge in X (B minus A)?",
          entity: "caEdge",
          opts: dirOpts(0.02, { up: "Rises toward B", down: "Falls toward B", flat: "Barely moves" }),
          why: (c) =>
            c.p.bX <= 0.5
              ? "B's labour per X is already at its minimum, so this is a no-op."
              : "B's opportunity cost of X falls, so B's edge in X grows and the signed gap (B minus A) falls.",
        },
      ],
    },
    {
      id: "a-improves-y",
      label: "A gets faster at Y",
      hint: "A's hours per Y −2 (clamped at 0.5)",
      mod: (p) => ({ ...p, aY: clamp(p.aY - 2, 0.5, 8) }),
      predict: [
        {
          id: "a-edge",
          q: "A becomes more productive in Y. What happens to the signed edge in X (B minus A)?",
          entity: "caEdge",
          opts: dirOpts(0.02, { up: "Rises toward B", down: "Falls toward B", flat: "Barely moves" }),
          why: (c) =>
            c.p.aY <= 0.5
              ? "A's labour per Y is already at its minimum, so nothing moves."
              : "A's opportunity cost of X rises (one X now costs more Y), so A's edge in X shrinks and the signed gap falls.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "ricardo",
      title: "Comparative advantage",
      source: "Standard Ricardian trade result",
      gist: "The country with the lower opportunity cost of a good should specialise in it, even if it is worse at everything.",
      detail:
        "With labour requirements aX and aY, one unit of X costs aX/aY units of Y at home. Comparing that ratio across countries identifies comparative advantage. The result needs constant costs, full employment and no transport costs; it says nothing about the distribution of the gains inside each country.",
      worked: (c) =>
        `A's cost of X is ${c.f("ocAX")} Y and B's is ${c.f("ocBX")} Y, so the lower-cost country has the comparative advantage in X.`,
      liveIds: ["ocAX", "ocBX", "caEdge", "outputA"],
    }),
    noteImport({
      id: "terms-of-trade",
      title: "The terms-of-trade band",
      source: "Standard Ricardian trade result",
      gist: "A trade price between the two opportunity costs makes both countries better off than autarky.",
      detail:
        "If A's opportunity cost of X is below B's, any price of X between them is acceptable to both: A sells X for more Y than it could get at home, and B buys X for less Y than it would cost to make. The width of the band measures the room for a bargain; the split inside it depends on demand and bargaining.",
      worked: (c) =>
        `The band runs between ${c.f("ocAX")} and ${c.f("ocBX")} Y per X; it is ${c.f("range")} wide and centred on ${c.f("termsMid")}.`,
      liveIds: ["range", "termsMid", "ocAX", "ocBX"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440;
    const H = 238;
    const prims: any[] = [];
    const x0 = 150;
    const x1 = 414;
    const maxV = Math.max(s.ocAX, s.ocBX, 0.1) * 1.15;
    const x = (v: number) => x0 + (clamp(v, 0, maxV) / maxV) * (x1 - x0);
    const bar = (y: number, v: number, color: string, label: string, val: string) => {
      prims.push(prim.text(14, y + 12, label, { size: 10, fill: C.ink, weight: 600 }));
      prims.push(prim.rect(x0, y, x1 - x0, 16, { rx: 5, fill: "#f3ecdc", stroke: "none" }));
      prims.push(prim.rect(x0, y, Math.max(1.5, x(v) - x0), 16, { rx: 5, fill: color, stroke: C.ink, sw: 1 }));
      prims.push(prim.text(x(v) + 6, y + 12, val, { size: 10, fill: C.ink, weight: 650, mono: true }));
    };
    bar(26, s.ocAX, C.zest, "A: Y per X", s.ocAX.toFixed(2));
    bar(56, s.ocBX, C.teal, "B: Y per X", s.ocBX.toFixed(2));
    const lo = Math.min(s.ocAX, s.ocBX);
    const hi = Math.max(s.ocAX, s.ocBX);
    prims.push(prim.rect(x(lo), 96, Math.max(2, x(hi) - x(lo)), 18, { rx: 4, fill: C.leaf, opacity: 0.55, stroke: C.ink, sw: 1 }));
    prims.push(prim.text((x(lo) + x(hi)) / 2, 109, "terms-of-trade band", { size: 9.5, fill: C.ink, anchor: "middle", weight: 650 }));
    prims.push(prim.text(14, 146, `A has the edge in ${s.aGood}; B has the edge in ${s.bGood}.`, { size: 10.5, fill: C.ink, weight: 650 }));
    prims.push(prim.text(14, 166, `A specialises: ${c.f("outputA")} of ${s.aGood}`, { size: 10, fill: C.muted }));
    prims.push(prim.text(14, 184, `B specialises: ${c.f("outputB")} of ${s.bGood}`, { size: 10, fill: C.muted }));
    prims.push(prim.text(14, 208, `Band width ${c.f("range")}; midpoint ${c.f("termsMid")}.`, { size: 9.5, fill: C.muted }));
    return scene(W, H, prims, {
      title: "Opportunity cost and the trade band",
      table: tableOf(c, ["ocAX", "ocBX", "caEdge", "range", "termsMid", "outputA", "outputB"]),
    });
  },
});

export const economicsDocs = [marketEquilibrium, compoundInterestInflation, multiplierGap, comparativeAdvantage];
