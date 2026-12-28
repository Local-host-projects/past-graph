import type { RoleChoice, RoleScenario, RoleState } from "./roleplay-feed";
import { EXTRA_ROLE_SCENARIOS } from "./feed-extra-roleplays";

/**
 * Authored role-play scenarios for the step feed.
 *
 * Each world has a protagonist, a visible target outcome, meters that move,
 * and other parties with their own agendas. Prompt and options are functions
 * of state where the situation changes — a ceiling produces queues, a perfectly
 * elastic market removes the option of passing a tax on, and a campaign moves
 * votes only while there are days left on the clock.
 */

/* ------------------------------------------------------------------ */
/* 1 · Economics — a bumper harvest                                     */
/* ------------------------------------------------------------------ */

function secondRoundChoices(state: RoleState): RoleChoice[] {
  const f = state.facts;
  const out: RoleChoice[] = [];

  if (f.includes("floor-high")) {
    out.push({
      id: "floor-cut",
      label: "Cut the floor to ₦14,000 and release buffer stock at ₦14,000",
      hint: "A lower floor shrinks the surplus and eases prices",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: -4, consumers: 14, budget: 15, market: 16 }, factsAdd: ["floor-repaired"] },
      reactions: [
        { partyId: "farmers", mood: "uneasy", line: "Lower than ₦30,000 — but still above today's ₦12,000." },
        { partyId: "consumers", mood: "pleased", line: "Maize at the market is coming down to a price families can pay." },
        { partyId: "finance", mood: "pleased", line: "Releasing stock recovers some cash and stops the bleeding." },
      ],
      world: "The floor drops to ₦14,000; the buffer releases its stock gradually and the market price settles near ₦14,000.",
      feedback: "An over-high floor creates a costly surplus. Lowering it toward equilibrium and releasing stock repairs the price signal and cuts the bill.",
    });
  }
  if (f.includes("floor-low")) {
    out.push({
      id: "floor-raise",
      label: "Raise the floor just above the market price (₦14,000) and buy the modest surplus",
      hint: "A floor below equilibrium does nothing; move it above",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 10, consumers: -2, budget: -8, market: 5 }, factsAdd: ["floor-repaired"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "Now the floor actually bites — we can cover our costs." },
        { partyId: "finance", mood: "uneasy", line: "A modest buffer bill, but one we can plan for." },
        { partyId: "consumers", mood: "uneasy", line: "A small rise, but maize stays affordable." },
      ],
      world: "The floor rises to ₦14,000 and starts to bind; the buffer buys the small surplus that appears.",
      feedback: "A minimum price only protects farmers when it is set above the equilibrium price. Move it just above the market and the surplus stays affordable.",
    });
  }
  if (f.includes("sub-universal") || f.includes("sub-print")) {
    out.push({
      id: "sub-fix",
      label: "Replace the universal subsidy with a registered smallholder subsidy of ₦4,000 a bag",
      hint: "Stop the leak to traders and steady the budget",
      next: "end",
      quality: "sound",
      effects: { meters: { budget: 14, farmers: 6, market: 4, consumers: 2 }, factsAdd: ["sub-repaired"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "A register is fair — support goes to those who farm." },
        { partyId: "finance", mood: "pleased", line: "The budget line is capped and predictable again." },
        { partyId: "consumers", mood: "pleased", line: "Prices stay low." },
      ],
      world: "The universal payment is closed; registered smallholders receive ₦4,000 a bag and the market stays open at ₦12,000.",
      feedback: "Universal per-bag subsidies leak to traders for sales that would have happened anyway. A register targets the money to the farmers who need it.",
    });
  }
  if (f.includes("cap-enforced") || f.includes("cap-rationed")) {
    out.push({
      id: "cap-exit",
      label: "Lift the ceiling and introduce a targeted ₦4,000 planting grant for smallholders",
      hint: "Let the market clear, then support farmers directly",
      next: "end",
      quality: "sound",
      effects: { meters: { consumers: 5, farmers: 12, budget: -12, market: 9 }, factsAdd: ["cap-exit"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "A market price and a planting grant — we can plan again." },
        { partyId: "consumers", mood: "uneasy", line: "The price rises from ₦10,000, but at least maize is on the shelves." },
        { partyId: "finance", mood: "pleased", line: "A capped grant costs less than policing every market." },
      ],
      world: "The ceiling is withdrawn, maize returns to the shelves at ₦12,000, and registered smallholders receive a ₦4,000 planting grant.",
      feedback: "A ceiling below equilibrium creates queues and a black market. Lifting it restores supply; a targeted grant supports farmers without suppressing the price.",
    });
  }
  if (f.includes("laissez-hold") || f.includes("forced-buy")) {
    out.push({
      id: "laissez-fix",
      label: "Introduce a targeted planting grant for next season before farmers cut output",
      hint: "Support supply directly while prices stay flexible",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 13, budget: -12, market: 4, consumers: 1 }, factsAdd: ["laissez-repaired"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "A grant before planting is exactly what we needed." },
        { partyId: "finance", mood: "uneasy", line: "A new budget line — but capped and time-limited." },
        { partyId: "consumers", mood: "pleased", line: "Maize stays affordable." },
      ],
      world: "Farmers receive a time-limited planting grant; the market price stays at ₦12,000 and planting plans stabilise.",
      feedback: "A low price tells farmers to supply less. A targeted, time-limited grant interrupts that signal before next season's shortage arrives.",
    });
  }
  if (f.includes("floor-near")) {
    out.push({
      id: "floor-announce",
      label: "Announce the ₦14,000 floor package with the buffer's buying schedule",
      hint: "Lock in the modest floor while it is working",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 3, consumers: 2, market: 3 }, factsAdd: ["package-announced"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "We know what next season's floor will be." },
        { partyId: "consumers", mood: "pleased", line: "Prices are stable and supply is steady." },
        { partyId: "finance", mood: "pleased", line: "A published schedule keeps the cost predictable." },
      ],
      world: "The package is announced: a ₦14,000 floor, a published buffer schedule, and maize moving freely above it.",
      feedback: "A floor set close to equilibrium, backed by a transparent buying rule, stabilises farm income at a cost the budget can carry.",
    });
  }
  if (f.includes("sub-targeted")) {
    out.push({
      id: "sub-announce",
      label: "Announce the registered smallholder subsidy for next season's planting",
      hint: "Lock in the targeted support",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 3, consumers: 2, market: 3 }, factsAdd: ["package-announced"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "The register is open for next season." },
        { partyId: "finance", mood: "pleased", line: "A capped subsidy we can budget for." },
        { partyId: "consumers", mood: "pleased", line: "Prices stay at ₦12,000." },
      ],
      world: "Registered smallholders are enrolled for next season's ₦4,000-per-bag subsidy; maize stays at ₦12,000.",
      feedback: "A targeted subsidy raises farm income without raising prices or opening the door to leaks — and the budget can plan for it.",
    });
  }
  if (f.includes("cap-pivot")) {
    out.push({
      id: "pivot-announce",
      label: "Announce the cap exit and the targeted grant together",
      hint: "Make the price signal and the support package clear",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 3, consumers: 2, market: 3 }, factsAdd: ["package-announced"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "The market is open and the grant is real." },
        { partyId: "consumers", mood: "pleased", line: "At least we can find maize again." },
        { partyId: "finance", mood: "pleased", line: "No more policing bills." },
      ],
      world: "The ceiling is gone, the grant is paid, and maize moves openly at ₦12,000.",
      feedback: "Exiting a ceiling and supporting farmers through a targeted grant repairs both the shortage and the budget.",
    });
  }
  if (f.includes("laissez-pivot")) {
    out.push({
      id: "lpivot-announce",
      label: "Announce the planting grant and open the planting window",
      hint: "Confirm the support before farmers decide what to plant",
      next: "end",
      quality: "sound",
      effects: { meters: { farmers: 3, consumers: 2, market: 3 }, factsAdd: ["package-announced"] },
      reactions: [
        { partyId: "farmers", mood: "pleased", line: "The grant is confirmed — we plant." },
        { partyId: "consumers", mood: "pleased", line: "Prices stay low and supply should hold." },
        { partyId: "finance", mood: "pleased", line: "A capped bill and a functioning market." },
      ],
      world: "The planting window opens with the targeted grant confirmed; maize stays at ₦12,000.",
      feedback: "Supporting next season's planting preserves the price signal while preventing a supply collapse.",
    });
  }

  /* a costly non-choice, state-specific */
  if (f.includes("floor-high")) {
    out.push({
      id: "floor-double",
      label: "Keep the ₦30,000 floor and buy the entire surplus",
      hint: "Commit to the high floor whatever the warehouses say",
      next: "end",
      quality: "costly",
      effects: { meters: { budget: -16, market: -6, consumers: -4 }, factsAdd: ["floor-doubled"] },
      reactions: [
        { partyId: "finance", mood: "angry", line: "The warehouses are full and you want more?" },
        { partyId: "consumers", mood: "angry", line: "We are paying last year's price for a bumper harvest." },
      ],
      world: "The buffer keeps buying at ₦30,000. Storage runs short and the budget line deepens.",
      feedback: "Maintaining a floor far above equilibrium turns a temporary collapse into a permanent fiscal drain.",
    });
  } else if (f.includes("cap-enforced") || f.includes("cap-rationed")) {
    out.push({
      id: "cap-double",
      label: "Keep the ₦10,000 ceiling and double enforcement",
      hint: "Send more inspectors after the black market",
      next: "end",
      quality: "costly",
      effects: { meters: { budget: -8, market: -8, consumers: -5 }, factsAdd: ["cap-doubled"] },
      reactions: [
        { partyId: "farmers", mood: "angry", line: "More inspectors will just push more maize into the shadows." },
        { partyId: "consumers", mood: "uneasy", line: "The queues are still long." },
      ],
      world: "Inspectors multiply, the black market moves further underground, and official shelves remain thin.",
      feedback: "Enforcement cannot create supply at a price below equilibrium; it raises costs and keeps the shortage in place.",
    });
  } else if (f.includes("sub-universal") || f.includes("sub-print")) {
    out.push({
      id: "sub-double",
      label: "Expand the universal subsidy to every crop",
      hint: "If one universal subsidy is popular, spread it",
      next: "end",
      quality: "costly",
      effects: { meters: { budget: -16, market: -5, consumers: -3 }, factsAdd: ["sub-expanded"] },
      reactions: [
        { partyId: "finance", mood: "angry", line: "There is no register and no ceiling on this." },
        { partyId: "consumers", mood: "uneasy", line: "If it is printed, prices will follow." },
      ],
      world: "The universal subsidy spreads to more crops; traders claim the bulk and the budget line explodes.",
      feedback: "Without a register or a cap, a universal subsidy leaks more with every crop it covers.",
    });
  } else {
    out.push({
      id: "hold-course",
      label: "Leave the package unchanged and hope next season recovers",
      hint: "No further intervention",
      next: "end",
      quality: "costly",
      effects: { meters: { farmers: -5, market: -4 }, factsAdd: ["held-course"] },
      reactions: [
        { partyId: "farmers", mood: "uneasy", line: "We are still deciding how much to plant." },
        { partyId: "finance", mood: "pleased", line: "No new spending." },
      ],
      world: "Nothing further is announced. Farmers make their planting decisions in the shadow of the unresolved collapse.",
      feedback: "If the package already works, leaving it alone is fine — but hope is not a policy for a market still under stress.",
    });
  }

  out.push({
    id: "decree",
    label: "Fix the price at ₦8,000 by decree and ban private maize sales",
    hint: "Force prices down for consumers",
    next: "end",
    quality: "wrong",
    effects: { meters: { farmers: -18, consumers: -6, market: -15, budget: -4 }, factsAdd: ["decreed"] },
    reactions: [
      { partyId: "farmers", mood: "angry", line: "₦8,000? We will not sell at a loss." },
      { partyId: "consumers", mood: "angry", line: "There is no maize to buy at the decree price." },
      { partyId: "finance", mood: "uneasy", line: "Who pays for enforcing a price nobody accepts?" },
    ],
    world: "Maize disappears from official markets. A decree cannot make farmers sell below the cost of production.",
    feedback: "A forced price far below the market is a price ceiling on steroids: supply dries up, shortages spread, and farmers plant even less. You cannot legislate a harvest.",
  });

  return out;
}

