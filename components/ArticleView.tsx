"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Article, Sim, Video } from "@/lib/types";
import { isPremiumArticle } from "@/lib/premium-content";
import { parseArticleBlocks } from "@/lib/connections";
import SimView from "./Sim";
import MathText from "./MathText";
import CollabComposer, { type ComposerSource } from "./CollabComposer";
import CollabResponses from "./CollabResponses";
import ActivityBeacon from "./ActivityBeacon";

export default function ArticleView() {
  const params = useParams<{ slug: string }>();
  const sp = useSearchParams();
  const section = sp.get("section");
  const quote = sp.get("quote");
  const supabase = useMemo(() => createClient(), []);
  const [article, setArticle] = useState<Article | null>(null);
  const [sims, setSims] = useState<Sim[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [qCount, setQCount] = useState<number | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const bodyRef = useRef<HTMLElement>(null);
  const [askSource, setAskSource] = useState<ComposerSource | null>(null);
  const [shareRefresh, setShareRefresh] = useState(0);
  const [highlight, setHighlight] = useState<{ text: string; heading?: string } | null>(null);

  useEffect(() => {
    (async () => {
      const { data: a } = await supabase.from("articles").select("*").eq("slug", params.slug).maybeSingle();
      setArticle(a as Article);
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false }));
      setPremium(Boolean((me as { premium?: boolean }).premium));
      if (a) {
        const { count } = await supabase
          .from("questions")
          .select("id", { count: "exact", head: true })
          .eq("topic_slug", a.topic_slug);
        setQCount(count ?? 0);
        const [s, v] = await Promise.all([
          supabase.from("sims").select("*").eq("topic_slug", a.topic_slug),
          supabase.from("videos").select("*").eq("topic_slug", a.topic_slug).limit(2),
        ]);
        setSims((s.data as Sim[]) ?? []);
        setVideos((v.data as Video[]) ?? []);
      }
      setLoading(false);
    })();
  }, [params.slug, supabase]);

  /* connected deep link: land on the exact section or quote the graph sent.
     `loading` is a dependency on purpose: the article object arrives before
     loading flips false, so an effect that only watched the body could fire
     against the loading screen and never retry once the prose mounted. */
  const body = article?.body ?? "";
  useEffect(() => {
    if (loading || !body) return;
    const t = window.setTimeout(() => {
      if (section) {
        const wanted = norm(section);
        /* render ids count only "## " lines — match the same headings here */
        const headings = body.split(/\r?\n/).filter((line) => line.startsWith("## "));
        const i = headings.findIndex((line) => {
          const heading = norm(line.slice(3));
          return heading === wanted || (wanted !== "" && heading.includes(wanted));
        });
        if (i >= 0) document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (quote) {
        document.getElementById("connected-quote")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 140);
    return () => window.clearTimeout(t);
  }, [loading, body, section, quote]);

  /* REQ-020: selecting prose offers a share anchored to the exact highlight. */
  useEffect(() => {
    if (loading || !article) return;
    const read = () => {
      const sel = window.getSelection();
      const root = bodyRef.current;
      if (!sel || sel.isCollapsed || !root) {
        setHighlight(null);
        return;
      }
      const text = sel.toString().replace(/\s+/g, " ").trim();
      const node = sel.anchorNode;
      if (text.length < 16 || text.length > 320 || !node || !root.contains(node)) {
        setHighlight(null);
        return;
      }
      let heading: string | undefined;
      root.querySelectorAll("h2").forEach((h) => {
        if (h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) {
          heading = h.textContent?.trim() || heading;
        }
      });
      setHighlight({ text, heading });
    };
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, [loading, article]);

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-16 muted text-[14px]">Loading…</p>;
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-[20px] font-semibold">Article not found</p>
        <Link href="/articles" className="text-[var(--accent)] text-[14px]">← Back to articles</Link>
      </div>
    );
  }

  const gated = isPremiumArticle(article.slug) && premium === false;
  const blocks = parseArticleBlocks(article.body);
  const wantedQuote = quote ? norm(quote) : "";
  const quoteBlock = wantedQuote
    ? blocks.findIndex((b) => norm(b.kind === "ul" ? b.items.join(" ") : b.text).includes(wantedQuote))
    : -1;
  let headingIndex = -1;

  function openAsk(heading?: string, picked?: string) {
    setAskSource({
      kind: "article",
      id: article!.slug,
      title: article!.title,
      subject: article!.subject_slug,
      heading: heading || undefined,
      quote: picked || undefined,
      topicSlug: article!.topic_slug,
    });
    setHighlight(null);
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8">
      <Link href="/articles" className="text-[13px] muted hover:text-[var(--ink)]">← Articles</Link>
      <div className="mt-3 grid lg:grid-cols-[1fr_320px] gap-10 items-start">
        <article ref={bodyRef}>
          <ActivityBeacon
            type="article"
            refId={article.slug}
            subject={article.subject_slug}
            topic={article.topic_slug}
            active={!gated}
          />
          <h1 className="display text-[30px] sm:text-[38px]">{article.title}</h1>
          <p className="muted text-[13px] mt-1.5">{article.read_min} min read · {article.subject_slug}</p>
          {!gated && (
            <div className="article-ask-row">
              <button type="button" className="watch-tool" onClick={() => openAsk(section ?? undefined, quote ?? undefined)}>
                <span aria-hidden>⌇</span> Ask about this article
              </button>
              <span className="article-ask-hint">Or select a passage to attach a question to it.</span>
            </div>
          )}
          {(section || quote) && (
            <div className="mt-3 flex items-center gap-2 flex-wrap rounded-2xl px-3 py-2" style={{ background: "var(--paper-2)", border: "1.5px dashed rgba(32,26,17,0.28)" }}>
              <span className="mono text-[10.5px] tracking-[0.12em]" style={{ color: "var(--zest-deep)" }}>
                CONNECTED SLICE
              </span>
              <span className="text-[12.5px] muted truncate max-w-[46ch]">
                {section ? `Section: ${section}` : `Quote: “${quote}”`}
              </span>
              <a href={`/articles/${article.slug}`} className="text-[12px] font-semibold underline underline-offset-2 ml-auto">
                Read from the top
              </a>
            </div>
          )}
          {qCount !== null && (
            <a
              href={`/practice?mode=wander&subject=${article.subject_slug}&topic=${article.topic_slug}&enter=1`}
              className="chip chip-leaf !text-[12px] mt-3"
              style={{ cursor: "pointer" }}
            >
              Practice this topic · {qCount} questions →
            </a>
          )}
          {gated ? (
            <div className="card p-6 mt-6">
              <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PREMIUM · ★</p>
              <p className="text-[15px] mt-2 leading-relaxed max-w-[55ch]">
                The opening is free — the full piece, its worked examples and the linked questions live on the premium shelf.
                ₦1,500 covers a three-month term; ₦3,000 covers the full six-month season.
              </p>
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                <Link href="/pricing" className="btn btn-primary !py-2 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
                <Link href="/articles" className="text-[13.5px] muted underline">Free shelf</Link>
              </div>
            </div>
          ) : (
          <div className="mt-5 max-w-[68ch]">
            {blocks.map((b, i) => {
              if (b.kind === "h2") {
                headingIndex += 1;
                return (
                  <h2
                    key={i}
                    id={i === quoteBlock ? "connected-quote" : `sec-${headingIndex}`}
                    className="text-[21px] font-semibold tracking-tight mt-7 mb-1.5 scroll-mt-24"
                  >
                    <MathText text={b.text} />
                  </h2>
                );
              }
              if (b.kind === "ul") {
                return (
                  <ul key={i} className="ml-5 list-disc text-[16px] leading-relaxed mt-2">
                    {b.items.map((li, j) => {
                      const hit = i === quoteBlock && norm(li).includes(wantedQuote);
                      return (
                        <li key={j} id={hit ? "connected-quote" : undefined} className={`mt-1 scroll-mt-24 ${hit ? "quote-hit" : ""}`}>
                          <MathText text={li} />
                        </li>
                      );
                    })}
                  </ul>
                );
              }
              return (
                <p
                  key={i}
                  id={i === quoteBlock ? "connected-quote" : undefined}
                  className={`text-[16px] leading-[1.65] mt-3 scroll-mt-24 ${i === quoteBlock ? "quote-hit" : ""}`}
                >
                  <MathText text={b.text} />
                </p>
              );
            })}
          </div>
          )}
          {!gated && <CollabResponses kind="article" id={article.slug} refreshKey={shareRefresh} />}
          {!gated && (
            <p className="share2-article-entry">
              Sending more than one passage?{" "}
              <a href={`/shares/new?article=${encodeURIComponent(article.slug)}`}>Build a multi-anchor study set →</a>
            </p>
          )}
        </article>
        {highlight && !gated && (
          <div className="article-highlight-bar" role="region" aria-label="Selected passage">
            <span className="article-highlight-text">“{highlight.text.length > 96 ? highlight.text.slice(0, 95) + "…" : highlight.text}”</span>
            <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={() => openAsk(highlight.heading, highlight.text)}>
              Ask about this highlight
            </button>
            <a
              href={`/shares/new?${new URLSearchParams({
                article: article.slug,
                ...(highlight.heading ? { heading: highlight.heading } : {}),
                quote: highlight.text,
              }).toString()}`}
              className="btn btn-secondary !py-2 !px-4 !text-[13px]"
            >
              Build a study set
            </a>
            <button type="button" className="x" aria-label="Clear the highlight" onClick={() => { window.getSelection()?.removeAllRanges(); setHighlight(null); }}>
              ✕
            </button>
          </div>
        )}
        <aside className="lg:sticky lg:top-16 grid gap-4">
          {sims[0] && <SimView sim={sims[0]} topicSlug={sims[0].topic_slug} />}
          {videos.map((v) => (
            <a key={v.id} href={`/videos/${v.id}`} className="card-flat p-3.5 hover:shadow-md transition-shadow">
              <span className="block text-[13.5px] font-medium leading-snug">{v.title}</span>
              <span className="block text-[12px] muted mt-0.5">Watch with timestamp pop-ups →</span>
            </a>
          ))}
        </aside>
      </div>

      {askSource && (
        <CollabComposer
          source={askSource}
          onClose={() => setAskSource(null)}
          onCreated={() => setShareRefresh((n) => n + 1)}
        />
      )}
    </div>
  );
}

const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();
