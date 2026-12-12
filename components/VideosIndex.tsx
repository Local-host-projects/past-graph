"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Topic, Video } from "@/lib/types";
import { isPremiumVideo } from "@/lib/premium-content";
import { ALL_SUBJECTS, SUBJECT_NAME, subjectColor } from "@/lib/curriculum";

type Sort = "curated" | "newest" | "az" | "topic";

const SORT_LABEL: Record<Sort, string> = {
  curated: "Curated order",
  newest: "Newest added",
  az: "A–Z",
  topic: "By topic",
};

export default function VideosIndex() {
  const supabase = useMemo(() => createClient(), []);
  const [videos, setVideos] = useState<Video[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [premium, setPremium] = useState(false);
  const [subject, setSubject] = useState("all");
  const [topic, setTopic] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("curated");

  /* field-kit links land on the exact subject/topic cut, not the whole index */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedSubject = params.get("subject");
    const linkedTopic = params.get("topic");
    if (linkedSubject) setSubject(linkedSubject);
    if (linkedTopic) setTopic(linkedTopic);
  }, []);

  useEffect(() => {
    (async () => {
      const [{ data }, topicRows, me] = await Promise.all([
        supabase.from("videos").select("*").order("created_at", { ascending: true }),
        supabase.from("topics").select("*").order("name"),
        fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false })),
      ]);
      setVideos((data as Video[]) ?? []);
      setTopics((topicRows.data as Topic[]) ?? []);
      setPremium(Boolean((me as { premium?: boolean }).premium));
      setLoading(false);
    })();
  }, [supabase]);

  const topicName = useMemo(
    () => Object.fromEntries(topics.map((t) => [t.slug, t.name])) as Record<string, string>,
    [topics]
  );

  const subjectOptions = useMemo(() => {
    const present = new Set(videos.map((v) => v.subject_slug));
    const known = ALL_SUBJECTS.filter((s) => present.has(s.slug)).map((s) => ({
      slug: s.slug,
      name: s.name,
      color: s.color,
    }));
    const unknown = [...present]
      .filter((slug) => !ALL_SUBJECTS.some((s) => s.slug === slug))
      .map((slug) => ({ slug, name: SUBJECT_NAME[slug] ?? slug, color: subjectColor(slug) }));
    return [...known, ...unknown];
  }, [videos]);

  const topicOptions = useMemo(() => {
    const present = new Set(
      videos.filter((v) => subject === "all" || v.subject_slug === subject).map((v) => v.topic_slug)
    );
    return [...present]
      .map((slug) => ({ slug, name: topicName[slug] ?? slug.replace(/-/g, " ") }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [videos, subject, topicName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = videos.filter((v) => {
      if (subject !== "all" && v.subject_slug !== subject) return false;
      if (topic !== "all" && v.topic_slug !== topic) return false;
      if (!q) return true;
      const haystack = `${v.title} ${v.channel} ${v.blurb} ${topicName[v.topic_slug] ?? ""} ${v.topic_slug}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sort === "newest") return (b.created_at ?? "").localeCompare(a.created_at ?? "") || a.title.localeCompare(b.title);
      if (sort === "az") return a.title.localeCompare(b.title);
      if (sort === "topic") {
        const sa = SUBJECT_NAME[a.subject_slug] ?? a.subject_slug;
        const sb = SUBJECT_NAME[b.subject_slug] ?? b.subject_slug;
        return sa.localeCompare(sb) || (topicName[a.topic_slug] ?? a.topic_slug).localeCompare(topicName[b.topic_slug] ?? b.topic_slug) || a.title.localeCompare(b.title);
      }
      return 0;
    });
  }, [videos, subject, topic, query, sort, topicName]);

  const free = useMemo(() => filtered.filter((v) => !isPremiumVideo(v.youtube_id)), [filtered]);
  const paid = useMemo(() => filtered.filter((v) => isPremiumVideo(v.youtube_id)), [filtered]);
  const active = subject !== "all" || topic !== "all" || query.trim() !== "" || sort !== "curated";

  function pickSubject(slug: string) {
    setSubject(slug);
    setTopic("all");
  }

  function clearFilters() {
    setSubject("all");
    setTopic("all");
    setQuery("");
    setSort("curated");
  }

  function shelf(list: Video[], title: string, note: string, locked: boolean) {
    if (!list.length) return null;
    return (
      <section className="mt-9">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h2 className="display text-[22px]">{title}</h2>
          <span className="chip !py-1 !px-3 text-[11.5px]">{list.length} {list.length === 1 ? "video" : "videos"}</span>
          {locked && <span className="chip chip-leaf !py-1 !px-3 text-[11.5px]">🔓 Included with Premium</span>}
        </div>
        <p className="muted text-[13.5px] mt-1">{note}</p>
        <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {list.map((v) => {
            const name = topicName[v.topic_slug] ?? v.topic_slug.replace(/-/g, " ");
            const colour = subjectColor(v.subject_slug);
            return (
              <a key={v.id} href={`/videos/${v.id}`} className="group">
                <div className="relative rounded-2xl overflow-hidden bg-[var(--bg-2)] aspect-video">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  {locked && <span className="absolute top-2.5 right-2.5 chip !py-1 !px-2.5 text-[11px]">★ Premium</span>}
                </div>
                <h3 className="mt-2.5 text-[15px] font-semibold leading-snug tracking-tight">{v.title}</h3>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 mono text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ border: "1px solid rgba(32,26,17,0.22)", background: "var(--card-bg)", color: "var(--ink)" }}
                  >
                    <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: colour, display: "block" }} />
                    {SUBJECT_NAME[v.subject_slug] ?? v.subject_slug}
                  </span>
                  <span className="mono text-[10.5px]" style={{ color: "var(--muted)" }}>#{name}</span>
                </div>
                <p className="text-[13px] muted mt-1">{v.channel}</p>
              </a>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8">
      <h1 className="display text-[34px] sm:text-[44px]">Video index</h1>
      <p className="muted mt-1.5 text-[15px] max-w-[65ch]">
        Explainers indexed to the exact timestamp where they unlock a topic — and sectioned for
        retrieval: watch a new section and it quizzes you on the one before it. Play one and a
        pop-up will find you; the simulation opens beside the running video.
      </p>

      {loading ? (
        <p className="muted text-[14px] mt-10">Loading…</p>
      ) : !videos.length ? (
        <div className="card p-8 mt-8 text-center">
          <p className="text-[17px] font-semibold">The index is empty</p>
          <p className="muted text-[14px] mt-1">Run supabase/seed.sql in the Supabase SQL editor to load the researched catalog.</p>
        </div>
      ) : (
        <>
          <div className="card p-4 sm:p-5 mt-6">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>FILTER THE INDEX</span>
              {active && (
                <button type="button" onClick={clearFilters} className="mono text-[11px] font-semibold underline underline-offset-2">
                  Clear · {filtered.length} of {videos.length}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 mt-3">
              <button
                type="button"
                onClick={() => pickSubject("all")}
                className="mono text-[11.5px] font-semibold px-3 py-1.5 rounded-full"
                style={subject === "all"
                  ? { background: "var(--ink)", color: "var(--paper)", border: "1.5px solid var(--ink)" }
                  : { background: "transparent", color: "var(--ink)", border: "1.5px solid rgba(32,26,17,0.3)" }}
                aria-pressed={subject === "all"}
              >
                All subjects
              </button>
              {subjectOptions.map((s) => {
                const count = videos.filter((v) => v.subject_slug === s.slug).length;
                return (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => pickSubject(s.slug)}
                    className="mono text-[11.5px] font-semibold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5"
                    style={subject === s.slug
                      ? { background: "var(--ink)", color: "var(--paper)", border: "1.5px solid var(--ink)" }
                      : { background: "var(--card-bg)", color: "var(--ink)", border: "1.5px solid rgba(32,26,17,0.22)" }}
                    aria-pressed={subject === s.slug}
                  >
                    <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: s.color, display: "block" }} />
                    {s.name} <span style={{ opacity: 0.55 }}>· {count}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2.5 mt-4">
              <label className="block">
                <span className="sr-only">Search videos</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search title, channel or topic"
                  className="w-full rounded-full px-4 py-2.5 text-[13.5px]"
                  style={{ border: "1.5px solid var(--line)", background: "#fff", color: "var(--ink)" }}
                />
              </label>
              <label className="block">
                <span className="sr-only">Filter by topic</span>
                <select
                  className="w-full rounded-full px-4 py-2.5 text-[13.5px] cursor-pointer"
                  style={{ border: "1.5px solid var(--line)", background: "var(--card-bg)", color: "var(--ink)" }}
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  aria-label="Filter by topic"
                >
                  <option value="all">Every topic</option>
                  {topicOptions.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="sr-only">Sort videos</span>
                <select
                  className="w-full rounded-full px-4 py-2.5 text-[13.5px] cursor-pointer"
                  style={{ border: "1.5px solid var(--line)", background: "var(--card-bg)", color: "var(--ink)" }}
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  aria-label="Sort videos"
                >
                  {(Object.keys(SORT_LABEL) as Sort[]).map((key) => (
                    <option key={key} value={key}>{SORT_LABEL[key]}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {!filtered.length ? (
            <div className="card p-8 mt-8 text-center">
              <p className="text-[17px] font-semibold">No video matches this cut</p>
              <p className="muted text-[14px] mt-1">Try another subject, topic or search term.</p>
              <button type="button" onClick={clearFilters} className="btn btn-secondary mt-4">Clear filters</button>
            </div>
          ) : (
            <>
              {shelf(free, "Free — the onramp", "Core explainers every candidate should watch. Timed notes, sims, and section quizzes included.", false)}
              {shelf(paid, "Premium archive", "Long-form deep-dives and the second-order pieces — full arc, quiz checkpoints at every section boundary.", !premium)}
            </>
          )}
        </>
      )}
    </div>
  );
}
