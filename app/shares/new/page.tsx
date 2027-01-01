import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ShareSetComposer from "@/components/ShareSetComposer";

export const metadata: Metadata = {
  title: "Build a video study set — Past Graph",
  description:
    "Attach free questions to several video moments and send one link. Answers come back to the sender.",
  robots: { index: false, follow: false },
};

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}

export default async function NewShareSetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const article = one(sp.article).trim();
  if (article) {
    /* Article study sets live on the article itself: highlight, ask, share. */
    const next = new URLSearchParams({ study: "1" });
    const quote = one(sp.quote).trim();
    const heading = one(sp.heading).trim();
    if (quote) next.set("quote", quote);
    if (heading) next.set("heading", heading);
    redirect(`/articles/${encodeURIComponent(article)}?${next.toString()}`);
  }
  return (
    <Suspense fallback={<p className="share2-muted py-20 text-center">Opening the composer…</p>}>
      <ShareSetComposer />
    </Suspense>
  );
}
