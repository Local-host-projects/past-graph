import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, trimmed } from "../fmt";

const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
const millions = (v: number) => `${trimmed(v, 1)}m`;

/* ------------------------------------------------------------------ */
/* 1. The voter funnel: population to valid votes (civ-citizenship)    */
/* ------------------------------------------------------------------ */
const voterFunnel = defineDoc({
  slug: "voter-funnel",
  title: "From population to valid votes",
  subject: "civic",
  topic: "civ-citizenship",
  subtitle: "How eligibility, registration, turnout and valid ballots filter a population down to votes that count",
  blurb: "Move the population and each stage's percentage to see how many people end up casting a valid vote — and where the drop-offs are.",
  about:
    "A teaching model of the electoral funnel. A population is filtered through four stages: the share who are eligible (for example citizens of voting age), the share of eligible people who register, the share of registered voters who turn out, and the share of votes cast that are valid (not spoiled or rejected). Each stage multiplies the one before, so valid votes = population × all four percentages. The gaps show where people drop out: eligible but unregistered, registered but not voting, and votes cast but invalid. The model uses round percentages for illustration and does not represent any particular country's rules, turnout or population, and it ignores voter suppression, registration errors and demographic change between elections.",
  params: {
    population: P.num("Population", 100, 10, 200, 5, millions),
    eligiblePct: P.num("Eligible share of population", 55, 40, 80, 1, (v) => `${v.toFixed(0)}%`),
    registeredPct: P.num("Registered share of eligible", 70, 30, 99, 1, (v) => `${v.toFixed(0)}%`),
    turnoutPct: P.num("Turnout of registered", 55, 20, 95, 1, (v) => `${v.toFixed(0)}%`),
    validPct: P.num("Valid share of votes cast", 96, 85, 100, 1, (v) => `${v.toFixed(0)}%`),
  },
  model: (p) => {
    const population = Math.max(0.1, p.population);
    const elig = clamp(p.eligiblePct, 40, 80);
    const reg = clamp(p.registeredPct, 30, 99);
    const turn = clamp(p.turnoutPct, 20, 95);
    const val = clamp(p.validPct, 85, 100);
    const eligible = (population * elig) / 100;
    const registered = (eligible * reg) / 100;
    const votesCast = (registered * turn) / 100;
    const validVotes = (votesCast * val) / 100;
    return {
      validVotes,
      votesCast,
      registered,
      eligible,
      registrationGap: eligible - registered,
      nonVoters: registered - votesCast,
      wastedVotes: votesCast - validVotes,
      validShareOfPop: (validVotes / population) * 100,
      population,
      eligiblePct: elig,
      registeredPct: reg,
      turnoutPct: turn,
      validPct: val,
    };
  },
  entities: {
    validVotes: { label: "valid votes cast", fmt: millions },
    votesCast: { label: "all votes cast", fmt: millions },
    registered: { label: "registered voters", fmt: millions },
    eligible: { label: "eligible population", fmt: millions },
    registrationGap: { label: "eligible but unregistered", fmt: millions },
    nonVoters: { label: "registered non-voters", fmt: millions },
    wastedVotes: { label: "invalid or spoiled votes", fmt: millions },
    validShareOfPop: { label: "valid votes as a share of population", fmt: (v) => `${v.toFixed(1)}%` },
    population: { label: "population", fmt: millions, param: "population" },
    eligiblePct: { label: "eligible share", fmt: (v) => `${v.toFixed(0)}%`, param: "eligiblePct" },
    registeredPct: { label: "registration rate of eligible", fmt: (v) => `${v.toFixed(0)}%`, param: "registeredPct" },
    turnoutPct: { label: "turnout of registered", fmt: (v) => `${v.toFixed(0)}%`, param: "turnoutPct" },
    validPct: { label: "valid share of votes cast", fmt: (v) => `${v.toFixed(0)}%`, param: "validPct" },
  },
  moves: [
    {
      id: "now.valid",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["validVotes", "votesCast"],
      entities: ["population", "eligible", "registered", "votesCast", "validVotes"],
      say: (c) =>
        `From a population of [[#population]], [[#eligible]] are eligible to vote and [[#registered]] are registered. Of those, [[#votesCast]] cast a vote and [[#validVotes]] are valid — only [[#validShareOfPop]] of the whole population.`,
      unpack: () => [
        "Each stage filters the number from the stage before: eligibility limits who can register, registration limits who can turn out, and valid ballots decide which cast votes count.",
      ],
    },
    {
      id: "now.gaps",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["registrationGap", "nonVoters", "wastedVotes"],
      say: (c) =>
        `The drop-offs are visible: [[#registrationGap]] eligible people are not registered, [[#nonVoters]] registered voters do not turn out, and [[#wastedVotes]] of the votes cast are invalid or spoiled.`,
    },
    {
      id: "mech.multiply",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["eligiblePct", "registeredPct", "turnoutPct", "validPct", "validVotes"],
      say: (c) =>
        `The stages multiply: [[#eligiblePct]] × [[#registeredPct]] × [[#turnoutPct]] × [[#validPct]] of the population ends up as valid votes. Because no single stage is 100%, the final total is far below the population — so a change at any stage has a knock-on effect on every later stage.`,
    },
    {
      id: "mech.leverage",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["registeredPct", "turnoutPct", "registrationGap", "nonVoters"],
      say: (c) =>
        `Reforms differ in where they act: raising registration from [[#registeredPct]] shrinks the [[#registrationGap]] eligible-but-unregistered group, while raising turnout lifts [[#nonVoters]] into the polling booth. Registration gains multiply through every later stage, whereas turnout only affects the last two.`,
    },
    shapMove("validVotes", (id) =>
      id === "population"
        ? "the population"
        : id === "eligiblePct"
          ? "the eligible share"
          : id === "registeredPct"
            ? "the registration rate"
            : id === "turnoutPct"
              ? "turnout"
              : id === "validPct"
                ? "the valid-ballot share"
                : id
    ),
    {
      id: "claim.reg",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["validVotes"],
      say: (c) => `Raise registration by 10 points (up to 99%) and valid votes would ${c.claim("reg-up")}.`,
    },
    {
      id: "claim.turnout",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["validVotes"],
      say: (c) => `Raise turnout by 10 points (up to 95%) and valid votes would ${c.claim("turnout-up")}.`,
    },
    {
      id: "claim.eligible",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["validVotes"],
      say: (c) => `Widen eligibility by 5 points (up to 80%) and valid votes would ${c.claim("eligible-up")}.`,
    },
  ],
  claims: [
    {
      id: "reg-up",
      label: "Valid votes with registration 10 points higher",
      mod: (p) => ({ ...p, registeredPct: clamp(p.registeredPct + 10, 30, 99) }),
      measure: (_p, s) => s.validVotes,
      fmt: millions,
      why: (c) =>
        c.p.registeredPct >= 98.999
          ? "Registration is already at the model's 99% ceiling, so valid votes cannot rise this way."
          : "Valid votes are population × eligibility × registration × turnout × validity. Raising registration raises every later stage in proportion, so valid votes rise unless the ceiling trims the increase.",
    },
    {
      id: "turnout-up",
      label: "Valid votes with turnout 10 points higher",
      mod: (p) => ({ ...p, turnoutPct: clamp(p.turnoutPct + 10, 20, 95) }),
      measure: (_p, s) => s.validVotes,
      fmt: millions,
      why: (c) =>
        c.p.turnoutPct >= 94.999
          ? "Turnout is already at the model's 95% ceiling, so valid votes cannot rise further."
          : "More registered voters casting ballots multiplies the votes cast and therefore the valid votes, unless the ceiling limits the increase.",
    },
    {
      id: "eligible-up",
      label: "Valid votes with the eligible share 5 points higher",
      mod: (p) => ({ ...p, eligiblePct: clamp(p.eligiblePct + 5, 40, 80) }),
      measure: (_p, s) => s.validVotes,
      fmt: millions,
      why: (c) =>
        c.p.eligiblePct >= 79.999
          ? "The eligible share is already at the model's 80% ceiling, so the funnel cannot widen this way."
          : "A larger eligible share raises the pool entering the funnel, so registered voters, votes cast and valid votes all rise in proportion unless the ceiling blocks it.",
    },
  ],
  scenarios: [
    {
      id: "auto-registration",
      label: "Automatic registration reaches 95%",
      hint: "Set the registered share of eligible to 95%",
      mod: (p) => ({ ...p, registeredPct: 95 }),
      predict: [
        {
          id: "ar-valid",
          q: "The share of eligible people who are registered is set to 95%. What happens to valid votes?",
          entity: "validVotes",
          opts: dirOpts(0.01, {
            up: "Rises — more eligible people are on the roll",
            down: "Falls — the old registration rate was above 95%",
            flat: "Stays about the same (already 95%)",
          }),
          why: () => "Valid votes scale with the registration rate: moving it up to 95% raises the final total if it was lower and lowers it if it was already higher; at exactly 95% nothing changes.",
        },
        {
          id: "ar-gap",
          q: "And the eligible-but-unregistered gap?",
          entity: "registrationGap",
          opts: dirOpts(0.01, {
            up: "Rises — the old registration rate was above 95%",
            down: "Falls — more eligible people are registered",
            flat: "Stays about the same (already 95%)",
          }),
          why: () => "The gap is eligible population minus registered voters, so it moves opposite to the registration rate.",
        },
      ],
    },
    {
      id: "compulsory-voting",
      label: "Turnout climbs to 90%",
      hint: "Set turnout of registered voters to 90%",
      mod: (p) => ({ ...p, turnoutPct: 90 }),
      predict: [
        {
          id: "cv-valid",
          q: "Turnout of registered voters is set to 90%. What happens to valid votes?",
          entity: "validVotes",
          opts: dirOpts(0.01, {
            up: "Rises — more registered voters cast valid ballots",
            down: "Falls — the old turnout was above 90%",
            flat: "Stays about the same (already 90%)",
          }),
          why: () => "Valid votes are proportional to turnout, so moving turnout up to 90% raises valid votes if turnout was lower and lowers them if it was higher; no change at 90%.",
        },
        {
          id: "cv-reg",
          q: "And the number of registered voters?",
          entity: "registered",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — registration is upstream of turnout" }),
          why: () => "Registration happens before voting day and does not depend on turnout, so it is unchanged.",
        },
      ],
    },
    {
      id: "cleaner-ballots",
      label: "Every cast vote is valid",
      hint: "Set the valid share of votes cast to 100%",
      mod: (p) => ({ ...p, validPct: 100 }),
      predict: [
        {
          id: "cb-valid",
          q: "The valid share of votes cast rises to 100%. What happens to valid votes?",
          entity: "validVotes",
          opts: dirOpts(0.005, { up: "Rises — fewer ballots are rejected", down: "Falls", flat: "Stays about the same (already 100%)" }),
          why: () => "Valid votes are votes cast times the valid share, so removing invalid ballots raises valid votes unless the share is already 100%.",
        },
        {
          id: "cb-wasted",
          q: "And the invalid or spoiled votes?",
          entity: "wastedVotes",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls to zero", flat: "Stays at zero (already 100% valid)" }),
          why: () => "Wasted votes are votes cast minus valid votes; with a 100% valid share they fall to zero unless they were already zero.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "funnel-note",
      title: "The electoral participation funnel",
      source: "Standard civic-education concept",
      gist: "The number of valid votes is the population filtered by eligibility, registration, turnout and ballot validity; each stage is a percentage of the one before.",
      detail:
        "Analysts often describe participation as a funnel. The whole population is not eligible: children and non-citizens are excluded, which is why the eligible share is well below 100%. Not everyone eligible registers, not everyone registered votes, and not every ballot cast is valid. Each stage multiplies the previous one, so the final number of valid votes is population × eligibility × registration × turnout × validity. A useful check is to compare valid votes with the total population: even with high turnout, the share of residents who cast a valid vote is usually well below half. Each drop-off points to a different policy lever — automatic registration, easier voting hours or transport, and clearer ballot design — and the arithmetic shows how gains at an early stage carry through every later stage.",
      worked: (c) =>
        `Population ${c.f("population")}: eligible ${c.f("eligible")}, registered ${c.f("registered")}, votes cast ${c.f("votesCast")}, valid votes ${c.f("validVotes")} (${c.f("validShareOfPop")} of the population).`,
      liveIds: ["eligible", "registered", "votesCast", "validVotes", "validShareOfPop"],
    }),
    noteImport({
      id: "turnout-note",
      title: "Turnout, registration and validity are not the same thing",
      source: "Past Graph model note",
      gist: "A high turnout figure is a share of registered voters, not of the population; if registration is low, even a big turnout can produce few votes relative to the population.",
      detail:
        "Turnout is usually reported as votes cast divided by registered voters, so it can look impressive while many eligible people are missing from the roll. The registered non-voter gap and the eligible-but-unregistered gap are separate: registration reforms target the latter and affect every stage after it, while turnout reforms target the former and act only on the final two stages. Invalid or spoiled ballots further reduce the votes that count, though in this model that share is small. Comparing the final valid vote total with the total population avoids being misled by percentages of different bases. The model's percentages are adjustable teaching values, not figures for any real election.",
      worked: (c) =>
        `Registered ${c.f("registered")} from an eligible ${c.f("eligible")} (gap ${c.f("registrationGap")}). Votes cast ${c.f("votesCast")}, leaving ${c.f("nonVoters")} registered non-voters; invalid ballots ${c.f("wastedVotes")}; valid votes ${c.f("validVotes")}.`,
      liveIds: ["registrationGap", "nonVoters", "wastedVotes", "validVotes"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Eligible", value: s.eligible, display: millions(s.eligible), color: C.sand },
      { label: "Registered", value: s.registered, display: millions(s.registered), color: C.teal },
      { label: "Votes cast", value: s.votesCast, display: millions(s.votesCast), color: C.sky },
      { label: "Valid votes", value: s.validVotes, display: millions(s.validVotes), color: C.zest },
    ];
    return barScene({
      title: "How many people make it through each stage",
      items,
      fmt: millions,
      table: tableOf(c, ["eligible", "registered", "votesCast", "validVotes", "registrationGap", "validShareOfPop"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Herd immunity and effective R (civ-health)                       */
/* ------------------------------------------------------------------ */
const outbreakImmunity = defineDoc({
  slug: "outbreak-immunity",
  title: "Herd immunity and the effective reproduction number",
  subject: "civic",
  topic: "civ-health",
  subtitle: "How R₀, the immune share and contact reduction combine to set how fast an outbreak grows or fades",
  blurb: "Change the basic reproduction number, the share immune and the reduction in contacts, then watch effective R and the herd-immunity threshold.",
  about:
    "A teaching model of the effective reproduction number in a simple, evenly mixed population. R₀ is the average number of people one infectious case would infect if nobody were immune and contacts were normal. With a fraction immune (through vaccination or prior infection) and a fraction reduction in contacts, the effective reproduction number is Rₑ = R₀ × (1 − immune share) × (1 − contact reduction). The outbreak grows when Rₑ is above 1 and shrinks when it is below 1. The herd-immunity threshold is the immune share that would bring Rₑ to 1 with normal contacts: 1 − 1/R₀ (about 50% for R₀ = 2 and 83% for R₀ = 6). The model assumes immunity is perfect and uniform, mixing is random, and one value of R₀ applies to everyone; real outbreaks involve waning immunity, variants, age structure and superspreading.",
  params: {
    r0: P.num("Basic reproduction number R₀", 2.5, 1.2, 6, 0.1, (v) => v.toFixed(1)),
    immunePct: P.num("Immune share of population", 40, 0, 95, 1, (v) => `${v.toFixed(0)}%`),
    distancingPct: P.num("Reduction in contacts", 0, 0, 70, 1, (v) => `${v.toFixed(0)}%`),
  },
  model: (p) => {
    const r0 = Math.max(1.01, p.r0);
    const immune = clamp(p.immunePct, 0, 95) / 100;
    const distancing = clamp(p.distancingPct, 0, 70) / 100;
    const rEff = r0 * (1 - immune) * (1 - distancing);
    const thresholdPct = (1 - 1 / r0) * 100;
    const immunePct = immune * 100;
    return {
      rEff,
      thresholdPct,
      herdGap: thresholdPct - immunePct,
      immunePct,
      distancingPct: distancing * 100,
      r0,
    };
  },
  entities: {
    rEff: { label: "the effective reproduction number Rₑ", fmt: (v) => v.toFixed(2) },
    thresholdPct: { label: "the herd-immunity threshold", fmt: (v) => `${v.toFixed(1)}%` },
    herdGap: { label: "immune share still needed to reach the threshold", fmt: (v) => `${signed1(v)} pp` },
    r0: { label: "basic reproduction number R₀", fmt: (v) => v.toFixed(1), param: "r0" },
    immunePct: { label: "immune share", fmt: (v) => `${v.toFixed(0)}%`, param: "immunePct" },
    distancingPct: { label: "reduction in contacts", fmt: (v) => `${v.toFixed(0)}%`, param: "distancingPct" },
  },
  moves: [
    {
      id: "now.reff",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["rEff"],
      entities: ["r0", "immunePct", "distancingPct", "rEff"],
      say: (c) =>
        `With R₀ at [[#r0]], [[#immunePct]] of people immune and contacts reduced by [[#distancingPct]], the effective reproduction number is [[#rEff]]. Above 1 each case infects more than one other on average and the outbreak grows; below 1 it shrinks.`,
      unpack: () => [
        "Each factor shrinks the chance of transmission: immunity removes susceptible people and reduced contacts lower the chance an infectious person meets one.",
      ],
    },
    {
      id: "now.threshold",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["thresholdPct", "herdGap"],
      say: (c) =>
        `The herd-immunity threshold for R₀ = [[#r0]] is [[#thresholdPct]] immune with normal contacts. That leaves a gap of [[#herdGap]] — positive means the immune share is still short, negative means it is already above the threshold.`,
    },
    {
      id: "mech.multiply",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["r0", "immunePct", "distancingPct", "rEff"],
      say: (c) =>
        `Rₑ multiplies the three pieces: basic R₀ ([[#r0]]), the susceptible share left after immunity (1 − [[#immunePct]]) and the share of contacts that remain after distancing (1 − [[#distancingPct]]). Because it is a product, the order does not matter and the three effects compound: [[#rEff]] is the result.`,
    },
    {
      id: "mech.threshold",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["thresholdPct", "r0", "herdGap"],
      say: (c) =>
        `The herd-immunity threshold solves R₀ × (1 − p) = 1, giving p = 1 − 1/R₀. More transmissible infections need a higher immune share: at [[#r0]] the threshold is [[#thresholdPct]]. Contact reduction lowers Rₑ today without changing that threshold, because it is a temporary brake rather than immunity.`,
    },
    shapMove("rEff", (id) => (id === "r0" ? "the basic reproduction number" : id === "immunePct" ? "the immune share" : id === "distancingPct" ? "contact reduction" : id)),
    {
      id: "claim.immune",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["rEff"],
      say: (c) => `Raise the immune share by 10 points (up to 95%) and Rₑ would ${c.claim("immune-up")}.`,
    },
    {
      id: "claim.distancing",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["rEff"],
      say: (c) => `Cut contacts by 20 more points (up to 70%) and Rₑ would ${c.claim("distancing-up")}.`,
    },
    {
      id: "claim.r0",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["thresholdPct"],
      say: (c) => `Raise R₀ by 0.5 (up to 6) and the herd-immunity threshold would ${c.claim("r0-up")}.`,
    },
  ],
  claims: [
    {
      id: "immune-up",
      label: "Rₑ with the immune share 10 points higher",
      mod: (p) => ({ ...p, immunePct: clamp(p.immunePct + 10, 0, 95) }),
      measure: (_p, s) => s.rEff,
      fmt: (v) => v.toFixed(2),
      why: (c) =>
        c.p.immunePct >= 95 - 1e-9
          ? "The immune share is already at the model's 95% ceiling, so Rₑ cannot fall further this way."
          : "More immune people shrink the susceptible share (1 − immune), which multiplies R₀ and contact reduction, so Rₑ falls.",
    },
    {
      id: "distancing-up",
      label: "Rₑ with contact reduction 20 points higher",
      mod: (p) => ({ ...p, distancingPct: clamp(p.distancingPct + 20, 0, 70) }),
      measure: (_p, s) => s.rEff,
      fmt: (v) => v.toFixed(2),
      why: (c) =>
        c.p.distancingPct >= 70 - 1e-9
          ? "Contact reduction is already at the model's 70% ceiling, so Rₑ cannot fall further."
          : "Fewer contacts lower the share of transmission opportunities that remain, so Rₑ falls in proportion — unless the 70% ceiling trims the change.",
    },
    {
      id: "r0-up",
      label: "Herd-immunity threshold with R₀ 0.5 higher",
      mod: (p) => ({ ...p, r0: clamp(p.r0 + 0.5, 1.2, 6) }),
      measure: (_p, s) => s.thresholdPct,
      fmt: (v) => `${v.toFixed(1)}%`,
      why: (c) =>
        c.p.r0 >= 6 - 1e-9
          ? "R₀ is already at the model's ceiling of 6, so the threshold cannot rise further."
          : "The threshold is 1 − 1/R₀. As R₀ rises, 1/R₀ shrinks, so the immune share needed to bring Rₑ to 1 rises.",
    },
  ],
  scenarios: [
    {
      id: "reach-threshold",
      label: "Immunity reaches the herd threshold",
      hint: "Set the immune share to the current threshold (rounded up to a whole percent, capped at 95%)",
      mod: (p) => {
        const r0 = Math.max(1.01, p.r0);
        const threshold = (1 - 1 / r0) * 100;
        return { ...p, immunePct: clamp(Math.ceil(threshold), 0, 95) };
      },
      predict: [
        {
          id: "rt-reff",
          q: "The immune share is set to the herd-immunity threshold. What happens to Rₑ?",
          entity: "rEff",
          opts: dirOpts(0.01, {
            up: "Rises — the old immune share was already above the threshold, so it was lowered to it",
            down: "Falls — immunity moves up toward the threshold, bringing Rₑ down toward 1",
            flat: "Stays about the same (already at the rounded threshold)",
          }),
          why: () => "Rₑ falls as immunity rises, so adding immunity lowers Rₑ toward 1. If the immune share was already above the threshold, the scenario lowers it back to the threshold (rounded up to a whole percent) and Rₑ rises. If it was already at that rounded value nothing changes.",
        },
        {
          id: "rt-threshold",
          q: "And the herd-immunity threshold itself?",
          entity: "thresholdPct",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — it depends only on R₀" }),
          why: () => "The threshold is 1 − 1/R₀; changing the immune share does not alter R₀, so the threshold stays where it is.",
        },
      ],
    },
    {
      id: "full-distancing",
      label: "Contacts cut by 70%",
      hint: "Set the reduction in contacts to its 70% maximum",
      mod: (p) => ({ ...p, distancingPct: 70 }),
      predict: [
        {
          id: "fd-reff",
          q: "Contact reduction rises to 70%. What happens to Rₑ?",
          entity: "rEff",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — fewer contacts means fewer infections", flat: "Stays about the same (already 70%)" }),
          why: () => "Rₑ is R₀ times the susceptible share times the remaining contact share. More distancing lowers the remaining contact share, so Rₑ falls unless already at the 70% ceiling.",
        },
        {
          id: "fd-gap",
          q: "And the immune share still needed to reach the herd-immunity threshold?",
          entity: "herdGap",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — contact reduction does not change the immunity threshold" }),
          why: () => "The threshold depends on R₀ and the gap compares it with the immune share. Distancing is a temporary brake that lowers Rₑ now; it does not add immunity, so the gap is unchanged.",
        },
      ],
    },
    {
      id: "new-variant",
      label: "A more transmissible variant",
      hint: "Raise R₀ by 1.0, capped at 6",
      mod: (p) => ({ ...p, r0: clamp(p.r0 + 1.0, 1.2, 6) }),
      predict: [
        {
          id: "nv-reff",
          q: "R₀ rises by 1.0 (up to 6) with immunity and contacts unchanged. What happens to Rₑ?",
          entity: "rEff",
          opts: dirOpts(0.01, { up: "Rises — each case can infect more people", down: "Falls", flat: "Stays about the same (already at R₀ = 6)" }),
          why: () => "Rₑ is proportional to R₀, so a more transmissible variant raises Rₑ in proportion unless R₀ is already at the model's ceiling.",
        },
        {
          id: "nv-threshold",
          q: "And the herd-immunity threshold?",
          entity: "thresholdPct",
          opts: dirOpts(0.01, { up: "Rises — a more transmissible infection needs more immunity", down: "Falls", flat: "Stays about the same (already at R₀ = 6)" }),
          why: () => "The threshold is 1 − 1/R₀, which increases with R₀, so a more transmissible variant needs a higher immune share unless R₀ is already at its ceiling.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "reff-note",
      title: "R₀, Rₑ and the herd-immunity threshold",
      source: "Standard epidemiology concept",
      gist: "R₀ is the average secondary infections per case with no immunity and normal contacts; Rₑ is the same quantity after accounting for immunity and behaviour, and the herd-immunity threshold is 1 − 1/R₀.",
      detail:
        "The basic reproduction number R₀ measures how contagious an infection is in a fully susceptible population with typical contacts. The effective reproduction number Rₑ describes what is actually happening at a given time: it is R₀ multiplied by the fraction of the population still susceptible and by any change in contact patterns, so Rₑ = R₀ × (1 − p) × (1 − c) where p is the immune fraction and c is the fractional reduction in transmission-relevant contacts. When Rₑ > 1 the number of cases grows; when Rₑ < 1 it declines; at Rₑ = 1 new cases stay roughly steady. Herd immunity is reached with normal contacts when R₀(1 − p) = 1, so p = 1 − 1/R₀. For R₀ = 2 this is 50%; for R₀ = 3, about 67%; for measles (R₀ often estimated around 12–18) it is over 90%. This page limits R₀ to 1.2–6 for teaching and assumes perfect, uniform immunity.",
      worked: (c) =>
        `R₀ = ${c.f("r0")}, immune ${c.f("immunePct")}, contacts reduced by ${c.f("distancingPct")}: Rₑ = ${c.f("r0")} × ${trimmed(1 - c.v("immunePct") / 100, 2)} × ${trimmed(1 - c.v("distancingPct") / 100, 2)} = ${c.f("rEff")}. The herd-immunity threshold is ${c.f("thresholdPct")}; the gap is ${c.f("herdGap")}.`,
      liveIds: ["rEff", "thresholdPct", "herdGap"],
    }),
    noteImport({
      id: "herd-caveats",
      title: "What the simple threshold leaves out",
      source: "Past Graph model note",
      gist: "Real herd immunity is messier than 1 − 1/R₀: immunity can wane, variants shift R₀, people mix unevenly, and not everyone can be vaccinated.",
      detail:
        "The formula p = 1 − 1/R₀ is a clean starting point, not a precise Finish line. Immunity may fade (or new variants may escape it), which lowers the effective immune share; a more transmissible variant raises R₀ and therefore the threshold; children or immunocompromised people may be unable to be vaccinated or may respond less strongly; and people do not mix at random, so outbreaks can smoulder in under-immunised clusters even when the national average is above the threshold. Contact reduction (distancing, ventilation, masks) lowers Rₑ without creating immunity, so it buys time but cannot by itself keep Rₑ below 1 forever once measures are lifted. Conversely, immunity from infection or vaccination reduces the susceptible pool directly. The model lets you move all three controls to see these trade-offs clearly, and uses a single well-mixed population.",
      worked: (c) =>
        `Currently Rₑ is ${c.f("rEff")}, so the outbreak is ${c.v("rEff") > 1 ? "growing" : c.v("rEff") < 1 ? "shrinking" : "steady"}; the threshold is ${c.f("thresholdPct")} immune and the gap is ${c.f("herdGap")}.`,
      liveIds: ["rEff", "thresholdPct", "herdGap"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "immunePct",
      yEntity: "rEff",
      title: "Effective R as the immune share rises",
      xLabel: "immune share (%)",
      yLabel: "effective R",
      xFmt: (v) => `${trimmed(v, 0)}%`,
      yFmt: (v) => v.toFixed(2),
      tableIds: ["rEff", "thresholdPct", "herdGap"],
      markerLabel: `now Rₑ ${s.rEff.toFixed(2)}`,
      guides: [
        { axis: "x", at: Math.min(95, s.thresholdPct), label: "herd threshold", color: C.teal },
        { axis: "y", at: 1, label: "Rₑ = 1", color: C.muted },
      ],
      color: C.sky,
    }),
});

/* ------------------------------------------------------------------ */
/* 3. Stopping distance: thinking plus braking (civ-health)            */
/* ------------------------------------------------------------------ */
const stoppingDistance = defineDoc({
  slug: "stopping-distance",
  title: "Stopping distance: thinking plus braking",
  subject: "civic",
  topic: "civ-health",
  subtitle: "How speed, reaction time and road grip set the distance a vehicle travels before it stops",
  blurb: "Set the speed, the driver's reaction time and the grip, then watch thinking distance, braking distance and total stopping distance change.",
  about:
    "A teaching model of stopping distance for a road vehicle on a level road. During the thinking (reaction) time the vehicle travels at constant speed, covering speed × reaction time. Once the brakes bite, the vehicle decelerates at a constant rate set by the grip between tyres and road, μg, where g is about 9.81 m/s²; the braking distance is v² ÷ (2μg), with speed converted from km/h to m/s by dividing by 3.6. The total stopping distance is the sum of the two, and braking grows with the square of speed while thinking distance grows only in proportion — which is why small speed increases add a lot of stopping distance. The model ignores slopes, wet-weather tyre specifics, brake fade, ABS, load and driver condition; it is a transparent first calculation for road safety, not a reconstruction of any particular crash.",
  params: {
    speed: P.num("Speed", 80, 20, 160, 5, (v) => `${v.toFixed(0)} km/h`),
    reaction: P.num("Reaction time", 1.0, 0.5, 2.5, 0.1, (v) => `${v.toFixed(1)} s`),
    mu: P.num("Grip (friction coefficient μ)", 0.7, 0.2, 1.0, 0.05, (v) => v.toFixed(2)),
  },
  model: (p) => {
    const speed = Math.max(1, p.speed);
    const reaction = clamp(p.reaction, 0.5, 2.5);
    const mu = clamp(p.mu, 0.2, 1.0);
    const v = speed / 3.6;
    const thinking = v * reaction;
    const braking = (v * v) / (2 * mu * 9.81);
    const total = thinking + braking;
    return {
      total,
      thinking,
      braking,
      thinkingShare: (thinking / total) * 100,
      carLengths: total / 4.5,
      speed,
      reaction,
      mu,
    };
  },
  entities: {
    total: { label: "the total stopping distance", fmt: (v) => `${trimmed(v, 1)} m` },
    thinking: { label: "the thinking distance", fmt: (v) => `${trimmed(v, 1)} m` },
    braking: { label: "the braking distance", fmt: (v) => `${trimmed(v, 1)} m` },
    thinkingShare: { label: "thinking distance as a share of the total", fmt: (v) => `${v.toFixed(0)}%` },
    carLengths: { label: "the stopping distance in car lengths", fmt: (v) => `${trimmed(v, 1)} cars` },
    speed: { label: "speed", fmt: (v) => `${v.toFixed(0)} km/h`, param: "speed" },
    reaction: { label: "reaction time", fmt: (v) => `${v.toFixed(1)} s`, param: "reaction" },
    mu: { label: "grip (friction coefficient)", fmt: (v) => v.toFixed(2), param: "mu" },
  },
  moves: [
    {
      id: "now.total",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["total", "thinking", "braking"],
      entities: ["speed", "reaction", "thinking", "mu", "braking", "total"],
      say: (c) =>
        `At [[#speed]] the vehicle covers [[#thinking]] while the driver reacts ([[#reaction]]) and then needs [[#braking]] to brake to a stop on grip [[#mu]]. The total stopping distance is [[#total]].`,
      unpack: () => [
        "Cover the thinking distance first at constant speed, then add the braking distance, where the brakes work against the tyres' grip.",
      ],
    },
    {
      id: "now.share",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["thinkingShare", "carLengths"],
      say: (c) =>
        `Thinking accounts for [[#thinkingShare]] of the total and braking for the rest. In everyday terms, [[#carLengths]] — roughly 4.5 m per car — shows how far a vehicle travels after the hazard appears.`,
    },
    {
      id: "mech.thinking",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["speed", "reaction", "thinking"],
      say: (c) =>
        `Thinking distance is simply speed in metres per second times reaction time in seconds: [[#speed]] is about ${trimmed(c.v("speed") / 3.6, 1)} m/s, so over [[#reaction]] the vehicle travels [[#thinking]] before the brakes even bite. It grows in direct proportion to speed and reaction time.`,
    },
    {
      id: "mech.braking",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["braking", "speed", "mu"],
      say: (c) =>
        `Braking distance comes from v² ÷ (2μg): because speed is squared, doubling speed roughly quadruples the braking distance, while halving grip doubles it. At [[#speed]] and grip [[#mu]] the braking distance is [[#braking]].`,
    },
    shapMove("total", (id) => (id === "speed" ? "the speed" : id === "reaction" ? "the reaction time" : id === "mu" ? "the grip" : id)),
    {
      id: "claim.speed",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["total"],
      say: (c) => `Add 20 km/h (up to 160 km/h) and the total stopping distance would ${c.claim("speed-up")}.`,
    },
    {
      id: "claim.grip",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["braking"],
      say: (c) => `Lose 0.2 of grip (down to 0.2) and the braking distance would ${c.claim("grip-down")}.`,
    },
    {
      id: "claim.reaction",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["thinking"],
      say: (c) => `Cut reaction time by 0.5 s (down to 0.5 s) and the thinking distance would ${c.claim("reaction-down")}.`,
    },
  ],
  claims: [
    {
      id: "speed-up",
      label: "Total stopping distance at 20 km/h faster",
      mod: (p) => ({ ...p, speed: clamp(p.speed + 20, 20, 160) }),
      measure: (_p, s) => s.total,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.speed >= 160 - 1e-9
          ? "The speed is already at the model's 160 km/h ceiling, so the stopping distance cannot rise further."
          : "Both parts grow with speed — thinking in proportion and braking with the square — so a higher speed raises the total stopping distance, and by proportionally more than the speed increase.",
    },
    {
      id: "grip-down",
      label: "Braking distance with grip 0.2 lower",
      mod: (p) => ({ ...p, mu: clamp(p.mu - 0.2, 0.2, 1.0) }),
      measure: (_p, s) => s.braking,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.mu <= 0.2 + 1e-9
          ? "Grip is already at the model's 0.2 floor, so braking distance cannot rise further."
          : "Braking distance is inversely proportional to grip: less grip means slower deceleration and a longer distance to stop, though thinking distance is unaffected.",
    },
    {
      id: "reaction-down",
      label: "Thinking distance with reaction time 0.5 s shorter",
      mod: (p) => ({ ...p, reaction: clamp(p.reaction - 0.5, 0.5, 2.5) }),
      measure: (_p, s) => s.thinking,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.reaction <= 0.5 + 1e-9
          ? "Reaction time is already at the model's 0.5 s floor, so thinking distance cannot fall further."
          : "Thinking distance is speed times reaction time; a quicker reaction shortens the time spent travelling at full speed before braking begins, leaving braking distance unchanged.",
    },
  ],
  scenarios: [
    {
      id: "wet-road",
      label: "A wet road halves grip to 0.4",
      hint: "Set the grip (friction coefficient) to 0.40",
      mod: (p) => ({ ...p, mu: 0.4 }),
      predict: [
        {
          id: "wr-braking",
          q: "Grip is set to 0.40. What happens to the braking distance?",
          entity: "braking",
          opts: dirOpts(0.01, {
            up: "Rises — less grip means a longer braking distance",
            down: "Falls — the new grip is better than before",
            flat: "Stays about the same (grip was already 0.40)",
          }),
          why: () => "Braking distance is inversely proportional to grip, so moving grip down to 0.40 lengthens braking if it was higher and shortens it if it was lower; nothing changes if it was already 0.40.",
        },
        {
          id: "wr-total",
          q: "And the total stopping distance?",
          entity: "total",
          opts: dirOpts(0.01, {
            up: "Rises — braking takes longer",
            down: "Falls — braking is shorter",
            flat: "Stays about the same (grip was already 0.40)",
          }),
          why: () => "Thinking distance does not depend on grip, so the total moves in the same direction as the braking distance.",
        },
      ],
    },
    {
      id: "double-speed",
      label: "Double the speed",
      hint: "speed × 2, capped at 160 km/h",
      mod: (p) => ({ ...p, speed: clamp(p.speed * 2, 20, 160) }),
      predict: [
        {
          id: "ds-total",
          q: "The speed doubles (up to 160 km/h). What happens to the total stopping distance?",
          entity: "total",
          opts: dirOpts(0.02, { up: "Rises — far more than double", down: "Falls", flat: "Stays about the same (already at 160 km/h)" }),
          why: () => "Thinking distance doubles and braking distance roughly quadruples, so total stopping distance rises by more than double — unless the 160 km/h ceiling limits or blocks the increase.",
        },
        {
          id: "ds-braking",
          q: "And the braking distance alone?",
          entity: "braking",
          opts: dirOpts(0.02, { up: "Rises — about four times as far", down: "Falls", flat: "Stays about the same (already at 160 km/h)" }),
          why: () => "Braking distance depends on speed squared, so doubling speed multiplies it by about four (less if the ceiling trims the speed increase).",
        },
      ],
    },
    {
      id: "phone-distraction",
      label: "A distracted driver: reaction time 2.0 s",
      hint: "Set the reaction time to 2.0 s",
      mod: (p) => ({ ...p, reaction: 2.0 }),
      predict: [
        {
          id: "pd-thinking",
          q: "Reaction time is set to 2.0 seconds. What happens to the thinking distance?",
          entity: "thinking",
          opts: dirOpts(0.01, {
            up: "Rises — the driver reacts for longer at full speed",
            down: "Falls — the old reaction time was above 2.0 s",
            flat: "Stays about the same (already 2.0 s)",
          }),
          why: () => "Thinking distance is speed times reaction time, so moving reaction time to 2.0 s raises it if the old time was shorter and lowers it if the old time was longer.",
        },
        {
          id: "pd-braking",
          q: "And the braking distance?",
          entity: "braking",
          opts: dirOpts(0.01, {
            up: "Rises",
            down: "Falls",
            flat: "Stays exactly the same — braking starts once the driver reacts, so reaction time does not change it",
          }),
          why: () => "Braking distance depends on speed and grip only. A slower reaction lengthens the time before braking, adding to thinking distance, but once the brakes are applied the stopping distance is unchanged.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "stopping-physics",
      title: "Thinking distance and braking distance",
      source: "Standard road-safety physics",
      gist: "Stopping distance = thinking distance (speed × reaction time) + braking distance (v² ÷ 2μg), with v in metres per second and g ≈ 9.81 m/s².",
      detail:
        "While the driver perceives the hazard and moves a foot to the brake, the vehicle keeps travelling at its original speed, so thinking distance is v × t_reaction. Once the brakes are applied, friction between tyres and road decelerates the vehicle; for constant deceleration μg the work-energy relation gives braking distance v² / (2μg). Speed must be converted from km/h to m/s by dividing by 3.6. Typical reaction times for alert drivers are often quoted around one second, but they rise with fatigue, alcohol, distraction and surprise; grip (μ) is roughly 0.7–1.0 on dry well-maintained roads and lower on wet, icy or worn surfaces. Because braking distance is proportional to v², a modest increase in speed costs far more distance than the same numerical change at low speed. This model is an idealised calculation on a level road and does not account for slope, vehicle condition or emergency braking aids.",
      worked: (c) =>
        `At ${c.f("speed")} (${trimmed(c.v("speed") / 3.6, 1)} m/s), reaction ${c.f("reaction")} gives thinking distance ${c.f("thinking")}. With grip ${c.f("mu")}, braking distance is ${c.f("braking")}; total ${c.f("total")} (${c.f("carLengths")}).`,
      liveIds: ["thinking", "braking", "total", "carLengths"],
    }),
    noteImport({
      id: "speed-distance-note",
      title: "Why speed squared matters",
      source: "Past Graph model note",
      gist: "Braking distance grows with the square of speed, while thinking distance grows only linearly; at higher speeds braking dominates the total.",
      detail:
        "If a vehicle at 40 km/h stops in a certain braking distance, at 80 km/h it needs about four times that distance to shed the kinetic energy (kinetic energy = ½mv²). Thinking distance only doubles over the same change. At low speeds thinking and braking are comparable — at 40 km/h with a one-second reaction and good grip, thinking is about 11 m and braking about 9 m — but at 120 km/h thinking is 33 m and braking around 80 m, so braking dominates. This is why speed limits matter most on roads where pedestrians and hazards appear suddenly: a small cut in speed reduces stopping distance substantially. The model shows the share of thinking distance ([[#thinkingShare]] here) and the total in car lengths; real stopping distances vary with weather, tyres, brakes and the road's slope.",
      worked: (c) =>
        `At ${c.f("speed")} with grip ${c.f("mu")} and reaction ${c.f("reaction")}: thinking ${c.f("thinking")} (${c.f("thinkingShare")} of the total), braking ${c.f("braking")}, total ${c.f("total")}.`,
      liveIds: ["thinking", "braking", "total", "thinkingShare"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "speed",
      yEntity: "total",
      title: "Total stopping distance against speed",
      xLabel: "speed (km/h)",
      yLabel: "stopping distance (m)",
      xFmt: (v) => `${trimmed(v, 0)} km/h`,
      yFmt: (v) => `${trimmed(v, 0)} m`,
      tableIds: ["total", "thinking", "braking", "thinkingShare", "carLengths"],
      markerLabel: `now ${trimmed(s.total, 1)} m`,
      color: C.rose,
    }),
});

export const civicDocs = [voterFunnel, outbreakImmunity, stoppingDistance];
