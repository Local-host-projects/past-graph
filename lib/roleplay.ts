/**
 * Deterministic symbolic role-play engine.
 *
 * The world is a set of facts plus numeric meters. Every move is an authored
 * action with a precondition and an effect. Characters do not invent moves:
 * they score the same candidate set from their agenda tags, obey explicit
 * vetoes, and break ties with a hash of the world/actor/action. No randomness,
 * no clock, no model call — the same input always produces the same trace.
 *
 * The engine is deliberately small. It is not a general inference engine; it
 * is a replayable board for authored JAMB role-plays. JEV can later rank the
 * authored candidates, but `applyAction` remains the validator.
 */

export type Condition =
  | { kind: "fact"; fact: string }
  | { kind: "notFact"; fact: string }
  | { kind: "meter"; key: string; gte?: number; lte?: number }
  | { kind: "all"; of: Condition[] }
  | { kind: "any"; of: Condition[] };

export type Effect =
  | { kind: "fact"; fact: string; on: boolean }
  | { kind: "meter"; key: string; delta?: number; set?: number };

export type RoleAction = {
  id: string;
  actorId: "player" | "npc";
  title: string;
  brief: string;
  tags: string[];
  requires?: Condition;
  effects: Effect[];
  /** Days this move consumes. Player moves default to 1; NPC moves 0. */
  cost?: number;
  once?: boolean;
};

export type Veto = {
  tags?: string[];
  when?: Condition;
  reason: string;
};

export type Actor = {
  id: string;
  name: string;
  role: string;
  agenda: string;
  priorities: { tag: string; weight: number }[];
  vetoes?: Veto[];
};

export type MeterSpec = {
  key: string;
  label: string;
  start: number;
  min?: number;
  max?: number;
  hint?: string;
};

export type Scenario = {
  id: string;
  title: string;
  premise: string;
  seed?: number;
  maxDays: number;
  meters: MeterSpec[];
  initialFacts?: string[];
  actors: Actor[];
  /** The fixed rotation of room actors; one acts after each player move. */
  npcOrder?: string[];
  actions: RoleAction[];
  winWhen: Condition;
  winText: string;
  winHeading?: string;
  loseHeading?: string;
  loseText: string;
  /** Facts that end the scenario as a floor vote rather than a committee report. */
  voteFact?: string;
  reportFact?: string;
};

export type LogEntry = {
  day: number;
  turn: number;
  actorId: string;
  actorName: string;
  actionId: string;
  title: string;
  detail: string;
  reasons: string[];
  delta: Record<string, number>;
  factsAdded: string[];
  factsRemoved: string[];
};

export type World = {
  scenarioId: string;
  seed: number;
  day: number;
  turn: number;
  facts: string[];
  meters: Record<string, number>;
  used: string[];
  log: LogEntry[];
  status: "open" | "won" | "lost";
  ending: string;
};

export type RankedAction = {
  action: RoleAction;
  score: number;
  reasons: string[];
  eligible: boolean;
};

/** FNV-1a, 32-bit. Used only for deterministic tie-breaks. */
export function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function createWorld(scenario: Scenario): World {
  const meters: Record<string, number> = {};
  for (const meter of scenario.meters) meters[meter.key] = meter.start;
  return {
    scenarioId: scenario.id,
    seed: scenario.seed ?? 2027,
    day: 1,
    turn: 0,
    facts: [...(scenario.initialFacts ?? [])].sort(),
    meters,
    used: [],
    log: [],
    status: "open",
    ending: "",
  };
}

export function hasFact(world: World, fact: string): boolean {
  return world.facts.includes(fact);
}

export function check(world: World, condition: Condition | undefined): boolean {
  if (!condition) return true;
  switch (condition.kind) {
    case "fact":
      return world.facts.includes(condition.fact);
    case "notFact":
      return !world.facts.includes(condition.fact);
    case "meter": {
      const value = world.meters[condition.key];
      if (value == null) return false;
      if (condition.gte != null && value < condition.gte) return false;
      if (condition.lte != null && value > condition.lte) return false;
      return true;
    }
    case "all":
      return condition.of.every((item) => check(world, item));
    case "any":
      return condition.of.some((item) => check(world, item));
  }
}

