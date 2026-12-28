import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiteratureReader from "@/components/LiteratureReader";
import { literatureText } from "@/lib/literature";
import { loadLiteratureCheckpoints } from "@/lib/literature-data";
import "../literature.css";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const text = literatureText(slug);
  if (!text) return { title: "Literature notes not found — Past Graph" };
  return {
    title: `${text.title} — notes and checkpoint questions | Past Graph`,
    description: `Original chapter notes and checkpoint questions for ${text.title} by ${text.author}. ${text.seasons}.`,
  };
}

export default async function LiteratureTextPage({ params }: Params) {
  const { slug } = await params;
  const text = literatureText(slug);
  if (!text) notFound();
  const checkpoints = await loadLiteratureCheckpoints(slug);
  return (
    <LiteratureReader
      text={text}
      checkpoints={checkpoints}
      isCurrent={slug === "wounds-to-wings"}
    />
  );
}
