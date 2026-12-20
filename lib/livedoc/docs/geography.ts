import { defineDoc, P } from "../simple";
import { C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, naira, trimmed } from "../fmt";

const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
const commas = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* ------------------------------------------------------------------ */
/* 1. Map scale and ground distance (geo-mapwork)                      */
/* ------------------------------------------------------------------ */
const mapScale = defineDoc({
  slug: "map-scale",
  title: "Map scale and real-world distance",
  subject: "geography",
  topic: "geo-mapwork",
  subtitle: "Converting centimetres on a map to kilometres on the ground, and walking time",
  blurb: "Change the representative fraction, measure a longer line on the map and set a walking pace to see the real distance.",
  about:
    "A teaching model of map scale. A representative fraction 1 : n means one unit on the map stands for n of the same units on the ground. Measuring d centimetres on the map therefore gives d × n centimetres on the ground; dividing by 100,000 converts centimetres to kilometres. The number of map centimetres that represent one ground kilometre is 100,000 ÷ n, so larger denominators (smaller scales, like 1:500,000) fit more ground into each centimetre. Walking time divides the ground distance by an assumed steady speed. The model ignores hills, detours and map projection distortion, which are negligible for short straight-line measurements.",
  params: {
    scaleDenom: P.num("Scale (1 : n)", 50000, 10000, 500000, 5000, (v) => `1 : ${commas(v)}`),
    mapDistance: P.num("Distance on the map", 8, 1, 30, 0.5, (v) => `${v.toFixed(1)} cm`),
    speed: P.num("Walking speed", 4, 2, 6, 0.5, (v) => `${v.toFixed(1)} km/h`),
  },
  model: (p) => {
    const denom = Math.max(1, p.scaleDenom);
    const mapCm = Math.max(0, p.mapDistance);
    const groundKm = (mapCm * denom) / 100000;
    const groundM = groundKm * 1000;
    const cmPerKm = 100000 / denom;
    const walkHours = groundKm / Math.max(0.1, p.speed);
    return {
      groundKm,
      groundM,
      cmPerKm,
      walkHours,
      scaleDenom: denom,
      mapDistance: mapCm,
      speed: Math.max(0.1, p.speed),
    };
  },
  entities: {
    groundKm: { label: "the ground distance", fmt: (v) => `${trimmed(v, 2)} km` },
    groundM: { label: "the ground distance in metres", fmt: (v) => `${trimmed(v, 0)} m` },
    cmPerKm: { label: "map centimetres per ground kilometre", fmt: (v) => `${trimmed(v, 2)} cm` },
    walkHours: { label: "the walking time", fmt: (v) => `${trimmed(v, 1)} hours` },
    scaleDenom: { label: "the scale denominator", fmt: (v) => `1 : ${commas(v)}`, param: "scaleDenom" },
    mapDistance: { label: "the map distance", fmt: (v) => `${trimmed(v, 1)} cm`, param: "mapDistance" },
    speed: { label: "walking speed", fmt: (v) => `${trimmed(v, 1)} km/h`, param: "speed" },
  },
  moves: [
    {
      id: "now.distance",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["groundKm", "groundM"],
      entities: ["mapDistance", "scaleDenom", "groundKm", "groundM"],
      say: (c) =>
        `On a map at [[#scaleDenom]], a measured line of [[#mapDistance]] stands for [[#groundKm]] on the ground, which is [[#groundM]].`,
      unpack: () => [
        "Multiply the map measurement by the scale denominator to get the same units on the ground, then convert centimetres to kilometres by dividing by 100,000.",
      ],
    },
    {
      id: "now.walk",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["cmPerKm", "walkHours", "speed"],
      say: (c) =>
        `Each ground kilometre takes up [[#cmPerKm]] on the map, and at a steady [[#speed]] the walk would take about [[#walkHours]].`,
    },
    {
      id: "mech.fraction",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["scaleDenom", "groundKm", "cmPerKm"],
      say: (c) =>
        `A representative fraction compares the same units on map and ground: 1 cm on the map stands for [[#scaleDenom]] cm on the ground. That is why multiplying by the denominator and dividing by 100,000 cm per kilometre gives [[#groundKm]] for the current line.`,
    },
    {
      id: "mech.scale",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["cmPerKm", "scaleDenom", "walkHours"],
      say: (c) =>
        `Larger denominators make smaller-scale maps: at [[#scaleDenom]], one ground kilometre squeezes into [[#cmPerKm]] of map. A fixed line on such a map therefore covers more ground ([[#groundKm]]) and takes [[#walkHours]] to walk.`,
    },
    shapMove("groundKm", (id) =>
      id === "scaleDenom" ? "the map scale" : id === "mapDistance" ? "the measured map distance" : id === "speed" ? "walking speed" : id
    ),
    {
      id: "claim.scale",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["groundKm"],
      say: (c) => `Double the scale denominator (up to 1 : 500,000) and the ground distance would ${c.claim("scale-up")}.`,
    },
    {
      id: "claim.line",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["groundKm"],
      say: (c) => `Measure 2 cm more on the map (up to 30 cm) and the ground distance would ${c.claim("line-up")}.`,
    },
    {
      id: "claim.speed",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["walkHours"],
      say: (c) => `Walk 1 km/h faster (up to 6 km/h) and the walking time would ${c.claim("speed-up")}.`,
    },
  ],
  claims: [
    {
      id: "scale-up",
      label: "Ground distance with the denominator doubled",
      mod: (p) => ({ ...p, scaleDenom: clamp(p.scaleDenom * 2, 10000, 500000) }),
      measure: (_p, s) => s.groundKm,
      fmt: (v) => `${trimmed(v, 2)} km`,
      why: (c) =>
        c.p.scaleDenom >= 250000
          ? "Doubling the denominator would pass the 1 : 500,000 ceiling, so the scale is capped and the ground distance rises by less than double (or not at all if already at the cap)."
          : "Ground distance is map distance times the denominator, so doubling the denominator doubles the real distance the same map line represents.",
    },
    {
      id: "line-up",
      label: "Ground distance with 2 cm more on the map",
      mod: (p) => ({ ...p, mapDistance: clamp(p.mapDistance + 2, 1, 30) }),
      measure: (_p, s) => s.groundKm,
      fmt: (v) => `${trimmed(v, 2)} km`,
      why: (c) =>
        c.p.mapDistance >= 29.999
          ? "The map distance is already at the 30 cm maximum of the ruler in this model, so it cannot grow."
          : "At a fixed scale, ground distance is proportional to the length measured on the map, so a longer line stands for more kilometres.",
    },
    {
      id: "speed-up",
      label: "Walking time at 1 km/h faster",
      mod: (p) => ({ ...p, speed: clamp(p.speed + 1, 2, 6) }),
      measure: (_p, s) => s.walkHours,
      fmt: (v) => `${trimmed(v, 1)} hours`,
      why: (c) =>
        c.p.speed >= 5.999
          ? "The walking speed is already at its 6 km/h maximum, so the time cannot fall further."
          : "Time is distance divided by speed. The ground distance is unchanged, so a faster pace shortens the walk.",
    },
  ],
  scenarios: [
    {
      id: "zoom-in",
      label: "Zoom in to a larger scale",
      hint: "Halve the denominator, down to 1 : 10,000",
      mod: (p) => ({ ...p, scaleDenom: clamp(p.scaleDenom / 2, 10000, 500000) }),
      predict: [
        {
          id: "zi-ground",
          q: "The scale denominator is halved (down to 1 : 10,000). What happens to the ground distance of the same map line?",
          entity: "groundKm",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — a larger scale shows less ground", flat: "Stays about the same (already at 1 : 10,000)" }),
          why: () => "Halving the denominator halves the real distance each centimetre represents, so the same line stands for less ground unless the scale is already at its lower limit.",
        },
        {
          id: "zi-cm",
          q: "And how many map centimetres represent one ground kilometre?",
          entity: "cmPerKm",
          opts: dirOpts(0.02, { up: "Rises — a kilometre takes up more map space", down: "Falls", flat: "Stays about the same (already at 1 : 10,000)" }),
          why: () => "Centimetres per kilometre is 100,000 divided by the denominator. A smaller denominator gives more map centimetres per real kilometre, unless the scale is already at its limit.",
        },
      ],
    },
    {
      id: "longer-leg",
      label: "A longer leg on the map",
      hint: "Add 5 cm, capped at 30 cm",
      mod: (p) => ({ ...p, mapDistance: clamp(p.mapDistance + 5, 1, 30) }),
      predict: [
        {
          id: "ll-ground",
          q: "The measured line is 5 cm longer (up to 30 cm). What happens to the ground distance?",
          entity: "groundKm",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 30 cm)" }),
          why: () => "At a fixed scale, ground distance scales with the measured map length, so a longer line means more ground — unless the ruler is already at its 30 cm cap.",
        },
        {
          id: "ll-walk",
          q: "And the walking time?",
          entity: "walkHours",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 30 cm)" }),
          why: () => "Walking time is proportional to ground distance at a fixed pace, so it rises with the longer line unless the cap leaves the distance unchanged.",
        },
      ],
    },
    {
      id: "faster-walk",
      label: "Walk faster",
      hint: "Set the pace to 6 km/h",
      mod: (p) => ({ ...p, speed: 6 }),
      predict: [
        {
          id: "fw-time",
          q: "The walking speed rises to 6 km/h. What happens to the walking time?",
          entity: "walkHours",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — the same distance is covered faster", flat: "Stays about the same (already 6 km/h)" }),
          why: () => "Time is distance over speed; with the ground distance fixed, a higher speed means a shorter walk, unless the speed is already at 6 km/h.",
        },
        {
          id: "fw-ground",
          q: "And the ground distance?",
          entity: "groundKm",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — pace does not change the map" }),
          why: () => "Ground distance depends only on the map measurement and the scale, not on how fast someone walks it.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "scale-fraction",
      title: "Representative fraction and statement of scale",
      source: "Standard mapwork method",
      gist: "A representative fraction 1 : n is unit-free: one unit on the map equals n of the same units on the ground. A statement of scale says this in words, such as 1 cm to 0.5 km.",
      detail:
        "Map scales appear as representative fractions (1 : 50,000), statements (1 cm represents 0.5 km) or scale bars. To convert from map to ground, measure the distance on the map, multiply by the denominator, and convert units: 1 km = 100,000 cm, so map centimetres × n ÷ 100,000 gives kilometres. To convert from ground to map, divide by the denominator (or multiply by 100,000 ÷ n to get centimetres per kilometre). A larger scale has a smaller denominator and shows more detail over less ground; a smaller scale has a larger denominator and covers more ground.",
      worked: (c) =>
        `Scale 1 : ${commas(c.p.scaleDenom)}: a map line of ${c.f("mapDistance")} represents ${c.f("groundKm")} (${c.f("groundM")}), and each ground kilometre occupies ${c.f("cmPerKm")} on the map.`,
      liveIds: ["groundKm", "cmPerKm", "walkHours"],
    }),
    noteImport({
      id: "scale-pitfalls",
      title: "Where scale conversions go wrong",
      source: "Past Graph model note",
      gist: "The common mistakes are forgetting to convert centimetres to kilometres and confusing larger and smaller scales; measuring along a curving route also needs a different method.",
      detail:
        "Multiplying by the denominator keeps the units you started with, so centimetres on the map become centimetres on the ground and must still be divided by 100,000 to become kilometres. Remember that 1 : 500,000 is a smaller scale than 1 : 50,000 even though the number is bigger. For winding roads or rivers, a straight ruler underestimates the length: divide the route into short straight segments, or use a thread or map wheel, and add the segments. This model treats the measured line as straight and does not include map projection distortion, which is tiny at these distances.",
      worked: (c) =>
        `Current scale 1 : ${commas(c.p.scaleDenom)}: ${c.f("mapDistance")} on the map × ${commas(c.p.scaleDenom)} = ${commas(c.v("groundKm") * 100000)} cm on the ground = ${c.f("groundKm")}. At ${c.f("speed")} that is ${c.f("walkHours")} of walking.`,
      liveIds: ["groundKm", "cmPerKm", "walkHours"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "mapDistance",
      yEntity: "groundKm",
      title: "Ground distance against map distance",
      xLabel: "distance on the map (cm)",
      yLabel: "ground distance (km)",
      xFmt: (v) => `${v.toFixed(1)} cm`,
      yFmt: (v) => `${trimmed(v, 1)} km`,
      tableIds: ["groundKm", "groundM", "cmPerKm", "walkHours"],
      markerLabel: `now ${trimmed(s.groundKm, 2)} km`,
      color: C.teal,
    }),
});

/* ------------------------------------------------------------------ */
/* 2. Population growth with births and deaths (geo-population)        */
/* ------------------------------------------------------------------ */
const populationGrowthGeo = defineDoc({
  slug: "population-growth-geo",
  title: "Births, deaths and population growth",
  subject: "geography",
  topic: "geo-population",
  subtitle: "Natural increase, the growth rate and doubling time from birth and death rates",
  blurb: "Set the starting population, birth rate, death rate and years, and watch the population curve and doubling time respond.",
  about:
    "A teaching model of natural population change. Birth and death rates are given per 1,000 people per year, so the annual growth rate as a decimal is (birth rate − death rate) ÷ 1,000. The population is projected by applying that rate once a year, P × (1 + r)^t, with no migration. Doubling time follows from solving (1 + r)^T = 2, giving T = ln 2 ÷ ln(1 + r) when r is positive; when the rate is zero or negative the population never doubles and the page says so. Real populations have age structures, changing rates and migration, so this is a first approximation, not a forecast.",
  params: {
    pop: P.num("Starting population", 20, 1, 200, 1, (v) => `${trimmed(v, 1)}m`),
    birthRate: P.num("Birth rate", 38, 5, 50, 1, (v) => `${v.toFixed(0)} per 1,000`),
    deathRate: P.num("Death rate", 12, 2, 30, 1, (v) => `${v.toFixed(0)} per 1,000`),
    years: P.num("Years projected", 15, 0, 50, 1, (v) => `${v.toFixed(0)} yr`),
  },
  model: (p) => {
    const birth = p.birthRate;
    const death = p.deathRate;
    const r = (birth - death) / 1000;
    const years = Math.max(0, p.years);
    const factor = Math.pow(1 + r, years);
    const finalPop = Math.max(0, p.pop) * factor;
    const growthRatePct = r * 100;
    const doublingYears = r > 0 ? Math.LN2 / Math.log(1 + r) : 0;
    return {
      finalPop,
      added: finalPop - p.pop,
      growthRatePct,
      naturalIncrease: birth - death,
      doublingYears,
      pop: p.pop,
      birthRate: birth,
      deathRate: death,
      years,
    };
  },
  entities: {
    finalPop: { label: "the projected population", fmt: (v) => `${trimmed(v, 1)} million` },
    added: { label: "the change in population", fmt: (v) => `${v >= 0 ? "+" : "−"}${trimmed(Math.abs(v), 1)} million` },
    growthRatePct: { label: "the annual growth rate", fmt: (v) => `${v.toFixed(1)}% a year` },
    naturalIncrease: { label: "natural increase", fmt: (v) => `${signed1(v)} per 1,000` },
    doublingYears: { label: "the doubling time", fmt: (v) => (v > 0 ? `${trimmed(v, 1)} years` : "Not doubling (rate is zero or negative)") },
    pop: { label: "starting population", fmt: (v) => `${trimmed(v, 1)} million`, param: "pop" },
    birthRate: { label: "birth rate", fmt: (v) => `${v.toFixed(0)} per 1,000`, param: "birthRate" },
    deathRate: { label: "death rate", fmt: (v) => `${v.toFixed(0)} per 1,000`, param: "deathRate" },
    years: { label: "years projected", fmt: (v) => `${v.toFixed(0)} yr`, param: "years" },
  },
  moves: [
    {
      id: "now.pop",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["finalPop", "added"],
      entities: ["pop", "years", "finalPop", "added"],
      say: (c) =>
        `Starting from [[#pop]], the population grows to [[#finalPop]] after [[#years]]. That is a change of [[#added]] over the period.`,
      unpack: () => [
        "The projection applies the same growth rate every year, so each year's population is multiplied by 1 + r.",
      ],
    },
    {
      id: "now.rate",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["naturalIncrease", "growthRatePct", "doublingYears"],
      say: (c) =>
        `Births exceed deaths by [[#naturalIncrease]], which makes the annual growth rate [[#growthRatePct]]. At that rate the population would double in about [[#doublingYears]].`,
    },
    {
      id: "mech.rate",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["birthRate", "deathRate", "growthRatePct"],
      say: (c) =>
        `The growth rate is not the birth rate itself: births add [[#birthRate]] per 1,000 while deaths remove [[#deathRate]] per 1,000, leaving a net rate of [[#growthRatePct]] a year.`,
    },
    {
      id: "mech.compound",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["years", "finalPop", "doublingYears"],
      say: (c) =>
        `Because the rate is applied to a growing base each year, the change compounds: over [[#years]] the projection reaches [[#finalPop]]. Doubling time uses logarithms to turn the yearly multiplier into a number of years ([[#doublingYears]]); a higher rate shortens it and a rate at or below zero never doubles.`,
    },
    shapMove("finalPop", (id) =>
      id === "pop" ? "the starting population" : id === "birthRate" ? "the birth rate" : id === "deathRate" ? "the death rate" : id === "years" ? "the projection horizon" : id
    ),
    {
      id: "claim.birth",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["finalPop"],
      say: (c) => `Raise the birth rate by 5 per 1,000 (up to 50) and the projected population would ${c.claim("birth-up")}.`,
    },
    {
      id: "claim.death",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["finalPop"],
      say: (c) => `Cut the death rate by 5 per 1,000 (down to 2) and the projected population would ${c.claim("death-down")}.`,
    },
    {
      id: "claim.years",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["finalPop"],
      say: (c) => `Extend the projection by 10 years (up to 50) and the projected population would ${c.claim("years-up")}.`,
    },
  ],
  claims: [
    {
      id: "birth-up",
      label: "Projected population with a higher birth rate",
      mod: (p) => ({ ...p, birthRate: clamp(p.birthRate + 5, 5, 50) }),
      measure: (_p, s) => s.finalPop,
      fmt: (v) => `${trimmed(v, 1)} million`,
      why: (c, truth) => {
        if (c.p.birthRate >= 49.999) return "The birth rate is already at its ceiling of 50 per 1,000, so the projection cannot change.";
        if (c.p.years <= 0) return "With zero years projected, the starting population is also the final one, so the birth rate has no time to act.";
        if (truth === "flat") return "The rate change has too little time or leverage here to move the projected population noticeably.";
        return "More births raise the growth rate (births minus deaths), and a higher rate compounds over every projected year, lifting the final population.";
      },
    },
    {
      id: "death-down",
      label: "Projected population with a lower death rate",
      mod: (p) => ({ ...p, deathRate: clamp(p.deathRate - 5, 2, 30) }),
      measure: (_p, s) => s.finalPop,
      fmt: (v) => `${trimmed(v, 1)} million`,
      why: (c, truth) => {
        if (c.p.deathRate <= 2.001) return "The death rate is already at its 2 per 1,000 floor, so it cannot fall further.";
        if (c.p.years <= 0) return "With zero years projected, nothing changes the final population.";
        if (truth === "flat") return "The change is too small relative to the growth rate here to show at one decimal place.";
        return "Fewer deaths reduce the death rate, which raises net growth (births minus deaths); compounding that higher rate over the years raises the projected population.";
      },
    },
    {
      id: "years-up",
      label: "Projected population 10 years later",
      mod: (p) => ({ ...p, years: clamp(p.years + 10, 0, 50) }),
      measure: (_p, s) => s.finalPop,
      fmt: (v) => `${trimmed(v, 1)} million`,
      why: (c) => {
        if (c.p.years >= 49.999) return "The projection already runs to its 50-year maximum.";
        if (c.p.birthRate > c.p.deathRate) return "With births outnumbering deaths the growth rate is positive, so each extra year multiplies the population by more than one and the final total rises.";
        if (c.p.birthRate < c.p.deathRate) return "With deaths outnumbering births the growth rate is negative, so a longer projection shrinks the population further.";
        return "Births and deaths exactly cancel at these rates, so the population stays flat however long you project.";
      },
    },
  ],
  scenarios: [
    {
      id: "doubling-wait",
      label: "Wait one doubling time",
      hint: "Add the current doubling time to the projection, up to 50 years",
      mod: (p) => {
        const r = (p.birthRate - p.deathRate) / 1000;
        const dbl = r > 0 ? Math.LN2 / Math.log(1 + r) : 0;
        return { ...p, years: clamp(p.years + dbl, 0, 50) };
      },
      predict: [
        {
          id: "dw-pop",
          q: "The projection runs on for one doubling time (capped at 50 years). What happens to the projected population?",
          entity: "finalPop",
          opts: dirOpts(0.02, {
            up: "Rises — about doubles, unless the 50-year cap trims it",
            down: "Falls",
            flat: "Stays about the same (rate is zero or negative, or already at 50 years)",
          }),
          why: () => "By definition the doubling time multiplies a growing population by about two, so the final population roughly doubles unless the 50-year cap cuts the extra wait short. A zero or negative rate has no doubling time and nothing is added; at 50 years the cap prevents any change.",
        },
      ],
    },
    {
      id: "halve-deaths",
      label: "Halve the death rate",
      hint: "deathRate × 0.5, down to a floor of 2 per 1,000",
      mod: (p) => ({ ...p, deathRate: clamp(p.deathRate * 0.5, 2, 30) }),
      predict: [
        {
          id: "hd-pop",
          q: "The death rate is halved (not below 2 per 1,000). What happens to the projected population?",
          entity: "finalPop",
          opts: dirOpts(0.01, { up: "Rises — faster growth compounds", down: "Falls", flat: "Stays about the same (already at the floor or zero years)" }),
          why: () => "Halving the death rate lowers deaths, which raises the growth rate and therefore the final population, unless the death rate is already at its 2-per-1,000 floor or no years are projected.",
        },
        {
          id: "hd-ni",
          q: "And natural increase (births minus deaths per 1,000)?",
          entity: "naturalIncrease",
          opts: dirOpts(0.01, { up: "Rises — fewer deaths leave a bigger surplus", down: "Falls", flat: "Stays about the same (already at the floor)" }),
          why: () => "Natural increase is birth rate minus death rate, so lowering the death rate raises it unless the floor leaves the death rate unchanged.",
        },
      ],
    },
    {
      id: "long-run",
      label: "Project to 50 years",
      hint: "Extend the horizon to its 50-year maximum",
      mod: (p) => ({ ...p, years: 50 }),
      predict: [
        {
          id: "lr-pop",
          q: "The projection is extended to 50 years. What happens to the projected population?",
          entity: "finalPop",
          opts: dirOpts(0.02, {
            up: "Rises — positive growth compounds for longer",
            down: "Falls — a shrinking population keeps shrinking",
            flat: "Stays about the same (zero growth, or already at 50 years)",
          }),
          why: () => "With more years, a positive rate compounds to a larger total and a negative rate shrinks to a smaller one; if births equal deaths the population is constant, and if the horizon is already 50 years nothing changes.",
        },
        {
          id: "lr-rate",
          q: "And the annual growth rate?",
          entity: "growthRatePct",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — only the horizon changed" }),
          why: () => "The growth rate depends only on the birth and death rates, not on how many years are projected.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "natural-increase",
      title: "Birth rate, death rate and natural increase",
      source: "Standard population-geography definition",
      gist: "Rates are quoted per 1,000 people per year; natural increase is births minus deaths, and dividing it by 1,000 gives the annual growth rate as a decimal.",
      detail:
        "The crude birth rate is the number of live births per 1,000 people in a year, and the crude death rate is deaths per 1,000. Their difference is the natural increase (or natural decrease) per 1,000. Dividing by 1,000 converts this to the rate at which the population grows each year: a natural increase of 26 per 1,000 is a 2.6% annual growth rate. Migration is excluded here. Because rates are per 1,000 of the whole population, they are crude measures that ignore age structure: two countries with the same rate can have very different futures when one has many more young people approaching childbearing age.",
      worked: (c) =>
        `Birth rate ${c.f("birthRate")} minus death rate ${c.f("deathRate")} gives a natural increase of ${c.f("naturalIncrease")}, an annual growth rate of ${c.f("growthRatePct")}. Starting from ${c.f("pop")} for ${c.f("years")} gives ${c.f("finalPop")}.`,
      liveIds: ["growthRatePct", "naturalIncrease", "finalPop"],
    }),
    noteImport({
      id: "doubling-time",
      title: "Doubling time and the power of compounding",
      source: "Standard population-geography method",
      gist: "When a population grows by the same proportion each year, the time to double is ln 2 ÷ ln(1 + r); a handy approximation for small rates is 70 ÷ (percentage growth rate).",
      detail:
        "If a population grows by a factor (1 + r) every year, after T years it has grown by (1 + r)^T. Doubling means that factor equals 2, so taking logarithms gives T = ln 2 / ln(1 + r). For small rates, ln(1 + r) is close to r, so T ≈ 69.3 / (100r) years, often rounded to the rule of 70. Doubling time makes the effect of small rate differences vivid: at 2% a year a population doubles in about 35 years, while at 3.5% it doubles in about 20. The model computes the exact value from the chosen rates and shows 'not doubling' when the growth rate is zero or negative.",
      worked: (c) =>
        `Growth rate ${c.f("growthRatePct")}: with starting population ${c.f("pop")} the projection after ${c.f("years")} is ${c.f("finalPop")} and the doubling time is ${c.f("doublingYears")}.`,
      liveIds: ["doublingYears", "growthRatePct", "finalPop"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "years",
      yEntity: "finalPop",
      title: "Projected population over time",
      xLabel: "years from now",
      yLabel: "population (millions)",
      xFmt: (v) => `${trimmed(v, 0)} yr`,
      yFmt: (v) => `${trimmed(v, 1)}m`,
      tableIds: ["finalPop", "added", "growthRatePct", "doublingYears"],
      markerLabel: `now ${trimmed(s.finalPop, 1)}m`,
      color: C.teal,
    }),
});

/* ------------------------------------------------------------------ */
/* 3. Temperature with height: the lapse rate (geo-climate)            */
/* ------------------------------------------------------------------ */
const lapseRate = defineDoc({
  slug: "lapse-rate",
  title: "How temperature falls with height",
  subject: "geography",
  topic: "geo-climate",
  subtitle: "Sea-level temperature, altitude and lapse rate combine to set the temperature on a mountain",
  blurb: "Climb a mountain, warm the coast or change the lapse rate and watch the temperature at altitude and the freezing level shift.",
  about:
    "A teaching model of the atmospheric lapse rate. Temperature falls with height at a chosen rate measured in degrees Celsius per 1,000 metres, so the temperature at altitude h is the sea-level temperature minus lapse × (h ÷ 1,000). The freezing level is the height at which the temperature reaches 0 °C, found by setting sea-level temperature equal to lapse × h ÷ 1,000. The standard environmental lapse rate often quoted is about 6.5 °C per km (average troposphere), while dry air rising and expanding cools near 9.8 °C per km (dry adiabatic). In reality the lapse rate varies with weather, humidity and time of day, and temperature can even rise with height in an inversion.",
  params: {
    seaTemp: P.num("Sea-level temperature", 27, 10, 35, 0.5, (v) => `${v.toFixed(1)} °C`),
    altitude: P.num("Altitude", 1200, 0, 4000, 100, (v) => `${commas(v)} m`),
    lapse: P.num("Lapse rate", 6.5, 4, 10, 0.1, (v) => `${v.toFixed(1)} °C/km`),
  },
  model: (p) => {
    const sea = p.seaTemp;
    const lapse = Math.max(0.1, p.lapse);
    const alt = Math.max(0, p.altitude);
    const drop = (lapse * alt) / 1000;
    const tempNow = sea - drop;
    return {
      tempNow,
      drop,
      freezingLevel: (sea / lapse) * 1000,
      tempF: (tempNow * 9) / 5 + 32,
      seaTemp: sea,
      altitude: alt,
      lapse,
    };
  },
  entities: {
    tempNow: { label: "the temperature at altitude", fmt: (v) => `${v.toFixed(1)} °C` },
    drop: { label: "the fall from sea level", fmt: (v) => `${v.toFixed(1)} °C` },
    freezingLevel: { label: "the freezing level", fmt: (v) => `${commas(v)} m` },
    tempF: { label: "the temperature in Fahrenheit", fmt: (v) => `${v.toFixed(1)} °F` },
    seaTemp: { label: "sea-level temperature", fmt: (v) => `${v.toFixed(1)} °C`, param: "seaTemp" },
    altitude: { label: "altitude", fmt: (v) => `${commas(v)} m`, param: "altitude" },
    lapse: { label: "lapse rate", fmt: (v) => `${v.toFixed(1)} °C/km`, param: "lapse" },
  },
  moves: [
    {
      id: "now.temp",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["tempNow", "drop"],
      entities: ["seaTemp", "altitude", "lapse", "tempNow"],
      say: (c) =>
        `At sea level the air is [[#seaTemp]]. Climbing to [[#altitude]] at a lapse rate of [[#lapse]] cools it by [[#drop]], leaving [[#tempNow]].`,
      unpack: () => [
        "Multiply the lapse rate by the altitude in kilometres to get the temperature drop, then subtract it from the sea-level temperature.",
      ],
    },
    {
      id: "now.freeze",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["freezingLevel", "tempF"],
      say: (c) =>
        `The air reaches freezing at about [[#freezingLevel]], which is [[#tempF]] at the mountain's altitude.`,
    },
    {
      id: "mech.height",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["lapse", "altitude", "drop", "tempNow"],
      say: (c) =>
        `Every kilometre climbed removes one lapse-rate step of heat: [[#lapse]] over [[#altitude]] gives a drop of [[#drop]]. The temperature at that height is therefore [[#tempNow]], and it keeps falling as you climb further unless the lapse rate is zero (it is never zero here).`,
    },
    {
      id: "mech.freeze",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["freezingLevel", "seaTemp", "lapse"],
      say: (c) =>
        `The freezing level is where the temperature line crosses 0 °C. Warming the coast lifts it, and a steeper lapse rate pulls it lower: at sea level [[#seaTemp]] and lapse [[#lapse]] it sits at [[#freezingLevel]].`,
    },
    shapMove("tempNow", (id) =>
      id === "seaTemp" ? "the sea-level temperature" : id === "altitude" ? "the altitude" : id === "lapse" ? "the lapse rate" : id
    ),
    {
      id: "claim.climb",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["tempNow"],
      say: (c) => `Climb another 500 m (up to 4,000 m) and the temperature at altitude would ${c.claim("climb-cool")}.`,
    },
    {
      id: "claim.sea",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["tempNow"],
      say: (c) => `Warm the coast by 3 °C (up to 35 °C) and the temperature at altitude would ${c.claim("warm-up")}.`,
    },
    {
      id: "claim.lapse",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["tempNow"],
      say: (c) => `Steepen the lapse rate by 1 °C/km (up to 10) and the temperature at altitude would ${c.claim("lapse-up")}.`,
    },
  ],
  claims: [
    {
      id: "climb-cool",
      label: "Temperature at altitude after climbing 500 m",
      mod: (p) => ({ ...p, altitude: clamp(p.altitude + 500, 0, 4000) }),
      measure: (_p, s) => s.tempNow,
      fmt: (v) => `${v.toFixed(1)} °C`,
      why: (c) =>
        c.p.altitude >= 3999.5
          ? "The mountain top is already at the model's 4,000 m limit, so there is no more height to climb."
          : "The lapse rate is positive, so every extra metre of height removes a little more heat: temperature at altitude falls with the climb.",
    },
    {
      id: "warm-up",
      label: "Temperature at altitude with a 3 °C warmer coast",
      mod: (p) => ({ ...p, seaTemp: clamp(p.seaTemp + 3, 10, 35) }),
      measure: (_p, s) => s.tempNow,
      fmt: (v) => `${v.toFixed(1)} °C`,
      why: (c) =>
        c.p.seaTemp >= 34.999
          ? "The sea-level temperature is already at its 35 °C ceiling, so it cannot rise further."
          : "The altitude cooling is unchanged, so a warmer start at sea level means a temperature at altitude that is warmer by the same amount — unless the ceiling trims the increase.",
    },
    {
      id: "lapse-up",
      label: "Temperature at altitude with a steeper lapse rate",
      mod: (p) => ({ ...p, lapse: clamp(p.lapse + 1, 4, 10) }),
      measure: (_p, s) => s.tempNow,
      fmt: (v) => `${v.toFixed(1)} °C`,
      why: (c, truth) => {
        if (c.p.lapse >= 9.999) return "The lapse rate is already at its 10 °C/km ceiling, so the air cannot cool faster per kilometre in this model.";
        if (c.p.altitude <= 0) return "At sea level there is no height for the lapse rate to act over, so the temperature stays the same.";
        if (truth === "flat") return "The change is too small to show at one decimal place.";
        return "Temperature drop equals lapse rate times height in kilometres. At a positive altitude a steeper lapse rate removes more heat on the way up, so the temperature at altitude falls.";
      },
    },
  ],
  scenarios: [
    {
      id: "climb-1000",
      label: "Climb another kilometre",
      hint: "Add 1,000 m, capped at 4,000 m",
      mod: (p) => ({ ...p, altitude: clamp(p.altitude + 1000, 0, 4000) }),
      predict: [
        {
          id: "c1-temp",
          q: "The altitude rises by 1,000 m (up to 4,000 m). What happens to the temperature at altitude?",
          entity: "tempNow",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — higher air is cooler", flat: "Stays about the same (already at 4,000 m)" }),
          why: () => "With a positive lapse rate, temperature falls as altitude increases, so the drop is steeper at higher elevation. If the mountain is already at the 4,000 m ceiling nothing changes.",
        },
        {
          id: "c1-freeze",
          q: "And the freezing level?",
          entity: "freezingLevel",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — it depends on sea-level temperature and lapse rate, not on where the mountain stands" }),
          why: () => "The freezing level is calculated from sea-level temperature and lapse rate alone; the altitude of the mountain you happen to be on does not enter the formula.",
        },
      ],
    },
    {
      id: "warmer-coast",
      label: "A warmer coast",
      hint: "Add 4 °C at sea level, capped at 35 °C",
      mod: (p) => ({ ...p, seaTemp: clamp(p.seaTemp + 4, 10, 35) }),
      predict: [
        {
          id: "wc-temp",
          q: "Sea-level temperature rises by 4 °C (up to 35 °C). What happens to the temperature at altitude?",
          entity: "tempNow",
          opts: dirOpts(0.01, { up: "Rises — the whole temperature profile shifts up", down: "Falls", flat: "Stays about the same (already at 35 °C)" }),
          why: () => "The lapse-rate cooling is fixed by altitude, so the mountain temperature rises by about the same amount as the coast unless the ceiling stops the sea-level rise.",
        },
        {
          id: "wc-freeze",
          q: "And the freezing level?",
          entity: "freezingLevel",
          opts: dirOpts(0.01, { up: "Rises — freezing moves higher up the mountain", down: "Falls", flat: "Stays about the same (already at 35 °C)" }),
          why: () => "A warmer start means it takes more climbing at the same lapse rate to reach 0 °C, so the freezing level rises unless the sea-level temperature is already at its ceiling.",
        },
      ],
    },
    {
      id: "dry-air",
      label: "Dry adiabatic air",
      hint: "Set the lapse rate to 9.8 °C/km, the dry adiabatic rate",
      mod: (p) => ({ ...p, lapse: 9.8 }),
      predict: [
        {
          id: "da-temp",
          q: "The lapse rate is set to 9.8 °C/km. What happens to the temperature at altitude?",
          entity: "tempNow",
          opts: dirOpts(0.01, {
            up: "Rises — the old lapse rate was already steeper",
            down: "Falls — the air now cools faster with height",
            flat: "Stays about the same (sea level, or already 9.8 °C/km)",
          }),
          why: () => "At a positive altitude, a larger lapse rate subtracts more degrees per kilometre, so the mountain gets colder if the old rate was below 9.8 and warmer if it was above. At sea level altitude is zero and nothing changes; if the rate is already 9.8 it also stays put.",
        },
        {
          id: "da-freeze",
          q: "And the freezing level?",
          entity: "freezingLevel",
          opts: dirOpts(0.01, {
            up: "Rises — the old lapse rate was steeper than 9.8",
            down: "Falls — faster cooling brings freezing lower",
            flat: "Stays about the same (already 9.8 °C/km)",
          }),
          why: () => "The freezing level is sea-level temperature divided by the lapse rate (times 1,000). Moving the rate to 9.8 lowers the freezing level if the old rate was smaller and raises it if the old rate was larger.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "lapse-def",
      title: "The environmental and dry adiabatic lapse rates",
      source: "Standard physical-geography concept",
      gist: "In the troposphere air generally cools with height. A commonly quoted average environmental lapse rate is about 6.5 °C per km; dry air rising and expanding cools near 9.8 °C per km.",
      detail:
        "The lapse rate is the rate at which temperature falls with altitude, usually quoted in °C per 1,000 m. The environmental lapse rate is what a thermometer on a rising balloon would measure; it averages roughly 6.5 °C/km in the lower atmosphere but varies widely with latitude, season and weather. The dry adiabatic lapse rate (about 9.8 °C/km) describes a parcel of unsaturated air lifted and allowed to expand without exchanging heat; once water vapour condenses, latent heat is released and the saturated adiabatic rate is smaller (around 4–7 °C/km depending on temperature). This model lets you pick any rate between 4 and 10 °C/km and applies it uniformly from sea level to the chosen altitude.",
      worked: (c) =>
        `Sea-level temperature ${c.f("seaTemp")} with lapse rate ${c.f("lapse")}: at ${c.f("altitude")} the air has cooled by ${c.f("drop")} to ${c.f("tempNow")} (${c.f("tempF")}). It would reach 0 °C at about ${c.f("freezingLevel")}.`,
      liveIds: ["tempNow", "drop", "freezingLevel"],
    }),
    noteImport({
      id: "snowline-note",
      title: "Snow lines, freezing level and why mountains have ice",
      source: "Past Graph model note",
      gist: "The height at which the air reaches 0 °C is the freezing level; above it, precipitation can fall as snow and survive if it does not melt in summer.",
      detail:
        "If temperature falls steadily with height, the altitude where it hits 0 °C is simply the sea-level temperature divided by the lapse rate per metre. On a warm coast (say 27 °C) at 6.5 °C/km, freezing comes at roughly 4,150 m, which is why tropical mountains such as Kilimanjaro can carry ice near their summits even at the equator. Raising the sea-level temperature lifts the freezing level; a steeper lapse rate pulls it down. Real snow lines also depend on precipitation, sunshine, slope aspect and season, and the freezing level can sit above or below the snow line; this model shows only the temperature calculation.",
      worked: (c) =>
        `With sea level at ${c.f("seaTemp")} and a lapse rate of ${c.f("lapse")}, the 0 °C level is ${c.f("freezingLevel")}. The current altitude of ${c.f("altitude")} is ${c.v("tempNow") >= 0 ? "below" : "above"} that level, at ${c.f("tempNow")}.`,
      liveIds: ["freezingLevel", "tempNow"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "altitude",
      yEntity: "tempNow",
      title: "Temperature against altitude",
      xLabel: "altitude (m)",
      yLabel: "temperature (°C)",
      xFmt: (v) => `${commas(v)} m`,
      yFmt: (v) => `${trimmed(v, 1)}°C`,
      tableIds: ["tempNow", "tempF", "drop", "freezingLevel"],
      markerLabel: `now ${trimmed(s.tempNow, 1)} °C`,
      guides: [{ axis: "y", at: 0, label: "freezing", color: C.teal }],
      color: C.sky,
    }),
});

/* ------------------------------------------------------------------ */
/* 4. Von Thünen-style rent and distance (geo-economic)                */
/* ------------------------------------------------------------------ */
const vonThunenRings = defineDoc({
  slug: "von-thunen-rings",
  title: "Rent, distance and the market",
  subject: "geography",
  topic: "geo-economic",
  subtitle: "A one-market farm model of land rent, transport cost and the outer edge of farming",
  blurb: "Set price, yield, haulage cost and distance from market to see rent per hectare and where farming stops paying.",
  about:
    "A teaching model in the spirit of Johann Heinrich von Thünen's isolated-state analysis. A farm at distance d kilometres from a single market sells its output at the market price per tonne, pays a fixed cost per hectare, and pays to haul every tonne the whole way. Rent per hectare is therefore yield × (price − haulage cost per tonne-km × d) − fixed cost. The break-even distance is where that rent hits zero: beyond it, farming at the market price loses money. The model treats output as one undifferentiated crop and assumes constant yields and linear haulage costs, so it shows the distance mechanism behind land-use rings rather than any real region's crop pattern.",
  params: {
    marketPrice: P.num("Market price", 40000, 20000, 80000, 2000, (v) => `₦${commas(v)}/t`),
    yieldPerHa: P.num("Yield", 4, 1, 10, 0.5, (v) => `${v.toFixed(1)} t/ha`),
    transportCost: P.num("Haulage cost", 500, 100, 2000, 50, (v) => `₦${commas(v)}/t·km`),
    fixedCost: P.num("Fixed cost", 30000, 5000, 80000, 2500, (v) => `₦${commas(v)}/ha`),
    distance: P.num("Distance from market", 20, 0, 100, 2, (v) => `${v.toFixed(0)} km`),
  },
  model: (p) => {
    const price = p.marketPrice;
    const yieldHa = Math.max(0.1, p.yieldPerHa);
    const haulRate = Math.max(1, p.transportCost);
    const fixed = Math.max(0, p.fixedCost);
    const d = Math.max(0, p.distance);
    const gross = price * yieldHa;
    const haul = haulRate * yieldHa * d;
    const rentNow = gross - fixed - haul;
    const rent0 = gross - fixed;
    const maxDist = Math.max(0, (gross - fixed) / (haulRate * yieldHa));
    return {
      rentNow,
      rent0,
      maxDist,
      haul,
      netMarginPct: gross > 0 ? (rentNow / gross) * 100 : 0,
      gross,
      distance: d,
      marketPrice: price,
      transportCost: haulRate,
      yieldPerHa: yieldHa,
    };
  },
  entities: {
    rentNow: { label: "the rent per hectare", fmt: naira(0) },
    rent0: { label: "the rent at the market gate", fmt: naira(0) },
    maxDist: { label: "the break-even distance", fmt: (v) => `${trimmed(v, 1)} km` },
    haul: { label: "the haulage bill per hectare", fmt: naira(0) },
    netMarginPct: { label: "rent as a share of revenue", fmt: (v) => `${v.toFixed(1)}%` },
    gross: { label: "gross revenue per hectare", fmt: naira(0) },
    distance: { label: "distance from market", fmt: (v) => `${v.toFixed(0)} km`, param: "distance" },
    marketPrice: { label: "market price", fmt: (v) => `₦${commas(v)}/t`, param: "marketPrice" },
    transportCost: { label: "haulage cost", fmt: (v) => `₦${commas(v)}/t·km`, param: "transportCost" },
  },
  moves: [
    {
      id: "now.rent",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["rentNow", "haul"],
      entities: ["distance", "gross", "haul", "rentNow"],
      say: (c) =>
        `At [[#distance]] from the market, each hectare earns [[#gross]] in gross revenue and pays [[#haul]] in haulage. After the fixed cost, the rent left per hectare is [[#rentNow]].`,
      unpack: () => [
        "Revenue per hectare is yield times market price. Haulage is yield times distance times the rate per tonne-kilometre, and rent is what remains after fixed costs and haulage.",
      ],
    },
    {
      id: "now.edge",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["rent0", "maxDist", "netMarginPct"],
      say: (c) =>
        `Right beside the market the same land would earn [[#rent0]]. As distance rises, rent shrinks until it reaches zero at the break-even distance of [[#maxDist]]; the current rent is [[#netMarginPct]] of gross revenue.`,
    },
    {
      id: "mech.distance",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["transportCost", "distance", "haul", "rentNow"],
      say: (c) =>
        `Distance does its damage through weight: every tonne harvested must be moved the whole way to market. At [[#transportCost]] per tonne-kilometre over [[#distance]], the haulage bill reaches [[#haul]] per hectare, and each extra kilometre carves a fixed slice out of rent.`,
    },
    {
      id: "mech.rings",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["maxDist", "rent0"],
      say: (c) =>
        `Plot rent against distance and it is a straight downward slope crossing zero at [[#maxDist]]. Land closer than that covers its fixed cost and haulage; land beyond it does not. In a von Thünen landscape, crops with higher rent at each distance outbid lower-value uses and arrange themselves in rings — here there is only one crop, so the model shows the edge of cultivation rather than a full set of rings.`,
    },
    shapMove("rentNow", (id) =>
      id === "marketPrice"
        ? "the market price"
        : id === "yieldPerHa"
          ? "the yield"
          : id === "transportCost"
            ? "the haulage cost"
            : id === "fixedCost"
              ? "the fixed cost"
              : id === "distance"
                ? "the distance to market"
                : id
    ),
    {
      id: "claim.price",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["rentNow"],
      say: (c) => `Raise the market price by ₦10,000/t (up to ₦80,000) and rent per hectare would ${c.claim("price-up")}.`,
    },
    {
      id: "claim.farther",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["rentNow"],
      say: (c) => `Move 10 km farther from market (up to 100 km) and rent per hectare would ${c.claim("distance-up")}.`,
    },
    {
      id: "claim.yield",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["rentNow"],
      say: (c) => `Raise the yield by 1 t/ha (up to 10 t/ha) and rent per hectare would ${c.claim("yield-up")}.`,
    },
  ],
  claims: [
    {
      id: "price-up",
      label: "Rent with the market price ₦10,000 higher",
      mod: (p) => ({ ...p, marketPrice: clamp(p.marketPrice + 10000, 20000, 80000) }),
      measure: (_p, s) => s.rentNow,
      fmt: naira(0),
      why: (c) =>
        c.p.marketPrice >= 79999
          ? "The market price is already at its ceiling, so the rent cannot benefit from a further rise."
          : "Revenue per hectare is yield times price; a higher price raises gross revenue while fixed and haulage costs stay the same, so rent rises.",
    },
    {
      id: "distance-up",
      label: "Rent 10 km farther from market",
      mod: (p) => ({ ...p, distance: clamp(p.distance + 10, 0, 100) }),
      measure: (_p, s) => s.rentNow,
      fmt: naira(0),
      why: (c) =>
        c.p.distance >= 99.999
          ? "The farm is already at the 100 km edge of the model's map, so it cannot move farther."
          : "Every extra kilometre adds haulage cost for every tonne harvested, so rent falls as distance increases (it can go below zero beyond the break-even distance).",
    },
    {
      id: "yield-up",
      label: "Rent with 1 t/ha more yield",
      mod: (p) => ({ ...p, yieldPerHa: clamp(p.yieldPerHa + 1, 1, 10) }),
      measure: (_p, s) => s.rentNow,
      fmt: naira(0),
      why: (c, truth) => {
        if (c.p.yieldPerHa >= 9.999) return "The yield is already at its 10 t/ha ceiling, so nothing changes.";
        const netPerTonne = c.p.marketPrice - c.p.transportCost * c.p.distance;
        if (netPerTonne > 0) return "Each extra tonne earns more at market than it costs to haul there (market price exceeds haulage per tonne), so a higher yield adds to rent even though haulage grows with output.";
        if (netPerTonne < 0) return "At this distance haulage per tonne exceeds the market price, so each extra tonne loses money: raising yield lowers rent, which is why land beyond the break-even distance is not farmed.";
        return "The market price exactly equals haulage per tonne here, so extra output neither adds to nor subtracts from rent; the flat truth reflects that knife-edge case.";
      },
    },
  ],
  scenarios: [
    {
      id: "move-closer",
      label: "Move 10 km closer to market",
      hint: "distance − 10, not below 0 km",
      mod: (p) => ({ ...p, distance: clamp(p.distance - 10, 0, 100) }),
      predict: [
        {
          id: "mc-rent",
          q: "The farm moves 10 km closer to the market (not below 0 km). What happens to its rent per hectare?",
          entity: "rentNow",
          opts: dirOpts(0.01, { up: "Rises — lower haulage bill", down: "Falls", flat: "Stays about the same (already at the market gate)" }),
          why: () => "Shorter distance means less haulage per hectare, so rent rises unless the farm is already at distance zero.",
        },
        {
          id: "mc-haul",
          q: "And the haulage bill per hectare?",
          entity: "haul",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — fewer tonne-kilometres", flat: "Stays about the same (already at 0 km)" }),
          why: () => "Haulage is proportional to distance, so moving closer cuts the bill unless distance is already zero.",
        },
      ],
    },
    {
      id: "double-haul",
      label: "Haulage costs double",
      hint: "transportCost × 2, capped at ₦2,000/t·km",
      mod: (p) => ({ ...p, transportCost: clamp(p.transportCost * 2, 100, 2000) }),
      predict: [
        {
          id: "dh-rent",
          q: "The haulage rate doubles (up to ₦2,000/t·km). What happens to rent per hectare?",
          entity: "rentNow",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — haulage takes a bigger bite", flat: "Stays about the same (already at the market or already at the cap)" }),
          why: () => "Higher haulage raises the cost of every tonne moved. With a positive distance the rent falls; right at the market gate no haulage is paid, and if the rate is already capped nothing changes.",
        },
        {
          id: "dh-edge",
          q: "And the break-even distance?",
          entity: "maxDist",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — farming pays out over a shorter belt", flat: "Stays about the same (already unprofitable everywhere, or already at the cap)" }),
          why: () => "A higher haulage rate makes distance more costly, so rent runs out closer to market and the break-even distance shrinks — unless it is already zero (even the market gate cannot cover fixed costs) or the rate is already capped.",
        },
      ],
    },
    {
      id: "price-boom",
      label: "A market price boom",
      hint: "Add ₦20,000/t, capped at ₦80,000/t",
      mod: (p) => ({ ...p, marketPrice: clamp(p.marketPrice + 20000, 20000, 80000) }),
      predict: [
        {
          id: "pb-rent",
          q: "The market price rises by ₦20,000/t (up to ₦80,000/t). What happens to rent per hectare?",
          entity: "rentNow",
          opts: dirOpts(0.01, { up: "Rises — every tonne is worth more", down: "Falls", flat: "Stays about the same (already at the price ceiling)" }),
          why: () => "Gross revenue is price times yield, so a higher price lifts rent by the same amount per hectare, unless the price is already at its ceiling.",
        },
        {
          id: "pb-edge",
          q: "And the break-even distance?",
          entity: "maxDist",
          opts: dirOpts(0.01, { up: "Rises — land farther out becomes worth farming", down: "Falls", flat: "Stays about the same (already at the price ceiling)" }),
          why: () => "A higher price means each kilometre of haulage consumes a smaller share of revenue, so the zero-rent distance moves outward unless the price is already capped.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "von-thunen-note",
      title: "Von Thünen's isolated state",
      source: "Standard economic-geography model",
      gist: "With one market, uniform land and transport costs rising with distance, rent falls with distance from market; crops that pay more rent per hectare outbid others near the city, producing rings of land use.",
      detail:
        "Johann Heinrich von Thünen (early 19th century) modelled an isolated state with a single central market, uniform plain and no other towns. Farmers pay transport costs proportional to weight and distance, so location rent (the surplus after costs) declines with distance. Different crops and uses have different yields, prices and transport costs per hectare, giving each a different rent gradient; the use willing to pay the most at each distance wins the land, arranging activities in concentric zones — typically market gardening and dairying near the city, then forestry, then field crops, then grazing, with wilderness at the edge. Modern versions add multiple markets, varied terrain, refrigeration and road networks, but the distance-from-market trade-off remains a core idea in economic geography.",
      worked: (c) =>
        `Gross revenue is ${c.f("gross")} per hectare, haulage at ${c.f("distance")} is ${c.f("haul")}, and rent is ${c.f("rentNow")}. Rent would be ${c.f("rent0")} at the market gate and falls to zero at about ${c.f("maxDist")}.`,
      liveIds: ["rentNow", "maxDist", "haul"],
    }),
    noteImport({
      id: "bid-rent-note",
      title: "Bid rent, transport cost and land use",
      source: "Past Graph model note",
      gist: "Land goes to the use that can pay the highest rent at a given location; a rise in transport cost or a fall in price shrinks the belt in which a crop is profitable.",
      detail:
        "Think of each use having a rent the farmer can afford to pay at every distance: high near market and sloping down as haulage accumulates. Where two uses' lines cross, the one with the higher rent takes the land. In this single-crop model there is only one bid-rent line, so the visible result is the break-even distance where rent reaches zero. Fixed costs shift the whole line down, so a crop with high fixed costs needs fertile land or high prices to stay in cultivation at all. Real farmers also face variable yields, labour costs, storage and multiple markets — the model isolates the distance mechanism.",
      worked: (c) =>
        `At ${c.f("distance")} rent is ${c.f("rentNow")}, ${c.f("netMarginPct")} of gross revenue. The crop stays profitable up to ${c.f("maxDist")} from market at the current price and haulage rate.`,
      liveIds: ["rentNow", "maxDist", "netMarginPct"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "distance",
      yEntity: "rentNow",
      title: "Rent per hectare against distance from market",
      xLabel: "distance from market (km)",
      yLabel: "rent per hectare",
      xFmt: (v) => `${v.toFixed(0)} km`,
      yFmt: (v) => naira(0)(v),
      tableIds: ["rentNow", "rent0", "maxDist", "haul", "netMarginPct"],
      markerLabel: `now ${naira(0)(s.rentNow)}/ha`,
      guides: [{ axis: "y", at: 0, label: "zero rent", color: C.teal }],
    }),
});

export const geographyDocs = [mapScale, populationGrowthGeo, lapseRate, vonThunenRings];
