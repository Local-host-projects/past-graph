import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClubView from "@/components/ClubView";
import { clubBySlug } from "@/lib/clubs";
import { literatureText } from "@/lib/literature";

type Params = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const club = clubBySlug(slug);
  if (!club) return { title: "Club not found · Past Graph" };
  return {
    title: `${club.title} · Past Graph`,
    description: club.description,
  };
}

export default async function ClubPage({ params }: Params) {
  const { slug } = await params;
  const club = clubBySlug(slug);
  if (!club) notFound();
  const literature = literatureText(club.literatureSlug);
  return <ClubView club={club} literature={literature} />;
}
