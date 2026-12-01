"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Article, Sim, Video } from "@/lib/types";
import { isPremiumArticle } from "@/lib/premium-content";
import { parseArticleBlocks } from "@/lib/connections";
import SimView from "./Sim";
import MathText from "./MathText";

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

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-16 muted text-[14px]">Loading…</p>;
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-[20px] font-semibold">Article not found</p>
        <a href="/articles" className="text-[var(--accent)] text-[14px]">← Back to articles</a>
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

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8">
      <a href="/articles" className="text-[13px] muted hover:text-[var(--ink)]">← Articles</a>
      <div className="mt-3 grid lg:grid-cols-[1fr_320px] gap-10 items-start">
        <article>
          <h1 className="display text-[30px] sm:text-[38px]">{article.title}</h1>
          <p className="muted text-[13px] mt-1.5">{article.read_min} min read · {article.subject_slug}</p>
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
                ₦750 covers the whole six-month season.
              </p>
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                <a href="/pricing" className="btn btn-primary !py-2 !px-5 !text-[14px]">Get Premium · ₦750</a>
                <a href="/articles" className="text-[13.5px] muted underline">Free shelf</a>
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
        </article>
        <aside className="lg:sticky lg:top-16 grid gap-4">
          {sims[0] && <SimView sim={sims[0]} />}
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

const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();
