import type { Metadata } from "next";
import ArticleShareBuilder from "@/components/ArticleShareBuilder";

export const metadata: Metadata = {
  title: "Share this article — Past Graph",
  description:
    "Highlight a passage or tag a section, attach free questions, and save one shared or private link. Every perspective comes back to you.",
  robots: { index: false, follow: false },
};

export default function ArticleSharePage() {
  return <ArticleShareBuilder />;
}
