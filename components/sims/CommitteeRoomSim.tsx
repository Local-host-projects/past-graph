"use client";

/**
 * The committee room — the Government scenario for the symbolic role-play
 * engine. The board itself is generic; this file only pins the scenario copy.
 */
import RoleplayRoom from "./RoleplayRoom";
import { COMMITTEE_SCENARIO } from "@/lib/roleplay-scenarios/committee-room";

export default function CommitteeRoomSim() {
  return (
    <RoleplayRoom
      scenario={COMMITTEE_SCENARIO}
      kicker="SYMBOLIC ROLE-PLAY · COMMITTEE ROOM"
      tone="government"
      winKicker="REPORTED"
      loseKicker="THE COMMITTEE ROSE"
      link={{ href: "/articles/bill-to-law-nigeria", label: "Read the full process →" }}
      rule="Finance only publishes the cost note after you ask for the costing. The fiscal case must be in place before the Whip's amendment lands, or the report will not reach the floor gate."
    />
  );
}
