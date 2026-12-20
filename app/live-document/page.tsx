import type { Metadata } from "next";
import LiveDocumentIndex from "@/components/live-document/LiveDocumentIndex";
import { ALL_DOCS, docsBySubject, topicLabel } from "@/lib/livedoc/docs";

export const metadata: Metadata = {
  title: "Live Documents — Past Graph",
  description:
    "Browse Past Graph Live Documents: interactive teaching models whose prose is planned from the model's state, with checked claims, prediction gates, inverse solving and attachable notes.",
};

export default function LiveDocumentLibraryPage() {
  const groups = docsBySubject().map((g) => ({
    id: g.id,
    label: g.label,
    docs: g.docs.map((d) => ({
      slug: d.slug,
      title: d.title,
      subtitle: d.subtitle || "",
      blurb: d.blurb || "",
      topic: d.topic,
      topicLabel: topicLabel(d.topic),
    })),
  }));
  return <LiveDocumentIndex groups={groups} total={ALL_DOCS.length} />;
}
