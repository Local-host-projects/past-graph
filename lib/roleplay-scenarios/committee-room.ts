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
 * The committee room — a deterministic Government role-play.
 *
 * You chair the House Committee on Youth Development. The National Youth
 * Skills Fund bill needs a public hearing, a cost note, a technical amendment
 * and a clean draft before it can be reported. Every sitting also gives one
 * room actor a move; their agendas decide what they do, and the trace explains
 * why. There is no model call and no randomness.
 */

const REPORT_GATE = {
  kind: "all" as const,
  of: [
    { kind: "meter" as const, key: "clarity", gte: 64 },
    { kind: "meter" as const, key: "fiscal", gte: 52 },
    { kind: "meter" as const, key: "trust", gte: 50 },
  ],
};

export const COMMITTEE_SCENARIO: Scenario = {
  id: "committee-room",
  title: "The committee room",
  premise:
    "You chair the House Committee on Youth Development. The National Youth Skills Fund bill is before you. Five sittings, five room actors, one report.",
  seed: 2027,
  maxDays: 5,
  meters: [
    { key: "public", label: "Public support", start: 42, hint: "Press, hearing minutes and a visible draft raise it." },
    { key: "fiscal", label: "Fiscal confidence", start: 36, hint: "A cost note and the Finance Ministry's scrutiny raise it." },
    { key: "clarity", label: "Clause clarity", start: 34, hint: "Hearings, amendments and a clause-by-clause draft raise it." },
    { key: "trust", label: "Committee trust", start: 46, hint: "Procedure and compromise keep the room with you." },
  ],
  actors: [
    {
      id: "sponsor",
      name: "Hon. Ade",
      role: "Sponsor",
      agenda: "Move the fund quickly and keep the public behind it.",
      priorities: [
        { tag: "public", weight: 2.2 },
        { tag: "speed", weight: 1.8 },
        { tag: "procedure", weight: 0.4 },
      ],
    },
    {
      id: "finance",
      name: "Dr. Bello",
      role: "Finance Ministry",
      agenda: "Protect the fiscal case; no unfunded mandate leaves this room.",
      priorities: [
        { tag: "fiscal", weight: 2.6 },
        { tag: "evidence", weight: 1.2 },
        { tag: "transparency", weight: 0.4 },
      ],
      vetoes: [
        {
          tags: ["speed"],
          when: { kind: "meter", key: "fiscal", lte: 44 },
          reason: "a press push before the cost note would harden the Ministry against the bill.",
        },
      ],
    },
    {
      id: "whip",
      name: "Hon. Ngozi",
      role: "Minority Whip",
      agenda: "Trade support for a reasoned amendment, not a rubber stamp.",
      priorities: [
        { tag: "compromise", weight: 2.2 },
        { tag: "clarity", weight: 1.8 },
        { tag: "procedure", weight: 1.2 },
      ],
      vetoes: [
        {
          tags: ["speed"],
          when: { kind: "notFact", fact: "hearing" },
          reason: "the Whip will not wave a bill through before the public hearing.",
        },
      ],
    },
    {
      id: "clerk",
      name: "Mrs. Okoro",
      role: "Clerk",
      agenda: "Keep the order paper and the record procedurally sound.",
      priorities: [
        { tag: "procedure", weight: 3 },
        { tag: "clarity", weight: 1.1 },
      ],
    },
    {
      id: "civil",
      name: "Tunde",
      role: "Civil society",
      agenda: "Open the hearing and publish what the committee hears.",
      priorities: [
        { tag: "transparency", weight: 2.6 },
        { tag: "public", weight: 1.6 },
        { tag: "trust", weight: 0.8 },
      ],
    },
  ],
  npcOrder: ["sponsor", "finance", "whip", "clerk", "civil"],
  actions: [
    {
      id: "open-hearing",
      actorId: "player",
      title: "Open the public hearing",
      brief: "Invite civil society, the sponsor and the Ministry. Put the clauses on the record.",
      tags: ["transparency", "public"],
      effects: [
        { kind: "fact", fact: "hearing", on: true },
        { kind: "meter", key: "public", delta: 10 },
        { kind: "meter", key: "trust", delta: 5 },
        { kind: "meter", key: "clarity", delta: 7 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "cost-bill",
      actorId: "player",
      title: "Ask Finance to cost the bill",
      brief: "Request a written cost note before the committee touches the funding clause.",
      tags: ["fiscal", "evidence"],
      requires: { kind: "fact", fact: "hearing" },
      effects: [
        { kind: "fact", fact: "costed", on: true },
        { kind: "meter", key: "fiscal", delta: 14 },
        { kind: "meter", key: "clarity", delta: 6 },
        { kind: "meter", key: "public", delta: 2 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "accept-amendment",
      actorId: "player",
      title: "Accept the Whip's technical amendment",
      brief: "Take the amendment that narrows the fund's spending trigger, and read it into the record.",
      tags: ["compromise", "clarity"],
      requires: { kind: "fact", fact: "hearing" },
      effects: [
        { kind: "fact", fact: "amended", on: true },
        { kind: "meter", key: "clarity", delta: 9 },
        { kind: "meter", key: "trust", delta: 5 },
        { kind: "meter", key: "fiscal", delta: -2 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "publish-draft",
      actorId: "player",
      title: "Publish the clause-by-clause draft",
      brief: "Put the amended text and the cost note beside each other so the room can see the same bill.",
      tags: ["transparency", "clarity"],
      requires: { kind: "fact", fact: "costed" },
      effects: [
        { kind: "fact", fact: "drafted", on: true },
        { kind: "meter", key: "clarity", delta: 10 },
        { kind: "meter", key: "public", delta: 5 },
        { kind: "meter", key: "trust", delta: 4 },
        { kind: "meter", key: "fiscal", delta: 2 },
      ],
      cost: 1,
      once: true,
    },
    {
      id: "report-bill",
      actorId: "player",
      title: "Report the bill to the House",
      brief: "Close the committee and send a clean, costed, amended bill to the floor.",
      tags: ["procedure"],
      requires: REPORT_GATE,
      effects: [{ kind: "fact", fact: "reported", on: true }],
      cost: 1,
      once: true,
    },
    {
      id: "call-vote",
      actorId: "player",
      title: "Suspend debate and call the vote",
      brief: "Skip the remaining sittings and take the bill to the floor now. The room will remember it.",
      tags: ["speed"],
      effects: [
        { kind: "fact", fact: "floor_vote", on: true },
        { kind: "meter", key: "public", delta: -4 },
        { kind: "meter", key: "trust", delta: -10 },
        { kind: "meter", key: "clarity", delta: -6 },
        { kind: "meter", key: "fiscal", delta: -3 },
      ],
      cost: 1,
      once: true,
    },

    /* --- NPC pool ---------------------------------------------------- */
    {
      id: "press-brief",
      actorId: "npc",
      title: "Brief the press on the fund",
      brief: "The sponsor takes the case to the corridor, promising swift passage.",
      tags: ["public", "speed"],
      effects: [
        { kind: "meter", key: "public", delta: 4 },
        { kind: "meter", key: "fiscal", delta: -1 },
      ],
      once: true,
    },
    {
      id: "cost-note",
      actorId: "npc",
      title: "Publish the cost note",
      brief: "Finance puts a number beside every clause and invites the room to challenge it.",
      tags: ["fiscal", "evidence", "transparency"],
      requires: { kind: "fact", fact: "costed" },
      effects: [
        { kind: "meter", key: "fiscal", delta: 4 },
        { kind: "meter", key: "public", delta: 2 },
      ],
      once: true,
    },
    {
      id: "cost-request",
      actorId: "npc",
      title: "Ask for the cost note",
      brief: "With no costing on the table, Finance asks the chair to produce one before the next sitting.",
      tags: ["fiscal", "evidence"],
      requires: { kind: "notFact", fact: "costed" },
      effects: [{ kind: "meter", key: "trust", delta: 1 }],
      once: true,
    },
    {
      id: "reasoned-amendment",
      actorId: "npc",
      title: "Table a reasoned amendment",
      brief: "The Whip offers a narrower spending trigger in exchange for a clean report.",
      tags: ["compromise", "clarity"],
      requires: { kind: "fact", fact: "hearing" },
      effects: [
        { kind: "meter", key: "clarity", delta: 4 },
        { kind: "meter", key: "trust", delta: 3 },
        { kind: "meter", key: "fiscal", delta: -1 },
      ],
      once: true,
    },
    {
      id: "order-paper",
      actorId: "npc",
      title: "Correct the order paper",
      brief: "The Clerk aligns the listed clauses with the committee's actual business.",
      tags: ["procedure"],
      effects: [
        { kind: "meter", key: "trust", delta: 2 },
        { kind: "meter", key: "clarity", delta: 2 },
      ],
      once: true,
    },
    {
      id: "hearing-minutes",
      actorId: "npc",
      title: "Publish the hearing minutes",
      brief: "Civil society turns the hearing into a public record the chamber cannot ignore.",
      tags: ["transparency", "public"],
      requires: { kind: "fact", fact: "hearing" },
      effects: [
        { kind: "meter", key: "public", delta: 5 },
        { kind: "meter", key: "trust", delta: 3 },
      ],
      once: true,
    },
    {
      id: "observe",
      actorId: "npc",
      title: "Watch the room",
      brief: "No procedural opening this sitting; the actor keeps their notes and waits.",
      tags: ["procedure"],
      effects: [],
      once: true,
    },
  ],
  winWhen: REPORT_GATE,
  reportFact: "reported",
  voteFact: "floor_vote",
  winHeading: "The bill reaches the floor.",
  loseHeading: "The bill dies in committee.",
  winText:
    "The committee reported a bill that is public, costed and textually clear. The floor has something it can actually debate.",
  loseText:
    "The committee rose without a report. The bill never reached the floor, and the fund died in the timetable.",
};

export function playerActions(world: World): PlayerActionOption[] {
  return listPlayerActions(world, COMMITTEE_SCENARIO);
}

/**
 * One committee sitting: the player's move, then one deterministic room move.
 * The rotation lives on the scenario; no call site supplies randomness.
 */
export function takeSitting(world: World, actionId: string): TurnResult {
  return takeTurn(world, COMMITTEE_SCENARIO, actionId);
}

export function newCommitteeWorld(): World {
  return createWorld(COMMITTEE_SCENARIO);
}
