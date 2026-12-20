import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, naira, trimmed } from "../fmt";

const int = (v: number) => String(Math.round(v));
const signedInt = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v))}`;
const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
const plain1 = (v: number) => trimmed(v, 1);

/* ------------------------------------------------------------------ */
/* 1. Seat allocation: D'Hondt vs largest remainder                    */
/* ------------------------------------------------------------------ */
function dhondt(votes: number[], seats: number) {
  const won = votes.map(() => 0);
  for (let s = 0; s < seats; s++) {
    let best = 0;
    let bestQ = -1;
    for (let i = 0; i < votes.length; i++) {
      const q = votes[i] / (won[i] + 1);
      if (q > bestQ + 1e-12) {
        bestQ = q;
        best = i;
      }
    }
    won[best]++;
  }
  return won;
}

function largestRemainder(votes: number[], seats: number) {
  const total = votes.reduce((a, b) => a + b, 0) || 1;
  const quota = total / seats;
  const exact = votes.map((v) => v / quota);
  const base = exact.map((x) => Math.floor(x));
  let left = seats - base.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, rem: x - Math.floor(x), v: votes[i] }))
    .sort((a, b) => b.rem - a.rem || b.v - a.v || a.i - b.i);
  for (let k = 0; k < order.length && left > 0; k++) {
    base[order[k].i]++;
    left--;
  }
  return base;
}

const electionSeats = defineDoc({
  slug: "election-seats",
  title: "Turning votes into seats",
  subject: "government",
  topic: "gov-elections",
  subtitle: "D'Hondt and largest-remainder seat allocation compared on the same three-party vote",
  blurb: "Change the seat total and the three parties' votes, then switch between two allocation rules and see who gains.",
  about:
    "A teaching model of proportional seat allocation for one constituency with three parties and a fixed number of seats. The D'Hondt method gives seats one at a time to the party with the highest votes divided by seats already won plus one; it tends to favour larger parties. The largest-remainder (Hamilton) method first gives each party the whole number of seats in its exact quota (total votes divided by total seats) and then hands out the leftover seats to the largest remainders. Ties are broken in a fixed order (more votes first, then party A, B, C). Both rules give every seat to one of the listed parties; thresholds and multi-member districts are not modelled.",
  params: {
    seats: P.num("Seats to fill", 10, 5, 20, 1, (v) => `${int(v)} seats`),
    va: P.num("Party A votes", 420, 20, 900, 10, int),
    vb: P.num("Party B votes", 330, 20, 900, 10, int),
    vc: P.num("Party C votes", 250, 20, 900, 10, int),
    method: P.opt("Allocation rule", "dhondt", ["dhondt", "largestRemainder"], {
      dhondt: "D'Hondt (highest averages)",
      largestRemainder: "Largest remainder (Hamilton)",
    }),
  },
  model: (p) => {
    const seats = Math.max(1, Math.round(p.seats));
    const votes = [Math.max(0, p.va), Math.max(0, p.vb), Math.max(0, p.vc)];
    const totalVotes = votes.reduce((a, b) => a + b, 0) || 1;
    const won = p.method === "largestRemainder" ? largestRemainder(votes, seats) : dhondt(votes, seats);
    const quota = totalVotes / seats;
    const voteShareA = (votes[0] / totalVotes) * 100;
    const seatShareA = (won[0] / seats) * 100;
    return {
      quota,
      seatsA: won[0],
      seatsB: won[1],
      seatsC: won[2],
      seatGap: won[0] - won[1],
      voteShareA,
      seatShareA,
      bonusA: seatShareA - voteShareA,
      totalVotes,
      seats,
      va: votes[0],
      vb: votes[1],
      vc: votes[2],
    };
  },
  entities: {
    quota: { label: "votes needed for one seat", fmt: (v) => `${trimmed(v, 1)} votes` },
    seatsA: { label: "Party A's seats", fmt: int },
    seatsB: { label: "Party B's seats", fmt: int },
    seatsC: { label: "Party C's seats", fmt: int },
    seatGap: { label: "Party A's lead over B", fmt: signedInt },
    voteShareA: { label: "Party A's vote share", fmt: (v) => `${v.toFixed(1)}%` },
    seatShareA: { label: "Party A's seat share", fmt: (v) => `${v.toFixed(1)}%` },
    bonusA: { label: "Party A's seat bonus", fmt: (v) => `${signed1(v)} pp` },
    seats: { label: "seats to fill", fmt: int, param: "seats" },
    totalVotes: { label: "total votes cast", fmt: int },
    va: { label: "Party A votes", fmt: int, param: "va" },
    vb: { label: "Party B votes", fmt: int, param: "vb" },
    vc: { label: "Party C votes", fmt: int, param: "vc" },
  },
  moves: [
    {
      id: "now.result",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["seatsA", "seatsB", "seatsC"],
      entities: ["seats", "seatsA", "seatsB", "seatsC"],
      say: (c) =>
        c.p.method === "largestRemainder"
          ? `With largest remainder, the [[#seats]] seats go to Party A ([[#seatsA]]), Party B ([[#seatsB]]) and Party C ([[#seatsC]]).`
          : `With D'Hondt, the [[#seats]] seats go to Party A ([[#seatsA]]), Party B ([[#seatsB]]) and Party C ([[#seatsC]]).`,
      unpack: () => [
        "Each rule turns the same vote totals into a different mix of seats. Who benefits depends on how the remainders and averages fall.",
      ],
    },
    {
      id: "now.shares",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["totalVotes", "voteShareA", "seatShareA", "bonusA", "quota"],
      say: (c) =>
        `Of the [[#totalVotes]] votes cast, Party A took [[#va]]. Its vote share is [[#voteShareA]], its seat share is [[#seatShareA]], and one seat costs about [[#quota]].`,
    },
    {
      id: "mech.dhondt",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      when: (c) => c.p.method === "dhondt",
      entities: ["seatsA", "seatsB", "seatGap"],
      say: (c) =>
        `D'Hondt awards seats one at a time. A party's next seat is "priced" at its votes divided by seats already won plus one, so as a party collects seats its price rises and the next seat tends to go elsewhere. That repeated division is why the rule bends slightly toward the larger parties.`,
    },
    {
      id: "mech.lr",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      when: (c) => c.p.method === "largestRemainder",
      entities: ["seatsA", "seatsB", "seatsC"],
      say: (c) =>
        `Largest remainder starts from the exact quota [[#quota]]. Each party first receives the whole number of quotas it fits; the seats still unassigned go to the parties with the largest leftover fractions. That makes it kind to parties just short of a full quota.`,
    },
    {
      id: "mech.tie",
      section: "drivers",
      weight: 0.9,
      order: 2,
      para: 1,
      entities: ["seatsA", "seatsB", "seatsC"],
      say: (c) =>
        `The totals above sum to [[#seats]] seats. Ties are settled by a fixed rule — more votes first, then Party A before B before C — so the same inputs always reproduce the same allocation.`,
    },
    shapMove("seatsA", (id) =>
      id === "seats"
        ? "the number of seats"
        : id === "va"
          ? "Party A's votes"
          : id === "vb"
            ? "Party B's votes"
            : id === "vc"
              ? "Party C's votes"
              : id === "method"
                ? "the allocation rule"
                : id
    ),
    {
      id: "claim.seats",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["quota"],
      say: (c) => `Add 2 seats (up to 20) and the votes needed for one seat would ${c.claim("seats-quota")}.`,
    },
    {
      id: "claim.va",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["seatsA"],
      say: (c) => `Give Party A 100 more votes (up to 900) and its seats would ${c.claim("va-seats")}.`,
    },
    {
      id: "claim.method",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["bonusA"],
      say: (c) => `Switch the allocation rule and Party A's seat bonus would ${c.claim("method-bonus")}.`,
    },
  ],
  claims: [
    {
      id: "seats-quota",
      label: "Votes per seat with 2 more seats",
      mod: (p) => ({ ...p, seats: clamp(p.seats + 2, 5, 20) }),
      measure: (_p, s) => s.quota,
      fmt: (v) => `${trimmed(v, 1)} votes`,
      why: (c) =>
        c.p.seats >= 19.999
          ? "The chamber is already at its 20-seat maximum, so the quota cannot fall further."
          : "The quota is total votes divided by seats. Spreading the same votes over more seats lowers the votes needed for one seat.",
    },
    {
      id: "va-seats",
      label: "Party A's seats with 100 more votes",
      mod: (p) => ({ ...p, va: clamp(p.va + 100, 20, 900) }),
      measure: (_p, s) => s.seatsA,
      fmt: int,
      why: (c, truth) => {
        if (c.p.va >= 899.999) return "Party A is already at the 900-vote ceiling, so nothing changes.";
        if (truth === "flat") return "At this seat total the extra 100 votes lift A's averages or remainder without crossing the next seat boundary, so the seat count stays put. Nudge the votes or seats and it will jump.";
        return "More votes raise every one of Party A's averages (or its quota share), so it wins at least as many seats and here gains at least one.";
      },
    },
    {
      id: "method-bonus",
      label: "Party A's seat bonus under the other rule",
      mod: (p) => ({ ...p, method: p.method === "dhondt" ? "largestRemainder" : "dhondt" }),
      measure: (_p, s) => s.bonusA,
      fmt: (v) => `${signed1(v)} pp`,
      why: (c, truth) => {
        if (truth === "flat") return "Under these numbers both rules hand Party A the same seat total, so its seat share and bonus do not move.";
        return "The seat bonus is seat share minus vote share. Switching rules can tilt the last seats toward or away from Party A, so its bonus rises or falls depending on which method favours it with these votes.";
      },
    },
  ],
  scenarios: [
    {
      id: "double-seats",
      label: "Double the chamber",
      hint: "seats × 2, capped at 20",
      mod: (p) => ({ ...p, seats: clamp(p.seats * 2, 5, 20) }),
      predict: [
        {
          id: "ds-quota",
          q: "The number of seats is doubled (up to 20). What happens to the votes needed for one seat?",
          entity: "quota",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — a seat costs fewer votes", flat: "Stays about the same (already at 20 seats)" }),
          why: () => "Quota is total votes divided by seats. More seats means each seat represents fewer votes, so the quota falls unless the 20-seat cap leaves the total unchanged.",
        },
        {
          id: "ds-total",
          q: "And the total number of seats allocated?",
          entity: "seats",
          opts: dirOpts(0.02, { up: "Rises (up to the cap)", down: "Falls", flat: "Stays at 20 — the cap is reached" }),
          why: () => "The scenario doubles the slider and stops at 20 seats, so the total rises unless it is already at the ceiling.",
        },
      ],
    },
    {
      id: "boost-a",
      label: "Boost Party A",
      hint: "Give Party A 300 extra votes, capped at 900",
      mod: (p) => ({ ...p, va: clamp(p.va + 300, 20, 900) }),
      predict: [
        {
          id: "ba-seats",
          q: "Party A gains 300 votes (up to 900). What happens to its seat count?",
          entity: "seatsA",
          opts: dirOpts(0.01, { up: "Rises — more votes win more seats", down: "Falls", flat: "Stays about the same (already at the ceiling, or not enough to cross a boundary)" }),
          why: () => "Every average and quota share for Party A rises, so it can only gain seats or stay level. More votes never cost a party seats under either rule.",
        },
        {
          id: "ba-gap",
          q: "And Party A's lead over Party B?",
          entity: "seatGap",
          opts: dirOpts(0.01, { up: "Widens", down: "Narrows", flat: "Stays about the same" }),
          why: () => "Party B's totals are untouched, so A's lead moves in the same direction as A's seat count — widening when A gains a seat, unchanged when it does not.",
        },
      ],
    },
    {
      id: "switch-method",
      label: "Switch the rule",
      hint: "Use the other allocation method",
      mod: (p) => ({ ...p, method: p.method === "dhondt" ? "largestRemainder" : "dhondt" }),
      predict: [
        {
          id: "sm-a",
          q: "The allocation rule switches to the other method. What happens to Party A's seats?",
          entity: "seatsA",
          opts: dirOpts(0.01, { up: "Rises — the new rule favours A", down: "Falls — the new rule costs A a seat", flat: "Stays the same — both rules agree here" }),
          why: () => "D'Hondt tends to help larger parties while largest remainder can help smaller ones with big remainders. With only three parties the two methods often agree, and when they differ one party gains at another's expense.",
        },
        {
          id: "sm-b",
          q: "And Party B's seats?",
          entity: "seatsB",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays the same (allocation unchanged)" }),
          why: () => "The two rules only disagree when a seat sits on a boundary between parties; otherwise every party keeps the same total.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "dhondt-note",
      title: "How the D'Hondt method works",
      source: "Standard electoral-systems description",
      gist: "D'Hondt gives each seat in turn to the party with the highest votes ÷ (seats won + 1); it is a highest-averages method and tends to favour larger parties.",
      detail:
        "Imagine a list of quotients for every party: votes/1, votes/2, votes/3, and so on. Sorting all those quotients from largest to smallest and taking the top as many as there are seats gives exactly the same result as awarding seats one at a time to the current highest votes ÷ (seats won + 1). Because a party's divisor grows each time it wins, no party can sweep every seat unless its support is overwhelming. The method is used in several countries and in some internal party elections.",
      worked: (c) =>
        `With votes A ${c.f("va")}, B ${c.f("vb")}, C ${c.f("vc")} and ${c.f("seats")} seats, D'Hondt shares the seats A ${int(c.v("seatsA"))}, B ${int(c.v("seatsB"))}, C ${int(c.v("seatsC"))} when selected. The current votes-per-seat figure is ${c.f("quota")}.`,
      liveIds: ["seatsA", "seatsB", "seatsC", "quota"],
    }),
    noteImport({
      id: "largest-remainder-note",
      title: "Largest remainder and the quota",
      source: "Standard electoral-systems description",
      gist: "Divide total votes by seats to get the quota; give each party the whole quotas it contains, then give leftover seats to the largest remainders.",
      detail:
        "The exact quota is total votes ÷ total seats. A party with 2.6 quotas first receives 2 seats; its remainder is 0.6. After every party has its whole quotas, usually a few seats remain, and these go in order of largest remainder. The rule is simple and transparent, but its outcomes can shift when the number of seats changes (the Alabama paradox). This model uses the standard largest-remainder version with a fixed tie-break.",
      worked: (c) =>
        `Total votes are ${int(c.v("totalVotes"))} across ${int(c.v("seats"))} seats, so the quota is ${c.f("quota")}. Under the selected rule the allocation is A ${int(c.v("seatsA"))}, B ${int(c.v("seatsB"))}, C ${int(c.v("seatsC"))}.`,
      liveIds: ["quota", "seatsA", "seatsB", "seatsC"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Party A seats", value: s.seatsA, display: int(s.seatsA), color: C.zest },
      { label: "Party B seats", value: s.seatsB, display: int(s.seatsB), color: C.teal },
      { label: "Party C seats", value: s.seatsC, display: int(s.seatsC), color: C.sky },
    ];
    return barScene({
      title: "Seats won under the selected rule",
      items,
      max: Math.max(1, s.seats),
      fmt: int,
      table: tableOf(c, ["quota", "seatsA", "seatsB", "seatsC", "bonusA"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Federal allocation: a three-tier revenue-sharing teaching model  */
/* ------------------------------------------------------------------ */
const federalAllocation = defineDoc({
  slug: "federal-allocation",
  title: "Sharing revenue across tiers of government",
  subject: "government",
  topic: "gov-federalism",
  subtitle: "An illustrative three-tier sharing model — federal, state and local pools, and equal shares",
  blurb: "Move the revenue total, the tier percentages and the number of units to see how much reaches each state and local government.",
  about:
    "An illustrative teaching model of fiscal federalism, not a description of any country's current statute. A pool of revenue is split into three vertical shares — federal, states and local — that must add to 100%. The states' pool is divided equally among a chosen number of states and the local pool equally among a chosen number of local governments. Real allocation formulas also use population, land area, need and internal-generated revenue, and the legal percentages differ by country; equal division here is deliberately simple so the trade-offs are visible. Revenue is in billions of naira per year and population in millions; per-person figures are revenue divided by population.",
  params: {
    revenue: P.num("Distributable revenue", 720, 100, 2000, 20, (v) => `₦${trimmed(v, 0)}bn`),
    fedShare: P.num("Federal share", 50, 30, 55, 1, (v) => `${v.toFixed(0)}%`),
    stateShare: P.num("States' share", 30, 10, 35, 1, (v) => `${v.toFixed(0)}%`),
    numStates: P.num("Number of states", 36, 6, 40, 1, int),
    numLGs: P.num("Number of local governments", 300, 50, 800, 10, int),
    population: P.num("Population", 200, 50, 300, 10, (v) => `${v.toFixed(0)}m`),
  },
  model: (p) => {
    const revenue = Math.max(0, p.revenue);
    const fedShare = clamp(p.fedShare, 30, 55);
    const stateShare = clamp(p.stateShare, 10, 35);
    const localShare = Math.max(0, 100 - fedShare - stateShare);
    const fedAmount = (revenue * fedShare) / 100;
    const statesPool = (revenue * stateShare) / 100;
    const localPool = (revenue * localShare) / 100;
    const numStates = Math.max(1, Math.round(p.numStates));
    const numLGs = Math.max(1, Math.round(p.numLGs));
    const perState = statesPool / numStates;
    const perLga = localPool / numLGs;
    const perPerson = (revenue * 1000) / Math.max(1, p.population);
    return {
      fedAmount,
      statesPool,
      localPool,
      perState,
      perLga,
      localShare,
      perPerson,
      population: Math.max(1, p.population),
      revenue,
      numStates,
      numLGs,
    };
  },
  entities: {
    perState: { label: "the equal share per state", fmt: (v) => `₦${trimmed(v, 1)}bn` },
    perLga: { label: "the equal share per local government", fmt: (v) => `₦${trimmed(v, 0)}m` },
    fedAmount: { label: "the federal pool", fmt: (v) => `₦${trimmed(v, 0)}bn` },
    statesPool: { label: "the states' pool", fmt: (v) => `₦${trimmed(v, 0)}bn` },
    localPool: { label: "the local pool", fmt: (v) => `₦${trimmed(v, 0)}bn` },
    localShare: { label: "the local share", fmt: (v) => `${v.toFixed(0)}%` },
    perPerson: { label: "revenue per person", fmt: (v) => `₦${trimmed(v, 0)}` },
    revenue: { label: "distributable revenue", fmt: (v) => `₦${trimmed(v, 0)}bn`, param: "revenue" },
    numStates: { label: "number of states", fmt: int, param: "numStates" },
    numLGs: { label: "number of local governments", fmt: int, param: "numLGs" },
    population: { label: "population", fmt: (v) => `${trimmed(v, 0)}m`, param: "population" },
  },
  moves: [
    {
      id: "now.pools",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["fedAmount", "statesPool", "localPool"],
      entities: ["revenue", "fedAmount", "statesPool", "localPool"],
      say: (c) =>
        `Of [[#revenue]] in distributable revenue, [[#fedAmount]] stays with the federal tier, [[#statesPool]] goes to the states' pool and [[#localPool]] to local governments.`,
      unpack: () => [
        "The three pools always add back to the original revenue because the local share is whatever percentage is left after the federal and states' shares are chosen.",
      ],
    },
    {
      id: "now.units",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["perState", "perLga", "numStates", "numLGs"],
      say: (c) =>
        `Split equally across [[#numStates]] states, the states' pool pays [[#perState]] to each. Dividing the local pool among local governments gives about [[#perLga]] each.`,
    },
    {
      id: "mech.vertical",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["fedAmount", "localShare", "localPool"],
      say: (c) =>
        `The split is vertical first: the federal share plus the states' share are taken off the top, and the local tier receives the remaining [[#localShare]] of revenue ([[#localPool]] at the moment). Raising either chosen share trims the local pool one for one.`,
    },
    {
      id: "mech.horizontal",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["perState", "perLga", "population", "perPerson"],
      say: (c) =>
        `The second split is horizontal: each tier's pool is divided by the number of units in it. With [[#population]] people, total revenue works out to [[#perPerson]] per person per year, which shows how much the size of the population matters alongside the sharing formula.`,
    },
    shapMove("perState", (id) =>
      id === "revenue"
        ? "the revenue total"
        : id === "fedShare"
          ? "the federal share"
          : id === "stateShare"
            ? "the states' share"
            : id === "numStates"
              ? "the number of states"
              : id === "numLGs"
                ? "the number of local governments"
                : id === "population"
                  ? "the population"
                  : id
    ),
    {
      id: "claim.state-up",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["perState"],
      say: (c) => `Raise the states' share by 5 points (up to 35%) and each state's equal share would ${c.claim("state-share-up")}.`,
    },
    {
      id: "claim.fed-up",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["localPool"],
      say: (c) => `Raise the federal share by 5 points (up to 55%) and the local pool would ${c.claim("fed-share-up")}.`,
    },
    {
      id: "claim.pop-up",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["perPerson"],
      say: (c) => `Add 50 million people and revenue per person would ${c.claim("pop-per-person")}.`,
    },
  ],
  claims: [
    {
      id: "state-share-up",
      label: "Equal share per state with 5 more points for states",
      mod: (p) => ({ ...p, stateShare: clamp(p.stateShare + 5, 10, 35) }),
      measure: (_p, s) => s.perState,
      fmt: (v) => `₦${trimmed(v, 1)}bn`,
      why: (c) =>
        c.p.stateShare >= 34.999
          ? "The states' share is already at its 35% ceiling, so the pool and the equal share cannot rise."
          : "A larger states' share enlarges the states' pool while the number of states is fixed, so each state's equal share rises (the remaining local share absorbs the difference).",
    },
    {
      id: "fed-share-up",
      label: "Local pool with 5 more points for the federation",
      mod: (p) => ({ ...p, fedShare: clamp(p.fedShare + 5, 30, 55) }),
      measure: (_p, s) => s.localPool,
      fmt: (v) => `₦${trimmed(v, 0)}bn`,
      why: (c) =>
        c.p.fedShare >= 54.999
          ? "The federal share is already at its 55% ceiling, so the local pool stays put."
          : "The local share is the residue, 100% minus the federal and states' shares. Lifting the federal share by 5 points cuts the local share by 5 points unless the local share hits zero (it cannot here, because the shares are capped).",
    },
    {
      id: "pop-per-person",
      label: "Revenue per person with 50 million more people",
      mod: (p) => ({ ...p, population: clamp(p.population + 50, 50, 300) }),
      measure: (_p, s) => s.perPerson,
      fmt: (v) => `₦${trimmed(v, 0)}`,
      why: (c) =>
        c.p.population >= 299.999
          ? "The population is already at its 300 million maximum, so revenue per person does not change."
          : "Revenue per person divides the same revenue pool by a larger population, so it falls; the equal-per-state and equal-per-local-government shares are unaffected because they do not depend on population in this model.",
    },
  ],
  scenarios: [
    {
      id: "twice-states",
      label: "Twice as many states",
      hint: "numStates × 2, capped at 40",
      mod: (p) => ({ ...p, numStates: clamp(p.numStates * 2, 6, 40) }),
      predict: [
        {
          id: "ts-per",
          q: "The number of states doubles (up to 40) with the pools unchanged. What happens to the equal share per state?",
          entity: "perState",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — the same pool is split more ways", flat: "Stays about the same (already at 40 states)" }),
          why: () => "The states' pool is fixed by the revenue and shares, so dividing it among more states lowers each state's share unless the 40-state cap blocks the increase.",
        },
        {
          id: "ts-pool",
          q: "And the total states' pool?",
          entity: "statesPool",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — only the number of states changed" }),
          why: () => "The states' pool depends on total revenue and the vertical shares, not on how many states share it, so it does not move.",
        },
      ],
    },
    {
      id: "bigger-pool",
      label: "A larger revenue pool",
      hint: "Add ₦200bn, capped at ₦2,000bn",
      mod: (p) => ({ ...p, revenue: clamp(p.revenue + 200, 100, 2000) }),
      predict: [
        {
          id: "bp-per",
          q: "Distributable revenue rises by ₦200bn (up to ₦2,000bn). What happens to each state's equal share?",
          entity: "perState",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at ₦2,000bn)" }),
          why: () => "Every pool is a fixed percentage of revenue, so more revenue raises the states' pool and therefore each state's equal share, unless the total is already at its ceiling.",
        },
        {
          id: "bp-person",
          q: "And revenue per person?",
          entity: "perPerson",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at ₦2,000bn)" }),
          why: () => "Revenue per person is total revenue divided by the same population, so it rises in step with revenue unless the ceiling stops the increase.",
        },
      ],
    },
    {
      id: "shift-to-states",
      label: "Shift 10 points to the states",
      hint: "stateShare + 10, capped at 35%",
      mod: (p) => ({ ...p, stateShare: clamp(p.stateShare + 10, 10, 35) }),
      predict: [
        {
          id: "ss-state",
          q: "The states' share rises by 10 points (up to 35%). What happens to the equal share per state?",
          entity: "perState",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already at 35%)" }),
          why: () => "A higher states' share enlarges the states' pool at the expense of the local pool, so each state's equal share rises unless the states' share is already at its cap.",
        },
        {
          id: "ss-local",
          q: "And the pool left for local governments?",
          entity: "localPool",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — it absorbs the difference", flat: "Stays about the same (already at 35%)" }),
          why: () => "The three shares add to 100%, so shifting points to the states takes them from the local residue; the local pool falls unless the states' share cannot rise further.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "fiscal-federalism",
      title: "Fiscal federalism and vertical sharing",
      source: "Standard government-economics concept",
      gist: "In a federation, revenue is shared vertically between the central government and sub-national tiers, and horizontally among the units within each tier.",
      detail:
        "Vertical sharing decides how a common pool is split between the federal government, states or regions, and local governments. Horizontal sharing decides how each tier's pool is divided among its units — often by a formula mixing equality, population, land area and need. Because the shares are percentages of the same pool, raising one tier's share reduces what is left for the others, and changing the number of units changes each unit's amount without changing the pool itself. This page is a simplified three-tier illustration; actual statutes use specific percentages and weighted formulas.",
      worked: (c) =>
        `Revenue ${c.f("revenue")}: federal pool ${c.f("fedAmount")}, states' pool ${c.f("statesPool")}, local pool ${c.f("localPool")}. Divided equally, each of ${int(c.v("numStates"))} states receives ${c.f("perState")} and each local government about ${c.f("perLga")}.`,
      liveIds: ["fedAmount", "statesPool", "localPool", "perState", "perLga"],
    }),
    noteImport({
      id: "equal-share",
      title: "Equal shares as a baseline formula",
      source: "Past Graph model note",
      gist: "Equal division is the simplest horizontal formula: each unit receives its tier's pool divided by the number of units, ignoring population, area and need.",
      detail:
        "Real allocation formulas rarely divide equally. They often weight population (so larger states get more), equality (a minimum for every unit), land area and social development indicators. Equal division is useful as a baseline because it isolates the arithmetic of pooling and splitting: with a fixed pool, each unit's share is inversely proportional to the number of units, and the same formula applies to local governments independently of population. Revenue per person uses total revenue rather than any one tier and is a rough scale check, not a measure of benefit received.",
      worked: (c) =>
        `With ${int(c.v("numStates"))} states sharing ${c.f("statesPool")}, equal division gives ${c.f("perState")} per state; with ${int(c.v("numLGs"))} local governments sharing ${c.f("localPool")}, each gets about ${c.f("perLga")}. Total revenue per person is ${c.f("perPerson")}.`,
      liveIds: ["perState", "perLga", "perPerson"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Federal pool", value: s.fedAmount, display: `₦${trimmed(s.fedAmount, 0)}bn`, color: C.zest },
      { label: "States' pool", value: s.statesPool, display: `₦${trimmed(s.statesPool, 0)}bn`, color: C.teal },
      { label: "Local pool", value: s.localPool, display: `₦${trimmed(s.localPool, 0)}bn`, color: C.sky },
    ];
    return barScene({
      title: "Vertical split of the revenue pool",
      items,
      fmt: (v) => `₦${trimmed(v, 0)}bn`,
      table: tableOf(c, ["perState", "perLga", "perPerson", "localShare"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 3. Veto override: seats, attendance and the supermajority rule      */
/* ------------------------------------------------------------------ */
const vetoOverride = defineDoc({
  slug: "veto-override",
  title: "Can the legislature override a veto?",
  subject: "government",
  topic: "gov-institutions",
  subtitle: "Opposition seats, attendance and the supermajority threshold in one chamber",
  blurb: "Move the governing party's seats, attendance and the override rule, then see how far the opposition is from the votes needed.",
  about:
    "A teaching model of a legislative veto override in a single chamber. The governing party's share of seats is set as a percentage of the whole chamber; the remaining seats belong to the opposition, which votes to override while the governing party's members vote to sustain the veto. Attendance applies equally to both sides, and an override needs a supermajority of all members (two-thirds or three-fifths of the whole chamber), not just of those present. Votes are rounded to whole members. The model ignores whipping rebels, absences by side, bicameral legislatures and any second chamber; it is about the arithmetic of thresholds and turnout.",
  params: {
    seats: P.num("Chamber seats", 360, 100, 500, 10, (v) => `${int(v)} seats`),
    govShare: P.num("Governing party seats", 45, 20, 70, 1, (v) => `${v.toFixed(0)}%`),
    attendance: P.num("Attendance", 90, 40, 100, 1, (v) => `${v.toFixed(0)}%`),
    rule: P.opt("Override threshold", "twoThirds", ["twoThirds", "threeFifths"], {
      twoThirds: "Two-thirds of all members",
      threeFifths: "Three-fifths of all members",
    }),
  },
  model: (p) => {
    const seats = Math.max(1, Math.round(p.seats));
    const govShare = clamp(p.govShare, 20, 70);
    const attendance = clamp(p.attendance, 40, 100);
    const blocSeats = Math.round((seats * govShare) / 100);
    const oppSeats = seats - blocSeats;
    const presentBloc = Math.round((blocSeats * attendance) / 100);
    const presentOpp = Math.round((oppSeats * attendance) / 100);
    const ratio = p.rule === "threeFifths" ? 3 / 5 : 2 / 3;
    const overrideNeeded = Math.ceil(seats * ratio - 1e-9);
    const overrideMargin = presentOpp - overrideNeeded;
    const overrideShare = (presentOpp / seats) * 100;
    return {
      overrideShare,
      presentOpp,
      overrideNeeded,
      overrideMargin,
      presentBloc,
      blocSeats,
      oppSeats,
      attendance: p.attendance,
      govShare,
      seats,
    };
  },
  entities: {
    overrideShare: { label: "opposition votes as a share of the chamber", fmt: (v) => `${v.toFixed(1)}%` },
    presentOpp: { label: "opposition members present", fmt: (v) => `${int(v)} votes` },
    overrideNeeded: { label: "votes needed to override", fmt: (v) => `${int(v)} votes` },
    overrideMargin: { label: "margin against the override", fmt: (v) => `${signedInt(v)} votes` },
    presentBloc: { label: "governing-party members present", fmt: (v) => `${int(v)} votes` },
    blocSeats: { label: "governing-party seats", fmt: (v) => `${int(v)} seats` },
    oppSeats: { label: "opposition seats", fmt: (v) => `${int(v)} seats` },
    seats: { label: "chamber seats", fmt: (v) => `${int(v)} seats`, param: "seats" },
    govShare: { label: "governing party's seat share", fmt: (v) => `${v.toFixed(0)}%`, param: "govShare" },
    attendance: { label: "attendance", fmt: (v) => `${v.toFixed(0)}%`, param: "attendance" },
  },
  moves: [
    {
      id: "now.votes",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["presentOpp", "overrideNeeded", "overrideMargin"],
      entities: ["oppSeats", "presentOpp", "overrideNeeded", "overrideMargin"],
      say: (c) =>
        `The opposition holds [[#oppSeats]] of the chamber's seats. At [[#attendance]] attendance, [[#presentOpp]] opposition members vote to override, while [[#overrideNeeded]] votes are needed. That leaves a margin of [[#overrideMargin]] — positive means the override succeeds.`,
      unpack: () => [
        "The governing party votes to sustain the veto, so only opposition members count toward an override. Attendance scales both sides equally in this model.",
      ],
    },
    {
      id: "now.chamber",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["blocSeats", "presentBloc", "overrideShare"],
      say: (c) =>
        `The governing party holds [[#blocSeats]] seats and turns out [[#presentBloc]] members. The opposition's override votes amount to [[#overrideShare]] of the whole chamber.`,
    },
    {
      id: "mech.threshold",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["overrideNeeded", "overrideMargin", "seats"],
      say: (c) =>
        `An override needs a supermajority of all [[#seats]] members, not just of those present: [[#overrideNeeded]] votes for the current rule. Because the threshold is fixed by the chamber size, raising attendance only helps the opposition by bringing more of its own members into the division.`,
    },
    {
      id: "mech.share",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["blocSeats", "oppSeats", "overrideMargin"],
      say: (c) =>
        `The size of the governing bloc sets the ceiling on opposition seats. Unless the governing party holds less than the complement of the threshold — under two-thirds, less than one-third of the chamber — even a full turnout of every opposition member falls short.`,
    },
    shapMove("presentOpp", (id) =>
      id === "seats" ? "the chamber size" : id === "govShare" ? "the governing party's seat share" : id === "attendance" ? "attendance" : id === "rule" ? "the override rule" : id
    ),
    {
      id: "claim.gov-down",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["presentOpp"],
      say: (c) => `Cut the governing party's seats by 10 points (not below 20%) and opposition votes at the division would ${c.claim("gov-down-votes")}.`,
    },
    {
      id: "claim.attendance",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["presentOpp"],
      say: (c) => `Raise attendance by 10 points (up to 100%) and opposition votes at the division would ${c.claim("attendance-up-votes")}.`,
    },
    {
      id: "claim.rule",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["overrideNeeded"],
      say: (c) => `Move the threshold to three-fifths and the votes needed to override would ${c.claim("rule-needed")}.`,
    },
  ],
  claims: [
    {
      id: "gov-down-votes",
      label: "Opposition votes present with the governing party 10 points smaller",
      mod: (p) => ({ ...p, govShare: clamp(p.govShare - 10, 20, 70) }),
      measure: (_p, s) => s.presentOpp,
      fmt: (v) => `${int(v)} votes`,
      why: (c) =>
        c.p.govShare <= 20.001
          ? "The governing party's share is already at its 20% floor, so there are no more seats to transfer to the opposition."
          : "Fewer governing-party seats means more opposition seats, and attendance scales up that larger opposition bloc, so more opposition members vote to override.",
    },
    {
      id: "attendance-up-votes",
      label: "Opposition votes present with attendance 10 points higher",
      mod: (p) => ({ ...p, attendance: clamp(p.attendance + 10, 40, 100) }),
      measure: (_p, s) => s.presentOpp,
      fmt: (v) => `${int(v)} votes`,
      why: (c) =>
        c.p.attendance >= 99.999
          ? "Attendance is already at 100%, so every opposition member is already in the chamber."
          : "A higher attendance rate brings a larger share of the opposition's seats into the division, so the number of opposition votes rises.",
    },
    {
      id: "rule-needed",
      label: "Override threshold if the rule changes to three-fifths",
      mod: (p) => ({ ...p, rule: "threeFifths" }),
      measure: (_p, s) => s.overrideNeeded,
      fmt: (v) => `${int(v)} votes`,
      why: (c) =>
        c.p.rule === "threeFifths"
          ? "The chamber already uses the three-fifths threshold, so the votes needed do not change."
          : "Three-fifths (60%) is a lower bar than two-thirds (about 66.7%), so the number of votes needed to override falls.",
    },
  ],
  scenarios: [
    {
      id: "snap-election",
      label: "A snap election swings 15 points",
      hint: "govShare − 15, not below 20%",
      mod: (p) => ({ ...p, govShare: clamp(p.govShare - 15, 20, 70) }),
      predict: [
        {
          id: "se-votes",
          q: "The governing party loses 15 points of seats (not below 20%). What happens to the opposition votes present?",
          entity: "presentOpp",
          opts: dirOpts(0.01, { up: "Rises — a larger opposition turns out", down: "Falls", flat: "Stays about the same (already at the 20% floor)" }),
          why: () => "Seats move from the governing party to the opposition, and the same attendance rate then applies to a larger opposition bloc, so its votes rise unless the floor blocks any further loss.",
        },
        {
          id: "se-margin",
          q: "And the margin for an override?",
          entity: "overrideMargin",
          opts: dirOpts(0.01, { up: "Rises — closer to (or past) the threshold", down: "Falls", flat: "Stays about the same (already at the floor)" }),
          why: () => "The votes needed are fixed by the chamber size and rule, so the margin moves with the opposition votes: more opposition votes shrink the gap and can flip the margin positive.",
        },
      ],
    },
    {
      id: "full-house",
      label: "A full chamber",
      hint: "Attendance 100%",
      mod: (p) => ({ ...p, attendance: 100 }),
      predict: [
        {
          id: "fh-votes",
          q: "Attendance rises to 100%. What happens to the opposition votes?",
          entity: "presentOpp",
          opts: dirOpts(0.01, { up: "Rises — every opposition member is present", down: "Falls", flat: "Stays about the same (already 100%)" }),
          why: () => "With all members present, every opposition seat becomes a vote to override, so opposition votes rise unless attendance was already 100%.",
        },
        {
          id: "fh-needed",
          q: "And the votes needed to override?",
          entity: "overrideNeeded",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — it depends on the whole chamber, not attendance" }),
          why: () => "The rule counts a supermajority of all members, so the number needed is fixed by the chamber size and threshold and does not change with attendance.",
        },
      ],
    },
    {
      id: "lower-bar",
      label: "Lower the override bar",
      hint: "Switch the threshold to three-fifths of all members",
      mod: (p) => ({ ...p, rule: "threeFifths" }),
      predict: [
        {
          id: "lb-needed",
          q: "The threshold changes to three-fifths of all members. What happens to the votes needed to override?",
          entity: "overrideNeeded",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — three-fifths is easier than two-thirds", flat: "Stays about the same (already three-fifths)" }),
          why: () => "Two-thirds is about 66.7% of the chamber and three-fifths is 60%, so the number of votes needed falls unless the rule is already three-fifths.",
        },
        {
          id: "lb-margin",
          q: "And the override margin?",
          entity: "overrideMargin",
          opts: dirOpts(0.01, { up: "Rises — the lower bar helps an override", down: "Falls", flat: "Stays about the same (already three-fifths)" }),
          why: () => "Opposition votes present are unchanged by the rule, so a lower threshold simply reduces the votes needed and raises the margin.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "override-note",
      title: "Veto and legislative override",
      source: "Standard civics description",
      gist: "A executive veto can be overturned by a supermajority of the legislature — commonly two-thirds of members — after which the bill becomes law without assent.",
      detail:
        "In presidential systems the head of state may refuse to sign a bill and return it with objections. Legislatures typically can override that veto by passing the bill again with a supermajority, often two-thirds of all members; some constitutions use three-fifths or other fractions, and some require a majority in each of two chambers. Because the threshold is counted against the whole membership, absent members effectively count against an override. This model looks at one chamber, assumes governing-party members oppose the override and all others support it, and scales turnout equally on both sides.",
      worked: (c) =>
        `The opposition holds ${c.f("oppSeats")} seats and turns out ${c.f("presentOpp")} members at ${c.f("attendance")} attendance, against ${c.f("overrideNeeded")} votes needed. The margin is ${c.f("overrideMargin")}.`,
      liveIds: ["presentOpp", "overrideNeeded", "overrideMargin"],
    }),
    noteImport({
      id: "supermajority-note",
      title: "Why supermajorities change the arithmetic",
      source: "Past Graph model note",
      gist: "A threshold above half makes the status quo easier to defend: the opposition needs more than a simple majority of seats, and every absence makes the target harder to reach.",
      detail:
        "With a simple majority, a party needs just over half the votes cast. A fixed supermajority of all members is harder in two ways: it requires a larger share of seats in the first place, and it does not shrink when attendance falls — a half-empty chamber still needs the same number of votes. In this model the override is possible only when the opposition's present votes reach the fixed threshold, so full attendance is the best case for an override and any drop in attendance widens the shortfall.",
      worked: (c) =>
        `Opposition votes present: ${c.f("presentOpp")}; votes needed: ${c.f("overrideNeeded")}; margin: ${c.f("overrideMargin")}. Opposition votes as a share of the chamber: ${c.f("overrideShare")}.`,
      liveIds: ["presentOpp", "overrideNeeded", "overrideMargin", "overrideShare"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "govShare",
      yEntity: "overrideMargin",
      title: "Override margin as the governing party's seats change",
      xLabel: "governing party's seat share (%)",
      yLabel: "margin (votes)",
      xFmt: (v) => `${v.toFixed(0)}%`,
      yFmt: (v) => signedInt(v),
      tableIds: ["presentOpp", "overrideNeeded", "overrideMargin", "overrideShare"],
      markerLabel: `now ${signedInt(s.overrideMargin)} votes`,
      guides: [{ axis: "y", at: 0, label: "threshold", color: C.teal }],
    }),
});

export const governmentDocs = [electionSeats, federalAllocation, vetoOverride];
