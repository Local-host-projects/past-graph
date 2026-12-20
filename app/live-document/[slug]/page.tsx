import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiveDocumentApp from "@/components/live-document/LiveDocumentApp";
import { ALL_DOCS, docBySlug } from "@/lib/livedoc/docs";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const doc = docBySlug(slug);
  if (!doc) return { title: "Live Document not found — Past Graph" };
  return {
    title: `${doc.title} — Live Document — Past Graph`,
    description: doc.subtitle || doc.blurb || doc.about,
  };
}

export default async function LiveDocumentPage({ params }: Params) {
  const { slug } = await params;
  const doc = docBySlug(slug);
  if (!doc) notFound();
  return <LiveDocumentApp slug={doc.slug} />;
}
