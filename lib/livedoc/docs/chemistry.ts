import { defineDoc, P } from "../simple";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { num, pctPlain } from "../fmt";

/* ------------------------------------------------------------------ */
/* 1. Strong acid / strong base titration                              */
/* ------------------------------------------------------------------ */
const strongAcidTitration = defineDoc({
  slug: "strong-acid-titration",
  title: "Strong acid, strong base",
  subject: "chemistry",
  topic: "acids-bases",
  subtitle: "Follow the pH as NaOH neutralises a sample of HCl",
  blurb: "Change the acid, the base and how much you have added, then watch the equivalence point move.",
  about:
    "A teaching model of a strong monoprotic acid (HCl) titrated with a strong base (NaOH). Acid and base react one mole to one mole. The model subtracts the moles of OH⁻ added from the moles of H⁺ originally present, divides the leftover by the combined volume, and converts that concentration to pH. At exact equivalence, water autoionisation gives pH 7 at 25°C. The model assumes complete dissociation, ideal behaviour, additive volumes and no activity coefficients; those simplifications matter most near the equivalence point.",
  params: {
    vol: P.num("Acid volume", 20, 10, 30, 1, (v) => `${v.toFixed(0)} mL`),
    cAcid: P.num("Acid concentration", 0.08, 0.02, 0.12, 0.005, (v) => `${v.toFixed(3)} M`),
    cBase: P.num("Base concentration", 0.08, 0.06, 0.2, 0.005, (v) => `${v.toFixed(3)} M`),
    baseVol: P.num("Base added", 16, 0, 60, 1, (v) => `${v.toFixed(0)} mL`),
  },
  model: (p) => {
    const molAcid = (p.vol / 1000) * p.cAcid;
    const molBase = (p.baseVol / 1000) * p.cBase;
    const totalL = Math.max(0.001, (p.vol + p.baseVol) / 1000);
    const net = molAcid - molBase;
    const h = net > 0 ? net / totalL : 0;
    const oh = net < 0 ? -net / totalL : 0;
    const pH = net >= 0
      ? Math.min(14, Math.max(0, -Math.log10(Math.max(h, 1e-7))))
      : Math.min(14, Math.max(0, 14 + Math.log10(Math.max(oh, 1e-7))));
    return {
      molAcid,
      molBaseNeeded: molAcid,
      eqVol: (molAcid / Math.max(0.001, p.cBase)) * 1000,
      pH,
      excess: net / totalL,
      baseVol: p.baseVol,
    };
  },
  entities: {
    molAcid: { label: "moles of acid", fmt: (v) => `${v.toFixed(4)} mol` },
    molBaseNeeded: { label: "moles of base needed", fmt: (v) => `${v.toFixed(4)} mol` },
    eqVol: { label: "equivalence volume", fmt: num(1, "mL") },
    pH: { label: "pH", fmt: num(2) },
    excess: {
      label: "excess H⁺ or OH⁻",
      fmt: (v) => (v === 0 ? "0 M" : `${v > 0 ? "+" : "−"}${Math.abs(v).toExponential(1)} M`),
    },
    baseVol: { label: "base added", fmt: num(0, "mL") },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["pH"],
      entities: ["molAcid", "eqVol", "baseVol", "pH"],
      say: (c) =>
        `The acid sample contains [[#molAcid]] of HCl. Neutralising it needs the same number of moles of NaOH, so the equivalence point sits at [[#eqVol]]. You have added [[#baseVol]], which puts the pH at [[#pH]].`,
    },
    {
      id: "now.side",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["pH", "excess"],
      say: (c) => {
        const pH = c.v("pH");
        if (pH < 6.8) return `The solution is still acidic: leftover H⁺ is in excess at [[#excess]], and the pH is [[#pH]].`;
        if (pH > 7.2) return `The solution has passed equivalence: OH⁻ now dominates at [[#excess]], and the pH is [[#pH]].`;
        return `The solution is at or very near equivalence. H⁺ and OH⁻ have cancelled, so the pH is [[#pH]] and the excess concentration is [[#excess]].`;
      },
    },
    {
      id: "mech.moles",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["molAcid", "molBaseNeeded"],
      say: (c) =>
        `Neutralisation is about moles, not millilitres: volume × concentration gives [[#molAcid]] of H⁺, and the 1:1 equation says the same [[#molBaseNeeded]] of OH⁻ is needed.`,
    },
    {
      id: "mech.dilution",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["pH", "excess"],
      say: (c) =>
        `Adding base also dilutes the mixture. The leftover H⁺ or OH⁻ is spread through the combined volume, so [[#excess]] sets the pH ([[#pH]]) after neutralisation.`,
    },
    {
      id: "mech.eq",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["eqVol"],
      say: (c) =>
        `At [[#eqVol]] the acid and base have cancelled exactly. The only H⁺ left comes from water autoionisation, so the model gives pH 7 there at 25°C.`,
    },
    shapMove("pH", (id) => (id === "baseVol" ? "base added" : id === "cBase" ? "base concentration" : id === "cAcid" ? "acid concentration" : id === "vol" ? "acid volume" : id)),
    {
      id: "claim.acid",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["eqVol"],
      say: (c) => `Halve the acid concentration and the equivalence volume would ${c.claim("dilute-eq")}.`,
    },
    {
      id: "claim.base",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["eqVol"],
      say: (c) => `Use a more concentrated base and the equivalence volume would ${c.claim("strong-base-eq")}.`,
    },
    {
      id: "claim.more",
      section: "whatif",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["pH"],
      say: (c) => `Add another 5 mL of base and the pH would ${c.claim("more-base-ph")}.`,
    },
  ],
  claims: [
    {
      id: "dilute-eq",
      label: "Equivalence volume with half the acid concentration",
      mod: (p) => ({ ...p, cAcid: Math.max(0.02, p.cAcid * 0.5) }),
      measure: (p, s) => s.eqVol,
      fmt: num(1, "mL"),
      why: (c) =>
        c.p.cAcid <= 0.0201
          ? "The acid concentration is already at the model's minimum, so halving it changes nothing."
          : "Half the acid concentration means half the moles of acid in the same volume, so less base is needed to reach equivalence.",
    },
    {
      id: "strong-base-eq",
      label: "Equivalence volume with a stronger base",
      mod: (p) => ({ ...p, cBase: Math.min(0.2, p.cBase + 0.04) }),
      measure: (p, s) => s.eqVol,
      fmt: num(1, "mL"),
      why: (c) =>
        c.p.cBase >= 0.1999
          ? "The base is already at the model's maximum concentration, so this change moves nothing."
          : "A more concentrated base delivers the same OH⁻ in a smaller volume, so the equivalence volume falls.",
    },
    {
      id: "more-base-ph",
      label: "pH after 5 mL more base",
      mod: (p) => ({ ...p, baseVol: Math.min(60, p.baseVol + 5) }),
      measure: (p, s) => s.pH,
      fmt: num(2),
      why: (c) =>
        c.p.baseVol >= 59.9
          ? "The base volume is already at the model's maximum, so the pH cannot move further here."
          : "Extra OH⁻ neutralises any remaining H⁺ and then leaves excess OH⁻, so the pH rises.",
    },
  ],
  scenarios: [
    {
      id: "dilute",
      label: "Dilute acid",
      hint: "Halve the acid concentration",
      mod: (p) => ({ ...p, cAcid: Math.max(0.02, p.cAcid / 2) }),
      predict: [
        {
          id: "d-eq",
          q: "The acid is diluted to half its concentration. What happens to the equivalence volume?",
          entity: "eqVol",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `With less acid in the same volume there are fewer moles to neutralise, so the equivalence volume becomes ${c.f("eqVol")} rather than a larger value.`,
        },
        {
          id: "d-ph",
          q: "At the same base volume, what happens to the pH?",
          entity: "pH",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            `Less acid means less H⁺ to neutralise, so the pH rises unless excess base already dominates; the model gives ${c.f("pH")}.`,
        },
      ],
    },
    {
      id: "stronger-base",
      label: "Stronger base",
      hint: "Add 0.05 M to the base concentration",
      mod: (p) => ({ ...p, cBase: Math.min(0.2, p.cBase + 0.05) }),
      predict: [
        {
          id: "s-eq",
          q: "A more concentrated base is used. What happens to the equivalence volume?",
          entity: "eqVol",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `A stronger base supplies OH⁻ in less volume, so the equivalence volume becomes ${c.f("eqVol")}.`,
        },
        {
          id: "s-ph",
          q: "At the same base volume, what happens to the pH?",
          entity: "pH",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            `The same volume of a stronger base adds more OH⁻, so the pH rises to ${c.f("pH")} unless the acid is already fully neutralised and excess base dominates.`,
        },
      ],
    },
    {
      id: "more-acid",
      label: "More acid",
      hint: "Add 5 mL of acid",
      mod: (p) => ({ ...p, vol: Math.min(30, p.vol + 5) }),
      predict: [
        {
          id: "m-eq",
          q: "A larger acid sample is used. What happens to the equivalence volume?",
          entity: "eqVol",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `More acid means more moles of H⁺ to neutralise, so the equivalence volume rises to ${c.f("eqVol")}.`,
        },
        {
          id: "m-ph",
          q: "At the same base volume, what happens to the pH?",
          entity: "pH",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            `With more acid present, the same base volume neutralises a smaller fraction of it, so the pH falls to ${c.f("pH")}.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "stoich",
      title: "Strong acid + strong base: a 1:1 mole reaction",
      source: "Standard chemistry result",
      gist: "HCl and NaOH react one mole to one mole: H⁺ + OH⁻ → H2O.",
      detail:
        "For a monoprotic strong acid and a strong base, moles of acid = concentration × volume in litres. At equivalence those moles exactly equal the moles of base added, so V_base = n_acid / c_base. The model assumes complete dissociation and additive volumes.",
      worked: (c) =>
        `Current acid: ${c.f("molAcid")} of HCl in ${c.p.vol.toFixed(0)} mL at ${c.p.cAcid.toFixed(3)} M. That needs the same ${c.f("molBaseNeeded")} of NaOH, which arrives in ${c.f("eqVol")} of ${c.p.cBase.toFixed(3)} M base.`,
      liveIds: ["molAcid", "molBaseNeeded", "eqVol"],
    }),
    noteImport({
      id: "ph",
      title: "pH from leftover strong acid or base",
      source: "Standard chemistry result",
      gist: "pH = −log10[H+]; excess strong base is handled through pOH and Kw.",
      detail:
        "After neutralisation the model divides leftover moles by the combined volume. If acid is left, pH = −log10[H+]; if base is left, pOH = −log10[OH−] and pH = 14 − pOH. At exact equivalence, water autoionisation fixes pH 7 at 25°C. Activity coefficients are ignored.",
      worked: (c) =>
        `Here the leftover concentration is ${c.f("excess")} (positive means H⁺, negative means OH⁻), giving pH ${c.f("pH")} at ${c.p.baseVol.toFixed(0)} mL of base.`,
      liveIds: ["excess", "pH"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "baseVol",
      yEntity: "pH",
      title: "Titration curve",
      xLabel: "base added (mL)",
      yLabel: "pH",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => v.toFixed(1),
      n: 160,
      yMin: 0,
      yMax: 14,
      guides: [{ axis: "x", at: s.eqVol, label: "equivalence" }],
      tableIds: ["molAcid", "eqVol", "baseVol", "pH", "excess"],
      markerLabel: `now ${c.f("pH")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 2. The ideal gas law                                                */
/* ------------------------------------------------------------------ */
const idealGasLaw = defineDoc({
  slug: "ideal-gas-law",
  title: "The ideal gas law",
  subject: "chemistry",
  topic: "stoichiometry",
  subtitle: "Pressure, volume, amount and temperature in one equation",
  blurb: "Move one control and watch PV = nRT keep the books balanced.",
  about:
    "The ideal gas law PV = nRT treats gas particles as point masses with no attractions. Pressure is in pascals, volume in cubic metres, amount in moles and temperature in kelvin; R = 8.314 J mol⁻¹ K⁻¹. The model converts the litre and kilopascal displays for convenience. Real gases deviate at high pressure and low temperature, where molecular volume and attractions matter.",
  params: {
    moles: P.num("Amount of gas", 2, 0.2, 5, 0.1, (v) => `${v.toFixed(1)} mol`),
    temp: P.num("Temperature", 300, 200, 800, 10, (v) => `${v.toFixed(0)} K`),
    volume: P.num("Volume", 20, 5, 50, 1, (v) => `${v.toFixed(0)} L`),
  },
  model: (p) => {
    const pressure = (p.moles * 8.314 * p.temp) / p.volume;
    const pDoubleT = (p.moles * 8.314 * 2 * p.temp) / p.volume;
    return { pressure, pDoubleT, moles: p.moles, temp: p.temp, volume: p.volume };
  },
  entities: {
    pressure: { label: "pressure", fmt: num(0, "kPa") },
    volume: { label: "volume", fmt: num(1, "L") },
    temp: { label: "temperature", fmt: num(0, "K") },
    moles: { label: "amount of gas", fmt: num(1, "mol") },
    pDoubleT: { label: "pressure if T doubled", fmt: num(0, "kPa") },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["pressure"],
      entities: ["moles", "temp", "volume", "pressure"],
      say: (c) =>
        `With [[#moles]] of gas at [[#temp]] in [[#volume]], the pressure is [[#pressure]]. The model uses PV = nRT with R = 8.314 J mol⁻¹ K⁻¹.`,
    },
    {
      id: "now.double",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["pressure", "pDoubleT"],
      say: (c) =>
        `At fixed volume and amount, pressure is proportional to absolute temperature. Double the temperature and the pressure would go from [[#pressure]] to [[#pDoubleT]].`,
    },
    {
      id: "now.absolute",
      section: "now",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["temp"],
      say: (c) =>
        `The temperature is [[#temp]] on the absolute scale, measured from absolute zero. That is why the gas still has pressure at everyday temperatures: the kelvin value never reaches zero here.`,
    },
    {
      id: "mech.moles",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["moles", "pressure"],
      say: (c) =>
        `More particles mean more collisions with the walls. At fixed temperature and volume, pressure rises in proportion to [[#moles]], giving [[#pressure]] here.`,
    },
    {
      id: "mech.volume",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["volume", "pressure"],
      say: (c) =>
        `Squeezing the same gas into [[#volume]] raises the collision frequency. Pressure is inversely proportional to volume, so the same amount at the same temperature pushes harder when the container is smaller.`,
    },
    {
      id: "mech.temp",
      section: "drivers",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["temp", "pressure"],
      say: (c) =>
        `Heating raises the average kinetic energy of the particles, so each collision is harder and more frequent. At fixed volume and amount, pressure tracks [[#temp]] in kelvin.`,
    },
    shapMove("pressure", (id) => (id === "moles" ? "the amount of gas" : id === "temp" ? "the temperature" : id === "volume" ? "the volume" : id)),
    {
      id: "claim.heat",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["pressure"],
      say: (c) => `Warm the gas by 50 K and the pressure would ${c.claim("heat-pressure")}.`,
    },
    {
      id: "claim.squeeze",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["pressure"],
      say: (c) => `Halve the volume and the pressure would ${c.claim("squeeze-pressure")}.`,
    },
    {
      id: "claim.more",
      section: "whatif",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["pressure"],
      say: (c) => `Add one mole of gas and the pressure would ${c.claim("more-pressure")}.`,
    },
  ],
  claims: [
    {
      id: "heat-pressure",
      label: "Pressure after warming by 50 K",
      mod: (p) => ({ ...p, temp: Math.min(800, p.temp + 50) }),
      measure: (p, s) => s.pressure,
      fmt: num(0, "kPa"),
      why: (c) =>
        c.p.temp >= 799
          ? "The temperature is already at the model's maximum, so this change moves nothing."
          : "At fixed volume and amount, pressure is proportional to absolute temperature; 50 K more heat means a higher pressure.",
    },
    {
      id: "squeeze-pressure",
      label: "Pressure after halving the volume",
      mod: (p) => ({ ...p, volume: Math.max(5, p.volume / 2) }),
      measure: (p, s) => s.pressure,
      fmt: num(0, "kPa"),
      why: (c) =>
        c.p.volume <= 5.01
          ? "The volume is already at the model's minimum, so halving it is clamped and the pressure barely moves."
          : "At fixed temperature and amount, pressure is inversely proportional to volume, so halving the volume doubles the pressure.",
    },
    {
      id: "more-pressure",
      label: "Pressure after adding one mole",
      mod: (p) => ({ ...p, moles: Math.min(5, p.moles + 1) }),
      measure: (p, s) => s.pressure,
      fmt: num(0, "kPa"),
      why: (c) =>
        c.p.moles >= 4.99
          ? "The amount is already at the model's maximum, so adding another mole is clamped."
          : "At fixed temperature and volume, pressure is proportional to the number of moles, so more gas means more pressure.",
    },
  ],
  scenarios: [
    {
      id: "heat",
      label: "Heat the gas",
      hint: "Add 100 K at constant volume",
      mod: (p) => ({ ...p, temp: Math.min(800, p.temp + 100) }),
      predict: [
        {
          id: "h-p",
          q: "The gas is heated by 100 K at constant volume. What happens to its pressure?",
          entity: "pressure",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `At fixed V and n, P is proportional to T in kelvin, so the pressure becomes ${c.f("pressure")}.`,
        },
      ],
    },
    {
      id: "compress",
      label: "Compress it",
      hint: "Halve the volume at constant temperature",
      mod: (p) => ({ ...p, volume: Math.max(5, p.volume / 2) }),
      predict: [
        {
          id: "c-p",
          q: "The volume is halved at constant temperature. What happens to the pressure?",
          entity: "pressure",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `At fixed T and n, P is inversely proportional to V, so the pressure rises to ${c.f("pressure")} unless the volume was already clamped at the minimum.`,
        },
      ],
    },
    {
      id: "more-gas",
      label: "Pump in more gas",
      hint: "Add one mole at constant temperature and volume",
      mod: (p) => ({ ...p, moles: Math.min(5, p.moles + 1) }),
      predict: [
        {
          id: "g-p",
          q: "One more mole of gas is added at constant T and V. What happens to the pressure?",
          entity: "pressure",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `At fixed T and V, P is proportional to n, so the pressure becomes ${c.f("pressure")} unless the amount was already at the maximum.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "gaslaw",
      title: "The ideal gas law",
      source: "Standard chemistry result",
      gist: "PV = nRT links pressure, volume, amount and absolute temperature.",
      detail:
        "With P in pascals, V in cubic metres, n in moles and T in kelvin, R = 8.314 J mol⁻¹ K⁻¹. The model converts litres to cubic metres and pascals to kilopascals. Ideal behaviour ignores molecular volume and attractions.",
      worked: (c) =>
        `At ${c.f("temp")} and ${c.f("volume")}, ${c.f("moles")} of gas gives P = nRT/V = ${c.f("pressure")}.`,
      liveIds: ["pressure", "volume", "temp", "moles"],
    }),
    noteImport({
      id: "proportional",
      title: "Boyle's and Charles's laws",
      source: "Standard chemistry result",
      gist: "At fixed amount, pressure is proportional to absolute temperature and inversely proportional to volume.",
      detail:
        "Charles's law: P ∝ T at fixed V and n. Boyle's law: P ∝ 1/V at fixed T and n. Doubling T doubles P; halving V doubles P. The model shows both as you move the sliders.",
      worked: (c) =>
        `Doubling the current temperature would raise pressure from ${c.f("pressure")} to ${c.f("pDoubleT")}; halving the volume would also double it.`,
      liveIds: ["pressure", "pDoubleT", "temp"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "temp",
      yEntity: "pressure",
      title: "Pressure vs temperature",
      xLabel: "temperature (K)",
      yLabel: "pressure (kPa)",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => v.toFixed(0),
      tableIds: ["pressure", "volume", "temp", "moles", "pDoubleT"],
      markerLabel: `now ${c.f("pressure")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 3. The Haber equilibrium                                            */
/* ------------------------------------------------------------------ */
const haberEquilibrium = defineDoc({
  slug: "haber-equilibrium",
  title: "The Haber equilibrium",
  subject: "chemistry",
  topic: "rates-equilibrium",
  subtitle: "Why ammonia yield falls with heat but rises with pressure",
  blurb: "Trade equilibrium yield against reaction rate in the synthesis of ammonia.",
  about:
    "A teaching model of N2 + 3H2 ⇌ 2NH3 starting from a 1:3 mixture of nitrogen and hydrogen. The equilibrium constant K is an illustrative function of temperature, chosen to keep the yields in a readable range; it is not measured data. The model solves the equilibrium extent by bisection, then reports the conversion of N2, the ammonia mole fraction, the reaction quotient Q and a relative rate index. Pressure is in atmospheres and the standard state is 1 atm. Real catalysts, non-ideal gases and heat transfer are not modelled.",
  params: {
    temp: P.num("Temperature", 450, 300, 700, 10, (v) => `${v.toFixed(0)} K`),
    pressure: P.num("Pressure", 200, 100, 400, 10, (v) => `${v.toFixed(0)} atm`),
  },
  model: (p) => {
    const K = 6e-6 * Math.exp(-(p.temp - 450) / 80);
    const target = K * p.pressure * p.pressure;
    const qComp = (x: number) => {
      const one = Math.max(1e-9, 1 - x);
      return (16 * x * x * Math.pow(2 - x, 2)) / (27 * Math.pow(one, 4));
    };
    let lo = 0;
    let hi = 0.999999;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (qComp(mid) < target) lo = mid;
      else hi = mid;
    }
    const xi = (lo + hi) / 2;
    const yieldPct = xi * 100;
    const nh3Pct = (2 * xi / Math.max(1e-9, 4 - 2 * xi)) * 100;
    const Q = qComp(xi) / (p.pressure * p.pressure);
    const rate = 100 * Math.pow(p.temp / 450, 3);
    return { K, Q, yieldPct, nh3Pct, rate, temp: p.temp, pressure: p.pressure };
  },
  entities: {
    K: { label: "equilibrium constant K", fmt: (v) => v.toExponential(1) },
    Q: { label: "reaction quotient Q", fmt: (v) => v.toExponential(1) },
    yieldPct: { label: "N2 conversion", fmt: pctPlain(1) },
    nh3Pct: { label: "NH3 mole fraction", fmt: pctPlain(1) },
    rate: { label: "relative rate index", fmt: num(0) },
    temp: { label: "temperature", fmt: num(0, "K") },
    pressure: { label: "pressure", fmt: num(0, "atm") },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["yieldPct"],
      entities: ["temp", "pressure", "K", "yieldPct", "nh3Pct", "Q"],
      say: (c) =>
        `At [[#temp]] and [[#pressure]], the illustrative equilibrium constant is [[#K]]. Solving the extent of N2 + 3H2 ⇌ 2NH3 gives [[#yieldPct]] conversion of N2 and an ammonia mole fraction of [[#nh3Pct]]; Q has risen to [[#Q]], matching K at equilibrium.`,
    },
    {
      id: "now.rate",
      section: "now",
      weight: 1.0,
      order: 2,
      para: 1,
      entities: ["rate", "yieldPct"],
      say: (c) =>
        `The relative rate index is [[#rate]]. Hotter gas reacts faster, but the same heat lowers the equilibrium yield to [[#yieldPct]]; that trade-off is the heart of the Haber problem.`,
    },
    {
      id: "mech.temp",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["temp", "K"],
      say: (c) =>
        `The synthesis is exothermic, so raising temperature lowers K. At [[#temp]] the model's K is [[#K]], which shifts the equilibrium back toward N2 and H2.`,
    },
    {
      id: "mech.pressure",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["pressure", "yieldPct"],
      say: (c) =>
        `Four gas molecules on the left become two on the right, so raising pressure favours ammonia. At [[#pressure]] the N2 conversion is [[#yieldPct]].`,
    },
    {
      id: "mech.rate",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["rate", "yieldPct"],
      say: (c) =>
        `Temperature cuts both ways: it raises the relative rate index to [[#rate]] while lowering the equilibrium yield to [[#yieldPct]]. A catalyst would speed both directions without changing K.`,
    },
    shapMove("yieldPct", (id) => (id === "temp" ? "the temperature" : id === "pressure" ? "the pressure" : id)),
    {
      id: "claim.hot",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["yieldPct"],
      say: (c) => `Raise the temperature by 50 K and the ammonia yield would ${c.claim("hot-yield")}.`,
    },
    {
      id: "claim.pressure",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["yieldPct"],
      say: (c) => `Raise the pressure by 100 atm and the yield would ${c.claim("pressure-yield")}.`,
    },
    {
      id: "claim.rate",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["rate"],
      say: (c) => `Raise the temperature by 50 K and the relative rate would ${c.claim("hot-rate")}.`,
    },
  ],
  claims: [
    {
      id: "hot-yield",
      label: "Ammonia yield after 50 K more heat",
      mod: (p) => ({ ...p, temp: Math.min(700, p.temp + 50) }),
      measure: (p, s) => s.yieldPct,
      fmt: pctPlain(1),
      why: (c) =>
        c.p.temp >= 699
          ? "The temperature is already at the model's maximum, so this change moves nothing."
          : "The forward reaction is exothermic. Raising temperature lowers K, so the equilibrium shifts back toward N2 and H2 and the ammonia yield falls.",
    },
    {
      id: "pressure-yield",
      label: "Ammonia yield after 100 atm more pressure",
      mod: (p) => ({ ...p, pressure: Math.min(400, p.pressure + 100) }),
      measure: (p, s) => s.yieldPct,
      fmt: pctPlain(1),
      why: (c) =>
        c.p.pressure >= 399
          ? "The pressure is already at the model's maximum, so this change moves nothing."
          : "The product side has two gas molecules for every four on the reactant side. Higher pressure favours the side with fewer molecules, so the ammonia yield rises.",
    },
    {
      id: "hot-rate",
      label: "Relative rate after 50 K more heat",
      mod: (p) => ({ ...p, temp: Math.min(700, p.temp + 50) }),
      measure: (p, s) => s.rate,
      fmt: num(0),
      why: (c) =>
        c.p.temp >= 699
          ? "The temperature is already at the model's maximum, so the rate index cannot rise further here."
          : "Hotter molecules collide more often and with more energy, so the relative rate index rises even though the equilibrium yield falls.",
    },
  ],
  scenarios: [
    {
      id: "hot",
      label: "Raise temperature",
      hint: "Add 100 K to the reactor",
      mod: (p) => ({ ...p, temp: Math.min(700, p.temp + 100) }),
      predict: [
        {
          id: "h-y",
          q: "The reactor is run 100 K hotter. What happens to the equilibrium ammonia yield?",
          entity: "yieldPct",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `The reaction is exothermic, so a higher temperature lowers K and the yield becomes ${c.f("yieldPct")}.`,
        },
        {
          id: "h-r",
          q: "And what happens to the relative rate?",
          entity: "rate",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            `Hotter molecules collide more often, so the rate index rises to ${c.f("rate")} even as the equilibrium yield falls.`,
        },
      ],
    },
    {
      id: "pressure",
      label: "Raise pressure",
      hint: "Add 100 atm to the reactor",
      mod: (p) => ({ ...p, pressure: Math.min(400, p.pressure + 100) }),
      predict: [
        {
          id: "p-y",
          q: "The pressure is raised by 100 atm at constant temperature. What happens to the ammonia yield?",
          entity: "yieldPct",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Higher pressure favours the side with fewer gas molecules, so the N2 conversion rises to ${c.f("yieldPct")}.`,
        },
      ],
    },
    {
      id: "cool",
      label: "Cool the reactor",
      hint: "Remove 100 K",
      mod: (p) => ({ ...p, temp: Math.max(300, p.temp - 100) }),
      predict: [
        {
          id: "c-y",
          q: "The reactor is cooled by 100 K. What happens to the equilibrium ammonia yield?",
          entity: "yieldPct",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Cooling an exothermic reaction raises K, so the equilibrium shifts toward ammonia and the yield becomes ${c.f("yieldPct")}.`,
        },
        {
          id: "c-r",
          q: "And what happens to the relative rate?",
          entity: "rate",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            `Cooler molecules collide less often, so the rate index falls to ${c.f("rate")} even though the equilibrium yield improves.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "lechat",
      title: "Le Chatelier's principle",
      source: "Standard chemistry result",
      gist: "A system at equilibrium shifts to oppose a change in conditions.",
      detail:
        "For N2 + 3H2 ⇌ 2NH3, the forward reaction is exothermic and reduces the number of gas molecules from four to two. Raising pressure therefore favours ammonia; raising temperature favours the reverse endothermic direction and lowers the equilibrium yield.",
      worked: (c) =>
        `At ${c.f("temp")} and ${c.f("pressure")}, K is ${c.f("K")}, Q is ${c.f("Q")} and the N2 conversion is ${c.f("yieldPct")}. The relative rate index is ${c.f("rate")}.`,
      liveIds: ["K", "Q", "yieldPct", "rate"],
    }),
    noteImport({
      id: "haber",
      title: "The Haber process and its trade-off",
      source: "Past Graph model note",
      gist: "Industrial ammonia synthesis balances a favourable equilibrium against a usable reaction rate.",
      detail:
        "The model's K values are illustrative teaching values, not measured data. Real K depends only on temperature; pressure changes the position of equilibrium through the reaction quotient. A catalyst speeds both directions without changing K.",
      worked: (c) =>
        `Here the yield is ${c.f("yieldPct")} with an ammonia mole fraction of ${c.f("nh3Pct")}; the rate index is ${c.f("rate")}.`,
      liveIds: ["yieldPct", "nh3Pct", "rate"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "temp",
      yEntity: "yieldPct",
      title: "Ammonia yield vs temperature",
      xLabel: "temperature (K)",
      yLabel: "N2 conversion",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => `${v.toFixed(0)}%`,
      yMin: 0,
      yMax: 100,
      tableIds: ["K", "Q", "yieldPct", "nh3Pct", "rate"],
      markerLabel: `now ${c.f("yieldPct")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 4. Electrolysis and Faraday's laws                                  */
/* ------------------------------------------------------------------ */
const electrolysisFaraday = defineDoc({
  slug: "electrolysis-faraday",
  title: "Electrolysis by the coulomb",
  subject: "chemistry",
  topic: "redox-electrochem",
  subtitle: "How current and time set the mass of metal deposited",
  blurb: "Run a cell for a chosen current and time, then count the electrons that become metal.",
  about:
    "A teaching model of metal deposition at a cathode. Charge Q = I × t, moles of electrons = Q / F with F = 96,485 C/mol, and moles of metal = moles of electrons / z, where z is the charge on the metal ion. The mass is moles × molar mass. Current efficiency is the fraction of the calculated charge that deposits the chosen metal; the rest is treated as side reactions. The model assumes steady current and 100% selectivity apart from the efficiency control.",
  params: {
    current: P.num("Current", 2, 0.5, 10, 0.5, (v) => `${v.toFixed(1)} A`),
    time: P.num("Time", 30, 1, 120, 1, (v) => `${v.toFixed(0)} min`),
    metal: P.opt("Metal deposited", "copper", ["copper", "silver", "zinc"], {
      copper: "Copper (Cu²⁺)",
      silver: "Silver (Ag⁺)",
      zinc: "Zinc (Zn²⁺)",
    }),
    eff: P.num("Current efficiency", 100, 0, 100, 5, (v) => `${v.toFixed(0)}%`),
  },
  model: (p) => {
    const METALS: Record<string, { z: number; M: number }> = {
      copper: { z: 2, M: 63.5 },
      silver: { z: 1, M: 107.9 },
      zinc: { z: 2, M: 65.4 },
    };
    const m = METALS[String(p.metal)] || METALS.copper;
    const charge = p.current * p.time * 60;
    const molE = charge / 96485;
    const molMetal = (molE / m.z) * (p.eff / 100);
    const mass = molMetal * m.M;
    return { charge, molE, molMetal, mass, current: p.current, time: p.time, eff: p.eff };
  },
  entities: {
    charge: { label: "charge passed", fmt: num(0, "C") },
    molE: { label: "moles of electrons", fmt: (v) => `${v.toFixed(4)} mol` },
    molMetal: { label: "moles of metal", fmt: (v) => `${v.toFixed(5)} mol` },
    mass: { label: "mass deposited", fmt: (v) => `${v.toFixed(3)} g` },
    current: { label: "current", fmt: num(1, "A") },
    time: { label: "time", fmt: num(0, "min") },
    eff: { label: "current efficiency", fmt: pctPlain(0) },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["mass"],
      entities: ["current", "time", "charge", "molE", "molMetal", "mass"],
      say: (c) =>
        `At [[#current]] for [[#time]], the cell passes [[#charge]] of charge. That is [[#molE]] of electrons, which deposits [[#molMetal]] of ${c.p.metal} and a mass of [[#mass]].`,
    },
    {
      id: "now.efficiency",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["eff", "mass"],
      say: (c) =>
        c.v("eff") >= 99.5
          ? `At [[#eff]] current efficiency, every electron counted goes into the deposit, so the Faraday calculation is the whole story.`
          : `The current efficiency is [[#eff]], so only that share of the electrons ends up as deposited metal; the rest is lost to side reactions, leaving [[#mass]] of deposit.`,
    },
    {
      id: "now.faraday",
      section: "now",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["molE"],
      say: (c) =>
        `One mole of electrons carries 96,485 C, the Faraday constant. For a metal ion with charge z, one mole of metal needs z moles of electrons, so [[#molE]] of electrons is not the same as [[#molE]] of metal unless z is 1.`,
    },
    {
      id: "mech.current",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["current", "charge"],
      say: (c) =>
        `Current is charge per second. At [[#current]] the cell accumulates [[#charge]] over the chosen time; doubling the current would double the charge and therefore double the deposit.`,
    },
    {
      id: "mech.time",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["time", "charge"],
      say: (c) =>
        `Time multiplies charge directly: after [[#time]] the charge is [[#charge]]. Double the time at the same current and the mass doubles.`,
    },
    {
      id: "mech.z",
      section: "drivers",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["molMetal", "mass"],
      say: (c) =>
        `The charge on the ion sets how much metal one electron can deposit. With ${c.p.metal}, each mole of metal costs ${c.p.metal === "silver" ? "one" : "two"} moles of electrons, and the molar mass turns [[#molMetal]] into [[#mass]].`,
    },
    shapMove("mass", (id) => (id === "current" ? "the current" : id === "time" ? "the time" : id === "eff" ? "the current efficiency" : id === "metal" ? "the metal's charge and molar mass" : id)),
    {
      id: "claim.time",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["mass"],
      say: (c) => `Double the time and the mass would ${c.claim("time-mass")}.`,
    },
    {
      id: "claim.current",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["mass"],
      say: (c) => `Double the current and the mass would ${c.claim("current-mass")}.`,
    },
    {
      id: "claim.silver",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["mass"],
      say: (c) => `Switch the deposit to silver and the mass would ${c.claim("silver-mass")}.`,
    },
  ],
  claims: [
    {
      id: "time-mass",
      label: "Mass after doubling the time",
      mod: (p) => ({ ...p, time: Math.min(120, p.time * 2) }),
      measure: (p, s) => s.mass,
      fmt: (v) => `${v.toFixed(3)} g`,
      why: (c) =>
        c.p.time >= 119.5
          ? "Time is already at the model's maximum, so doubling it is clamped and the mass barely moves."
          : "Charge is current × time. Doubling the time doubles the charge, the moles of electrons and the mass deposited.",
    },
    {
      id: "current-mass",
      label: "Mass after doubling the current",
      mod: (p) => ({ ...p, current: Math.min(10, p.current * 2) }),
      measure: (p, s) => s.mass,
      fmt: (v) => `${v.toFixed(3)} g`,
      why: (c) =>
        c.p.current >= 9.99
          ? "Current is already at the model's maximum, so doubling it is clamped and the mass barely moves."
          : "Doubling the current doubles the charge passed in the same time, so twice as many electrons deposit twice as much metal.",
    },
    {
      id: "silver-mass",
      label: "Mass with silver instead",
      mod: (p) => ({ ...p, metal: "silver" }),
      measure: (p, s) => s.mass,
      fmt: (v) => `${v.toFixed(3)} g`,
      why: (c) =>
        c.p.metal === "silver"
          ? "Silver is already selected, so the deposit does not change."
          : "Silver ions carry one positive charge and silver has a larger molar mass than copper or zinc, so each coulomb deposits more mass.",
    },
  ],
  scenarios: [
    {
      id: "double-current",
      label: "Double the current",
      hint: "Run the same time at twice the current",
      mod: (p) => ({ ...p, current: Math.min(10, p.current * 2) }),
      predict: [
        {
          id: "dc-m",
          q: "The current is doubled and the time is unchanged. What happens to the mass deposited?",
          entity: "mass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Charge is proportional to current, so doubling the current doubles the charge and the mass becomes ${c.f("mass")} unless the current was already clamped at the maximum.`,
        },
      ],
    },
    {
      id: "double-time",
      label: "Double the time",
      hint: "Keep the current and run twice as long",
      mod: (p) => ({ ...p, time: Math.min(120, p.time * 2) }),
      predict: [
        {
          id: "dt-m",
          q: "The cell runs for twice as long at the same current. What happens to the mass deposited?",
          entity: "mass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Charge is proportional to time, so doubling the time doubles the charge and the mass becomes ${c.f("mass")} unless the time was already clamped at the maximum.`,
        },
      ],
    },
    {
      id: "half-efficiency",
      label: "Half the efficiency",
      hint: "Lose half the current to side reactions",
      mod: (p) => ({ ...p, eff: Math.max(0, p.eff / 2) }),
      predict: [
        {
          id: "he-m",
          q: "Current efficiency falls to half its value. What happens to the mass deposited?",
          entity: "mass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Only the effective share of the charge deposits metal, so the mass falls to ${c.f("mass")} unless efficiency was already zero.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "faraday",
      title: "Faraday's laws of electrolysis",
      source: "Standard chemistry result",
      gist: "The mass deposited is proportional to the charge passed and the molar mass, and inversely proportional to the ion charge.",
      detail:
        "Charge Q = I t. Moles of electrons = Q / F with F = 96,485 C/mol. Moles of metal = moles of electrons / z. Mass = moles × molar mass. The model multiplies by current efficiency to allow for side reactions.",
      worked: (c) =>
        `With ${c.f("current")} for ${c.f("time")}, Q = ${c.f("charge")}, giving ${c.f("molE")} of electrons and ${c.f("mass")} of ${c.p.metal}.`,
      liveIds: ["charge", "molE", "molMetal", "mass"],
    }),
    noteImport({
      id: "efficiency",
      title: "Current efficiency in a real cell",
      source: "Past Graph model note",
      gist: "Not every electron makes the intended deposit; side reactions steal current.",
      detail:
        "The model treats efficiency as the fraction of the calculated charge that deposits the chosen metal. At 100% the Faraday calculation is exact; at lower values the mass falls in proportion. Real cells also lose energy to overpotential and competing reactions.",
      worked: (c) =>
        `At ${c.f("eff")} efficiency, the ideal ${c.f("molE")} of electrons gives ${c.f("molMetal")} of metal and ${c.f("mass")} deposited.`,
      liveIds: ["eff", "molMetal", "mass"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "time",
      yEntity: "mass",
      title: "Mass deposited vs time",
      xLabel: "time (min)",
      yLabel: "mass (g)",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => v.toFixed(2),
      tableIds: ["charge", "molE", "molMetal", "mass", "current", "eff"],
      markerLabel: `now ${c.f("mass")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 5. Fermentation yield                                               */
/* ------------------------------------------------------------------ */
const fermentationYield = defineDoc({
  slug: "fermentation-yield",
  title: "Fermentation yield",
  subject: "chemistry",
  topic: "organic",
  subtitle: "How much ethanol and carbon dioxide come from a load of glucose",
  blurb: "Follow the 1:2:2 stoichiometry and see where the theoretical ethanol goes.",
  about:
    "A teaching model of glucose fermentation: C6H12O6 → 2 C2H5OH + 2 CO2. One mole of glucose (180 g) can give at most two moles of ethanol (92 g) and two moles of carbon dioxide (88 g). Conversion is the fraction of glucose consumed; yeast efficiency is the fraction of that consumed glucose that follows the ethanol pathway rather than side products. The model treats the rest as unfermented sugar or side products and ignores yeast biomass.",
  params: {
    mass: P.num("Glucose", 180, 10, 500, 10, (v) => `${v.toFixed(0)} g`),
    conv: P.num("Conversion", 90, 0, 100, 1, (v) => `${v.toFixed(0)}%`),
    eff: P.num("Yeast efficiency", 90, 0, 100, 1, (v) => `${v.toFixed(0)}%`),
  },
  model: (p) => {
    const molGlucose = p.mass / 180;
    const theoEthanolMol = 2 * molGlucose;
    const actualEthanolMol = theoEthanolMol * (p.conv / 100) * (p.eff / 100);
    const ethanolMass = actualEthanolMol * 46;
    const co2Mass = actualEthanolMol * 44;
    const yieldPct = (p.conv * p.eff) / 100;
    const used = (p.mass * p.conv) / 100;
    return {
      molGlucose,
      theoEthanolMol,
      actualEthanolMol,
      ethanolMass,
      co2Mass,
      yieldPct,
      used,
      mass: p.mass,
      conv: p.conv,
      eff: p.eff,
    };
  },
  entities: {
    molGlucose: { label: "moles of glucose", fmt: (v) => `${v.toFixed(3)} mol` },
    theoEthanolMol: { label: "theoretical ethanol", fmt: (v) => `${v.toFixed(3)} mol` },
    actualEthanolMol: { label: "actual ethanol", fmt: (v) => `${v.toFixed(3)} mol` },
    ethanolMass: { label: "ethanol mass", fmt: (v) => `${v.toFixed(1)} g` },
    co2Mass: { label: "CO2 mass", fmt: (v) => `${v.toFixed(1)} g` },
    yieldPct: { label: "percent yield", fmt: pctPlain(1) },
    used: { label: "glucose consumed", fmt: (v) => `${v.toFixed(1)} g` },
    mass: { label: "glucose loaded", fmt: num(0, "g") },
    conv: { label: "conversion", fmt: pctPlain(0) },
    eff: { label: "yeast efficiency", fmt: pctPlain(0) },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["ethanolMass"],
      entities: ["mass", "molGlucose", "theoEthanolMol", "conv", "eff", "actualEthanolMol", "ethanolMass", "yieldPct"],
      say: (c) =>
        `[[#mass]] of glucose is [[#molGlucose]]. If it all fermented, the equation would give [[#theoEthanolMol]] of ethanol. At [[#conv]] conversion and [[#eff]] yeast efficiency, the actual ethanol is [[#actualEthanolMol]], which weighs [[#ethanolMass]]; the yield is [[#yieldPct]].`,
    },
    {
      id: "now.co2",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["co2Mass"],
      say: (c) =>
        `The same fermentation releases [[#co2Mass]] of CO2, one mole for every mole of ethanol. One mole of glucose (180 g) gives two moles of ethanol (92 g) plus two moles of CO2 (88 g), so the mass balances.`,
    },
    {
      id: "now.left",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["used"],
      say: (c) =>
        c.v("conv") >= 99.5
          ? `At the current conversion, all [[#used]] of the glucose is consumed; the yield is then set by yeast efficiency alone.`
          : `Only [[#used]] of the glucose is consumed at the current conversion; the rest remains as sugar and cannot become ethanol.`,
    },
    {
      id: "mech.stoich",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["molGlucose", "theoEthanolMol"],
      say: (c) =>
        `The 1:2:2 stoichiometry is fixed: each mole of glucose can give at most two moles of ethanol. At [[#molGlucose]] of glucose, the ceiling is [[#theoEthanolMol]].`,
    },
    {
      id: "mech.conv",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["yieldPct"],
      say: (c) =>
        `Conversion decides how much glucose is actually used; yeast efficiency decides how much of that follows the fermentation path. Together they set the yield at [[#yieldPct]].`,
    },
    {
      id: "mech.mass",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["ethanolMass", "co2Mass"],
      say: (c) =>
        `Mass balance is the check: [[#ethanolMass]] of ethanol plus [[#co2Mass]] of CO2 equals the glucose that actually took the fermentation path, because the carbon and oxygen atoms are conserved.`,
    },
    shapMove("ethanolMass", (id) => (id === "mass" ? "the glucose loaded" : id === "conv" ? "the conversion" : id === "eff" ? "the yeast efficiency" : id)),
    {
      id: "claim.more",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["ethanolMass"],
      say: (c) => `Add 100 g of glucose and the ethanol mass would ${c.claim("more-glucose")}.`,
    },
    {
      id: "claim.full",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["yieldPct"],
      say: (c) => `Push conversion to 100% and the percent yield would ${c.claim("full-conv")}.`,
    },
    {
      id: "claim.eff",
      section: "whatif",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["ethanolMass"],
      say: (c) => `Improve yeast efficiency by 10 points and the ethanol mass would ${c.claim("eff-up")}.`,
    },
  ],
  claims: [
    {
      id: "more-glucose",
      label: "Ethanol mass with 100 g more glucose",
      mod: (p) => ({ ...p, mass: Math.min(500, p.mass + 100) }),
      measure: (p, s) => s.ethanolMass,
      fmt: (v) => `${v.toFixed(1)} g`,
      why: (c) =>
        c.p.mass >= 499
          ? "The glucose load is already at the model's maximum, so adding more is clamped."
          : "More glucose means more moles of glucose and therefore more ethanol, up to the stoichiometric ceiling.",
    },
    {
      id: "full-conv",
      label: "Percent yield at full conversion",
      mod: (p) => ({ ...p, conv: 100 }),
      measure: (p, s) => s.yieldPct,
      fmt: pctPlain(1),
      why: (c) =>
        c.p.conv >= 99.5
          ? "Conversion is already at 100%, so this change moves nothing."
          : c.p.eff <= 0.5
            ? "Conversion is only half of the yield; with yeast efficiency at zero, even full conversion produces no ethanol."
            : "Percent yield is conversion × yeast efficiency / 100, so raising conversion to 100% raises the yield to the efficiency value.",
    },
    {
      id: "eff-up",
      label: "Ethanol mass with better yeast efficiency",
      mod: (p) => ({ ...p, eff: Math.min(100, p.eff + 10) }),
      measure: (p, s) => s.ethanolMass,
      fmt: (v) => `${v.toFixed(1)} g`,
      why: (c) =>
        c.p.eff >= 99.5
          ? "Yeast efficiency is already at 100%, so this change moves nothing."
          : c.p.conv <= 0.5
            ? "No glucose is being consumed, so improving the yeast's efficiency cannot increase the ethanol."
            : "A larger share of the consumed glucose follows the fermentation pathway, so more ethanol is produced.",
    },
  ],
  scenarios: [
    {
      id: "all",
      label: "All glucose ferments",
      hint: "Conversion and yeast efficiency both 100%",
      mod: (p) => ({ ...p, conv: 100, eff: 100 }),
      predict: [
        {
          id: "a-y",
          q: "Every glucose molecule follows the fermentation path. What happens to the percent yield?",
          entity: "yieldPct",
          opts: dirOpts(0.01, { up: "Rises to 100%", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Percent yield is conversion × efficiency / 100, so at 100% conversion and 100% efficiency it becomes ${c.f("yieldPct")}.`,
        },
        {
          id: "a-m",
          q: "And what happens to the ethanol mass?",
          entity: "ethanolMass",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `More glucose is converted, so the ethanol mass rises to ${c.f("ethanolMass")} unless the settings were already at 100%.`,
        },
      ],
    },
    {
      id: "stuck",
      label: "Stuck at 40%",
      hint: "Conversion falls to 40%",
      mod: (p) => ({ ...p, conv: 40 }),
      predict: [
        {
          id: "s-m",
          q: "Conversion falls to 40%. What happens to the ethanol mass?",
          entity: "ethanolMass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Less glucose is consumed, so the ethanol mass becomes ${c.f("ethanolMass")} unless conversion was already below 40%.`,
        },
        {
          id: "s-y",
          q: "And what happens to the percent yield?",
          entity: "yieldPct",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `The yield falls to ${c.f("yieldPct")} because fewer of the glucose molecules reach ethanol.`,
        },
      ],
    },
    {
      id: "weak-yeast",
      label: "Weak yeast",
      hint: "Efficiency falls to 50%",
      mod: (p) => ({ ...p, eff: 50 }),
      predict: [
        {
          id: "w-m",
          q: "Yeast efficiency falls to 50%. What happens to the ethanol mass?",
          entity: "ethanolMass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `Only half of the consumed glucose follows the ethanol pathway, so the ethanol mass becomes ${c.f("ethanolMass")} unless efficiency was already at or below 50%.`,
        },
        {
          id: "w-c",
          q: "And what happens to the CO2 mass?",
          entity: "co2Mass",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            `CO2 is produced one-for-one with ethanol, so its mass falls to ${c.f("co2Mass")} as well.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "ferment",
      title: "Fermentation stoichiometry",
      source: "Standard chemistry result",
      gist: "One mole of glucose gives two moles of ethanol and two moles of carbon dioxide.",
      detail:
        "C6H12O6 → 2 C2H5OH + 2 CO2. Using molar masses 180 g/mol for glucose, 46 g/mol for ethanol and 44 g/mol for CO2, 180 g of glucose can give at most 92 g of ethanol and 88 g of CO2. Real fermentation also produces yeast biomass and minor side products.",
      worked: (c) =>
        `Here ${c.f("mass")} of glucose is ${c.f("molGlucose")}; the theoretical ethanol is ${c.f("theoEthanolMol")}, and the actual ethanol at the current settings is ${c.f("actualEthanolMol")} (${c.f("ethanolMass")}).`,
      liveIds: ["molGlucose", "theoEthanolMol", "actualEthanolMol", "ethanolMass"],
    }),
    noteImport({
      id: "yield",
      title: "Percent yield in fermentation",
      source: "Past Graph model note",
      gist: "Percent yield compares the ethanol actually made with the theoretical maximum.",
      detail:
        "The model multiplies glucose conversion by yeast efficiency: yield % = conversion % × efficiency % / 100. Conversion counts glucose used; efficiency counts how much of that follows the ethanol pathway. The rest is treated as side products or unfermented sugar.",
      worked: (c) =>
        `At ${c.f("conv")} conversion and ${c.f("eff")} efficiency, the yield is ${c.f("yieldPct")}; ${c.f("ethanolMass")} of ethanol and ${c.f("co2Mass")} of CO2 are produced.`,
      liveIds: ["yieldPct", "ethanolMass", "co2Mass"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "mass",
      yEntity: "ethanolMass",
      title: "Ethanol yield vs glucose loaded",
      xLabel: "glucose (g)",
      yLabel: "ethanol (g)",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => v.toFixed(0),
      tableIds: ["molGlucose", "theoEthanolMol", "actualEthanolMol", "ethanolMass", "co2Mass", "yieldPct"],
      markerLabel: `now ${c.f("ethanolMass")}`,
    }),
});

export const chemistryDocs = [strongAcidTitration, idealGasLaw, haberEquilibrium, electrolysisFaraday, fermentationYield];
