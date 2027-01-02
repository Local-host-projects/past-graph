import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import ShareSetComposer from "@/components/ShareSetComposer";

export const metadata: Metadata = {
  title: "Build a video share — Past Graph",
  description:
    "Attach free questions to several video moments and save one link, shared or private. Perspectives gather on the wall.",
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
    /* Article shares live in their own builder route, separate from the clean article page. */
    const next = new URLSearchParams();
    for (const key of ["quote", "section", "heading"] as const) {
      const value = one(sp[key]).trim();
      if (value) next.set(key, value);
    }
    const query = next.toString();
    redirect(`/articles/${encodeURIComponent(article)}/share${query ? `?${query}` : ""}`);
  }
  return (
    <Suspense fallback={<p className="share2-muted py-20 text-center">Opening the composer…</p>}>
      <ShareSetComposer />
    </Suspense>
  );
}
