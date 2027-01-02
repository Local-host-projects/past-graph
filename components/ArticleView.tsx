"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Article, Sim, Video } from "@/lib/types";
import { isPremiumArticle } from "@/lib/premium-content";
import { parseArticleBlocks, type ArticleBlock } from "@/lib/connections";
import SimView from "./Sim";
import MathText from "./MathText";
import ActivityBeacon from "./ActivityBeacon";

const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

function blockText(block: ArticleBlock) {
  return block.kind === "ul" ? block.items.join(" ") : block.text;
}

function headingBeforeQuote(blocks: ArticleBlock[], wantedQuote: string): string | undefined {
  let heading: string | undefined;
  for (const block of blocks) {
    if (block.kind === "h2") {
      heading = block.text;
      continue;
    }
    if (norm(blockText(block)).includes(wantedQuote)) return heading;
  }
  return undefined;
}

/* Reading page only. Building an article share (highlight, tag, attach
   questions, save a link) lives on its own route: /articles/<slug>/share. */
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

  const articleSlug = params.slug ?? "";

  /* ---------------- load the article and its shelf ---------------- */
  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      const { data: a } = await supabase.from("articles").select("*").eq("slug", articleSlug).maybeSingle();
      if (!alive) return;
      setArticle(a as Article);
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false }));
      if (!alive) return;
      setPremium(Boolean((me as { premium?: boolean }).premium));
      if (a) {
        const { count } = await supabase
          .from("questions")
          .select("id", { count: "exact", head: true })
          .eq("topic_slug", a.topic_slug);
        if (!alive) return;
        setQCount(count ?? 0);
        const [s, v] = await Promise.all([
          supabase.from("sims").select("*").eq("topic_slug", a.topic_slug),
          supabase.from("videos").select("*").eq("topic_slug", a.topic_slug).limit(2),
        ]);
        if (!alive) return;
        setSims((s.data as Sim[]) ?? []);
        setVideos((v.data as Video[]) ?? []);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [articleSlug, supabase]);

  const body = article?.body ?? "";
  const blocks = useMemo(() => parseArticleBlocks(body), [body]);
  const gated = Boolean(article && isPremiumArticle(article.slug) && premium === false);

  /* Connected deep link: land on the exact section or quote the graph sent. */
  useEffect(() => {
    if (loading || !body) return;
    const t = window.setTimeout(() => {
      if (section) {
        const wanted = norm(section);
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

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-16 muted text-[14px]">Loading…</p>;
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-[20px] font-semibold">Article not found</p>
        <Link href="/articles" className="text-[var(--accent)] text-[14px]">← Back to articles</Link>
      </div>
    );
  }

  const wantedQuote = quote ? norm(quote) : "";
  const quoteBlock = wantedQuote
    ? blocks.findIndex((block) => block.kind !== "h2" && norm(blockText(block)).includes(wantedQuote))
    : -1;

  const builderPath = `/articles/${encodeURIComponent(article.slug)}/share`;
  const builderParams = new URLSearchParams();
  if (section) builderParams.set("section", section);
  if (quote) builderParams.set("quote", quote);
  const carriedHeading = sp.get("heading") || (quote ? headingBeforeQuote(blocks, wantedQuote) : undefined);
  if (carriedHeading) builderParams.set("heading", carriedHeading);
  const shareHref = builderParams.toString() ? `${builderPath}?${builderParams.toString()}` : builderPath;

  let headingIndex = -1;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link href="/articles" className="text-[13px] muted hover:text-[var(--ink)]">← Articles</Link>
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/shares" className="text-[13px] muted hover:text-[var(--ink)]">Your shares →</Link>
          {!gated && (
            <Link href={builderPath} className="btn btn-secondary !py-1.5 !px-3.5 !text-[12.5px]">
              <span aria-hidden>✎</span> Build a share
            </Link>
          )}
        </div>
      </div>
      <div className="mt-3 grid lg:grid-cols-[1fr_320px] gap-10 items-start">
        <article>
          <ActivityBeacon
            type="article"
            refId={article.slug}
            subject={article.subject_slug}
            topic={article.topic_slug}
            active={!gated}
          />
          <h1 className="display text-[30px] sm:text-[38px]">{article.title}</h1>
          <p className="muted text-[13px] mt-1.5">{article.read_min} min read · {article.subject_slug}</p>
          {(section || quote) && (
            <div className="study-slice">
              <span className="mono text-[10.5px] tracking-[0.12em]" style={{ color: "var(--zest-deep)" }}>
                CONNECTED SLICE
              </span>
              <span className="text-[12.5px] muted truncate max-w-[46ch]">
                {section ? `Section: ${section}` : `Quote: “${quote}”`}
              </span>
              {!gated && (
                <Link href={shareHref} className="watch-tool">
                  Ask a question about this {quote ? "quote" : "section"}
                </Link>
              )}
              <Link href={`/articles/${article.slug}`} className="text-[12px] font-semibold underline underline-offset-2 ml-auto">
                Read from the top
              </Link>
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
            <div className="mt-5 max-w-[68ch] study-prose">
              {blocks.map((b, i) => {
                if (b.kind === "h2") {
                  headingIndex += 1;
                  return (
                    <h2
                      key={i}
                      id={i === quoteBlock ? "connected-quote" : `sec-${headingIndex}`}
                      data-block-index={i}
                      className={`text-[21px] font-semibold tracking-tight mt-7 mb-1.5 scroll-mt-24${i === quoteBlock ? " quote-hit" : ""}`}
                    >
                      <MathText text={b.text} />
                    </h2>
                  );
                }
                if (b.kind === "ul") {
                  return (
                    <ul key={i} data-block-index={i} className="ml-5 list-disc text-[16px] leading-relaxed mt-2">
                      {b.items.map((li, j) => {
                        const hit = i === quoteBlock && norm(li).includes(wantedQuote);
                        return (
                          <li
                            key={j}
                            id={hit ? "connected-quote" : undefined}
                            data-block-index={i}
                            className={`mt-1 scroll-mt-24${hit ? " quote-hit" : ""}`}
                          >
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
                    data-block-index={i}
                    className={`text-[16px] leading-[1.65] mt-3 scroll-mt-24${i === quoteBlock ? " quote-hit" : ""}`}
                  >
                    <MathText text={b.text} />
                  </p>
                );
              })}
            </div>
          )}
        </article>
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
    </div>
  );
}