export function describeCondition(condition: Condition | undefined): string {
  if (!condition) return "always available";
  switch (condition.kind) {
    case "fact":
      return `needs “${condition.fact.replace(/_/g, " ")}”`;
    case "notFact":
      return `must not already have “${condition.fact.replace(/_/g, " ")}”`;
    case "meter": {
      const parts: string[] = [];
      if (condition.gte != null) parts.push(`${condition.key} ≥ ${condition.gte}`);
      if (condition.lte != null) parts.push(`${condition.key} ≤ ${condition.lte}`);
      return parts.join(" and ") || `${condition.key} present`;
    }
    case "all":
      return condition.of.map(describeCondition).join("; ");
    case "any":
      return condition.of.map(describeCondition).join(" or ");
  }
}

export function canTake(world: World, action: RoleAction): { ok: boolean; reason: string } {
  if (world.status !== "open") return { ok: false, reason: "The sitting is over." };
  if (action.once && world.used.includes(action.id)) {
    return { ok: false, reason: "That move has already been used." };
  }
  if (!check(world, action.requires)) {
    return { ok: false, reason: describeCondition(action.requires) };
  }
  return { ok: true, reason: "" };
}

function meterSpec(scenario: Scenario, key: string): MeterSpec | undefined {
  return scenario.meters.find((m) => m.key === key);
}

function clampMeter(scenario: Scenario, key: string, value: number): number {
  const spec = meterSpec(scenario, key);
  const min = spec?.min ?? 0;
  const max = spec?.max ?? 100;
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

export type ApplyResult = {
  ok: boolean;
  world: World;
  entry?: LogEntry;
  error?: string;
};

/**
 * Apply an action to a cloned world. The caller names the actor for the trace;
 * `action.actorId` only says whether the move belongs to the player or the NPC
 * candidate pool. Reasons are the utility/veto explanation, not rules.
 */
export function applyAction(
  world: World,
  action: RoleAction,
  scenario: Scenario,
  actorName = action.actorId === "player" ? "You" : "The room",
  reasons: string[] = []
): ApplyResult {
  const allowed = canTake(world, action);
  if (!allowed.ok) return { ok: false, world, error: allowed.reason };

  const next: World = {
    ...world,
    facts: [...world.facts],
    meters: { ...world.meters },
    used: [...world.used],
    log: [...world.log],
  };
  const delta: Record<string, number> = {};
  const factsAdded: string[] = [];
  const factsRemoved: string[] = [];

  for (const effect of action.effects) {
    if (effect.kind === "fact") {
      const exists = next.facts.includes(effect.fact);
      if (effect.on && !exists) {
        next.facts.push(effect.fact);
        factsAdded.push(effect.fact);
      }
      if (!effect.on && exists) {
        next.facts = next.facts.filter((f) => f !== effect.fact);
        factsRemoved.push(effect.fact);
      }
      continue;
    }
    const before = next.meters[effect.key] ?? 0;
    const raw = effect.set != null ? effect.set : before + (effect.delta ?? 0);
    const after = clampMeter(scenario, effect.key, raw);
    if (after !== before) {
      next.meters[effect.key] = after;
      delta[effect.key] = Math.round((after - before) * 10) / 10;
    }
  }

  next.facts.sort();
  if (action.once) next.used.push(action.id);
  next.turn += 1;
  next.day += action.cost ?? (action.actorId === "player" ? 1 : 0);

  const entry: LogEntry = {
    day: world.day,
    turn: world.turn,
    actorId: action.actorId,
    actorName,
    actionId: action.id,
    title: action.title,
    detail: action.brief,
    reasons,
    delta,
    factsAdded,
    factsRemoved,
  };
  next.log.push(entry);
  return { ok: true, world: next, entry };
}

export function scoreAction(world: World, actor: Actor, action: RoleAction): RankedAction {
  const allowed = canTake(world, action);
  if (!allowed.ok) {
    return { action, score: Number.NEGATIVE_INFINITY, reasons: [allowed.reason], eligible: false };
  }

  for (const veto of actor.vetoes ?? []) {
    const tagHit = !veto.tags?.length || veto.tags.some((tag) => action.tags.includes(tag));
    if (tagHit && check(world, veto.when)) {
      return {
        action,
        score: Number.NEGATIVE_INFINITY,
        reasons: [`veto — ${veto.reason}`],
        eligible: false,
      };
    }
  }

  const reasons: string[] = [];
  let score = 0;
  for (const priority of actor.priorities) {
    if (action.tags.includes(priority.tag)) {
      score += priority.weight;
      reasons.push(`${priority.tag} +${priority.weight.toFixed(1)}`);
    }
  }

  /* Tiny deterministic tie-break; it must never outweigh an agenda tag. */
  const tie = (hash(`${world.seed}|${world.turn}|${actor.id}|${action.id}`) % 997) / 997000;
  score += tie;
  if (!reasons.length) reasons.push("no agenda tag — procedural choice");
  return { action, score, reasons, eligible: true };
}

export function rankActions(world: World, actor: Actor, actions: RoleAction[]): RankedAction[] {
  return actions
    .map((action) => scoreAction(world, actor, action))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.action.id.localeCompare(b.action.id);
    });
}

