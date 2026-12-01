import type { Annotation } from "./types";

/**
 * The connected-graph vocabulary.
 *
 * A connection always points at a *moment*, never a bare container:
 *   video   → a timed section (t_start/t_end) — never the full video
 *   article → a section (heading), a quote, or the full piece
 *   sim     → a named board/scene, or the full board
 *   question→ a single question
 *
 * The same anchor shape is used by the feed, the watcher and the quiz
 * preview so a connection behaves identically wherever it is opened.
 */
export type ContentKind = "video" | "article" | "sim" | "question";

export type Anchor =
  | { type: "section"; tStart?: number; tEnd?: number; heading?: string }
  | { type: "quote"; quote: string; heading?: string }
  | { type: "full" };

export type PreviewTarget = {
  kind: ContentKind;
  /** video id / article slug / sim slug / question id */
  id: string;
  title?: string;
  subtitle?: string;
  anchor?: Anchor;
  /** the connection's own name for this moment */
  label?: string;
  /** explicit full-page href when the route is not derivable from the id */
  href?: string;
};

export type Connection = {
  id: string;
  target: PreviewTarget;
  label: string;
  note?: string;
};

export const fmtTime = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

export function anchorText(anchor?: Anchor): string {
  if (!anchor || anchor.type === "full") return "Full piece";
  if (anchor.type === "quote") return `Quote · “${truncate(anchor.quote, 46)}”`;
  if (anchor.tStart != null) {
    return anchor.tEnd != null && anchor.tEnd > anchor.tStart
      ? `Section · ${fmtTime(anchor.tStart)}–${fmtTime(anchor.tEnd)}`
      : `Section · from ${fmtTime(anchor.tStart)}`;
  }
  if (anchor.heading) return `Section · ${anchor.heading}`;
  return "Section";
}

export function kindLabel(kind: ContentKind): string {
  return kind === "video" ? "Video" : kind === "article" ? "Article" : kind === "sim" ? "Simulation" : "Question";
}

export function kindIcon(kind: ContentKind): string {
  return kind === "video" ? "▶" : kind === "article" ? "¶" : kind === "sim" ? "⌁" : "?";
}

export function previewHref(t: PreviewTarget): string {
  if (t.href) return t.href;
  if (t.kind === "video") {
    const q = t.anchor?.type === "section" && t.anchor.tStart != null ? `?t=${Math.round(t.anchor.tStart)}` : "";
    return `/videos/${t.id}${q}`;
  }
  if (t.kind === "article") {
    const p = new URLSearchParams();
    if (t.anchor?.type === "section" && t.anchor.heading) p.set("section", t.anchor.heading);
    if (t.anchor?.type === "quote") p.set("quote", t.anchor.quote);
    const q = p.toString();
    return `/articles/${t.id}${q ? `?${q}` : ""}`;
  }
  if (t.kind === "sim") return `/sims#${t.id}`;
  return `/practice`;
}

/** YouTube embed that starts and (when known) stops at the section bounds. */
export function embedHref(youtubeId: string, tStart?: number, tEnd?: number): string {
  const p = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  if (tStart != null) p.set("start", String(Math.max(0, Math.round(tStart))));
  if (tStart != null && tEnd != null && tEnd > tStart) p.set("end", String(Math.round(tEnd)));
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?${p.toString()}`;
}

/** Build a section target from a video's annotation, so video connections
    can never fall back to "the whole video". */
export function sectionTargetFromAnnotation(
  video: { id: string; title?: string; channel?: string },
  a: Annotation
): PreviewTarget {
  return {
    kind: "video",
    id: video.id,
    title: video.title,
    subtitle: video.channel,
    label: a.title,
    anchor: { type: "section", tStart: a.t_start, tEnd: a.t_end, heading: a.title },
  };
}

/* ------------------------------------------------------------------ */
/* Articles: sections, quotes and excerpts                             */
/* ------------------------------------------------------------------ */

export type ArticleSection = { heading: string; body: string; index: number };

/**
 * Article bodies use a light markdown dialect. A heading is often followed
 * immediately by a bullet run with no blank line, so parse by line: a
 * `split("\n\n")` would fold those first bullets into the heading text.
 */
export type ArticleBlock =
  | { kind: "h2"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] };

export function parseArticleBlocks(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (!para.length) return;
    blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "h2", text: line.slice(3).trim() });
      continue;
    }
    if (line.startsWith("- ")) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(line.slice(2).trim());
      else blocks.push({ kind: "ul", items: [line.slice(2).trim()] });
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

export function articleSections(body: string): ArticleSection[] {
  const sections: ArticleSection[] = [];
  let current: ArticleSection | null = null;
  let chunk: string[] = [];
  const flush = () => {
    if (!current || !chunk.length) return;
    const text = chunk.join("\n").trim();
    if (text) current.body += (current.body ? "\n\n" : "") + text;
    chunk = [];
  };
  for (const raw of body.split(/\r?\n/)) {
    if (raw.startsWith("## ")) {
      flush();
      if (current) sections.push(current);
      current = { heading: raw.slice(3).trim(), body: "", index: sections.length };
      continue;
    }
    if (!current) current = { heading: "", body: "", index: 0 };
    if (!raw.trim()) {
      flush();
      continue;
    }
    chunk.push(raw);
  }
  flush();
  if (current) sections.push(current);
  return sections.filter((s) => s.heading || s.body.trim());
}

const norm = (s: string) =>
  s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

/** The exact slice a connection points at, plus enough context to read it. */
export function articleExcerpt(body: string, anchor?: Anchor): { heading?: string; text: string; quote?: string } {
  if (!anchor || anchor.type === "full") return { text: body };
  if (anchor.type === "section") {
    const sections = articleSections(body);
    const wanted = norm(anchor.heading ?? "");
    const hit = sections.find((s) => norm(s.heading) === wanted)
      ?? sections.find((s) => wanted && norm(s.heading).includes(wanted));
    if (hit) return { heading: hit.heading || undefined, text: hit.body || body };
    return { text: body };
  }
  const wanted = norm(anchor.quote);
  const blocks = body.split("\n\n");
  const at = blocks.findIndex((b) => norm(b).includes(wanted));
  if (at < 0) return { text: body, quote: anchor.quote };
  /* a quote reads better with one neighbour on each side */
  const slice = blocks.slice(Math.max(0, at - 1), Math.min(blocks.length, at + 2)).join("\n\n");
  return { heading: anchor.heading, text: slice, quote: anchor.quote };
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
