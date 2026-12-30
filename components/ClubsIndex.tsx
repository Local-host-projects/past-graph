"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ClubGroup } from "@/lib/clubs";

/* Each subject gets a stable accent from the brand palette so a club slide
   feels like a cover, not a database row. */
const ACCENTS: Array<{ accent: string; glow: string; ink: string }> = [
  { accent: "#c8f55b", glow: "rgba(200,245,91,0.22)", ink: "#16130c" },
  { accent: "#ff7a33", glow: "rgba(255,99,32,0.24)", ink: "#1d1208" },
  { accent: "#7ad7f0", glow: "rgba(122,215,240,0.22)", ink: "#0c1519" },
  { accent: "#ffd166", glow: "rgba(255,209,102,0.22)", ink: "#1a1408" },
  { accent: "#c7b9ff", glow: "rgba(199,185,255,0.22)", ink: "#14101f" },
  { accent: "#ff9db5", glow: "rgba(255,157,181,0.22)", ink: "#1d0f14" },
];

function accentFor(subject: string) {
  let h = 0;
  for (let i = 0; i < subject.length; i++) h = (h * 31 + subject.charCodeAt(i)) >>> 0;
  return ACCENTS[h % ACCENTS.length];
}

function initialsOf(name: string) {
  const words = name
    .replace(/[^a-zA-Z ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "PG";
  return (words[0][0] + (words[1]?.[0] ?? words[0][1] ?? "")).toUpperCase();
}

export default function ClubsIndex({
  groups,
  source = "db",
  embedded = false,
}: {
  groups: ClubGroup[];
  source?: "db" | "fallback";
  /** Rendered below the prompt studio on /clubs instead of full-screen. */
  embedded?: boolean;
}) {
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");
  const [idx, setIdx] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const subjects = useMemo(() => {
    const map = new Map<string, { subject: string; name: string; topics: number; questions: number }>();
    for (const g of groups) {
      const cur = map.get(g.subject) ?? { subject: g.subject, name: g.subjectName, topics: 0, questions: 0 };
      cur.topics += 1;
      cur.questions += g.count;
      map.set(g.subject, cur);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [groups]);

  const totalQuestions = useMemo(() => groups.reduce((n, g) => n + g.count, 0), [groups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .filter((g) => subject === "all" || g.subject === subject)
      .filter(
        (g) =>
          !q ||
          g.topicName.toLowerCase().includes(q) ||
          g.subjectName.toLowerCase().includes(q) ||
          g.topic.includes(q)
      )
      .slice()
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName) || b.count - a.count);
  }, [groups, subject, query]);

  /* A filter change is a new feed: return to its first slide. */
  useEffect(() => {
    setIdx(0);
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [subject, query]);

  /* Track the visible slide for the counter + keyboard navigation. */
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.55) {
            const i = Number((entry.target as HTMLElement).dataset.i);
            if (!Number.isNaN(i)) setIdx(i);
          }
        }
      },
      { root: el, threshold: [0.55] }
    );
    el.querySelectorAll<HTMLElement>(".cg-slide").forEach((slide) => io.observe(slide));
    return () => io.disconnect();
  }, [filtered.length]);

  const scrollTo = useCallback((i: number) => {
    const total = filtered.length;
    if (!total) return;
    const next = Math.max(0, Math.min(total - 1, i));
    const el = scrollerRef.current?.querySelector<HTMLElement>(`.cg-slide[data-i="${next}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [filtered.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.key === "ArrowDown" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        scrollTo(idx + 1);
      } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        scrollTo(idx - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, scrollTo]);

  const position = filtered.length ? `${Math.min(idx + 1, filtered.length)} / ${filtered.length}` : `0 / 0`;

  return (
    <div className={`cg-feed${embedded ? " cg-feed-embedded" : ""}`} role="region" aria-label="Clubs feed">
      <div
        ref={scrollerRef}
        className="cg-feed-scroller"
        tabIndex={0}
        aria-label="Topic club slides — scroll for the next club"
      >
        {filtered.length === 0 ? (
          <section className="cg-slide cg-slide-empty" data-i={0}>
            <div className="cg-slide-inner">
              <p className="cg-slide-kicker mono">NO MATCH IN THE CLUB FEED</p>
              <h2>No topic matches that search.</h2>
              <p className="cg-slide-blurb">
                Try a subject name, or clear the search to walk every group in the bank.
              </p>
              <div className="cg-slide-actions">
                <button
                  type="button"
                  className="cg-slide-cta"
                  onClick={() => {
                    setQuery("");
                    setSubject("all");
                  }}
                >
                  Show all clubs →
                </button>
                <Link className="cg-slide-ghost" href="/clubs">
                  Reset the feed
                </Link>
              </div>
            </div>
          </section>
        ) : (
          filtered.map((g, i) => {
            const tone = accentFor(g.subject);
            return (
              <section
                key={g.slug}
                className="cg-slide"
                data-i={i}
                style={
                  {
                    "--cg-accent": tone.accent,
                    "--cg-glow": tone.glow,
                    "--cg-accent-ink": tone.ink,
                  } as React.CSSProperties
                }
                aria-label={`${g.topicName} — ${g.subjectName} club`}
              >
                <div className="cg-slide-orb" aria-hidden="true" />
                <span className="cg-slide-glyph" aria-hidden="true">
                  {initialsOf(g.subjectName)}
                </span>
                <div className="cg-slide-inner">
                  <div className="cg-slide-top">
                    <span className="cg-slide-subject mono">{g.subjectName}</span>
                    <span className="cg-slide-count mono">
                      {g.count.toLocaleString()} question{g.count === 1 ? "" : "s"}
                    </span>
                  </div>

                  <p className="cg-slide-kicker mono">
                    TOPIC CLUB · {String(i + 1).padStart(2, "0")} / {filtered.length}
                  </p>
                  <h2 className="cg-slide-title">{g.topicName}</h2>
                  <p className="cg-slide-blurb">
                    One room for {g.topicName}: talk through the method, tag questions from the bank,
                    race to solve them and draw the working on a shared board.
                  </p>

                  <div className="cg-slide-stats">
                    <div>
                      <strong>{g.count.toLocaleString()}</strong>
                      <span>tagged questions</span>
                    </div>
                    <div>
                      <strong>4</strong>
                      <span>tools in the room</span>
                    </div>
                    <div>
                      <strong>1</strong>
                      <span>topic, no noise</span>
                    </div>
                  </div>

                  <div className="cg-slide-tools" aria-label="What is inside this club">
                    <span>Thread</span>
                    <span>Tag questions</span>
                    <span>Race</span>
                    <span>Whiteboard</span>
                  </div>

                  <div className="cg-slide-actions">
                    <a className="cg-slide-cta" href={`/clubs/${g.slug}`}>
                      Enter the club room <span aria-hidden="true">→</span>
                    </a>
                    <a
                      className="cg-slide-ghost"
                      href={`/practice?mode=wander&subject=${encodeURIComponent(g.subject)}&topic=${encodeURIComponent(g.topic)}`}
                    >
                      Practise this topic
                    </a>
                  </div>
                </div>
              </section>
            );
          })
        )}
      </div>

      <header className="cg-feed-chrome">
        <div className="cg-feed-bar">
          <a href={embedded ? "#top" : "/"} className="cg-feed-exit">
            {embedded ? "↑ Goal studio" : "✕ Exit"}
          </a>
          <span className="cg-feed-pos mono">CLUBS FEED · {position}</span>
          <span className="cg-feed-total mono">
            {totalQuestions.toLocaleString()} questions · {groups.length} groups
          </span>
        </div>

        <div className="cg-feed-controls">
          <label className="cg-feed-search">
            <span className="cg-sr">Search clubs</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a topic — photosynthesis, titration, quadratics…"
              aria-label="Search clubs"
            />
          </label>
          <div className="cg-feed-chips" role="group" aria-label="Filter by subject">
            <button
              type="button"
              className={`cg-feed-chip${subject === "all" ? " is-on" : ""}`}
              aria-pressed={subject === "all"}
              onClick={() => setSubject("all")}
            >
              All subjects <span>{totalQuestions.toLocaleString()}</span>
            </button>
            {subjects.map((s) => (
              <button
                key={s.subject}
                type="button"
                className={`cg-feed-chip${subject === s.subject ? " is-on" : ""}`}
                aria-pressed={subject === s.subject}
                onClick={() => setSubject(s.subject)}
              >
                {s.name} <span>{s.questions.toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>

        {source === "fallback" ? (
          <p className="cg-feed-notice" role="status">
            The question bank is slow to respond, so this is a starter list of topics. Opening a
            group still reads live questions.
          </p>
        ) : null}

        {filtered.length > 1 ? (
          <div className="cg-feed-nav" aria-hidden="true">
            <button type="button" onClick={() => scrollTo(idx - 1)} disabled={idx <= 0} aria-label="Previous club">
              ↑
            </button>
            <button
              type="button"
              onClick={() => scrollTo(idx + 1)}
              disabled={idx >= filtered.length - 1}
              aria-label="Next club"
            >
              ↓
            </button>
          </div>
        ) : null}
      </header>
    </div>
  );
}
