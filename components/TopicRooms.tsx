"use client";

import { useMemo, useState } from "react";
import type { ClubGroup } from "@/lib/clubs";

/**
 * Lightweight topic-room directory for /clubs.
 *
 * Replaces the old 280-slide embedded feed on the home page: every topic
 * group in the bank stays discoverable through search, subject filters and a
 * full-list reveal, without turning the prompt page into a second feed.
 */

const PAGE = 24;

export default function TopicRooms({ groups, source = "db" }: { groups: ClubGroup[]; source?: "db" | "fallback" }) {
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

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

  const visible = showAll ? filtered : filtered.slice(0, PAGE);
  const filteredQuestions = filtered.reduce((n, g) => n + g.count, 0);

  return (
    <section className="topic-rooms" aria-label="Topic rooms">
      <div className="topic-rooms-head">
        <div>
          <p className="topic-rooms-kicker mono">TOPIC ROOMS</p>
          <h2 className="topic-rooms-title">Or pick a single topic</h2>
          <p className="topic-rooms-sub">
            {groups.length} topic clubs · {totalQuestions.toLocaleString()} questions — each opens the same
            two-sided room: a blended Club Feed of that topic&apos;s questions plus a separate Club Chat.
          </p>
        </div>
      </div>

      {source === "fallback" ? (
        <p className="topic-rooms-note" role="status">
          The question bank is slow to respond, so this is a starter list of topics. Opening a room still reads
          live questions.
        </p>
      ) : null}

      <div className="topic-rooms-controls">
        <label className="topic-rooms-search">
          <span className="sr-only">Search topic rooms</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowAll(false);
            }}
            placeholder="Search a topic — photosynthesis, titration, quadratics…"
            aria-label="Search topic rooms"
          />
        </label>
        <div className="topic-rooms-chips" role="group" aria-label="Filter topic rooms by subject">
          <button
            type="button"
            className="topic-rooms-chip"
            data-on={subject === "all" ? "1" : "0"}
            aria-pressed={subject === "all"}
            onClick={() => {
              setSubject("all");
              setShowAll(false);
            }}
          >
            All subjects <span>{groups.length}</span>
          </button>
          {subjects.map((s) => (
            <button
              key={s.subject}
              type="button"
              className="topic-rooms-chip"
              data-on={subject === s.subject ? "1" : "0"}
              aria-pressed={subject === s.subject}
              onClick={() => {
                setSubject(s.subject);
                setShowAll(false);
              }}
            >
              {s.name} <span>{s.topics}</span>
            </button>
          ))}
        </div>
        <p className="topic-rooms-count mono" role="status">
          {filtered.length
            ? `Showing ${visible.length} of ${filtered.length} topic room${filtered.length === 1 ? "" : "s"} · ${filteredQuestions.toLocaleString()} questions`
            : "No topic room matches that search"}
        </p>
      </div>

      {visible.length ? (
        <ul className="topic-rooms-grid">
          {visible.map((g) => (
            <li key={g.slug}>
              <a className="topic-room-card" href={`/clubs/${g.slug}`}>
                <span className="topic-room-subject mono">{g.subjectName}</span>
                <strong className="topic-room-name">{g.topicName}</strong>
                <span className="topic-room-meta mono">
                  {g.count.toLocaleString()} question{g.count === 1 ? "" : "s"} · open room →
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="topic-rooms-empty">
          <p>Nothing matched “{query.trim()}”. Try a subject name, or clear the search.</p>
          <button
            type="button"
            className="topic-rooms-reset"
            onClick={() => {
              setQuery("");
              setSubject("all");
              setShowAll(false);
            }}
          >
            Show all topic rooms
          </button>
        </div>
      )}

      {filtered.length > PAGE ? (
        <div className="topic-rooms-more">
          <button type="button" className="topic-rooms-more-btn" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer topics" : `Show all ${filtered.length} topic rooms`}
          </button>
        </div>
      ) : null}
    </section>
  );
}
