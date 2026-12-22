/**
 * Role-play feed engine — deterministic branching worlds.
 *
 * A scenario is a small graph of authored nodes. Each node asks a question
 * whose wording and options may be functions of the current state: the world
 * reacts to the learner's last move, other parties carry their own agendas and
 * meters, and options can appear or disappear as facts change (for example,
 * a perfectly elastic market removes the "pass the tax on" option's appeal and
 * changes what the next options mean). No model call, no randomness.
 */

export type RoleMood = "pleased" | "uneasy" | "angry";
export type RoleQuality = "sound" | "costly" | "wrong";
export type RoleSetting = "farm" | "market" | "chamber";

export type RoleParty = {
  id: string;
  name: string;
  role: string;
  agenda: string;
  color: string;
  /** initial standing / satisfaction, 0–100 */
  start: number;
};

export type RoleMeter = {
  key: string;
  label: string;
  start: number;
  hint?: string;
};

export type RoleReaction = {
  partyId: string;
  mood: RoleMood;
  line: string;
};

export type RoleEffect = {
  meters?: Record<string, number>;
  parties?: Record<string, number>;
  factsAdd?: string[];
  factsRemove?: string[];
};

export type RoleChoice = {
  id: string;
  label: string;
  hint?: string;
  /** id of the node the world moves to */
  next: string;
  effects?: RoleEffect;
  reactions?: RoleReaction[];
  /** what the world does in response */
  world: string;
  /** teacher explanation of why this move works or costs */
  feedback: string;
  quality: RoleQuality;
};

export type RoleNode = {
  id: string;
  title: string;
  prompt: string | ((state: RoleState) => string);
  choices: RoleChoice[] | ((state: RoleState) => RoleChoice[]);
  ending?: boolean;
};

export type RoleOutcome = {
  id: string;
  status: "won" | "partial" | "lost";
  when: (state: RoleState) => boolean;
  heading: string;
  body: string;
};

export type RoleScenario = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  kicker: string;
  setting: RoleSetting;
  protagonist: { name: string; role: string };
  premise: string;
  /** target outcome, visible from the first slide */
  target: string;
  start: string;
  meters: RoleMeter[];
  parties: RoleParty[];
  nodes: RoleNode[];
  /** checked in order when an ending node is reached */
  outcomes: RoleOutcome[];
};

export type RoleEffectSummary = {
  kind: "meter" | "party";
  key: string;
  label: string;
  delta: number;
};

export type RoleTraceEntry = {
  step: number;
  nodeId: string;
  nodeTitle: string;
  choiceId: string;
  label: string;
  world: string;
  feedback: string;
  quality: RoleQuality;
  reactions: RoleReaction[];
  effects: RoleEffectSummary[];
  factsAdded: string[];
};

export type RoleState = {
  scenarioId: string;
  nodeId: string;
  step: number;
  meters: Record<string, number>;
  parties: Record<string, number>;
  facts: string[];
  trace: RoleTraceEntry[];
  status: "open" | "won" | "partial" | "lost";
  outcomeId?: string;
};