export function chooseForActor(
  world: World,
  actor: Actor,
  actions: RoleAction[]
): RankedAction | null {
  const ranked = rankActions(world, actor, actions).filter((item) => item.eligible);
  return ranked[0] ?? null;
}

export type PlayerActionOption = {
  action: RoleAction;
  eligible: boolean;
  reason: string;
};

export function listPlayerActions(world: World, scenario: Scenario): PlayerActionOption[] {
  return scenario.actions
    .filter((action) => action.actorId === "player")
    .map((action) => {
      const allowed = canTake(world, action);
      return { action, eligible: allowed.ok, reason: allowed.reason };
    });
}

export type TurnResult = {
  world: World;
  playerEntry?: LogEntry;
  npcEntry?: LogEntry;
  npcActor?: Actor;
  error?: string;
};

/**
 * One sitting: the player's move, then one room actor's move from the fixed
 * rotation. The rotation counts player moves in the trace, not raw turns, so
 * NPC moves (which also add a turn) cannot make the order drift.
 */
export function takeTurn(
  world: World,
  scenario: Scenario,
  actionId: string,
  playerName = "You"
): TurnResult {
  const action = scenario.actions.find(
    (candidate) => candidate.id === actionId && candidate.actorId === "player"
  );
  if (!action) return { world, error: "That move is not on the table." };

  const applied = applyAction(world, action, scenario, playerName);
  if (!applied.ok) return { world, error: applied.error };

  let next = settle(applied.world, scenario);
  if (next.status !== "open") return { world: next, playerEntry: applied.entry };

  const order = scenario.npcOrder?.length
    ? scenario.npcOrder
    : scenario.actors.map((actor) => actor.id);
  const playerMoves = next.log.filter((entry) => entry.actorId === "player").length;
  const actorId = order[(playerMoves - 1) % order.length];
  const actor = scenario.actors.find((candidate) => candidate.id === actorId);
  if (!actor) return { world: next, playerEntry: applied.entry };

  const npcActions = scenario.actions.filter((candidate) => candidate.actorId === "npc");
  const choice = chooseForActor(next, actor, npcActions);
  if (!choice) return { world: next, playerEntry: applied.entry, npcActor: actor };

  const npcApplied = applyAction(next, choice.action, scenario, actor.name, choice.reasons);
  if (npcApplied.ok) next = settle(npcApplied.world, scenario);

  return {
    world: next,
    playerEntry: applied.entry,
    npcEntry: npcApplied.entry,
    npcActor: actor,
  };
}

/** Resolve report/vote/day endings. Pure: returns the same world when open. */
export function settle(world: World, scenario: Scenario): World {
  if (world.status !== "open") return world;

  if (scenario.reportFact && world.facts.includes(scenario.reportFact)) {
    return { ...world, status: "won", ending: scenario.winText };
  }

  if (scenario.voteFact && world.facts.includes(scenario.voteFact)) {
    if (check(world, scenario.winWhen)) {
      return { ...world, status: "won", ending: scenario.winText };
    }
    return {
      ...world,
      status: "lost",
      ending: "The floor voted before the committee had done the work. The bill was not ready.",
    };
  }

  if (check(world, scenario.winWhen) && scenario.reportFact && world.facts.includes(scenario.reportFact)) {
    return { ...world, status: "won", ending: scenario.winText };
  }

  if (world.day > scenario.maxDays) {
    return { ...world, status: "lost", ending: scenario.loseText };
  }

  return world;
}
