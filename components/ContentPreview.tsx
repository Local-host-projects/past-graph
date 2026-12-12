"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Article, Annotation, Question, Sim, Video } from "@/lib/types";
import {
  anchorText,
  articleExcerpt,
  embedHref,
  fmtTime,
  kindIcon,
  kindLabel,
  parseArticleBlocks,
  previewHref,
  type PreviewTarget,
} from "@/lib/connections";
import MathText from "./MathText";
import SimView from "./Sim";

type Loaded =
  | { kind: "video"; video: Video; annotation?: Annotation }
  | { kind: "article"; article: Article }
  | { kind: "sim"; sim: Sim }
  | { kind: "question"; question: Question };

export default function ContentPreview({
  target,
  onClose,
  context = "Connected content",
  variant = "player",
  onSeek,
}: {
  target: PreviewTarget | null;
  onClose: () => void;
  context?: string;
  /** "player" embeds the video; "context" is the chapter sheet over an
      already-playing inline deck, with a jump-to-moment action. */
  variant?: "player" | "context";
  onSeek?: (t: number) => void;
}) {
  const supabase = useMemo(() => createClient(), []);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loading, setLoading] = useState(false);

  /* load the real row behind the connection */
  useEffect(() => {
    if (!target) {
      setLoaded(null);
      return;
    }
    let dead = false;
    setLoading(true);
    setLoaded(null);
    (async () => {
      try {
        if (target.kind === "video") {
          const { data: v } = await supabase.from("videos").select("*").eq("id", target.id).maybeSingle();
          if (!v) return;
          const { data: anns } = await supabase
            .from("video_annotations")
            .select("*")
            .eq("video_id", target.id)
            .order("t_start");
          const list = (anns as Annotation[]) ?? [];
          const t = target.anchor?.type === "section" ? target.anchor.tStart : undefined;
          const annotation =
            t != null
              ? list.find((a) => t >= a.t_start && t < a.t_end) ?? list.find((a) => a.t_start === t)
              : list[0];
          if (!dead) setLoaded({ kind: "video", video: v as Video, annotation });
        } else if (target.kind === "article") {
          const { data: a } = await supabase.from("articles").select("*").eq("slug", target.id).maybeSingle();
          if (a && !dead) setLoaded({ kind: "article", article: a as Article });
        } else if (target.kind === "sim") {
          const { data: s } = await supabase.from("sims").select("*").eq("slug", target.id).maybeSingle();
          if (s && !dead) setLoaded({ kind: "sim", sim: s as Sim });
        } else {
          const { data: q } = await supabase.from("questions").select("*").eq("id", target.id).maybeSingle();
          if (q && !dead) setLoaded({ kind: "question", question: q as Question });
        }
      } finally {
        if (!dead) setLoading(false);
      }
    })();
    return () => {
      dead = true;
    };
  }, [target, supabase]);

  /* focus, scroll lock, escape */
  useEffect(() => {
    if (!target) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => closeRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = sheetRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
      );
      if (!nodes?.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [target, onClose]);

  if (!target) return null;

  const title =
    loaded?.kind === "video"
      ? loaded.video.title
      : loaded?.kind === "article"
        ? loaded.article.title
        : loaded?.kind === "sim"
          ? loaded.sim.title
          : loaded?.kind === "question"
            ? `Question · ${loaded.question.year} Q${loaded.question.qnum}`
            : target.title ?? target.label ?? "Connected content";

  const videoMoment =
    loaded?.kind === "video"
      ? target.anchor?.type === "section"
        ? target.anchor.tStart ?? loaded.annotation?.t_start
        : loaded.annotation?.t_start
      : undefined;

  const subtitle =
    loaded?.kind === "video"
      ? `${loaded.video.channel} · ${anchorText(target.anchor)}`
      : loaded?.kind === "article"
        ? `${loaded.article.read_min} min read · ${anchorText(target.anchor)}`
        : loaded?.kind === "sim"
          ? `Interactive board · ${anchorText(target.anchor)}`
          : loaded?.kind === "question"
            ? `${loaded.question.subject_slug} · ${loaded.question.year}`
            : anchorText(target.anchor);

  return (
    <div className="preview-backdrop" onClick={onClose} role="presentation">
      <div
        ref={sheetRef}
        className="preview-sheet pop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="preview-grip" aria-hidden="true" />

        <header className="preview-head">
          <div className="min-w-0">
            <p className="mono text-[10.5px] tracking-[0.14em] flex items-center gap-1.5" style={{ color: "var(--zest-deep)" }}>
              <span aria-hidden="true">{kindIcon(target.kind)}</span>
              {context.toUpperCase()} · {kindLabel(target.kind).toUpperCase()}
            </p>
            <h2 id="preview-title" className="display text-[22px] sm:text-[26px] mt-1 leading-[1.08]">
              {title}
            </h2>
            <p className="text-[12.5px] muted mt-1.5 leading-snug">{subtitle}</p>
          </div>
          <button
            ref={closeRef}
            className="preview-close"
            onClick={onClose}
            aria-label="Close preview and return to the question"
          >
            ✕
          </button>
        </header>

        <div className="preview-body">
          {loading && <div className="preview-loading mono text-[12px]">Pulling the section…</div>}

          {!loading && loaded?.kind === "video" && (
            variant === "context" && onSeek ? (
              <div>
                <div className="preview-chapter">
                  <span className="preview-time mono">{videoMoment != null ? fmtTime(videoMoment) : "▶"}</span>
                  <div className="min-w-0">
                    <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>TIMED SECTION</p>
                    <p className="text-[16px] font-semibold leading-snug mt-0.5">
                      {target.label ?? loaded.annotation?.title ?? "This moment in the film"}
                    </p>
                  </div>
                </div>

                {loaded.annotation?.body && (
                  <div className="preview-note mt-3">
                    <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>WHY THIS MOMENT</p>
                    <p className="text-[13.5px] leading-relaxed mt-1">{loaded.annotation.body}</p>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {videoMoment != null && (
                    <button
                      type="button"
                      className="btn btn-primary !py-2.5 !px-4 !text-[13.5px]"
                      onClick={() => onSeek(videoMoment)}
                    >
                      Jump to this moment →
                    </button>
                  )}
                  {loaded.annotation?.sim_slug && (
                    <a href={`/sims#${loaded.annotation.sim_slug}`} className="btn btn-secondary !py-2.5 !px-4 !text-[13.5px]">
                      Open the sim
                    </a>
                  )}
                  {loaded.annotation?.article_slug && (
                    <a href={`/articles/${loaded.annotation.article_slug}`} className="btn btn-secondary !py-2.5 !px-4 !text-[13.5px]">
                      Read the brief
                    </a>
                  )}
                </div>

                <p className="text-[12px] muted mt-2">
                  The film keeps playing behind this sheet. Jumping moves it to this section and closes the sheet.
                </p>
              </div>
            ) : (
              <div>
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black" style={{ border: "1.5px solid var(--line)" }}>
                  <iframe
                    className="w-full h-full"
                    src={embedHref(
                      loaded.video.youtube_id,
                      target.anchor?.type === "section" ? target.anchor.tStart ?? loaded.annotation?.t_start : loaded.annotation?.t_start,
                      target.anchor?.type === "section" ? target.anchor.tEnd ?? loaded.annotation?.t_end : loaded.annotation?.t_end
                    )}
                    title={loaded.video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <span className="chip chip-leaf !text-[11px] !py-1">
                    {anchorText(target.anchor)}
                  </span>
                  {target.label && <span className="chip chip-soft !text-[11px] !py-1">{target.label}</span>}
                </div>
                {loaded.annotation?.body && (
                  <div className="preview-note mt-3">
                    <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>WHY THIS SECTION</p>
                    <p className="text-[13.5px] leading-relaxed mt-1">{loaded.annotation.body}</p>
                  </div>
                )}
                <p className="text-[12px] muted mt-2">
                  The video is cued to this section — it stops at the section boundary so the question stays in view.
                </p>
              </div>
            )
          )}

          {!loading && loaded?.kind === "article" && (
            <ArticlePreview article={loaded.article} target={target} />
          )}

          {!loading && loaded?.kind === "sim" && (
            <div>
              {target.label && (
                <div className="preview-note mb-3">
                  <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>CONNECTED MOMENT</p>
                  <p className="text-[13.5px] leading-relaxed mt-1">{target.label}</p>
                </div>
              )}
              <SimView sim={loaded.sim} topicSlug={loaded.sim.topic_slug} />
              <p className="text-[12px] muted mt-2">
                Play with the board right here; your question stays underneath.
              </p>
            </div>
          )}

          {!loading && loaded?.kind === "question" && (
            <div>
              <p className="text-[15.5px] leading-relaxed qtext"><MathText text={loaded.question.stem} /></p>
              <div className="mt-3 grid gap-2">
                {loaded.question.options.map((o) => (
                  <div key={o.label} className="opt p-3 rounded-2xl text-[14px] cursor-default">
                    <span className="inline-flex font-semibold mr-2.5 mono text-[12px] items-center justify-center"
                      style={{ width: 24, height: 24, border: "1.5px solid var(--line)", borderRadius: 99 }}>
                      {o.label}
                    </span>
                    <MathText text={o.text} />
                  </div>
                ))}
              </div>
              <p className="text-[12px] muted mt-2">Answers live in the hall — this is the doorway, not the answer sheet.</p>
            </div>
          )}

          {!loading && !loaded && (
            <p className="text-[14px] muted">This connection lost its content — the full page may still have it.</p>
          )}
        </div>

        <footer className="preview-foot">
          <a href={previewHref(target)} className="btn btn-primary !py-3 !px-5 text-[14.5px]">
            Open the full {kindLabel(target.kind).toLowerCase()} →
          </a>
          <button className="btn btn-secondary !py-3 !px-5 text-[14.5px]" onClick={onClose}>
            Stay with the question
          </button>
        </footer>
      </div>
    </div>
  );
}

function ArticlePreview({ article, target }: { article: Article; target: PreviewTarget }) {
  const excerpt = articleExcerpt(article.body, target.anchor);
  return (
    <div>
      {excerpt.quote && (
        <blockquote className="preview-quote">
          <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>THE QUOTE</p>
          <p className="text-[15px] leading-relaxed mt-1"><MathText text={excerpt.quote} /></p>
        </blockquote>
      )}
      {excerpt.heading && (
        <h3 className="text-[17px] font-semibold tracking-tight mt-1 mb-1">{excerpt.heading}</h3>
      )}
      <div className="prose-lite mt-2">
        {parseArticleBlocks(excerpt.text).map((b, i) =>
          b.kind === "h2" ? (
            <h4 key={i} className="mt-4 mb-1 text-[15px] font-semibold"><MathText text={b.text} /></h4>
          ) : b.kind === "ul" ? (
            <ul key={i} className="ml-5 list-disc text-[14.5px]">
              {b.items.map((li, j) => <li key={j} className="mt-0.5"><MathText text={li} /></li>)}
            </ul>
          ) : (
            <p key={i} className="mt-2 text-[14.5px] leading-relaxed"><MathText text={b.text} /></p>
          )
        )}
      </div>
      {target.anchor?.type !== "full" && (
        <p className="text-[12px] muted mt-3">Showing the connected slice. The full brief continues on the article page.</p>
      )}
    </div>
  );
}
