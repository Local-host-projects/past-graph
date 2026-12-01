/**
 * /api/connections — the connected graph, one shape for every content kind.
 *
 * Custom edges live in `content_connections` (see supabase/connections.sql).
 * Until that migration is run — or when a topic has no hand-authored edges —
 * the route synthesises honest connections from the catalog:
 *
 *   question/article/sim → a video SECTION (never the full video), a brief,
 *                          a sim board, and the topic's practice pool.
 *
 * Video targets are coerced to a section anchor: if a row tries to point at
 * a whole video, the first timed annotation becomes the anchor.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import type { Anchor, Connection, ContentKind, PreviewTarget } from "@/lib/connections";

export const dynamic = "force-dynamic";

type ConnectionRow = {
  id: string;
  source_kind: ContentKind;
  source_id: string;
  target_kind: ContentKind;
  target_id: string;
  target_anchor_type: "section" | "quote" | "full";
  target_t_start: number | null;
  target_t_end: number | null;
  target_heading: string | null;
  target_quote: string | null;
  label: string;
  note: string | null;
  position: number;
};

type VideoRow = { id: string; youtube_id: string; title: string; channel: string; topic_slug: string };
type AnnotationRow = {
  id: string; video_id: string; t_start: number; t_end: number; title: string; kind: string;
  sim_slug: string | null; article_slug: string | null;
  article_anchor_kind?: "full" | "section" | "quote" | null;
  article_anchor?: string | null;
  sim_anchor?: string | null;
};
type ArticleRow = { slug: string; title: string; summary: string; read_min: number; topic_slug: string };
type SimRow = { slug: string; title: string; kind: string; blurb: string | null; topic_slug: string };

function anchorFromRow(row: ConnectionRow): Anchor {
  if (row.target_kind === "video") {
    return {
      type: "section",
      tStart: row.target_t_start ?? 0,
      tEnd: row.target_t_end ?? undefined,
      heading: row.target_heading ?? undefined,
    };
  }
  if (row.target_anchor_type === "quote" && row.target_quote) {
    return { type: "quote", quote: row.target_quote, heading: row.target_heading ?? undefined };
  }
  if (row.target_anchor_type === "section") {
    return { type: "section", heading: row.target_heading ?? undefined };
  }
  return { type: "full" };
}

function fromRow(row: ConnectionRow): Connection | null {
  if (row.target_kind === "video" && row.target_t_start == null) return null;
  const target: PreviewTarget = {
    kind: row.target_kind,
    id: row.target_id,
    anchor: anchorFromRow(row),
    label: row.label,
  };
  return { id: row.id, target, label: row.label, note: row.note ?? undefined };
}

function videoConnection(
  video: VideoRow,
  annotation: AnnotationRow | undefined,
  fallbackLabel: string
): Connection | null {
  if (!annotation) return null; // no timed section → no video connection
  return {
    id: `v:${video.id}:${annotation.id}`,
    label: annotation.title || fallbackLabel,
    note: `${video.channel} · from ${Math.floor(annotation.t_start / 60)}:${String(
      Math.max(0, Math.floor(annotation.t_start % 60))
    ).padStart(2, "0")}`,
    target: {
      kind: "video",
      id: video.id,
      title: video.title,
      subtitle: video.channel,
      label: annotation.title,
      anchor: { type: "section", tStart: annotation.t_start, tEnd: annotation.t_end, heading: annotation.title },
    },
  };
}

function articleConnection(a: ArticleRow): Connection {
  return {
    id: `a:${a.slug}`,
    label: a.title,
    note: `${a.read_min} min read`,
    target: { kind: "article", id: a.slug, title: a.title, subtitle: a.summary, anchor: { type: "full" } },
  };
}

function simConnection(s: SimRow): Connection {
  return {
    id: `s:${s.slug}`,
    label: s.title,
    note: s.blurb ?? "interactive board",
    target: { kind: "sim", id: s.slug, title: s.title, subtitle: s.blurb ?? undefined, anchor: { type: "full" } },
  };
}

export async function GET(req: NextRequest) {
  const kind = String(req.nextUrl.searchParams.get("kind") ?? "") as ContentKind;
  const id = String(req.nextUrl.searchParams.get("id") ?? "").trim();
  if (!id || !["video", "article", "sim", "question"].includes(kind)) {
    return NextResponse.json({ connections: [] });
  }

  const sb = await createClient();
  const connections: Connection[] = [];

  /* ---- hand-authored edges first ---------------------------------- */
  try {
    const { data, error } = await sb
      .from("content_connections")
      .select("*")
      .eq("source_kind", kind)
      .eq("source_id", id)
      .order("position");
    if (!error && data) {
      for (const row of data as ConnectionRow[]) {
        const c = fromRow(row);
        if (c) connections.push(c);
      }
    }
  } catch {
    /* table not migrated yet — the synthesised graph below still works */
  }

  /* ---- video source: its own timed annotations -------------------- */
  if (kind === "video") {
    const [{ data: v }, { data: anns }] = await Promise.all([
      sb.from("videos").select("*").eq("id", id).maybeSingle(),
      sb.from("video_annotations").select("*").eq("video_id", id).order("t_start"),
    ]);
    const video = v as VideoRow | null;
    const annotations = (anns as AnnotationRow[]) ?? [];
    if (video) {
      const slugs = annotations.map((a) => a.article_slug).filter(Boolean) as string[];
      const sims = annotations.map((a) => a.sim_slug).filter(Boolean) as string[];
      const [{ data: arts }, { data: simRows }] = await Promise.all([
        slugs.length ? sb.from("articles").select("slug,title,summary,read_min,topic_slug").in("slug", slugs) : Promise.resolve({ data: [] }),
        sims.length ? sb.from("sims").select("slug,title,kind,blurb,topic_slug").in("slug", sims) : Promise.resolve({ data: [] }),
      ]);
      const artBySlug = new Map(((arts as ArticleRow[]) ?? []).map((a) => [a.slug, a]));
      const simBySlug = new Map(((simRows as SimRow[]) ?? []).map((s) => [s.slug, s]));
      for (const a of annotations) {
        if (a.kind === "article" && a.article_slug) {
          const art = artBySlug.get(a.article_slug);
          if (!art) continue;
          const anchorKind = a.article_anchor_kind ?? "full";
          const anchor: Anchor =
            anchorKind === "quote" && a.article_anchor
              ? { type: "quote", quote: a.article_anchor, heading: a.title }
              : anchorKind === "section" && a.article_anchor
                ? { type: "section", heading: a.article_anchor }
                : { type: "full" };
          connections.push({
            id: `ann-a:${a.id}`,
            label: a.title,
            note: `from ${Math.floor(a.t_start / 60)}:${String(Math.max(0, Math.floor(a.t_start % 60))).padStart(2, "0")} in the video`,
            target: { kind: "article", id: art.slug, title: art.title, subtitle: art.summary, anchor },
          });
        } else if (a.kind === "sim" && a.sim_slug) {
          const sim = simBySlug.get(a.sim_slug);
          if (!sim) continue;
          connections.push({
            id: `ann-s:${a.id}`,
            label: a.title,
            note: `from ${Math.floor(a.t_start / 60)}:${String(Math.max(0, Math.floor(a.t_start % 60))).padStart(2, "0")} in the video`,
            target: {
              kind: "sim",
              id: sim.slug,
              title: sim.title,
              subtitle: sim.blurb ?? undefined,
              anchor: a.sim_anchor ? { type: "section", heading: a.sim_anchor } : { type: "full" },
            },
          });
        }
      }
    }
    return NextResponse.json({ connections: dedupe(connections) });
  }

  /* ---- resolve the source's topic --------------------------------- */
  let topic = "";
  let questionHref: string | undefined;
  if (kind === "question") {
    const { data: q } = await sb
      .from("questions")
      .select("subject_slug,topic_slug,year,qnum")
      .eq("id", id)
      .maybeSingle();
    if (!q) return NextResponse.json({ connections: dedupe(connections) });
    topic = String(q.topic_slug);
    questionHref = `/practice?mode=paper&subject=${q.subject_slug}&year=${q.year}&q=${id}&enter=1`;
  } else if (kind === "article") {
    const { data: a } = await sb.from("articles").select("topic_slug").eq("slug", id).maybeSingle();
    if (!a) return NextResponse.json({ connections: dedupe(connections) });
    topic = String(a.topic_slug);
  } else {
    const { data: s } = await sb.from("sims").select("topic_slug").eq("slug", id).maybeSingle();
    if (!s) return NextResponse.json({ connections: dedupe(connections) });
    topic = String(s.topic_slug);
  }

  /* ---- synthesised topic edges ------------------------------------ */
  const [{ data: vData }, { data: aData }, { data: sData }] = await Promise.all([
    sb.from("videos").select("*").eq("topic_slug", topic).limit(4),
    sb.from("articles").select("slug,title,summary,read_min,topic_slug").eq("topic_slug", topic).limit(3),
    sb.from("sims").select("slug,title,kind,blurb,topic_slug").eq("topic_slug", topic).limit(3),
  ]);
  const videos = (vData as VideoRow[]) ?? [];
  const articles = (aData as ArticleRow[]) ?? [];
  const sims = (sData as SimRow[]) ?? [];

  let annotations: AnnotationRow[] = [];
  if (videos.length) {
    const { data: anns } = await sb
      .from("video_annotations")
      .select("*")
      .in("video_id", videos.map((v) => v.id))
      .order("t_start");
    annotations = (anns as AnnotationRow[]) ?? [];
  }
  const firstByVideo = new Map<string, AnnotationRow>();
  for (const a of annotations) if (!firstByVideo.has(a.video_id)) firstByVideo.set(a.video_id, a);

  /* two videos, two briefs, two boards — enough to feel connected, never a dump */
  for (const v of videos.slice(0, 2)) {
    const c = videoConnection(v, firstByVideo.get(v.id), "the explainer for this topic");
    if (c) connections.push(c);
  }
  for (const a of articles.filter((x) => !(kind === "article" && x.slug === id)).slice(0, 2)) {
    connections.push(articleConnection(a));
  }
  for (const s of sims.filter((x) => !(kind === "sim" && x.slug === id)).slice(0, 2)) {
    connections.push(simConnection(s));
  }

  if (questionHref) {
    connections.push({
      id: `q:${id}`,
      label: "Open this question in the hall",
      note: "full paper · same question",
      target: { kind: "question", id, href: questionHref, anchor: { type: "full" } },
    });
  }

  return NextResponse.json({ connections: dedupe(connections).slice(0, 8) });
}

function dedupe(list: Connection[]): Connection[] {
  const seen = new Set<string>();
  const out: Connection[] = [];
  for (const c of list) {
    const key = `${c.target.kind}:${c.target.id}:${c.target.anchor?.type ?? "full"}:${
      c.target.anchor?.type === "section" ? c.target.anchor.tStart ?? c.target.anchor.heading ?? "" : ""
    }`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}
