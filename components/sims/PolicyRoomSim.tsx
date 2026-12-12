"use client";

/**
 * The policy room — the Economics scenario for the symbolic role-play engine.
 * Same engine and board as the committee room; only the authored world differs.
 */
import RoleplayRoom from "./RoleplayRoom";
import { POLICY_SCENARIO } from "@/lib/roleplay-scenarios/policy-room";

export default function PolicyRoomSim() {
  return (
    <RoleplayRoom
      scenario={POLICY_SCENARIO}
      kicker="SYMBOLIC ROLE-PLAY · MONETARY POLICY"
      tone="economy"
      winKicker="DECISION PUBLISHED"
      loseKicker="NO DECISION"
      link={{ href: "/articles/inflation-and-policy", label: "Read inflation and policy →" }}
      rule="Forward guidance works only if the Committee has a record to defend. Liquidity support buys growth, but it spends inflation control. The decision cannot be published until control, credibility and growth clear the gate."
    />
  );
}
