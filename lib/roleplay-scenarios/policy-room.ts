import {
  createWorld,
  listPlayerActions,
  takeTurn,
  type PlayerActionOption,
  type Scenario,
  type TurnResult,
  type World,
} from "../roleplay";

/**
 * The policy room — the second symbolic role-play, for Economics.
 *
 * You chair the Monetary Policy Committee with inflation high, growth weak and
 * a room of actors who read every move. Each sitting you take one policy move;
 * one room actor answers from their own agenda. The engine is the same one the
 * committee room uses: authored actions, facts, meters and a fixed rotation.
 */

const DECISION_GATE = {
  kind: "all" as const,
  of: [
    { kind: "meter" as const, key: "control", gte: 62 },
    { kind: "meter" as const, key: "credibility", gte: 58 },
    { kind: "meter" as const, key: "growth", gte: 42 },
  ],
};

export const POLICY_SCENARIO: Scenario = {
  id: "policy-room",
  title: "The policy room",
  premise:
    "You chair the Monetary Policy Committee. Inflation is high, growth is weak and the room is watching. Six sittings, five actors, one decision.",
  seed: 2027,
  maxDays: 6,
  meters: [
    {
      key: "control",
      label: "Inflation control",
      start: 38,
      hint: "Rate moves and credible guidance push this up; a cut spends it.",
    },
    {
      key: "credibility",
      label: "Policy credibility",
      start: 44,
      hint: "Guidance and published evidence build it; a surprise cut erodes it.",
    },
    {
      key: "growth",
      label: "Growth room",
      start: 48,
      hint: "Tightening costs growth; liquidity support buys some back.",
    },
    {
      key: "liquidity",
      label: "Bank liquidity",
      start: 54,
      hint: "Low liquidity blocks another tightening: banks stop passing it through.",
    },
  ],
  actors: [
    {
      id: "governor",
      name: "Dr. Amina Yusuf",
      role: "CBN Governor",
      agenda: "Defend the inflation target without breaking the recovery.",
      priorities: [
        { tag: "credibility", weight: 2.4 },
        { tag: "communication", weight: 1.6 },
        { tag: "prices", weight: 1.0 },
      ],
      vetoes: [
        {
          tags: ["easing"],
          when: { kind: "meter", key: "control", lte: 40 },
          reason: "the Governor will not cut while inflation control is still this weak.",
        },
      ],
    },
    {
      id: "treasurer",
      name: "Bola Eze",
      role: "Bank treasurer",
      agenda: "Keep the interbank market liquid and the pass-through honest.",
      priorities: [
        { tag: "liquidity", weight: 2.4 },
        { tag: "tightening", weight: 1.4 },
        { tag: "caution", weight: 0.6 },
      ],
      vetoes: [
        {
          tags: ["tightening"],
          when: { kind: "meter", key: "liquidity", lte: 42 },
          reason: "banks would rather ration credit than pass another hike through.",
        },
      ],
    },
    {
      id: "trader",
      name: "Mallam Sani",
      role: "Market trader",
      agenda: "Price stock before the next decision and protect the margin.",
      priorities: [
        { tag: "expectations", weight: 2.2 },
        { tag: "prices", weight: 1.8 },
        { tag: "growth", weight: 0.6 },
      ],
    },
    {
      id: "labour",
      name: "Ngozi Ade",
      role: "Labour leader",
      agenda: "Defend wages while the cost of living stays high.",
      priorities: [
        { tag: "wages", weight: 2.4 },
        { tag: "prices", weight: 1.2 },
        { tag: "growth", weight: 0.8 },
      ],
      vetoes: [
        {
          tags: ["tightening"],
          when: { kind: "meter", key: "growth", lte: 38 },
          reason: "wage talks collapse if another hike lands while output is this weak.",
        },
      ],
    },
    {
      id: "analyst",
      name: "Femi Ojo",
      role: "Research analyst",
      agenda: "Publish the evidence and make the decision legible.",
      priorities: [
        { tag: "transparency", weight: 2.6 },
        { tag: "evidence", weight: 1.4 },
        { tag: "credibility", weight: 0.8 },
      ],
    },
  ],
  npcOrder: ["governor", "treasurer", "trader", "labour", "analyst"],
  actions: [
    {
      id: "raise-rate",
      actorId: "player",
      title: "Raise the policy rate by 200 basis points",
      brief: "Two percentage points. Tighten now and accept slower output; the inflation target is the anchor.",
      tags: ["tightening", "prices", "credibility"],
      effects: [
        { kind: "meter", key: "control", delta: 15 },
        { kind: "meter", key: "credibility", delta: 7 },
        { kind: "meter", key: "growth", delta: -6 },
        { kind: "meter", key: "liquidity", delta: -3 },
      ],
      cost: 1,
    },
    {
      id: "hold-guidance",
      actorId: "player",
      title: "Hold, and publish forward guidance",
      brief: "Keep the rate but tell the market exactly what would force the next move.",
      tags: ["communication", "expectations", "credibility"],
      effects: [
        { kind: "meter", key: "control", delta: 5 },
        { kind: "meter", key: "credibility", delta: 9 },
        { kind: "meter", key: "growth", delta: 2 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "liquidity-support",
      actorId: "player",
      title: "Meet the banks on liquidity",
      brief: "Open a standing facility so the interbank market can clear without a rate cut.",
      tags: ["liquidity", "growth"],
      effects: [
        { kind: "meter", key: "liquidity", delta: 12 },
        { kind: "meter", key: "growth", delta: 5 },
        { kind: "meter", key: "control", delta: -4 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "publish-report",
      actorId: "player",
      title: "Publish the inflation report and fan chart",
      brief: "Put the forecast, the assumptions and the risks on the record before the decision.",
      tags: ["transparency", "evidence"],
      effects: [
        { kind: "meter", key: "credibility", delta: 6 },
        { kind: "meter", key: "control", delta: 4 },
        { kind: "meter", key: "growth", delta: 2 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "cut-rate",
      actorId: "player",
      title: "Cut the rate to protect growth",
      brief: "Spend inflation control to keep output and employment in the room.",
      tags: ["easing", "growth"],
      effects: [
        { kind: "meter", key: "growth", delta: 10 },
        { kind: "meter", key: "control", delta: -14 },
        { kind: "meter", key: "credibility", delta: -8 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "publish-decision",
      actorId: "player",
      title: "Publish the rate decision and the vote split",
      brief: "Close the meeting with a decision the market can read and the record can defend.",
      tags: ["procedure", "communication"],
      requires: DECISION_GATE,
      effects: [{ kind: "fact", fact: "decision_published", on: true }],
      cost: 1,
      once: true,
    },

    /* --- the room ---------------------------------------------------- */
    {
      id: "defend-tightening",
      actorId: "npc",
      title: "Defend the tightening on television",
      brief: "The Governor explains the target and refuses to promise a quick reversal.",
      tags: ["communication", "credibility", "prices"],
      effects: [
        { kind: "meter", key: "credibility", delta: 3 },
        { kind: "meter", key: "control", delta: 2 },
        { kind: "meter", key: "growth", delta: -1 },
      ],
      once: true,
    },
    {
      id: "tighten-interbank",
      actorId: "npc",
      title: "Tighten interbank liquidity",
      brief: "The treasurer drains a little cash so the policy rate actually bites.",
      tags: ["liquidity", "tightening"],
      effects: [
        { kind: "meter", key: "liquidity", delta: -5 },
        { kind: "meter", key: "control", delta: 4 },
        { kind: "meter", key: "growth", delta: -2 },
      ],
      once: true,
    },
    {
      id: "reprice-stock",
      actorId: "npc",
      title: "Reprice stock ahead of the decision",
      brief: "Traders mark goods up now rather than wait for the next meeting.",
      tags: ["expectations", "prices"],
      effects: [
        { kind: "meter", key: "control", delta: -5 },
        { kind: "meter", key: "growth", delta: -1 },
      ],
      once: true,
    },
    {
      id: "wage-review",
      actorId: "npc",
      title: "Demand a wage review",
      brief: "Labour points at food prices and asks for a review before the next budget.",
      tags: ["wages", "prices"],
      effects: [
        { kind: "meter", key: "control", delta: -3 },
        { kind: "meter", key: "credibility", delta: -2 },
        { kind: "meter", key: "growth", delta: 2 },
      ],
      once: true,
    },
    {
      id: "fan-chart",
      actorId: "npc",
      title: "Publish the fan chart",
      brief: "The analyst turns the forecast into a public picture with visible uncertainty.",
      tags: ["transparency", "evidence", "credibility"],
      effects: [
        { kind: "meter", key: "credibility", delta: 3 },
        { kind: "meter", key: "control", delta: 1 },
      ],
      once: true,
    },
    {
      id: "watch-market",
      actorId: "npc",
      title: "Watch the market",
      brief: "No opening this sitting; the actor keeps their notes and waits.",
      tags: ["caution"],
      effects: [],
      once: true,
    },
  ],
  winWhen: DECISION_GATE,
  reportFact: "decision_published",
  winHeading: "The decision is published.",
  loseHeading: "The Committee loses the room.",
  winText:
    "The Committee published a decision the market can read: inflation control is credible, growth has room, and the vote split is on the record.",
  loseText:
    "The Committee ran out of sittings without a publishable decision. The market read the silence as drift.",
};

export function playerActions(world: World): PlayerActionOption[] {
  return listPlayerActions(world, POLICY_SCENARIO);
}

/** One policy sitting: the player's move, then one room actor's move. */
export function takeSitting(world: World, actionId: string): TurnResult {
  return takeTurn(world, POLICY_SCENARIO, actionId);
}

export function newPolicyWorld(): World {
  return createWorld(POLICY_SCENARIO);
}
