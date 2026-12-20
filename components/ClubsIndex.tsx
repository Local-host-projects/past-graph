"use client";

import { useMemo, useState } from "react";
import type { ClubGroup } from "@/lib/clubs";

export default function ClubsIndex({ groups }: { groups: ClubGroup[] }) {
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");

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
      .filter((g) => !q || g.topicName.toLowerCase().includes(q) || g.subjectName.toLowerCase().includes(q) || g.topic.includes(q))
      .slice()
      .sort((a, b) => a.subjectName.localeCompare(b.subjectName) || b.count - a.count);
  }, [groups, subject, query]);

  return (
    <div className="cg-index">
      <div className="cg-filters">
        <label className="cg-search">
          <span className="cg-sr">Search topics</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a topic — photosynthesis, titration, quadratics…"
            aria-label="Search topics"
          />
        </label>
        <div className="cg-chips" role="group" aria-label="Filter by subject">
          <button
            type="button"
            className={`cg-chip${subject === "all" ? " is-on" : ""}`}
            aria-pressed={subject === "all"}
            onClick={() => setSubject("all")}
          >
            All subjects <span>{totalQuestions}</span>
          </button>
          {subjects.map((s) => (
            <button
              key={s.subject}
              type="button"
              className={`cg-chip${subject === s.subject ? " is-on" : ""}`}
              aria-pressed={subject === s.subject}
              onClick={() => setSubject(s.subject)}
            >
              {s.name} <span>{s.questions}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="cg-count" role="status">
        {filtered.length} topic group{filtered.length === 1 ? "" : "s"} ·{" "}
        {filtered.reduce((n, g) => n + g.count, 0).toLocaleString()} questions ready to tag and race
      </p>

      {filtered.length === 0 ? (
        <div className="cg-empty">
          <h2>No topic matches that search.</h2>
          <p>Try a subject name, or clear the search to see every group.</p>
          <button type="button" className="cg-btn" onClick={() => { setQuery(""); setSubject("all"); }}>
            Show all groups
          </button>
        </div>
      ) : (
        <div className="cg-grid">
          {filtered.map((g) => (
            <a key={g.slug} href={`/clubs/${g.slug}`} className="cg-card">
              <div className="cg-card-top">
                <span className="cg-card-sub">{g.subjectName}</span>
                <span className="cg-card-count">{g.count} question{g.count === 1 ? "" : "s"}</span>
              </div>
              <h2 className="cg-card-title">{g.topicName}</h2>
              <div className="cg-card-foot">
                <span>Thread · tagged questions · race · whiteboard</span>
                <span className="cg-go" aria-hidden="true">→</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
