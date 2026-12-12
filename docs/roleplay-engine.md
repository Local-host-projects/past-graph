# Symbolic role-play engine

`lib/roleplay.ts` is a small deterministic world engine for JAMB role-plays. It
exists so a role-play can feel intelligent without asking a language model to
invent facts, effects or character motives.

The first visible scenario is **The committee room** in the Government lab
(`lib/roleplay-scenarios/committee-room.ts`,
`components/sims/CommitteeRoomSim.tsx`).

## Why symbolic

A role-play is only useful for study if the learner can replay it, inspect why a
character moved, and trust that the same input produces the same world. The
engine therefore keeps everything explicit:

- **Facts** are strings such as `hearing`, `costed` or `amended`.
- **Meters** are bounded numbers (0–100) such as public support, fiscal
  confidence, clause clarity and committee trust.
- **Actions** carry a precondition and a list of effects. They are authored, not
  generated.
- **Actors** carry an agenda, weighted tags and optional vetoes.
- **Logs** record the day, actor, action, meter delta, facts changed and the
  reasons the action was chosen.

No `Math.random()`, `Date.now()` or remote call is used anywhere in the engine.

## Core types

```ts
type Condition =
  | { kind: "fact"; fact: string }
  | { kind: "notFact"; fact: string }
  | { kind: "meter"; key: string; gte?: number; lte?: number }
  | { kind: "all"; of: Condition[] }
  | { kind: "any"; of: Condition[] };

type Effect =
  | { kind: "fact"; fact: string; on: boolean }
  | { kind: "meter"; key: string; delta?: number; set?: number };

type RoleAction = {
  id: string;
  actorId: "player" | "npc";
  title: string;
  brief: string;
  tags: string[];
  requires?: Condition;
  effects: Effect[];
  cost?: number;
  once?: boolean;
};
```

`createWorld(scenario)` starts a run. `canTake(world, action)` returns the first
blocking reason, which the UI uses instead of silently disabling a move.
`applyAction(world, action, scenario, actorName, reasons)` clones and applies the
action, clamps meters, sorts facts, increments the turn/day, appends a typed
`LogEntry`, and returns a new world.

## How an actor decides

`scoreAction(world, actor, action)` is intentionally simple:

1. Reject actions whose precondition is not met, or whose `once` flag is used.
2. Reject actions caught by the actor's vetoes (tags and/or a world condition).
3. Add the actor's priority weight for each matching action tag.
4. Add a tiny deterministic tie-break from
   `hash(seed | turn | actorId | actionId)`.
5. Sort by score, then action id.

`chooseForActor` returns the highest eligible candidate. The reasons on the
winner are shown in the UI, e.g. `fiscal +2.6`, `compromise +2.2`,
`veto — a press push before the cost note would harden the Ministry against the
bill.` No hidden state is involved.

Because the tie-break hashes the turn and actor, the same run replays exactly.

## One sitting, generically

`takeTurn(world, scenario, actionId)` is the shared sitting loop:

1. apply the player's authored move and settle;
2. count the player moves in the trace;
3. pick `scenario.npcOrder[(playerMoves - 1) % order.length]`;
4. score the NPC candidate pool for that actor and apply the winner;
5. settle again.

The rotation lives in scenario data (`npcOrder`), not in the engine, so a new
world can change who answers without touching the loop. Counting player moves
matters: NPC moves also increment the turn, so a raw turn counter would skip
actors.

`listPlayerActions(world, scenario)` returns every authored player move with its
blocking reason. Disabled buttons explain the missing fact or meter, so a
learner is never left guessing.

## The committee-room scenario

You chair the House Committee on Youth Development. The National Youth Skills
Fund bill needs:

- a public hearing;
- a written cost note from Finance;
- the Whip's technical amendment;
- a clause-by-clause draft;
- a final report that clears `clarity ≥ 64`, `fiscal ≥ 52` and `trust ≥ 50`.

Five sittings. After every player move, one room actor moves in a fixed rotation:

| Actor | Agenda | Typical move |
| --- | --- | --- |
| Hon. Ade, Sponsor | speed and public support | brief the press |
| Dr. Bello, Finance | fiscal confidence and evidence | publish the cost note, or ask for one |
| Hon. Ngozi, Whip | compromise and clause clarity | table a reasoned amendment |
| Mrs. Okoro, Clerk | procedure and record | correct the order paper |
| Tunde, civil society | transparency and the hearing record | publish the minutes |

The strategic constraint is real: if the Whip's amendment lands before Finance
has costed the bill, the fiscal meter may end below the report gate. The
learner can see that in the meters and the trace, not in a hidden score.

Calling the vote early is allowed, but it resolves against the same gate. An
unready bill loses on the floor; the ending says so.

## The policy-room scenario

The second world is Economics. You chair the Monetary Policy Committee with four
meters — inflation control, policy credibility, growth room and bank liquidity —
and six sittings to publish a rate decision.

| Actor | Agenda | Typical move |
| --- | --- | --- |
| Dr. Amina Yusuf, CBN Governor | defend the target without breaking recovery | defend the tightening |
| Bola Eze, bank treasurer | keep interbank liquidity and pass-through honest | tighten interbank liquidity |
| Mallam Sani, market trader | price stock before the decision | reprice stock early |
| Ngozi Ade, labour leader | defend wages while prices are high | demand a wage review |
| Femi Ojo, research analyst | make the decision legible | publish the fan chart |

The decision action is authored but gated on `control ≥ 62`, `credibility ≥ 58`
and `growth ≥ 42`. The trade-offs are visible in the meters:

- a rate raise buys control and credibility, and spends growth and liquidity;
- forward guidance buys credibility without moving the rate;
- liquidity support buys growth, and spends some control;
- a rate cut buys growth now, and spends control and credibility.

Two vetoes make the room feel intelligent without inventing anything: the
Governor refuses an easing narrative while control is at or below 40, and the
treasurer refuses another tightening while liquidity is at or below 42. The
race is real — six raises run out of sittings, and the ending says so.

The component is the same `RoleplayRoom` board; only the scenario data changes.

## JEV adapter point

JEV is not required. If the server-side adapter from `docs/jev-research.md` is
enabled later, it should only rank or sample the **already-authored** candidate
list:

```ts
const candidates = rankActions(world, actor, npcActions).filter((c) => c.eligible);
// JEV chooses among candidates[].action.id
// applyAction still validates and applies the chosen action
```

The adapter must log the world hash, candidate ids, probabilities, seed, chosen
id, model version and cache key. On any failure, fall back to
`chooseForActor` and record `source: "fallback"`. JEV must never author effects
or change a require clause.

## Validation

The pure engine can be checked without a browser. Compile the scenario files
first, then run the CommonJS harness:

```powershell
node node_modules\typescript\bin\tsc lib\roleplay.ts lib\roleplay-scenarios\committee-room.ts lib\roleplay-scenarios\policy-room.ts --outDir .temp\rp-test --module commonjs --target ES2020 --esModuleInterop --skipLibCheck --moduleResolution node
node .temp\test-roleplay.cjs
```

The test covers both worlds: a winning committee path, an early-vote loss,
replay equality, the first NPC move and the Finance veto; then the policy win,
the blocked decision, the day-limit loss and the Governor's easing veto. It is a
development check, not a runtime dependency.

## Boundaries

- Scenarios are authored. The engine does not infer new rules from prose.
- The only state is facts and meters; there is no natural-language memory.
- This is a teaching board, not a general agent framework.
- The next reusable world is the macro-economics circular-flow board. The
  bill-to-law stage model can stay a stage checklist, or be translated into the
  same contract if it needs actors.