export type RoleAdvance = {
  state: RoleState;
  entry?: RoleTraceEntry;
  outcome?: RoleOutcome;
  error?: string;
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

function nodeOf(scenario: RoleScenario, id: string): RoleNode | undefined {
  return scenario.nodes.find((node) => node.id === id);
}

export function createRoleState(scenario: RoleScenario): RoleState {
  const meters: Record<string, number> = {};
  for (const meter of scenario.meters) meters[meter.key] = clamp(meter.start);
  const parties: Record<string, number> = {};
  for (const party of scenario.parties) parties[party.id] = clamp(party.start);
  return {
    scenarioId: scenario.id,
    nodeId: scenario.start,
    step: 1,
    meters,
    parties,
    facts: [],
    trace: [],
    status: "open",
  };
}

export function currentNode(scenario: RoleScenario, state: RoleState): RoleNode {
  return nodeOf(scenario, state.nodeId) ?? scenario.nodes[0];
}

export function rolePrompt(scenario: RoleScenario, state: RoleState): string {
  const node = currentNode(scenario, state);
  return typeof node.prompt === "function" ? node.prompt(state) : node.prompt;
}

export function roleChoices(scenario: RoleScenario, state: RoleState): RoleChoice[] {
  if (state.status !== "open") return [];
  const node = currentNode(scenario, state);
  if (node.ending) return [];
  return typeof node.choices === "function" ? node.choices(state) : node.choices;
}

export const QUALITY_PENALTY: Record<RoleQuality, number> = { sound: 0, costly: 5, wrong: 10 };

export function roleScore(state: RoleState): number {
  const penalty = state.trace.reduce((sum, entry) => sum + QUALITY_PENALTY[entry.quality], 0);
  return Math.max(0, 100 - penalty);
}

export function roleOutcome(scenario: RoleScenario, state: RoleState): RoleOutcome | null {
  if (!state.outcomeId) return null;
  return scenario.outcomes.find((outcome) => outcome.id === state.outcomeId) ?? null;
}

export function takeRoleChoice(scenario: RoleScenario, state: RoleState, choiceId: string): RoleAdvance {
  if (state.status !== "open") return { state, error: "This scenario has already ended." };
  const node = currentNode(scenario, state);
  const choices = roleChoices(scenario, state);
  const choice = choices.find((candidate) => candidate.id === choiceId);
  if (!choice) return { state, error: "That move is not available from this state." };

  const meters = { ...state.meters };
  const parties = { ...state.parties };
  const facts = [...state.facts];
  const effects: RoleEffectSummary[] = [];

  for (const [key, delta] of Object.entries(choice.effects?.meters ?? {})) {
    const before = meters[key] ?? 0;
    const after = clamp(before + delta);
    meters[key] = after;
    if (after !== before) {
      const label = scenario.meters.find((m) => m.key === key)?.label ?? key;
      effects.push({ kind: "meter", key, label, delta: after - before });
    }
  }
  for (const [key, delta] of Object.entries(choice.effects?.parties ?? {})) {
    const before = parties[key] ?? 0;
    const after = clamp(before + delta);
    parties[key] = after;
    if (after !== before) {
      const label = scenario.parties.find((p) => p.id === key)?.name ?? key;
      effects.push({ kind: "party", key, label, delta: after - before });
    }
  }
  const factsAdded: string[] = [];
  for (const fact of choice.effects?.factsAdd ?? []) {
    if (!facts.includes(fact)) {
      facts.push(fact);
      factsAdded.push(fact);
    }
  }
  for (const fact of choice.effects?.factsRemove ?? []) {
    const at = facts.indexOf(fact);
    if (at >= 0) facts.splice(at, 1);
  }

  const entry: RoleTraceEntry = {
    step: state.step,
    nodeId: node.id,
    nodeTitle: node.title,
    choiceId: choice.id,
    label: choice.label,
    world: choice.world,
    feedback: choice.feedback,
    quality: choice.quality,
    reactions: choice.reactions ?? [],
    effects,
    factsAdded,
  };

  let next: RoleState = {
    ...state,
    nodeId: choice.next,
    step: state.step + 1,
    meters,
    parties,
    facts,
    trace: [...state.trace, entry],
  };

  const destination = nodeOf(scenario, choice.next);
  if (!destination) {
    return { state: next, error: `Unknown node ${choice.next}` };
  }

  if (destination.ending) {
    const outcome =
      scenario.outcomes.find((candidate) => candidate.when(next)) ?? scenario.outcomes[scenario.outcomes.length - 1];
    next = { ...next, status: outcome.status, outcomeId: outcome.id };
    return { state: next, entry, outcome };
  }

  return { state: next, entry };
}

/**
 * Mood of every party after a state change: the latest authored reaction wins;
 * otherwise the party's standing decides (pleased ≥ 62, uneasy ≥ 38, else angry).
 */
export function partyMoods(scenario: RoleScenario, state: RoleState): Record<string, RoleMood> {
  const moods: Record<string, RoleMood> = {};
  for (const party of scenario.parties) {
    const value = state.parties[party.id] ?? party.start;
    moods[party.id] = value >= 62 ? "pleased" : value >= 38 ? "uneasy" : "angry";
  }
  const latest = state.trace[state.trace.length - 1];
  for (const reaction of latest?.reactions ?? []) {
    moods[reaction.partyId] = reaction.mood;
  }
  return moods;
}

/** one-line path log for export */
export function roleLogLine(scenario: RoleScenario, state: RoleState): string {
  const moves = state.trace.map((entry, i) => `${i + 1}. ${entry.label} (${entry.quality})`).join(" | ");
  const outcome = roleOutcome(scenario, state);
  return `${scenario.id} [${state.status}${outcome ? `: ${outcome.id}` : ""}] score ${roleScore(state)}: ${moves || "no moves yet"}`;
}
