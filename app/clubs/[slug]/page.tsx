import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClubGroup from "@/components/ClubGroup";
import { findClubGroup } from "@/lib/clubs-server";

type Params = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const group = await findClubGroup(slug);
  if (!group) return { title: "Topic group not found — Past Graph" };
  return {
    title: `${group.topicName} — ${group.subjectName} club | Past Graph`,
    description: `Join the ${group.topicName} topic group: thread, tagged questions, race to solve them and a shared whiteboard. ${group.subjectName}.`,
  };
}

export default async function ClubGroupPage({ params }: Params) {
  const { slug } = await params;
  const group = await findClubGroup(slug);
  if (!group) notFound();
  return <ClubGroup key={group.slug} group={group} />;
}
