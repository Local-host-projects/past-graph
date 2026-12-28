import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiveDocumentApp from "@/components/live-document/LiveDocumentApp";
import { docBySlug } from "@/lib/livedoc/docs";

type Params = { params: Promise<{ slug: string }> };

/* Render per request: the 50 documents are bundled in code, so runtime SSR
   is cheap and does not depend on an incremental cache being populated in the
   Worker. Pre-rendering this route under OpenNext's default dummy cache gave
   every /live-document/<slug> a 404 in production. */
export const dynamic = "force-dynamic";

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
