import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type WikiPage = {
  pageid?: number;
  title?: string;
  extract?: string;
  thumbnail?: { source?: string };
};

/**
 * Mirror pulls (REQ-033). A real Wikipedia search, server-side, with the
 * source URL returned alongside the extract so the article can attribute it.
 * Nothing is cached as truth: the client stores what it actually pulled and
 * shows the retrieval date.
 */
export async function GET(req: Request) {
  const query = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 90);
  if (query.length < 2) {
    return NextResponse.json({ error: "bad_query" }, { status: 400 });
  }

  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", query);
  url.searchParams.set("gsrlimit", "5");
  url.searchParams.set("prop", "extracts|pageimages");
  url.searchParams.set("exintro", "1");
  url.searchParams.set("explaintext", "1");
  url.searchParams.set("pithumbsize", "360");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "PastGraphMirror/1.0 (study prototype; contact: owner@pastgraph.dev)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(9000),
      next: { revalidate: 180 },
    });
    if (!res.ok) return NextResponse.json({ error: "wiki_error" }, { status: 502 });
    const data = (await res.json()) as { query?: { pages?: Record<string, WikiPage> } };
    const pages = Object.values(data.query?.pages ?? {});
    const results = pages
      .filter((page) => page.title && page.extract)
      .map((page) => ({
        id: String(page.pageid ?? page.title),
        title: page.title as string,
        extract: (page.extract as string).replace(/\s+/g, " ").trim().slice(0, 900),
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent((page.title as string).replace(/ /g, "_"))}`,
        thumbnail: page.thumbnail?.source ?? null,
      }));
    return NextResponse.json(
      { query, results, retrievedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "public, max-age=120, s-maxage=300" } }
    );
  } catch {
    return NextResponse.json({ error: "wiki_unreachable" }, { status: 502 });
  }
}
