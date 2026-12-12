import { NextRequest, NextResponse } from "next/server";
import { COMMITTEE_SCENARIO } from "@/lib/roleplay-scenarios/committee-room";
import { POLICY_SCENARIO } from "@/lib/roleplay-scenarios/policy-room";
import { createWorld, listPlayerActions, type Scenario, type World } from "@/lib/roleplay";
import { rankRoleplayActions, rankerEnabled, type RoleplayRankInput } from "@/lib/roleplay-ranker";

export const dynamic = "force-dynamic";

const SCENARIOS: Record<string, Scenario> = {
  [COMMITTEE_SCENARIO.id]: COMMITTEE_SCENARIO,
  [POLICY_SCENARIO.id]: POLICY_SCENARIO,
};

function safeWorld(scenario: Scenario, raw: any): World {
  const world = createWorld(scenario);
  const facts = Array.isArray(raw?.facts)
    ? raw.facts.filter((fact: unknown): fact is string => typeof fact === "string" && fact.length <= 64).slice(0, 80)
    : [];
  const used = Array.isArray(raw?.used)
    ? raw.used.filter((id: unknown): id is string => typeof id === "string" && scenario.actions.some((a) => a.id === id)).slice(0, 200)
    : [];
  const meters: Record<string, number> = { ...world.meters };
  if (raw?.meters && typeof raw.meters === "object") {
    for (const spec of scenario.meters) {
      const n = Number((raw.meters as Record<string, unknown>)[spec.key]);
      if (Number.isFinite(n)) meters[spec.key] = Math.max(-1e6, Math.min(1e6, n));
    }
  }
  const day = Number(raw?.day);
  const turn = Number(raw?.turn);
  return {
    ...world,
    day: Number.isFinite(day) ? Math.max(0, Math.min(scenario.maxDays, Math.round(day))) : world.day,
    turn: Number.isFinite(turn) ? Math.max(0, Math.min(5000, Math.round(turn))) : world.turn,
    facts,
    used,
    meters,
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const scenario = SCENARIOS[String(body?.scenarioId ?? "")];
  if (!scenario) {
    return NextResponse.json({ error: "Unknown scenario." }, { status: 400 });
  }
  if (body?.status && body.status !== "open") {
    return NextResponse.json({ enabled: false, order: [], remote: false, note: "The sitting is over." });
  }

  const world = safeWorld(scenario, body?.world);
  const options = listPlayerActions(world, scenario);
  const eligible = options.filter((option) => option.eligible);
  const baseOrder = eligible.map((option) => option.action.id);

  const input: RoleplayRankInput = {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    actorId: "player",
    day: world.day,
    turn: world.turn,
    facts: world.facts,
    meters: world.meters,
    candidates: eligible.map(({ action }) => ({
      actionId: action.id,
      title: action.title,
      brief: action.brief,
      tags: action.tags,
      eligible: true,
    })),
  };

  const outcome = await rankRoleplayActions(input, baseOrder);
  return NextResponse.json(outcome, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  return NextResponse.json({ enabled: rankerEnabled() });
}
