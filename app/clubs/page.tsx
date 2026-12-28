import type { Metadata } from "next";
import ClubsHome from "@/components/ClubsHome";
import { listClubGroups } from "@/lib/clubs-server";
import "./goal.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clubs — type a goal, get a club built around it | Past Graph",
  description:
    "Say what you want to master. Past Graph derives the topics from your prompt and opens a shareable club with two sides: a Club Feed of blended practice questions and a separate Club Chat room. Plus 280 single-topic rooms and literature notes.",
};

export default async function ClubsPage() {
  const { groups, source } = await listClubGroups();
  return <ClubsHome groups={groups} source={source} />;
}
