import type { RoleScenario } from "./roleplay-feed";

/**
 * More authored branching worlds that ride the regular snap feed beside the
 * question bank. Each move is deterministic and changes meters, parties or
 * facts; no model call, no randomness.
 */

const REVENUE_SHARING: RoleScenario = {
  id: "revenue-sharing",
  title: "The revenue-sharing stalemate",
  subject: "government",
  topic: "gov-federalism",
  kicker: "Government · Federalism & revenue allocation",
  setting: "chamber",
  protagonist: { name: "You", role: "Chair of the allocation committee" },
  premise:
    "Oil revenue has fallen for two quarters. States demand a larger share, local governments say they are starved, and the Federal Government must still fund defence and debt service. Chair the meeting and find a formula the three tiers can defend.",
  target:
    "Agree a transparent revenue-sharing formula that keeps every tier solvent and survives legal and public scrutiny.",
  start: "opening",
  meters: [
    { key: "federal", label: "Federal capacity", start: 60, hint: "Funds left for defence, debt service and national projects." },
    { key: "states", label: "State confidence", start: 45, hint: "How far the states trust the allocation." },
    { key: "councils", label: "Local government", start: 32, hint: "Funding that actually reaches the grassroots." },
  ],
  parties: [
    {
      id: "finance",
      name: "Ministry of Finance",
      role: "Federal Government",
      agenda: "Protect federal obligations and debt service first.",
      color: "#c8f55b",
      start: 58,
    },
    {
      id: "governors",
      name: "Governors' Forum",
      role: "State governments",
      agenda: "A larger, predictable share for the states.",
      color: "#ff7a33",
      start: 42,
    },
    {
      id: "councils",
      name: "Council treasurers",
      role: "Local governments",
      agenda: "Direct funding for councils, not a promise that stops at the state capital.",
      color: "#7ad7f0",
      start: 34,
    },
  ],
  nodes: [
    {
      id: "opening",
      title: "Opening position",
      prompt:
        "The meeting opens with a shortfall and three tiers already arguing. What framework do you table first?",
      choices: [
        {
          id: "publish-first",
          label: "Publish the verified revenue figures and apply the vertical split set by law",
          hint: "Transparent numbers, lawful first split",
          next: "vertical",
          quality: "sound",
          effects: {
            meters: { federal: 4, states: 8, councils: 4 },
            parties: { finance: 4, governors: 8, councils: 6 },
            factsAdd: ["transparent-start"],
          },
          reactions: [
            { partyId: "finance", mood: "pleased", line: "Facts first — that is how a federation settles accounts." },
            { partyId: "governors", mood: "pleased", line: "At least now we are arguing over real numbers." },
            { partyId: "councils", mood: "uneasy", line: "Good start — but councils still need a guaranteed share." },
          ],
          world:
            "The verified revenue figures go up on the screen. The room settles: everyone can see what is actually in the account before the split begins.",
          feedback:
            "Starting from published figures and the lawful vertical split builds credibility. A federal allocation is first divided vertically between the three tiers before the states' share is shared horizontally.",
        },
        {
          id: "promise-all",
          label: "Promise every tier more than the account currently holds",
          hint: "A popular promise with no revenue behind it",
          next: "overspend",
          quality: "wrong",
          effects: {
            meters: { federal: -16, states: 4, councils: 4 },
            parties: { finance: -14, governors: 4, councils: 2 },
            factsAdd: ["unfunded-promise"],
          },
          reactions: [
            { partyId: "finance", mood: "angry", line: "You cannot allocate money that is not in the account." },
            { partyId: "governors", mood: "uneasy", line: "Promises are easy; cash is the test." },
            { partyId: "councils", mood: "uneasy", line: "We have heard big numbers before." },
          ],
          world:
            "The room applauds for a moment, then the Finance Ministry reads the closing balance aloud. The promise cannot be paid.",
          feedback:
            "Allocation must follow available revenue and constitutional obligations. Promising more than the account holds creates arrears and destroys trust in the formula.",
        },
        {
          id: "defer",
          label: "Avoid the hard choices and defer the allocation to next quarter",
          hint: "Delay — the shortfall does not wait",
          next: "delay",
          quality: "costly",
          effects: {
            meters: { federal: 2, states: -10, councils: -10 },
            parties: { governors: -8, councils: -10, finance: 4 },
            factsAdd: ["delayed"],
          },
          reactions: [
            { partyId: "finance", mood: "uneasy", line: "Delay keeps the federal books open, for now." },
            { partyId: "governors", mood: "angry", line: "States cannot pay salaries on a postponed formula." },
            { partyId: "councils", mood: "angry", line: "Waiting means our primary schools stay shut." },
          ],
          world:
            "The meeting is adjourned without a formula. State treasuries issue alerts; some councils miss a payroll.",
          feedback:
            "Delay pushes the adjustment into the next quarter when revenue may be even lower. It protects the federal books only briefly and starves the lower tiers.",
        },
      ],
    },
    {
      id: "vertical",
      title: "The vertical split",
      prompt:
        "The lawful vertical split is on the table. The Federal Government says it cannot go lower; the states say their costs have risen. What do you defend?",
      choices: [
        {
          id: "keep-vertical",
          label: "Keep the vertical split by law, then open the horizontal formula to evidence",
          hint: "Respect the law, argue with data",
          next: "horizontal",
          quality: "sound",
          effects: {
            meters: { federal: 5, states: 6, councils: 4 },
            parties: { finance: 6, governors: 4, councils: 4 },
            factsAdd: ["lawful-vertical"],
          },
          reactions: [
            { partyId: "finance", mood: "pleased", line: "The federal share stays protected for debt service." },
            { partyId: "governors", mood: "uneasy", line: "We still want a fairer horizontal share." },
            { partyId: "councils", mood: "pleased", line: "At least the law is not being rewritten in a hurry." },
          ],
          world:
            "The vertical split stands. The argument moves to how the states' share is divided among the 36 states and the FCT.",
          feedback:
            "The vertical share is set by the revenue allocation law. The credible way to change outcomes is the horizontal formula, which must use recognised factors such as equality, population, land mass, terrain and internally generated revenue.",
        },
        {
          id: "cut-councils",
          label: "Take the local governments' share to protect federal projects",
          hint: "Shifts the shortfall onto the grassroots",
          next: "cut-councils",
          quality: "wrong",
          effects: {
            meters: { federal: 6, states: 2, councils: -26 },
            parties: { finance: 6, governors: 2, councils: -22 },
            factsAdd: ["cut-councils"],
          },
          reactions: [
            { partyId: "finance", mood: "uneasy", line: "That buys room, but it may not be lawful." },
            { partyId: "councils", mood: "angry", line: "Local governments are a constitutional tier, not a spare budget line." },
            { partyId: "governors", mood: "uneasy", line: "You are pushing a crisis down to the villages." },
          ],
          world:
            "Council treasurers walk out. Primary schools and rural health posts feel the cut first.",
          feedback:
            "Local governments are a constitutionally recognised tier with statutory allocations. Cutting their share to close a federal gap is both politically explosive and legally vulnerable.",
        },
        {
          id: "flat-share",
          label: "Give every state an equal flat share and ignore population and terrain",
          hint: "Equality is only one factor",
          next: "flat",
          quality: "costly",
          effects: {
            meters: { federal: 2, states: -10, councils: 2 },
            parties: { governors: -8, finance: 2, councils: 2 },
            factsAdd: ["flat-ignored-factors"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "A state with many classes and bad roads gets the same as a small one?" },
            { partyId: "finance", mood: "uneasy", line: "Equality alone will be challenged." },
            { partyId: "councils", mood: "uneasy", line: "Where does this leave the councils?" },
          ],
          world:
            "A flat share looks simple, then the populous states calculate what they would lose and reject it outright.",
          feedback:
            "Equality is one factor in the horizontal formula, not the whole formula. Population, land mass, terrain and internally generated revenue balance it so that need and effort are reflected.",
        },
      ],
    },
    {
      id: "horizontal",
      title: "The horizontal formula",
      prompt:
        "Now the states' share is on the table. What allocation formula will you publish in the communiqué?",
      choices: [
        {
          id: "five-factors",
          label: "Publish a formula using equality, population, land mass, terrain and internally generated revenue",
          hint: "Recognised factors, transparent weights",
          next: "ending",
          quality: "sound",
          effects: {
            meters: { federal: 2, states: 14, councils: 10 },
            parties: { finance: 4, governors: 10, councils: 8 },
            factsAdd: ["fair-formula"],
          },
          reactions: [
            { partyId: "governors", mood: "pleased", line: "A formula we can explain to our assemblies." },
            { partyId: "councils", mood: "pleased", line: "Now write our share into the same document." },
            { partyId: "finance", mood: "pleased", line: "Transparent weights are easier to defend than backroom deals." },
          ],
          world:
            "The formula is published with every factor and weight. States with large populations and difficult terrain see why their shares differ — and no one can claim the figures were hidden.",
          feedback:
            "Horizontal allocation is legally required to reflect recognised factors: equality, population, land mass, terrain and internally generated revenue. Publishing the weights lets the public test the numbers.",
        },
        {
          id: "party-loyalty",
          label: "Allocate the states' share according to party loyalty",
          hint: "Political reward has no legal basis",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -4, states: -20, councils: -4 },
            parties: { finance: -4, governors: -14, councils: -6 },
            factsAdd: ["loyalty"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "Allocation is a constitutional matter, not a party register." },
            { partyId: "councils", mood: "angry", line: "Our councils did not join a political party to get their share." },
            { partyId: "finance", mood: "uneasy", line: "This will not survive a court challenge." },
          ],
          world:
            "Opposition states reject the communiqué and head to court. The formula loses all legitimacy.",
          feedback:
            "Revenue allocation must rest on constitutional factors, not political loyalty. Partisan allocation is arbitrary and invites immediate litigation.",
        },
        {
          id: "leave-councils-out",
          label: "Let the governor decide how much of the state share goes to councils",
          hint: "Leaves grassroots funding to goodwill",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { federal: 2, states: 4, councils: -12 },
            parties: { finance: 2, governors: 4, councils: -14 },
            factsAdd: ["no-direct"],
          },
          reactions: [
            { partyId: "councils", mood: "angry", line: "We have seen that film before — the money stops at the state capital." },
            { partyId: "governors", mood: "pleased", line: "The state needs flexibility." },
            { partyId: "finance", mood: "uneasy", line: "Will the councils actually receive it?" },
          ],
          world:
            "The communiqué leaves councils at the governors' discretion. Some get paid; many do not.",
          feedback:
            "Local government allocations are constitutionally distinct and should be paid directly to democratically elected councils. Leaving the share to a state governor's discretion weakens the third tier.",
        },
      ],
    },
    {
      id: "overspend",
      title: "An unfunded promise",
      prompt: "The figures are read aloud and the account cannot cover what you promised. How do you recover?",
      choices: [
        {
          id: "retract-publish",
          label: "Admit the error, publish the verified figures and restart from the vertical split",
          hint: "Rebuild credibility with facts",
          next: "vertical",
          quality: "costly",
          effects: {
            meters: { federal: -2, states: 6 },
            parties: { finance: 2, governors: 4 },
            factsAdd: ["recovered-from-false-start"],
          },
          reactions: [
            { partyId: "finance", mood: "pleased", line: "Correcting the record is better than borrowing to hide it." },
            { partyId: "governors", mood: "uneasy", line: "We will remember that opening promise." },
            { partyId: "councils", mood: "uneasy", line: "Show us the verified figures." },
          ],
          world:
            "You withdraw the promise on the record. The room is sceptical but returns to the actual revenue figures.",
          feedback:
            "Correcting an over-promise early limits the damage. Allocation must follow verified revenue; a public correction rebuilds enough trust to continue.",
        },
        {
          id: "borrow-gap",
          label: "Borrow to cover the promise and sort it out later",
          hint: "Debt on top of a shortfall",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -18, states: 4, councils: 2 },
            parties: { finance: -16, governors: 4, councils: 2 },
            factsAdd: ["borrowed"],
          },
          reactions: [
            { partyId: "finance", mood: "angry", line: "You are borrowing to pay for a sentence you should not have spoken." },
            { partyId: "governors", mood: "uneasy", line: "Debt service will crowd out next year's allocation." },
            { partyId: "councils", mood: "uneasy", line: "We will pay for this later." },
          ],
          world:
            "The promise is paid with debt. Debt service swallows next quarter's allocation.",
          feedback:
            "Borrowing to finance an unfunded recurrent promise raises debt service and eats future allocations. It treats a communication mistake as a long-term fiscal problem.",
        },
        {
          id: "blame-tier",
          label: "Blame one tier for the shortfall and refuse to reconvene",
          hint: "Walk away from the table",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -8, states: -10, councils: -8 },
            parties: { finance: -6, governors: -10, councils: -10 },
            factsAdd: ["walked-out"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "You called us here to blame us?" },
            { partyId: "finance", mood: "angry", line: "No formula, no lawful disbursement." },
            { partyId: "councils", mood: "angry", line: "Everyone loses while the meeting stays shut." },
          ],
          world:
            "The meeting collapses without a formula. Allocations freeze and every tier dips into arrears.",
          feedback:
            "Walking away from the allocation committee cannot produce a lawful formula. The shortfall still has to be shared by agreement under the law.",
        },
      ],
    },
    {
      id: "delay",
      title: "A postponed formula",
      prompt: "The postponement has hurt the lower tiers. What do you do now?",
      choices: [
        {
          id: "reconvene",
          label: "Reconvene immediately with verified figures and settle the vertical split",
          hint: "Face the numbers now",
          next: "vertical",
          quality: "costly",
          effects: {
            meters: { federal: -2, states: 5, councils: 6 },
            parties: { finance: 2, governors: 4, councils: 6 },
            factsAdd: ["late"],
          },
          reactions: [
            { partyId: "finance", mood: "uneasy", line: "The numbers have not improved, but we can proceed." },
            { partyId: "governors", mood: "uneasy", line: "Late is better than never." },
            { partyId: "councils", mood: "pleased", line: "Back to the table — now." },
          ],
          world:
            "The committee reconvenes. The delay has cost some trust, but the meeting gets back to the lawful split.",
          feedback:
            "Reconvening ends the uncertainty. The delay still cost lower tiers income, so the room starts with less confidence.",
        },
        {
          id: "decree",
          label: "Impose a formula by decree without the committee or the law",
          hint: "Order instead of agreement",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -8, states: -18, councils: -10 },
            parties: { finance: -8, governors: -16, councils: -12 },
            factsAdd: ["imposed"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "You have no power to rewrite allocation by fiat." },
            { partyId: "councils", mood: "angry", line: "Back to court." },
            { partyId: "finance", mood: "uneasy", line: "This is legally fragile." },
          ],
          world:
            "The formula is rejected as unlawful. The dispute moves to court and the stalemate continues.",
          feedback:
            "Revenue allocation rests on law and negotiation, not unilateral decree. Imposing a formula bypasses the constitutional process and collapses in court.",
        },
        {
          id: "wait-oil",
          label: "Keep waiting until oil prices recover on their own",
          hint: "Hope is not a formula",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -12, states: -18, councils: -18 },
            parties: { finance: -10, governors: -14, councils: -18 },
            factsAdd: ["waited-oil"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "States cannot run on hope." },
            { partyId: "councils", mood: "angry", line: "Schools are closed while we wait." },
            { partyId: "finance", mood: "angry", line: "The accounts do not wait for oil prices." },
          ],
          world:
            "Oil prices stay low for another quarter. Arrears pile up across all three tiers.",
          feedback:
            "Waiting for oil prices leaves the allocation frozen and arrears growing. Revenue shortfalls need a lawful, timely split based on what is available now.",
        },
      ],
    },
    {
      id: "cut-councils",
      title: "The councils push back",
      prompt: "Council treasurers have walked out over the cut. How do you respond?",
      choices: [
        {
          id: "restore-councils",
          label: "Restore the councils' statutory share and return to the vertical split",
          hint: "Repair the third tier",
          next: "vertical",
          quality: "costly",
          effects: {
            meters: { federal: -4, states: 4, councils: 14 },
            parties: { finance: -2, governors: 2, councils: 12 },
            factsAdd: ["repaired-councils"],
          },
          reactions: [
            { partyId: "councils", mood: "pleased", line: "Back to the table — and back to the law." },
            { partyId: "finance", mood: "uneasy", line: "The money will have to come from somewhere." },
            { partyId: "governors", mood: "pleased", line: "At least the meeting can continue." },
          ],
          world:
            "Council treasurers return. The committee accepts that the third tier's share cannot be used as a cushion.",
          feedback:
            "Restoring the councils' statutory share respects the constitutional three-tier structure. The budget pressure remains, so the committee must face it honestly.",
        },
        {
          id: "hold-cuts",
          label: "Hold the cuts and threaten to suspend council accounts",
          hint: "Escalate against the third tier",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -8, states: -8, councils: -22 },
            parties: { finance: -6, governors: -8, councils: -18 },
            factsAdd: ["cut-councils"],
          },
          reactions: [
            { partyId: "councils", mood: "angry", line: "See you in court." },
            { partyId: "governors", mood: "angry", line: "This has become a constitutional fight." },
            { partyId: "finance", mood: "angry", line: "You are not making this easier." },
          ],
          world:
            "The councils sue the Federal Government and the allocation formula is frozen.",
          feedback:
            "Threatening a constitutional tier with suspended accounts turns a fiscal shortfall into a legal crisis and freezes the allocation process.",
        },
      ],
    },
    {
      id: "flat",
      title: "The flat share fails",
      prompt: "Populous states have rejected the flat share. What do you do?",
      choices: [
        {
          id: "reopen-factors",
          label: "Reopen the horizontal debate using all recognised factors",
          hint: "Fix the formula with evidence",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { federal: 2, states: 10, councils: 4 },
            parties: { finance: 2, governors: 8, councils: 4 },
            factsAdd: ["fixed-formula"],
          },
          reactions: [
            { partyId: "governors", mood: "pleased", line: "Now every state recognises the factors." },
            { partyId: "finance", mood: "pleased", line: "A formula with a legal foundation." },
            { partyId: "councils", mood: "uneasy", line: "And our share must be written in too." },
          ],
          world:
            "The committee reopens the formula with population, land mass, terrain, equality and internal revenue on the table.",
          feedback:
            "Reopening the horizontal formula with all recognised factors rescues the agreement, though the detour cost time and trust.",
        },
        {
          id: "force-flat",
          label: "Force the flat share through and ignore the objections",
          hint: "Vote it through without consensus",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { federal: -6, states: -18, councils: -4 },
            parties: { finance: -4, governors: -16, councils: -4 },
            factsAdd: ["imposed-flat"],
          },
          reactions: [
            { partyId: "governors", mood: "angry", line: "We will challenge this in court." },
            { partyId: "councils", mood: "angry", line: "The whole formula is in disrepute." },
            { partyId: "finance", mood: "uneasy", line: "This cannot be defended." },
          ],
          world:
            "States sue and the flat formula is struck down. The allocation stalls again.",
          feedback:
            "A flat share ignores population, land mass, terrain and internally generated revenue, so forcing it through invites litigation and blocks payment.",
        },
      ],
    },
    {
      id: "ending",
      title: "The communiqué",
      prompt: "The meeting closes.",
      choices: [],
      ending: true,
    },
  ],
  outcomes: [
    {
      id: "won",
      status: "won",
      when: (s) =>
        s.facts.includes("fair-formula") &&
        s.facts.includes("lawful-vertical") &&
        !s.facts.includes("cut-councils") &&
        !s.facts.includes("loyalty") &&
        s.meters.federal >= 45 &&
        s.meters.states >= 55 &&
        s.meters.councils >= 45,
      heading: "A formula the federation can defend.",
      body: "The vertical split followed the law, the horizontal formula was published with recognised factors, and all three tiers can explain their shares to the people they serve. Transparency lowered the temperature and left room for the councils.",
    },
    {
      id: "partial",
      status: "partial",
      when: (s) =>
        !s.facts.includes("loyalty") &&
        !s.facts.includes("imposed") &&
        !s.facts.includes("imposed-flat") &&
        !s.facts.includes("borrowed") &&
        !s.facts.includes("cut-councils") &&
        !s.facts.includes("waited-oil") &&
        !s.facts.includes("walked-out"),
      heading: "A workable deal, with scars.",
      body: "A lawful allocation is agreed, but the formula or the route to it left a tier underfunded or a dispute half-healed. Another round should publish the factors in full and guarantee each tier's statutory share on time.",
    },
    {
      id: "lost",
      status: "lost",
      when: () => true,
      heading: "The stalemate wins.",
      body: "The formula was not built on verified revenue and lawful factors. Courts, arrears or unilateral decisions have frozen the allocation. Reopen the meeting: publish the figures, respect the vertical split by law, and use the recognised factors in the horizontal formula.",
    },
  ],
};