const BUMPER_HARVEST: RoleScenario = {
  id: "bumper-harvest",
  title: "The bumper harvest",
  subject: "economics",
  topic: "eco-agriculture",
  kicker: "Economics · Agriculture & prices",
  setting: "farm",
  protagonist: { name: "You", role: "Minister of Agriculture" },
  premise:
    "A record maize harvest has flooded the market. A bag that sold for ₦30,000 now sells for ₦12,000. Farmers threaten to stop planting next season; consumers enjoy cheap food; the Finance Ministry warns about the budget.",
  target: "Keep farmers planting next season and maize affordable for consumers — without wrecking the budget.",
  start: "harvest",
  meters: [
    { key: "farmers", label: "Farmers' income", start: 35, hint: "Can farmers cover costs and plant again?" },
    { key: "consumers", label: "Consumers' access", start: 55, hint: "Can low-income families still afford maize?" },
    { key: "budget", label: "Budget room", start: 60, hint: "Higher is healthier — the treasury's room to spend." },
    { key: "market", label: "Price signal & supply", start: 50, hint: "Is the price guiding next season's planting?" },
  ],
  parties: [
    { id: "farmers", name: "Mallam Sule", role: "Farmers' union", agenda: "Get a price that covers the cost of the next planting.", color: "#ffb23f", start: 30 },
    { id: "consumers", name: "Ngozi", role: "Consumers' league", agenda: "Keep maize cheap for low-income families.", color: "#7ad0a8", start: 58 },
    { id: "finance", name: "Dr. Bello", role: "Finance Ministry", agenda: "Protect the budget from open-ended spending.", color: "#9aa7ff", start: 55 },
  ],
  nodes: [
    {
      id: "harvest",
      title: "The market floods",
      prompt:
        "The market is flooded: maize has fallen from ₦30,000 to ₦12,000 a bag. Farmers say they will not plant next season. What is your first move?",
      choices: [
        {
          id: "minimum-price",
          label: "Legislate a minimum price above the market and buy the surplus",
          hint: "Price floor + buffer stock",
          next: "choose-floor",
          quality: "sound",
          effects: { meters: { farmers: 20, consumers: -6, budget: -15, market: -8 }, factsAdd: ["floor"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "At last — a floor we can plan around." },
            { partyId: "consumers", mood: "uneasy", line: "A floor will nudge prices up, even in a bumper year." },
            { partyId: "finance", mood: "uneasy", line: "A floor means the state becomes a buyer." },
          ],
          world: "Farmers cheer the floor. The state becomes the buyer of last resort for whatever surplus the market cannot absorb.",
          feedback: "A minimum price (price floor) above equilibrium raises farmers' income, but it creates a surplus the government must buy. How high you set it decides the cost.",
        },
        {
          id: "subsidy",
          label: "Pay farmers a targeted subsidy per bag and let the market clear",
          hint: "Direct income support",
          next: "choose-subsidy",
          quality: "sound",
          effects: { meters: { farmers: 10, budget: -18, market: 5 }, factsAdd: ["subsidy"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "Support without fixing prices — we can still sell." },
            { partyId: "consumers", mood: "pleased", line: "Prices stay low while farmers get help." },
            { partyId: "finance", mood: "uneasy", line: "Every naira of subsidy must be budgeted." },
          ],
          world: "Prices stay at ₦12,000; the state writes cheques to farmers instead of pushing prices up.",
          feedback: "A subsidy raises farmers' effective revenue without distorting the market price. Its risk is cost: badly targeted schemes leak to traders who would have sold anyway.",
        },
        {
          id: "maximum-price",
          label: "Cap maize at ₦10,000 so consumers pay even less",
          hint: "Price ceiling",
          next: "cap",
          quality: "costly",
          effects: { meters: { farmers: -15, consumers: 10, market: -15 }, factsAdd: ["ceiling"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "At ₦10,000 we cannot cover fertiliser, let alone labour." },
            { partyId: "consumers", mood: "pleased", line: "Makes maize affordable for every family." },
            { partyId: "finance", mood: "pleased", line: "No direct spending from the treasury." },
          ],
          world: "Queues form at ₦10,000; some sellers hold stock back for a black market at ₦18,000.",
          feedback: "A maximum price (price ceiling) below equilibrium lowers the price for those who can buy — but quantity supplied falls short and shortages appear.",
        },
        {
          id: "do-nothing",
          label: "Let the market clear on its own",
          hint: "No intervention",
          next: "laissez",
          quality: "costly",
          effects: { meters: { farmers: -15, consumers: 5, budget: 5, market: 5 }, factsAdd: ["laissez"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "Then we plant less next season and see who feeds the cities." },
            { partyId: "consumers", mood: "pleased", line: "Cheap maize without queues." },
            { partyId: "finance", mood: "pleased", line: "No call on public funds." },
          ],
          world: "Prices stay low. Traders buy cheaply; farmers cut their planting plans.",
          feedback: "Letting the market clear keeps prices low now, but a price below the cost of production signals farmers to supply less next season.",
        },
      ],
    },
    {
      id: "choose-floor",
      title: "Choosing the floor",
      prompt: (state) =>
        `You chose a price floor. It only holds if set above the ₦12,000 market price — and every naira above it means a surplus the state must buy. Budget room is ${state.meters.budget}. What floor do you announce?`,
      choices: [
        {
          id: "floor-near",
          label: "Set the floor just above the market-clearing price (₦14,000) and buy only the small surplus",
          hint: "Near equilibrium: modest cost, real protection",
          next: "second-round",
          quality: "sound",
          effects: { meters: { farmers: 6, consumers: -1, budget: -8, market: 5 }, factsAdd: ["floor-near"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "A floor we can trust — and not so high it scares buyers." },
            { partyId: "finance", mood: "pleased", line: "A surplus the buffer can actually store and sell later." },
            { partyId: "consumers", mood: "uneasy", line: "A small rise — manageable for most families." },
          ],
          world: "The buffer buys a modest surplus at ₦14,000; warehouses stay manageable and the market keeps working.",
          feedback: "A floor near equilibrium corrects the collapse cheaply: the surplus is small and the budget cost is contained.",
        },
        {
          id: "floor-high",
          label: "Set the floor at last year's ₦30,000 to restore farmers' income fully",
          hint: "High floor: big transfers, big surplus",
          next: "second-round",
          quality: "costly",
          effects: { meters: { farmers: 14, consumers: -12, budget: -28, market: -12 }, factsAdd: ["floor-high"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "Back to last year's price!" },
            { partyId: "consumers", mood: "angry", line: "₦30,000 a bag is out of reach for many families." },
            { partyId: "finance", mood: "uneasy", line: "At that price the state buys an enormous surplus." },
          ],
          world: "Farmers plant more; the buffer buys mountains of maize at ₦30,000. Warehouses fill and the budget bleeds.",
          feedback: "A floor far above equilibrium restores income but creates a large surplus the state must purchase — and consumers face higher prices again. The budget and storage bear the strain.",
        },
        {
          id: "floor-low",
          label: "Set the floor at ₦10,000 — below the current market price",
          hint: "Low floor: no cost to the state… and no effect",
          next: "second-round",
          quality: "wrong",
          effects: { meters: { farmers: -4 }, factsAdd: ["floor-low"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "That is below what maize already sells for!" },
            { partyId: "finance", mood: "pleased", line: "No spending needed, at least." },
            { partyId: "consumers", mood: "pleased", line: "No change at the market." },
          ],
          world: "The floor sits below the market price, so it does not bind: maize still trades at ₦12,000.",
          feedback: "A minimum price below equilibrium is not binding — the market price stays above it and nothing changes for farmers. A price floor must be above equilibrium to protect producers.",
        },
      ],
    },
    {
      id: "choose-subsidy",
      title: "Designing the subsidy",
      prompt:
        "You chose a subsidy. A per-bag subsidy raises farmers' effective revenue, but how you target it decides whether the money reaches smallholders or leaks to traders. How do you pay?",
      choices: [
        {
          id: "subsidy-targeted",
          label: "Pay a registered ₦4,000-per-bag subsidy to smallholders, with a quarterly register",
          hint: "Targeted: smaller bill, less leakage",
          next: "second-round",
          quality: "sound",
          effects: { meters: { farmers: 9, budget: -10, market: 4, consumers: 1 }, factsAdd: ["sub-targeted"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "The register reaches people like me." },
            { partyId: "finance", mood: "pleased", line: "Predictable cost on the budget ledger." },
            { partyId: "consumers", mood: "pleased", line: "Prices stay low." },
          ],
          world: "Registered smallholders get ₦4,000 a bag; the market stays at ₦12,000.",
          feedback: "Targeting uses a register to limit cost and leakage, so the subsidy stabilises farm income while prices stay flexible.",
        },
        {
          id: "subsidy-universal",
          label: "Pay ₦4,000 for every bag sold — no register, whoever brings a receipt",
          hint: "Universal: simple, expensive, leaky",
          next: "second-round",
          quality: "costly",
          effects: { meters: { farmers: 5, budget: -26, market: -4 }, factsAdd: ["sub-universal"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "Some support reaches us." },
            { partyId: "finance", mood: "angry", line: "Big traders will claim the most on volumes they would sell anyway." },
            { partyId: "consumers", mood: "pleased", line: "Prices stay low." },
          ],
          world: "Big traders claim most of the subsidy on volume they would have sold anyway; the budget pays for little extra planting.",
          feedback: "A universal per-bag subsidy without a register leaks to traders for sales that would have happened anyway, so it is expensive per farmer helped.",
        },
        {
          id: "subsidy-print",
          label: "Fund the same universal subsidy by printing money",
          hint: "No tax rise — but the printing press has a cost",
          next: "second-round",
          quality: "costly",
          effects: { meters: { farmers: 5, budget: -6, consumers: -9, market: -6 }, factsAdd: ["sub-print"] },
          reactions: [
            { partyId: "consumers", mood: "angry", line: "Prices will rise faster than any support reaches us." },
            { partyId: "finance", mood: "uneasy", line: "Monetary financing is inflationary." },
          ],
          world: "The subsidy arrives, but prices across the market climb and its value is eaten away.",
          feedback: "Financing a subsidy by printing money raises inflation; consumers lose purchasing power and the real value of the transfer shrinks.",
        },
      ],
    },
    {
      id: "cap",
      title: "Queues at the ceiling",
      prompt:
        "You capped maize at ₦10,000. Sellers are holding stock back; queues form and a black market sells at ₦18,000. What next?",
      choices: [
        {
          id: "cap-enforce",
          label: "Send enforcement officers to seize stock sold above the cap",
          hint: "Enforce the ceiling",
          next: "second-round",
          quality: "wrong",
          effects: { meters: { farmers: -4, consumers: -5, market: -10, budget: -4 }, factsAdd: ["cap-enforced"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "We'll sell in the villages where no inspector stands." },
            { partyId: "consumers", mood: "uneasy", line: "There is still little maize on the shelves." },
            { partyId: "finance", mood: "uneasy", line: "Policing every market costs money." },
          ],
          world: "Traders move stock to informal markets; the official shelves stay empty.",
          feedback: "Enforcement raises the cost of trading and pushes supply into the black market; the shortage remains because the price is below equilibrium.",
        },
        {
          id: "cap-ration",
          label: "Keep the cap and ration maize with queues and coupons",
          hint: "Share the shortage fairly",
          next: "second-round",
          quality: "costly",
          effects: { meters: { consumers: -6, market: -6, farmers: -3 }, factsAdd: ["cap-rationed"] },
          reactions: [
            { partyId: "consumers", mood: "uneasy", line: "Everyone gets less, and the wait is long." },
            { partyId: "farmers", mood: "angry", line: "The state is deciding who gets our maize." },
            { partyId: "finance", mood: "pleased", line: "No cash outlay." },
          ],
          world: "Ration coupons keep the official price at ₦10,000, but everyone gets a smaller share and the illegal market thrives.",
          feedback: "Rationing manages the shortage on paper but does not remove its cause: at ₦10,000, quantity supplied is less than quantity demanded.",
        },
        {
          id: "cap-pivot",
          label: "Lift the cap and switch to a targeted subsidy instead",
          hint: "Correct the price signal",
          next: "second-round",
          quality: "sound",
          effects: { meters: { consumers: 3, farmers: 6, budget: -12, market: 7 }, factsAdd: ["sub-targeted", "cap-pivot"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "Back to a price that reflects the market." },
            { partyId: "consumers", mood: "uneasy", line: "Prices rise, but at least maize returns to the shelves." },
            { partyId: "finance", mood: "pleased", line: "Targeted spending instead of policing." },
          ],
          world: "The cap is lifted; the market clears at ₦12,000 and a targeted subsidy supports smallholders.",
          feedback: "A ceiling below equilibrium creates a shortage. Removing it corrects the price signal, and a targeted subsidy can protect farmers at lower cost than a black-market fight.",
        },
      ],
    },
    {
      id: "laissez",
      title: "Hands off",
      prompt:
        "You left the market alone. Prices stay low, but farmers say they will cut planting by a third next season. What do you do now?",
      choices: [
        {
          id: "laissez-hold",
          label: "Hold your hands off — low prices are the market's signal",
          hint: "Trust the price, whatever next season brings",
          next: "second-round",
          quality: "costly",
          effects: { meters: { farmers: -8, consumers: 4, budget: 4, market: -2 }, factsAdd: ["laissez-hold"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "Then we plant less, and next year the cities will pay." },
            { partyId: "consumers", mood: "pleased", line: "Cheap maize while it lasts." },
            { partyId: "finance", mood: "pleased", line: "No public spending." },
          ],
          world: "Farmers cut planting plans; traders hold stock. Next season's supply already looks smaller.",
          feedback: "A low price is a signal to produce less. Ignoring the collapse protects consumers today but creates a maize shortage tomorrow.",
        },
        {
          id: "laissez-pivot",
          label: "Introduce a targeted subsidy for next planting season",
          hint: "Support supply without fixing prices",
          next: "second-round",
          quality: "sound",
          effects: { meters: { farmers: 8, budget: -12, market: 4 }, factsAdd: ["sub-targeted", "laissez-pivot"] },
          reactions: [
            { partyId: "farmers", mood: "pleased", line: "Support for the next planting is what we needed." },
            { partyId: "consumers", mood: "pleased", line: "Prices stay low for now." },
            { partyId: "finance", mood: "uneasy", line: "A new line on the budget, but one we can cap." },
          ],
          world: "Farmers receive a targeted planting grant; the market stays open at ₦12,000.",
          feedback: "Supporting next season's planting keeps the price signal intact while preventing a collapse in supply.",
        },
        {
          id: "laissez-buy-cheap",
          label: "Have the state buy maize cheaply at ₦8,000 and store it",
          hint: "A bargain for the state… paid for by farmers",
          next: "second-round",
          quality: "wrong",
          effects: { meters: { farmers: -5, budget: -8, market: -8, consumers: 2 }, factsAdd: ["forced-buy"] },
          reactions: [
            { partyId: "farmers", mood: "angry", line: "That is robbery with a government seal." },
            { partyId: "finance", mood: "uneasy", line: "We are buying at a forced price and paying storage too." },
          ],
          world: "Maize is taken off the market at a forced price far below today's level; farmers plant even less.",
          feedback: "A forced purchase price below the market is a price ceiling by another name: it punishes farmers and worsens next season's supply.",
        },
      ],
    },
    {
      id: "second-round",
      title: "The season closes",
      prompt: (state) => {
        const f = state.facts;
        const parts: string[] = [];
        if (f.includes("floor-high")) {
          parts.push(
            "Your ₦30,000 floor sits far above the ₦12,000 market price. The buffer has bought over 40,000 bags, warehouses are full, and consumers complain about expensive maize."
          );
        } else if (f.includes("floor-near")) {
          parts.push("Your ₦14,000 floor is holding: the buffer buys only a modest surplus and farmers are planning to plant.");
        } else if (f.includes("floor-low")) {
          parts.push("The floor at ₦10,000 never bound — maize still trades at ₦12,000 and farmers still plan to cut planting.");
        }
        if (f.includes("sub-targeted")) {
          parts.push(
            f.includes("cap-pivot") || f.includes("laissez-pivot")
              ? "The market is clearing again and the targeted smallholder grant is reaching registered farmers."
              : "The targeted subsidy is reaching registered smallholders; the budget line is capped and predictable."
          );
        }
        if (f.includes("sub-universal")) parts.push("Universal subsidy payments are flowing, but receipts show most of the money went to large traders and the budget line is large.");
        if (f.includes("sub-print")) parts.push("The printed-money subsidy has pushed up prices across the market; consumers say the cost of living is rising.");
        if (f.includes("cap-enforced") || f.includes("cap-rationed")) {
          parts.push("The ₦10,000 ceiling is still in place: official shelves are empty and a black market thrives at ₦18,000.");
        }
        if (f.includes("laissez-hold")) parts.push("You stayed out of the market: farmers are cutting planting by a third and supply next season looks thin.");
        if (f.includes("forced-buy")) parts.push("Maize was bought at a forced ₦8,000; farmers are furious and cutting planting further.");
        return `${parts.join(" ")} The harvest season is closing. What is your final package? (Budget room ${state.meters.budget}, farmers ${state.meters.farmers}, consumers ${state.meters.consumers}.)`;
      },
      choices: secondRoundChoices,
    },
    {
      id: "end",
      title: "Harvest season closes",
      ending: true,
      prompt: (state) =>
        `The season closes. Farmers' income ${state.meters.farmers}, consumers' access ${state.meters.consumers}, budget room ${state.meters.budget}, price signal ${state.meters.market}.`,
      choices: [],
    },
  ],
  outcomes: [
    {
      id: "won",
      status: "won",
      when: (s) => s.meters.farmers >= 55 && s.meters.consumers >= 50 && s.meters.budget >= 30 && s.meters.market >= 45,
      heading: "A package that holds through next season.",
      body: "Farmers can cover their costs and plant again, consumers still find maize within reach, the cost fits the budget, and the price signal was repaired rather than suppressed. Target outcome achieved.",
    },
    {
      id: "lost-farmers",
      status: "lost",
      when: (s) => s.meters.farmers < 25 || s.meters.consumers < 25 || s.meters.budget < 10,
      heading: "One side was left to carry too much.",
      body: "Farmers, consumers or the treasury fell below the level the package needed. A bumper harvest turned into a food-security problem because one side of the market — or the budget — was pushed past breaking point.",
    },
    {
      id: "partial",
      status: "partial",
      when: (s) =>
        [s.meters.farmers >= 55, s.meters.consumers >= 50, s.meters.budget >= 30].filter(Boolean).length >= 2,
      heading: "You bought time — not a full fix.",
      body: "At least two sides of the harvest problem are protected, but the package misses the full target: a durable price signal, affordable maize, farmers who plant again, and a budget that survives.",
    },
    {
      id: "lost",
      status: "lost",
      when: () => true,
      heading: "The window closed on a weak package.",
      body: "The season ended without securing farmers' incomes, consumers' access and the budget together. Replay and try a different instrument — or repair the one you chose before the season closes.",
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 2 · Economics — tax incidence & elasticity                           */
/* ------------------------------------------------------------------ */

function taxDecisionChoices(state: RoleState): RoleChoice[] {
  const f = state.facts;
  const out: RoleChoice[] = [];
  const checked = f.includes("checked");

  if (!checked) {
    out.push({
      id: "check-now",
      label: "Check elasticity now with a quick market survey",
      hint: "Learn which side of the market will bear the tax",
      next: "decision",
      quality: "sound",
      effects: { meters: { signal: 20, firm: -2 }, factsAdd: ["checked"] },
      reactions: [
        { partyId: "consumers", mood: "pleased", line: "They are asking before assuming." },
        { partyId: "rival", mood: "uneasy", line: "They'll know more than us in a week." },
      ],
      world: "The survey returns: city demand is perfectly elastic at ₦300; rural demand is inelastic.",
      feedback: "Tax incidence falls on the less elastic side of the market. A quick survey tells you whether buyers will switch — and what the next options really mean.",
    });
  }

  if (checked) {
    out.push({
      id: "elastic-absorb",
      label: "Hold the city price at ₦300 and absorb the ₦50 tax there",
      hint: "PED = ∞: buyers switch at any price rise",
      next: "end",
      quality: "sound",
      effects: { meters: { firm: -6, customers: 6 }, factsAdd: ["absorbed-elastic"] },
      reactions: [
        { partyId: "consumers", mood: "pleased", line: "City prices held — loyal customers rewarded." },
        { partyId: "rival", mood: "uneasy", line: "We can't undercut ₦300." },
        { partyId: "tax", mood: "pleased", line: "Tax paid on every city crate." },
      ],
      world: "City sales hold at ₦300: with perfectly elastic demand, keeping the price is the only way to keep customers. Your margin absorbs the tax there.",
      feedback: "Under perfectly elastic demand (PED = ∞), buyers will buy nothing at a higher price. The firm bears the whole tax on city sales — so protect volume at ₦300.",
    });
    out.push({
      id: "rural-shift",
      label: "Shift stock to the rural route and pass the tax on where demand is inelastic",
      hint: "PED < 1: buyers barely cut quantity",
      next: "end",
      quality: "sound",
      effects: { meters: { firm: 3, customers: -4 }, factsAdd: ["rural-shift"] },
      reactions: [
        { partyId: "consumers", mood: "uneasy", line: "The rural route pays more, but there is no close substitute." },
        { partyId: "rival", mood: "angry", line: "We can't follow them where buyers are captive." },
        { partyId: "tax", mood: "pleased", line: "Higher price, more tax revenue per crate." },
      ],
      world: "On the rural route the price rises to ₦350 and sales barely fall: buyers have no close substitute.",
      feedback: "Where demand is inelastic (PED < 1), buyers barely reduce quantity when price rises, so most of the tax can be passed on. Shifting stock there protects your margin.",
    });
    if (f.includes("passed-first")) {
      out.push({
        id: "elastic-pass",
        label: "Hold the ₦350 city price and see whether buyers really switch",
        hint: "The survey says they will — test it live",
        next: "end",
        quality: "wrong",
        effects: { meters: { firm: -16, customers: -16 }, factsAdd: ["passed-elastic"] },
        reactions: [
          { partyId: "consumers", mood: "angry", line: "We said we'd switch — the rivals are at ₦300." },
          { partyId: "rival", mood: "pleased", line: "The city market is ours." },
          { partyId: "tax", mood: "uneasy", line: "No sales, no tax collected on those crates." },
        ],
        world: "City sales collapse to zero; you lose the city market to rivals and still owe tax on unsold output.",
        feedback: "With perfectly elastic demand the demand curve is horizontal at ₦300. Holding ₦350 loses every city buyer, so the producer bears the entire tax on those crates.",
      });
    } else {
      out.push({
        id: "elastic-pass",
        label: "Raise the city price to ₦350 to pass the tax on",
        hint: "Test whether buyers really switch",
        next: "end",
        quality: "wrong",
        effects: { meters: { firm: -16, customers: -16 }, factsAdd: ["passed-elastic"] },
        reactions: [
          { partyId: "consumers", mood: "angry", line: "We said we'd switch — the rivals are ₦300." },
          { partyId: "rival", mood: "pleased", line: "The city market is ours." },
          { partyId: "tax", mood: "uneasy", line: "No sales, no tax collected on those crates." },
        ],
        world: "City sales collapse to zero; rivals at ₦300 take the market and you still bear the tax on unsold crates.",
        feedback: "With perfectly elastic demand (PED = ∞), any price rise loses all buyers: the producer bears the whole tax. If demand were inelastic, more of the tax could be passed on.",
      });
    }
    return out;
  }

  if (f.includes("absorbed-first")) {
    out.push({
      id: "hold-absorb",
      label: "Keep absorbing the tax at ₦300",
      hint: "Protect volume, accept a thinner margin",
      next: "end",
      quality: "costly",
      effects: { meters: { firm: -10, customers: 5 }, factsAdd: ["absorbed-full"] },
      reactions: [
        { partyId: "consumers", mood: "pleased", line: "Prices held." },
        { partyId: "rival", mood: "uneasy", line: "They are buying loyalty with margin." },
      ],
      world: "City and rural sales hold at ₦300; your margin stays ₦50 thinner on every crate.",
      feedback: "Absorbing protects volume, but without checking elasticity you cannot know whether a modest price rise would have been safe.",
    });
    out.push({
      id: "reverse-pass",
      label: "Reverse course and pass the ₦50 on now",
      hint: "Change the price after promising to hold it",
      next: "end",
      quality: "costly",
      effects: { meters: { firm: -4, customers: -10 }, factsAdd: ["passed-late"] },
      reactions: [
        { partyId: "consumers", mood: "uneasy", line: "They said they would hold the price..." },
        { partyId: "rival", mood: "pleased", line: "A price rise after a promise — a gift for us." },
      ],
      world: "The price rises to ₦350 after all. City buyers start switching to rivals; rural orders hold.",
      feedback: "Changing course late confuses customers. Passing the tax on works best where demand is inelastic; the city may punish it.",
    });
  } else if (f.includes("passed-first")) {
    out.push({
      id: "hold-pass",
      label: "Hold the ₦350 price and wait for sales data",
      hint: "Stay the course without new information",
      next: "end",
      quality: "costly",
      effects: { meters: { firm: 3, customers: -9 }, factsAdd: ["held-pass"] },
      reactions: [
        { partyId: "consumers", mood: "angry", line: "Too expensive — we're switching." },
        { partyId: "rival", mood: "pleased", line: "Thank you for the customers." },
      ],
      world: "City orders fall sharply as buyers switch to rivals; rural orders hold. Overall sales drop.",
      feedback: "Without knowing elasticity you cannot tell whether lost sales outweigh the extra ₦50. In the elastic city, they do.",
    });
    out.push({
      id: "cut-back",
      label: "Cut the price back to ₦300 and absorb the tax",
      hint: "Win customers back, thin the margin",
      next: "end",
      quality: "sound",
      effects: { meters: { firm: -9, customers: 6 }, factsAdd: ["absorbed-elastic"] },
      reactions: [
        { partyId: "consumers", mood: "pleased", line: "Back to a fair price." },
        { partyId: "rival", mood: "uneasy", line: "They blinked first." },
      ],
      world: "The price returns to ₦300; city buyers stay with you and rural orders hold.",
      feedback: "Retreating protects your customer base, but you still have not tested whether a small rise would have been safe on the rural route.",
    });
  }

  return out;
}

const TAX_INCIDENCE: RoleScenario = {
  id: "tax-incidence",
  title: "Who really pays the tax?",
  subject: "economics",
  topic: "eco-elasticity",
  kicker: "Economics · Elasticity & tax incidence",
  setting: "market",
  protagonist: { name: "You", role: "Owner of a bottled-drinks firm" },
  premise:
    "The government has imposed a ₦50 excise tax on every crate of bottled drinks you produce. Your price is ₦300 a crate. Rivals are watching; city customers have close substitutes, while the rural route is loyal.",
  target: "Choose a pricing response that protects your margin without losing more sales than necessary — and learn who really bears the tax.",
  start: "tax",
  meters: [
    { key: "firm", label: "Firm's margin", start: 60, hint: "Profit per crate after the tax." },
    { key: "customers", label: "Customer goodwill & sales", start: 55, hint: "How many buyers stay with you." },
    { key: "signal", label: "Market intelligence", start: 30, hint: "What you actually know about demand." },
  ],
  parties: [
    { id: "consumers", name: "Customers' association", role: "Urban & rural buyers", agenda: "Pay a fair price and switch if a cheaper close substitute exists.", color: "#7ad0a8", start: 55 },
    { id: "tax", name: "Revenue authority", role: "Tax collector", agenda: "Collect the ₦50 excise tax on every crate sold.", color: "#9aa7ff", start: 50 },
    { id: "rival", name: "Rival bottlers", role: "Competitors", agenda: "Win any customer you price out of the market.", color: "#ffb23f", start: 50 },
  ],
  nodes: [
    {
      id: "tax",
      title: "The tax lands",
      prompt:
        "The ₦50 excise tax lands on every crate you produce. Your current price is ₦300. What do you do first?",
      choices: [
        {
          id: "absorb",
          label: "Absorb the tax — keep the price at ₦300 and take the ₦50 hit on every crate",
          hint: "Protect sales, shrink margin",
          next: "decision",
          quality: "sound",
          effects: { meters: { firm: -12, customers: 6 }, factsAdd: ["absorbed-first"] },
          reactions: [
            { partyId: "consumers", mood: "pleased", line: "The price hasn't moved — that builds trust." },
            { partyId: "rival", mood: "uneasy", line: "They are holding price; what will we do?" },
            { partyId: "tax", mood: "pleased", line: "The tax is paid either way." },
          ],
          world: "Orders keep flowing at ₦300, but your margin is thinner by ₦50 a crate.",
          feedback: "Absorbing protects sales, but whether you can afford it depends on how buyers respond to price — which you have not checked yet.",
        },
        {
          id: "pass",
          label: "Pass the full ₦50 on to customers — raise the price to ₦350",
          hint: "Protect margin, risk sales",
          next: "decision",
          quality: "costly",
          effects: { meters: { firm: 2, customers: -8 }, factsAdd: ["passed-first"] },
          reactions: [
            { partyId: "consumers", mood: "angry", line: "₦50 more a crate? We have cheaper alternatives." },
            { partyId: "rival", mood: "pleased", line: "Their customers may come to us." },
            { partyId: "tax", mood: "pleased", line: "Tax collected on every crate sold." },
          ],
          world: "The shelf price jumps to ₦350. Early sales reports are mixed — you do not yet know how buyers will react.",
          feedback: "Passing the tax on protects margin only if customers stay. If demand is elastic, a price rise loses sales — and the firm ends up bearing the tax anyway.",
        },
        {
          id: "check",
          label: "Run a quick survey to measure price elasticity of demand before pricing",
          hint: "Spend a little time; learn who bears the tax",
          next: "decision",
          quality: "sound",
          effects: { meters: { signal: 20, firm: -2 }, factsAdd: ["checked"] },
          reactions: [
            { partyId: "consumers", mood: "pleased", line: "They are asking before assuming." },
            { partyId: "rival", mood: "uneasy", line: "They'll know more than us in a week." },
            { partyId: "tax", mood: "pleased", line: "A well-priced firm still pays the tax." },
          ],
          world: "The survey returns quickly: in the city market demand is perfectly elastic at ₦300 — buyers will switch to a rival at any price rise. On the rural route demand is inelastic.",
          feedback: "Sound: tax incidence falls on the side of the market that is less elastic. Knowing the elasticity tells you whether you can pass the tax on.",
        },
      ],
    },
    {
      id: "decision",
      title: "Pricing the crate",
      prompt: (state) => {
        const f = state.facts;
        if (f.includes("checked")) {
          if (f.includes("passed-first")) {
            return "Your survey is back: in the city, demand is perfectly elastic at ₦300 — a ₦1 rise sends every buyer to a rival. On the rural route demand is inelastic. You already raised the price to ₦350. What now?";
          }
          if (f.includes("absorbed-first")) {
            return "Your survey is back: in the city, demand is perfectly elastic at ₦300 — a ₦1 rise sends every buyer to a rival. On the rural route demand is inelastic. You have been absorbing the tax at ₦300. What now?";
          }
          return "The survey is back. In the city market demand is perfectly elastic at ₦300: buyers have close substitutes and will switch at any price rise. On the rural route demand is inelastic: there is no close substitute. Where do you price?";
        }
        if (f.includes("absorbed-first")) {
          return "You have been absorbing the ₦50 tax at ₦300 — margin is thinner on every crate. Rivals have not moved yet. What now?";
        }
        if (f.includes("passed-first")) {
          return "You raised the price to ₦350. Early reports are mixed: city orders look shaky while rural orders hold. What now?";
        }
        return "What is your next move?";
      },
      choices: taxDecisionChoices,
    },
    {
      id: "end",
      title: "The quarter closes",
      ending: true,
      prompt: (state) =>
        `The quarter closes. Firm margin ${state.meters.firm}, customer goodwill ${state.meters.customers}, market intelligence ${state.meters.signal}.`,
      choices: [],
    },
  ],
  outcomes: [
    {
      id: "won-elastic",
      status: "won",
      when: (s) => s.facts.includes("absorbed-elastic") && s.meters.firm >= 40,
      heading: "You priced where the market allowed.",
      body: "In the city, perfectly elastic demand meant any price rise would have lost every buyer, so holding ₦300 and absorbing the tax there kept the customers and the firm standing. The firm bears the tax on city sales — and survives it. Target outcome achieved.",
    },
    {
      id: "won-rural",
      status: "won",
      when: (s) => s.facts.includes("rural-shift") && s.meters.firm >= 40,
      heading: "You passed the tax where buyers would stay.",
      body: "On the rural route demand is inelastic, so a higher price barely reduced quantity: most of the ₦50 tax was passed to consumers without close substitutes. City buyers kept the ₦300 price. Target outcome achieved.",
    },
    {
      id: "partial",
      status: "partial",
      when: (s) => s.meters.firm >= 30 && (s.meters.firm >= 50 || s.meters.customers >= 45),
      heading: "The firm survived — with a lesson outstanding.",
      body: "The business is still standing, but you either gave up margin unnecessarily or lost customers you could have kept. The missing piece is the elasticity of demand: it decides whether a producer can pass a tax on.",
    },
    {
      id: "lost",
      status: "lost",
      when: () => true,
      heading: "The market punished the guess.",
      body: "Pricing without knowing elasticity cost the firm either its margin or its customers. In a perfectly elastic market the producer bears the tax; in an inelastic one, more of it can be passed on.",
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 3 · Government — the veto override                                   */
/* ------------------------------------------------------------------ */

function voteChoices(state: RoleState): RoleChoice[] {
  const v = state.meters.votes;
  const t = state.meters.time;
  const out: RoleChoice[] = [];

  if (v >= 67) {
    out.push({
      id: "override-now",
      label: `Put the question: override the veto with ${v} votes`,
      hint: "Two-thirds (67) reached — take the vote",
      next: "end",
      quality: "sound",
      effects: { meters: { public: 5, party: 4, time: -5 }, parties: { president: -10 }, factsAdd: ["overridden"] },
      reactions: [
        { partyId: "president", mood: "angry", line: "The House has spoken — but I still think the clause goes too far." },
        { partyId: "opposition", mood: "pleased", line: "Two-thirds. The Constitution is clear." },
        { partyId: "chair", mood: "pleased", line: "A clean constitutional win." },
      ],
      world: "The Speaker puts the question. With two-thirds of members voting in favour, the House overrides the President's veto.",
      feedback: "A veto is overridden by a two-thirds majority of each chamber. With 67 votes secured, the constitutional path is open — and a lawful override makes the Bill law over the President's objection.",
    });
    out.push({
      id: "accept-late",
      label: "Accept the President's 30-day-notice amendment at the last minute",
      hint: "Trade the override for a signed amendment",
      next: "end",
      quality: "sound",
      effects: { meters: { public: 1, party: 2 }, parties: { president: 6 }, factsAdd: ["amended-deal"] },
      reactions: [
        { partyId: "president", mood: "pleased", line: "A reasoned amendment — I will sign it today." },
        { partyId: "opposition", mood: "uneasy", line: "We had the votes… but a signed law is a law." },
      ],
      world: "The House adopts the 30-day-notice amendment and sends the Bill back to the President, who signs it.",
      feedback: "With the override secured you can choose either lawful route. A signed amendment avoids a constitutional confrontation while preserving the Auditor-General's access to all accounts.",
    });
    return out;
  }

  out.push({
    id: "vote-anyway",
    label: "Call the vote anyway and let the House decide",
    hint: `You have ${v}; the Constitution requires 67`,
    next: "end",
    quality: "wrong",
    effects: { meters: { public: -5, party: -8 }, parties: { president: 5 }, factsAdd: ["failed-vote"] },
    reactions: [
      { partyId: "president", mood: "pleased", line: "The House has upheld my veto." },
      { partyId: "opposition", mood: "angry", line: "We told you the numbers were not there." },
      { partyId: "chair", mood: "uneasy", line: "A failed vote weakens the House's hand." },
    ],
    world: "The question is put. Support falls short of two-thirds; the veto stands and the Bill cannot return this session.",
    feedback: "An override needs two-thirds of members (67 of 100). Voting below that threshold fails, ends the fight on the President's terms, and weakens the House's position.",
  });
  out.push({
    id: "accept-now",
    label: "Pause the vote and accept the President's 30-day-notice amendment",
    hint: "A signed law beats a failed override",
    next: "end",
    quality: "sound",
    effects: { meters: { party: 2 }, parties: { president: 6 }, factsAdd: ["amended-deal"] },
    reactions: [
      { partyId: "president", mood: "pleased", line: "A reasonable amendment — I will sign it." },
      { partyId: "opposition", mood: "uneasy", line: "Not everything we wanted, but the Auditor-General keeps access." },
      { partyId: "chair", mood: "pleased", line: "A signed Bill is better than a failed vote." },
    ],
    world: "You pull the vote and accept the committee-style amendment: the Auditor-General keeps access to all accounts, with 30 days' notice before publishing. The President signs.",
    feedback: "Without the votes for an override, a compromise that the President signs preserves the reform's core — access to all accounts — and avoids a failed floor vote.",
  });
  if (!state.facts.includes("campaign-used") && t > 15) {
    out.push({
      id: "campaign",
      label: "Campaign publicly to move wavering members (costs 1 day)",
      hint: "Public pressure can raise your vote count",
      next: "vote",
      quality: "sound",
      effects: { meters: { time: -10, public: 8, votes: 16 }, factsAdd: ["campaign-used"] },
      reactions: [
        { partyId: "president", mood: "uneasy", line: "The public attention is making my team nervous." },
        { partyId: "opposition", mood: "pleased", line: "Keep the pressure on — members are listening." },
        { partyId: "chair", mood: "pleased", line: "The whip count is moving our way." },
      ],
      world: "Town halls, radio interviews and a public petition put audit transparency on the front page. Twelve members who were wavering signal support.",
      feedback: "Public attention can move wavering members to support an override — but it consumes a sitting day. Check the vote count and the calendar before you choose.",
    });
  }
  return out;
}

const VETO_OVERRIDE: RoleScenario = {
  id: "veto-override",
  title: "The veto on the Public Audit Bill",
  subject: "government",
  topic: "gov-institutions",
  kicker: "Government · Legislature & veto",
  setting: "chamber",
  protagonist: { name: "You", role: "Chief Whip in the House" },
  premise:
    "The House and Senate passed the Public Audit Bill. The President has returned it unsigned, arguing that the Auditor-General's power to prosecute is too broad. The Constitution lets the House override a veto with a two-thirds majority of its members. The session ends soon.",
  target: "Secure a lawful outcome for the Public Audit Bill: a workable compromise the President signs, or an override with the required two-thirds majority.",
  start: "veto",
  meters: [
    { key: "votes", label: "Override support (need 67)", start: 52, hint: "Two-thirds of 100 members = 67 votes." },
    { key: "public", label: "Public confidence", start: 50, hint: "Public backing encourages wavering members." },
    { key: "time", label: "Days left in session", start: 60, hint: "Campaigns and hearings consume sitting days." },
    { key: "party", label: "Party cohesion", start: 55, hint: "A divided party struggles to hold a floor vote." },
  ],
  parties: [
    { id: "president", name: "The President", role: "Executive", agenda: "Narrow the Auditor-General's powers and keep the initiative.", color: "#9aa7ff", start: 40 },
    { id: "opposition", name: "Hon. Musa", role: "Opposition leader", agenda: "Back a strong audit law — but only if it can pass.", color: "#7ad0a8", start: 52 },
    { id: "chair", name: "Chief Obi", role: "Party chairman", agenda: "Avoid a public defeat on the floor.", color: "#ffb23f", start: 50 },
  ],
  nodes: [
    {
      id: "veto",
      title: "The veto arrives",
      prompt:
        "The President has returned the Public Audit Bill unsigned. You have 4 sitting days and 52 declared supporters for an override (67 needed). What is your first move?",
      choices: [
        {
          id: "talks",
          label: "Open talks with the President's team on a narrow amendment",
          hint: "Negotiate — the core audit power may survive",
          next: "talks",
          quality: "sound",
          effects: { meters: { votes: -2, time: -10, public: 3 }, parties: { president: 12 }, factsAdd: ["talks"] },
          reactions: [
            { partyId: "president", mood: "pleased", line: "Finally, a serious offer to discuss the clause." },
            { partyId: "opposition", mood: "uneasy", line: "Don't trade away the whole reform before we vote." },
            { partyId: "chair", mood: "pleased", line: "A negotiated settlement avoids a floor defeat." },
          ],
          world: "The President's team agrees to meet. Talks will cost at least a day of the session.",
          feedback: "Negotiation can secure a signed law even after a veto — if the amendment keeps the reform's core.",
        },
        {
          id: "whip",
          label: "Whip your members for an immediate override vote",
          hint: "You need 67 votes; you have 52",
          next: "vote",
          quality: "costly",
          effects: { meters: { party: 6, time: -5, public: -2 }, factsAdd: ["early-vote"] },
          reactions: [
            { partyId: "opposition", mood: "uneasy", line: "Calling a vote you will lose?" },
            { partyId: "chair", mood: "angry", line: "A failed override weakens the whole House." },
            { partyId: "president", mood: "pleased", line: "Let them try." },
          ],
          world: "The whips count heads: 52 solid supporters, well short of 67. Calling the question now risks a public defeat.",
          feedback: "A veto override requires a two-thirds majority of members. Calling a vote before building support usually fails and strengthens the President's position.",
        },
        {
          id: "hearing",
          label: "Refer the bill to the Public Accounts Committee for a public hearing",
          hint: "Build the evidence and public case",
          next: "hearing",
          quality: "sound",
          effects: { meters: { public: 10, time: -15, votes: 5 }, factsAdd: ["hearing"] },
          reactions: [
            { partyId: "opposition", mood: "pleased", line: "Let the evidence be heard in public." },
            { partyId: "president", mood: "uneasy", line: "A public hearing will frame this as a transparency test." },
            { partyId: "chair", mood: "pleased", line: "The public will see why the Bill matters." },
          ],
          world: "The committee hears evidence of audit gaps and reports in two days: the Auditor-General needs access to all accounts — with a 30-day notice clause.",
          feedback: "A public hearing builds the public case and can move votes, but it consumes precious sitting days.",
        },
      ],
    },
    {
      id: "talks",
      title: "Talks with the President's team",
      prompt: (state) =>
        `The President's team offers a deal: drop the clause that lets the Auditor-General prosecute, keep the power to investigate and publish, and the President will sign. Your support is ${state.meters.votes}; days left: ${state.meters.time}. Do you accept?`,
      choices: [
        {
          id: "accept-deal",
          label: "Accept the amendment: investigate and publish, but no prosecution",
          hint: "A signed law keeps the core audit power",
          next: "end",
          quality: "sound",
          effects: { meters: { public: 2, votes: 3, time: -5 }, parties: { president: 10 }, factsAdd: ["amended-deal"] },
          reactions: [
            { partyId: "president", mood: "pleased", line: "A workable Bill — I will sign it." },
            { partyId: "opposition", mood: "uneasy", line: "A weaker remedy, but a law at last." },
            { partyId: "chair", mood: "pleased", line: "A signed reform beats a failed veto fight." },
          ],
          world: "Both sides agree the amended text. The President prepares to sign the Public Audit Act.",
          feedback: "When a veto is returned, a compromise that keeps the central reform and becomes law is often worth more than an override the votes cannot sustain. The Auditor-General still investigates and publishes.",
        },
        {
          id: "reject-vote",
          label: "Reject the offer and call the override vote now",
          hint: "Walk out of the talks and test the arithmetic",
          next: "vote",
          quality: "costly",
          effects: { meters: { public: 1, votes: -2 }, parties: { president: -8 }, factsAdd: ["rejected-deal"] },
          reactions: [
            { partyId: "president", mood: "uneasy", line: "Then let the House test its arithmetic." },
            { partyId: "chair", mood: "angry", line: "We do not have 67 votes." },
            { partyId: "opposition", mood: "uneasy", line: "A brave call." },
          ],
          world: "You walk out of the talks and head to the chamber. The whips still count around 50 firm supporters.",
          feedback: "Refusing a deal without the votes for an override is a high-risk path.",
        },
        {
          id: "counter",
          label: "Counter-offer: allow prosecution on cases the President's office refers to the Auditor-General",
          hint: "Test whether a narrower power can reach 67",
          next: "talks-counter",
          quality: "sound",
          effects: { meters: { votes: 4, public: 4, time: -5 }, parties: { president: -2 }, factsAdd: ["counter"] },
          reactions: [
            { partyId: "president", mood: "uneasy", line: "A narrow prosecution window is more than I wanted." },
            { partyId: "opposition", mood: "pleased", line: "That still gives the law teeth." },
            { partyId: "chair", mood: "pleased", line: "Testing the House's numbers before the floor is sensible." },
          ],
          world: "The President's team hesitates but agrees to consider it if the House can show the numbers.",
          feedback: "A concrete counter-offer tests the other side's bottom line. Building support first gives it weight — if the days allow.",
        },
      ],
    },
    {
      id: "talks-counter",
      title: "The counter-offer",
      prompt: (state) =>
        `The President's team says they will accept the counter-offer only as a written amendment sending the Bill back for assent. You have ${state.meters.time} days left and ${state.meters.votes} declared supporters. What next?`,
      choices: (state) => {
        const out: RoleChoice[] = [
          {
            id: "counter-lock",
            label: "Put the counter-offer in writing with the President's team and ask for assent",
            hint: "Bank the signed agreement",
            next: "end",
            quality: "sound",
            effects: { meters: { time: -10, public: 3, votes: 2 }, parties: { president: 6 }, factsAdd: ["amended-deal"] },
            reactions: [
              { partyId: "president", mood: "pleased", line: "A workable prosecution window, agreed in writing." },
              { partyId: "opposition", mood: "pleased", line: "It has teeth and it can become law." },
              { partyId: "chair", mood: "pleased", line: "An agreement on paper." },
            ],
            world: "The counter-offer is written into the Bill as an amendment. The President signs the Public Audit Act.",
            feedback: "A written amendment agreed by both sides ends the veto fight with a signed law — and keeps the Auditor-General able to prosecute referred cases.",
          },
        ];
        if (!state.facts.includes("campaign-used") && state.meters.time > 25) {
          out.push({
            id: "counter-campaign",
            label: "Campaign publicly for the stronger Bill before deciding (costs 1 day)",
            hint: "Build public pressure and votes",
            next: "talks-counter",
            quality: "sound",
            effects: { meters: { time: -10, public: 7, votes: 16 }, factsAdd: ["campaign-used"] },
            reactions: [
              { partyId: "president", mood: "uneasy", line: "The public pressure is making my team nervous." },
              { partyId: "opposition", mood: "pleased", line: "Keep the pressure on." },
              { partyId: "chair", mood: "pleased", line: "The polls are moving." },
            ],
            world: "The public campaign moves the debate. The President's team wavers and more members declare support.",
            feedback: "Public pressure can move votes, but every day costs sitting time. Keep an eye on the calendar.",
          });
        }
        out.push({
          id: "counter-vote",
          label: "Force the issue with an override vote on the strengthened Bill",
          hint: "Test your vote count on the floor",
          next: "vote",
          quality: "costly",
          effects: { meters: { time: -5 }, factsAdd: ["forced-vote"] },
          reactions: [
            { partyId: "opposition", mood: "pleased", line: "Put it to the House." },
            { partyId: "chair", mood: "uneasy", line: "Only if the numbers are there." },
          ],
          world: "The counter-offer is attached to the Bill and the House prepares for a vote.",
          feedback: "An override vote is legitimate only with two-thirds support. Count heads before you call it.",
        });
        return out;
      },
    },
    {
      id: "hearing",
      title: "The public hearing reports",
      prompt:
        "The public hearing has exposed gaps in audit follow-up. The committee reports: the Auditor-General should access all accounts, with a 30-day notice clause before publishing. What do you do?",
      choices: [
        {
          id: "hearing-amend",
          label: "Adopt the committee's 30-day-notice amendment and ask the President to sign it",
          hint: "A reasoned amendment with public backing",
          next: "end",
          quality: "sound",
          effects: { meters: { public: 5, votes: 4, time: -5 }, parties: { president: 5 }, factsAdd: ["amended-deal", "hearing-amend"] },
          reactions: [
            { partyId: "president", mood: "pleased", line: "A reasoned amendment with public backing — I can sign this." },
            { partyId: "opposition", mood: "pleased", line: "The core power survives." },
            { partyId: "chair", mood: "pleased", line: "A signed law and the evidence on record." },
          ],
          world: "The amended Bill returns to the President with the committee's report attached. The President agrees to sign.",
          feedback: "A public hearing plus a reasoned amendment gives the President a face-saving path to assent while preserving audit access. It is a lawful, legitimate route to a signed law.",
        },
        {
          id: "hearing-vote",
          label: "Report the original Bill back and call the override vote",
          hint: "The evidence is strong — now count the House",
          next: "vote",
          quality: "costly",
          effects: { meters: { votes: 4, public: 4 }, factsAdd: ["reported-original"] },
          reactions: [
            { partyId: "opposition", mood: "pleased", line: "The evidence justifies the original text." },
            { partyId: "chair", mood: "uneasy", line: "Let's count the House first." },
          ],
          world: "The committee reports the original Bill back to the House. Debate moves to the floor.",
          feedback: "A public hearing strengthened your case, but the votes still have to reach 67.",
        },
      ],
    },
    {
      id: "vote",
      title: "The floor vote",
      prompt: (state) => {
        const v = state.meters.votes;
        if (v >= 67) {
          return `You rise to put the question. The whip count is ${v} in favour — the Constitution requires two-thirds, 67 of 100 members. The House is ready to vote.`;
        }
        return `You are on the floor with ${v} declared supporters. The Constitution requires a two-thirds majority — 67 of 100 members. A vote now would fail. What do you do?`;
      },
      choices: voteChoices,
    },
    {
      id: "end",
      title: "The session closes",
      ending: true,
      prompt: (state) =>
        `The session closes. Override support ${state.meters.votes}, public confidence ${state.meters.public}, days left ${state.meters.time}, party cohesion ${state.meters.party}.`,
      choices: [],
    },
  ],
  outcomes: [
    {
      id: "won-override",
      status: "won",
      when: (s) => s.facts.includes("overridden"),
      heading: "The House overrides the veto.",
      body: "With two-thirds of its members voting in favour, the House overrode the President's veto. The Public Audit Act becomes law with the Auditor-General's investigative and prosecutorial powers intact. Target outcome achieved through the constitutional override.",
    },
    {
      id: "won-assent",
      status: "won",
      when: (s) => s.facts.includes("amended-deal"),
      heading: "A signed Public Audit Act.",
      body: "The House passed a reasoned amendment and the President signed the Bill. The Auditor-General keeps the power to investigate and publish — and, under the counter-offer route, to prosecute cases referred by the President's office. Target outcome achieved through compromise.",
    },
    {
      id: "lost-vote",
      status: "lost",
      when: (s) => s.facts.includes("failed-vote"),
      heading: "The override fails.",
      body: "The House voted without the required two-thirds majority. The veto stands and the session clock runs out on the Bill.",
    },
    {
      id: "lost",
      status: "lost",
      when: () => true,
      heading: "The Bill dies with the session.",
      body: "The Public Audit Bill did not become law. The session closed before the House could either override the veto with two-thirds support or send the President an amendment he would sign.",
    },
  ],
};

export const ROLE_SCENARIOS: RoleScenario[] = [BUMPER_HARVEST, TAX_INCIDENCE, VETO_OVERRIDE, ...EXTRA_ROLE_SCENARIOS];
