import { redirect } from "next/navigation";
import ArticleView from "@/components/ArticleView";

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  if (one(sp.study) === "1") {
    const next = new URLSearchParams();
    for (const key of ["quote", "section", "heading"] as const) {
      const value = one(sp[key]).trim();
      if (value) next.set(key, value);
    }
    const query = next.toString();
    redirect(`/articles/${encodeURIComponent(slug)}/share${query ? `?${query}` : ""}`);
  }
  return <ArticleView />;
}
