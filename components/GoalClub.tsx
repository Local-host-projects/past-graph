"use client";

import ClubWorkspace from "./ClubWorkspace";
import type { GoalClubGroup, GoalClubQuestion } from "@/lib/goal-clubs";
import type { ClubGroup } from "@/lib/clubs";

type Initial = {
  group: ClubGroup;
  goal: GoalClubGroup;
  questions: GoalClubQuestion[];
};

/**
 * Goal club route. All behaviour lives in ClubWorkspace: one club, two
 * separate tabs — its WhatsApp-style Chat and its regular-feed-style Feed.
 */
export default function GoalClub({ slug, initial }: { slug: string; initial: Initial }) {
  return (
    <ClubWorkspace
      slug={slug}
      initialGroup={initial.group}
      goal={initial.goal}
      initialQuestions={initial.questions}
    />
  );
}