const ARMYWORM_FIELD: RoleScenario = {
  id: "armyworm-field",
  title: "The fall armyworm field",
  subject: "agric",
  topic: "agr-pests",
  kicker: "Agric · Crop protection & pests",
  setting: "farm",
  protagonist: { name: "You", role: "Agricultural extension officer" },
  premise:
    "A farmer's young maize shows ragged holes and sawdust-like frass deep in the whorls. Fall armyworm is suspected and a neighbour advises daily spraying with the strongest insecticide on the shelf. Scout the field, choose a treatment and protect the harvest, budget and environment.",
  target:
    "Bring the fall armyworm infestation under control while keeping the crop, the farmer's budget and the water safe.",
  start: "scout",
  meters: [
    { key: "crop", label: "Crop health", start: 52, hint: "How much of the maize stand stays productive." },
    { key: "budget", label: "Farmer's budget", start: 55, hint: "Money left for inputs and the next planting." },
    { key: "safety", label: "Water & beneficials", start: 60, hint: "Stream safety, pollinators and natural enemies." },
    { key: "knowhow", label: "Farmer's know-how", start: 40, hint: "Can the farmer keep scouting and treating correctly?" },
  ],
  parties: [
    {
      id: "farmer",
      name: "Mallam Musa",
      role: "Maize farmer",
      agenda: "Save the harvest without spending next season's budget.",
      color: "#c8f55b",
      start: 48,
    },
    {
      id: "dealer",
      name: "Auntie Bisi",
      role: "Agro-input dealer",
      agenda: "Sell the strongest insecticide on the shelf.",
      color: "#ff7a33",
      start: 46,
    },
    {
      id: "water",
      name: "Village water committee",
      role: "Stream users downstream",
      agenda: "Keep pesticides out of the stream and protect bees.",
      color: "#7ad7f0",
      start: 44,
    },
  ],
  nodes: [
    {
      id: "scout",
      title: "The first visit",
      prompt:
        "Mallam Musa wants to spray the whole field this afternoon. What do you do first?",
      choices: [
        {
          id: "scout-five",
          label: "Scout five spots across the field, inspect whorls for larvae and frass, and estimate damage",
          hint: "Assess before you spray",
          next: "threshold",
          quality: "sound",
          effects: {
            meters: { crop: 6, budget: 4, safety: 5, knowhow: 10 },
            parties: { farmer: 8, dealer: -2, water: 4 },
            factsAdd: ["scouted-first"],
          },
          reactions: [
            { partyId: "farmer", mood: "pleased", line: "Show me what to look for in the whorl." },
            { partyId: "dealer", mood: "uneasy", line: "Scouting does not sell a spray, but go ahead." },
            { partyId: "water", mood: "pleased", line: "Measure first — that keeps spray out of the stream." },
          ],
          world:
            "In five stops you find 2–3 larvae per plant and fresh frass in about a third of the whorls. The field is infested, but you also see ladybirds, black ants and spiders at work.",
          feedback:
            "Scouting before spraying finds the real pest, measures whether numbers cross the action threshold, and shows which natural enemies are already helping. Spraying blind wastes money and kills beneficials.",
        },
        {
          id: "spray-blind",
          label: "Spray the whole farm immediately with the strongest insecticide",
          hint: "Broadcast spray, no scouting",
          next: "spray-all",
          quality: "costly",
          effects: {
            meters: { crop: 4, budget: -18, safety: -18, knowhow: -4 },
            parties: { farmer: 2, dealer: 12, water: -14 },
            factsAdd: ["broadcast"],
          },
          reactions: [
            { partyId: "farmer", mood: "uneasy", line: "That was a big part of my budget." },
            { partyId: "dealer", mood: "pleased", line: "That is the strongest one; you will need refills." },
            { partyId: "water", mood: "angry", line: "Nobody checked the wind or the stream." },
          ],
          world:
            "The field is soaked. The spray costs a third of the budget, bees drop in the rows, and many larvae survive deep in the whorls.",
          feedback:
            "Broadcast spraying without scouting wastes money, kills pollinators and natural enemies, and often misses larvae sheltered in the whorl or under the leaf.",
        },
        {
          id: "wait-harvest",
          label: "Do nothing and hope the plants grow out of it",
          hint: "Wait and see",
          next: "wait",
          quality: "wrong",
          effects: {
            meters: { crop: -14, budget: 2, safety: 2, knowhow: -4 },
            parties: { farmer: -10, dealer: -2, water: 2 },
            factsAdd: ["waited"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "While we wait, they are eating my seedlings." },
            { partyId: "dealer", mood: "uneasy", line: "By the time you come back it will be worse." },
            { partyId: "water", mood: "uneasy", line: "Ignoring it is not a plan either." },
          ],
          world:
            "Two weeks later the whorls are shredded and the larvae have moved to neighbouring rows.",
          feedback:
            "Fall armyworm can destroy young maize quickly. Waiting lets the population grow and spread, and harvest losses far exceed the cost of scouting and targeted control.",
        },
      ],
    },
    {
      id: "threshold",
      title: "Above the threshold",
      prompt:
        "Scouting finds 2–3 larvae per plant on about 30% of the crop — above the early-season action threshold. What treatment do you recommend?",
      choices: [
        {
          id: "targeted",
          label: "Hand-pick or crush badly affected whorls where practical, then apply a recommended product at the label rate targeted at larvae",
          hint: "Targeted, label-rate treatment",
          next: "followup",
          quality: "sound",
          effects: {
            meters: { crop: 14, budget: -6, safety: 6, knowhow: 8 },
            parties: { farmer: 10, dealer: -2, water: 4 },
            factsAdd: ["targeted-treatment"],
          },
          reactions: [
            { partyId: "farmer", mood: "pleased", line: "So I only spray where the larvae are, at the right dose?" },
            { partyId: "water", mood: "pleased", line: "Label rate and a calm day — that protects the stream." },
            { partyId: "dealer", mood: "uneasy", line: "One product at the label rate? That is a small sale." },
          ],
          world:
            "The targeted spray plus hand removal knocks back the larvae. Most natural enemies survive, and the farmer understands the label rate.",
          feedback:
            "Above the threshold, integrate methods: remove heavily infested plants where practical, use a recommended product at the label rate, target the larvae where they feed, and avoid spraying in wind or near water.",
        },
        {
          id: "cocktail",
          label: "Mix three insecticides together at double the label rate",
          hint: "More is not better",
          next: "cocktail",
          quality: "wrong",
          effects: {
            meters: { crop: 4, budget: -20, safety: -24, knowhow: -8 },
            parties: { farmer: -6, dealer: 8, water: -18 },
            factsAdd: ["cocktail"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "That costs more than the harvest is worth." },
            { partyId: "water", mood: "angry", line: "That mix will poison the stream and the bees." },
            { partyId: "dealer", mood: "pleased", line: "Three bottles sold at once." },
          ],
          world:
            "The cocktail costs a fortune, burns leaf edges, kills beneficial insects, and the surviving larvae are no fewer.",
          feedback:
            "Mixing products at above-label rates is unsafe, illegal and wasteful. It raises residues, harms people and beneficials, speeds up resistance, and does not fix the underlying infestation.",
        },
        {
          id: "edges-only",
          label: "Spray only the field edges because that is where you first saw damage",
          hint: "Treat the whole scout result, not the first row",
          next: "edges",
          quality: "costly",
          effects: {
            meters: { crop: -4, budget: -4, knowhow: 2 },
            parties: { farmer: -4, dealer: -2, water: 2 },
            factsAdd: ["edges-only"],
          },
          reactions: [
            { partyId: "farmer", mood: "uneasy", line: "The larvae are in the middle too." },
            { partyId: "water", mood: "pleased", line: "Less spray is safer — if it works." },
            { partyId: "dealer", mood: "uneasy", line: "You will be back for another bottle." },
          ],
          world:
            "Edge rows are treated, but larvae deep in the field keep feeding and re-infest the edges within days.",
          feedback:
            "Fall armyworm larvae shelter deep in the whorl, not only on the edges. A partial spray leaves the population intact and forces a second purchase.",
        },
      ],
    },
    {
      id: "followup",
      title: "One week later",
      prompt:
        "The larvae are down to one or two per plant and the crop is greening. What completes the management plan?",
      choices: [
        {
          id: "re-scout-rotate",
          label: "Re-scout weekly, rotate the active ingredient if another spray is needed, and keep records of pests and natural enemies",
          hint: "Monitor, rotate, record",
          next: "ending",
          quality: "sound",
          effects: {
            meters: { crop: 10, budget: 5, safety: 6, knowhow: 14 },
            parties: { farmer: 12, dealer: -2, water: 6 },
            factsAdd: ["good-plan"],
          },
          reactions: [
            { partyId: "farmer", mood: "pleased", line: "I can check the field myself every week." },
            { partyId: "water", mood: "pleased", line: "Fewer sprays and careful records." },
            { partyId: "dealer", mood: "uneasy", line: "A different active ingredient next time, not the same bottle forever." },
          ],
          world:
            "Mallam Musa writes the scouting dates on a board in the store. The maize stand recovers, beneficials return, and the spend stays under control.",
          feedback:
            "Scouting, rotating active ingredients and keeping records slows resistance and keeps beneficial insects. The farmer leaves with a skill, not just a bottle.",
        },
        {
          id: "spray-daily",
          label: "Spray every day for two weeks whether or not larvae are present",
          hint: "Calendar spraying, no monitoring",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { crop: 2, budget: -16, safety: -20, knowhow: -8 },
            parties: { farmer: -8, dealer: 8, water: -14 },
            factsAdd: ["overuse"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "My budget cannot carry two weeks of spray." },
            { partyId: "water", mood: "angry", line: "All that spray runs into our stream." },
            { partyId: "dealer", mood: "pleased", line: "Another carton, every week." },
          ],
          world:
            "The calendar spray drains the budget, kills natural enemies and leaves residues. The larvae return anyway.",
          feedback:
            "Calendar spraying wastes money and destroys the natural enemies that control armyworm between outbreaks. It also speeds resistance and contaminates water.",
        },
      ],
    },
    {
      id: "spray-all",
      title: "After the broadcast spray",
      prompt:
        "You arrive and find the field soaked, bees dead and the budget hit. What is the recovery move?",
      choices: [
        {
          id: "stop-and-scout",
          label: "Stop spraying, scout the field properly and switch to a targeted treatment only if numbers justify it",
          hint: "Recover with evidence",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { crop: 4, budget: -4, safety: 6, knowhow: 8 },
            parties: { farmer: 4, dealer: -4, water: 6 },
            factsAdd: ["recovered"],
          },
          reactions: [
            { partyId: "farmer", mood: "uneasy", line: "So I wasted the first money." },
            { partyId: "water", mood: "pleased", line: "At least the next decision will be measured." },
            { partyId: "dealer", mood: "uneasy", line: "I preferred the old plan." },
          ],
          world:
            "The farmer stops spraying. A proper scout shows where larvae remain, and a narrow targeted treatment saves most of the stand.",
          feedback:
            "Stopping an unnecessary broadcast and going back to scouting limits the loss. The farmer paid tuition this season but learns a safer method for the next.",
        },
        {
          id: "add-more",
          label: "Add a second insecticide on top of the first to be sure",
          hint: "Stack sprays instead of scouting",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { crop: -2, budget: -16, safety: -22, knowhow: -6 },
            parties: { farmer: -10, dealer: 8, water: -16 },
            factsAdd: ["cocktail"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "Now you want me to buy more?" },
            { partyId: "water", mood: "angry", line: "Our stream is turning into a chemical dump." },
            { partyId: "dealer", mood: "pleased", line: "One more product should do it." },
          ],
          world:
            "Stacked sprays raise costs and residues while the larvae keep feeding in sheltered whorls.",
          feedback:
            "Adding more product without scouting does not fix the first mistake. It raises residues, costs and resistance risk while harming water and beneficials.",
        },
      ],
    },
    {
      id: "wait",
      title: "The infestation spreads",
      prompt: "Larvae are now in most rows and the seedlings are badly damaged. How do you respond?",
      choices: [
        {
          id: "late-action",
          label: "Scout now, remove the worst-damaged plants and treat remaining larvae with a recommended targeted product",
          hint: "Act now, contain the spread",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { crop: 8, budget: -8, safety: 4, knowhow: 8 },
            parties: { farmer: 2, dealer: -2, water: 4 },
            factsAdd: ["late-save"],
          },
          reactions: [
            { partyId: "farmer", mood: "uneasy", line: "We lost time, but maybe most of the field can still fill." },
            { partyId: "water", mood: "pleased", line: "Targeted at last — keep it away from the stream." },
            { partyId: "dealer", mood: "uneasy", line: "One targeted product." },
          ],
          world:
            "The salvage treatment stops the spread on the remaining plants, though yield will not reach the full potential.",
          feedback:
            "Acting late still saves yield but costs more and leaves a thinner stand. Regular scouting would have found the outbreak while it was cheaper to contain.",
        },
        {
          id: "keep-waiting",
          label: "Keep waiting; harvest is not far away",
          hint: "Another week of hoping",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { crop: -24, budget: 0, safety: 0, knowhow: -8 },
            parties: { farmer: -18, dealer: 0, water: 0 },
            factsAdd: ["lost-crop"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "The stalks are gone before harvest." },
            { partyId: "dealer", mood: "uneasy", line: "It is too late for a spray now." },
            { partyId: "water", mood: "uneasy", line: "A lost harvest is not good for the village either." },
          ],
          world:
            "By harvest, most whorls are destroyed and the cobs are thin. The farmer loses a large share of the expected yield.",
          feedback:
            "Fall armyworm feeds on whorls and cobs until harvest. Delaying control destroys the yield potential; a timely targeted response was needed.",
        },
      ],
    },
    {
      id: "cocktail",
      title: "The burned field",
      prompt: "The over-strength mix burned leaf edges and killed the natural enemies. What now?",
      choices: [
        {
          id: "reset-plan",
          label: "Stop the mixture, re-scout and restart with a label-rate targeted product, protecting natural enemies",
          hint: "Reset to the label",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { crop: 4, budget: -6, safety: 6, knowhow: 6 },
            parties: { farmer: 2, dealer: -4, water: 6 },
            factsAdd: ["recovered"],
          },
          reactions: [
            { partyId: "farmer", mood: "uneasy", line: "I should have stuck to one product at the label rate." },
            { partyId: "water", mood: "pleased", line: "Good — keep the next spray away from the stream." },
            { partyId: "dealer", mood: "uneasy", line: "I still have the three-pack on the shelf." },
          ],
          world:
            "The mixture stops. A corrected label-rate treatment saves part of the crop, though the wasted bottles are a real loss.",
          feedback:
            "Resetting to the label rate and targeting larvae limits further damage. The cost of the discarded mixture and the lost beneficials cannot be recovered.",
        },
        {
          id: "double-down",
          label: "Add a fourth product to fix the problem",
          hint: "More product, more risk",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { crop: -8, budget: -18, safety: -24, knowhow: -8 },
            parties: { farmer: -14, dealer: 8, water: -18 },
            factsAdd: ["overuse"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "No more bottles. The leaves are already burnt." },
            { partyId: "water", mood: "angry", line: "The stream cannot take any more." },
            { partyId: "dealer", mood: "pleased", line: "One more sale?" },
          ],
          world:
            "More product burns what is left of the crop and contaminates the water. The field yields badly.",
          feedback:
            "Adding more chemicals cannot undo over-application. It compounds residues, poisoning risk and cost while driving resistance.",
        },
      ],
    },
    {
      id: "edges",
      title: "The patch that came back",
      prompt: "Larvae are back in the centre rows. What do you do?",
      choices: [
        {
          id: "treat-all",
          label: "Re-scout the whole field and treat above-threshold spots with a recommended label-rate product",
          hint: "Follow the scouting result",
          next: "ending",
          quality: "costly",
          effects: {
            meters: { crop: 10, budget: -8, safety: 2, knowhow: 8 },
            parties: { farmer: 4, dealer: -2, water: 2 },
            factsAdd: ["recovered"],
          },
          reactions: [
            { partyId: "farmer", mood: "pleased", line: "Treat the real spots this time." },
            { partyId: "water", mood: "uneasy", line: "Keep it targeted." },
            { partyId: "dealer", mood: "uneasy", line: "One more bottle, done properly." },
          ],
          world:
            "The whole field is scouted and only the hot spots are treated. The crop shelters most of its yield.",
          feedback:
            "Re-scouting the whole field and treating only above-threshold spots protects yield without blanket spraying. The detour cost time and money.",
        },
        {
          id: "edges-again",
          label: "Spray the edges again",
          hint: "Repeat what did not work",
          next: "ending",
          quality: "wrong",
          effects: {
            meters: { crop: -12, budget: -8, knowhow: -6 },
            parties: { farmer: -10, dealer: 4, water: -2 },
            factsAdd: ["lost-crop"],
          },
          reactions: [
            { partyId: "farmer", mood: "angry", line: "That did nothing last time." },
            { partyId: "water", mood: "uneasy", line: "Stop spraying the same edge." },
            { partyId: "dealer", mood: "pleased", line: "Another bottle, same result." },
          ],
          world:
            "The edges are sprayed again while larvae eat through the middle rows.",
          feedback:
            "Repeating a partial spray will not control larvae sheltering in the interior rows. Treat the whole scouting result, not the first damage you saw.",
        },
      ],
    },
    {
      id: "ending",
      title: "The field report",
      prompt: "The season closes.",
      choices: [],
      ending: true,
    },
  ],
  outcomes: [
    {
      id: "won",
      status: "won",
      when: (s) =>
        s.facts.includes("good-plan") &&
        !s.facts.includes("overuse") &&
        !s.facts.includes("cocktail") &&
        s.meters.crop >= 62 &&
        s.meters.budget >= 35 &&
        s.meters.safety >= 50,
      heading: "The crop stands, the stream stays clean.",
      body: "Scouting found the pest while it was cheap to contain. Targeted treatment at the label rate knocked it back, natural enemies kept working, and the farmer now scouts weekly and rotates products.",
    },
    {
      id: "partial",
      status: "partial",
      when: (s) =>
        !s.facts.includes("lost-crop") &&
        !s.facts.includes("overuse") &&
        !s.facts.includes("cocktail") &&
        s.meters.crop >= 35 &&
        s.meters.safety >= 30,
      heading: "Most of the harvest is saved.",
      body: "The infestation is controlled, but the detour cost money or time. Next season, scout before spraying, act at the threshold, and rotate active ingredients to keep resistance and costs down.",
    },
    {
      id: "lost",
      status: "lost",
      when: () => true,
      heading: "The field pays for the wrong method.",
      body: "Unscouted spraying, over-strength mixtures or waiting let the armyworm spread while spending money and risking the stream. Start with scouting, treat only above-threshold spots at the label rate, and re-scout after a week.",
    },
  ],
};

export const EXTRA_ROLE_SCENARIOS: RoleScenario[] = [REVENUE_SHARING, ARMYWORM_FIELD];
