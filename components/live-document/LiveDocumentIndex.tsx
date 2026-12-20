"use client";

import { useMemo, useState } from "react";

export type IndexDoc = {
  slug: string;
  title: string;
  subtitle: string;
  blurb: string;
  topic: string;
  topicLabel: string;
};

export type IndexGroup = {
  id: string;
  label: string;
  docs: IndexDoc[];
};

type Props = {
  groups: IndexGroup[];
  total: number;
};

function matches(doc: IndexDoc, q: string, subjectLabel: string) {
  if (!q) return true;
  const hay = `${doc.title} ${doc.subtitle} ${doc.blurb} ${doc.topicLabel} ${subjectLabel}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export default function LiveDocumentIndex({ groups, total }: Props) {
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("all");

  const visibleGroups = useMemo(() => {
    const needle = q.trim();
    return groups
      .filter((g) => subject === "all" || g.id === subject)
      .map((g) => ({
        ...g,
        docs: g.docs.filter((d) => matches(d, needle, g.label)),
      }))
      .filter((g) => g.docs.length > 0);
  }, [groups, q, subject]);

  const shown = visibleGroups.reduce((n, g) => n + g.docs.length, 0);

  return (
    <div className="ld-page ld-index">
      <div className="ld-wrap">
        <header className="ld-index-head">
          <div className="ld-crumbs">
            <span>Past Graph</span>
            <span aria-hidden="true">/</span>
            <span>Library</span>
          </div>
          <h1>Live Documents</h1>
          <p className="ld-index-lead">
            A Live Document is a page bound to a working model. The model owns the truth; the explanation is built
            from its state. Move a control and the live numbers answer at once while the wording settles after a
            pause. Click any live number to work backwards, click a checked claim word to test it against the
            equations, and attach a note to change what the page draws on.
          </p>
          <div className="ld-index-facts" aria-label="How the library works">
            <div className="ld-index-fact">
              <strong>World owns truth</strong>
              <span>Numbers come from the equations, never typed into the prose.</span>
            </div>
            <div className="ld-index-fact">
              <strong>Claims are experiments</strong>
              <span>Direction words are re-derived; disagree and the model searches for a witness setting.</span>
            </div>
            <div className="ld-index-fact">
              <strong>Sources have meaning</strong>
              <span>Notes attach to the page, carry their own lens and can be removed to recompute.</span>
            </div>
          </div>
          <p className="ld-fine ld-index-caveat">
            Built-in models are honest teaching models: where a constant or slope is assumed it is stated on the
            document itself. They are not empirical measurements or exam predictions.
          </p>
        </header>

        <section className="ld-index-controls" aria-label="Filter documents">
          <label className="ld-searchbox">
            <span className="ld-sr">Search live documents</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by topic, subject or idea — e.g. equilibrium, projectile, osmosis"
              maxLength={120}
            />
          </label>
          <div className="ld-subject-chips" role="group" aria-label="Filter by subject">
            <button
              type="button"
              className={`ld-subject-chip${subject === "all" ? " is-on" : ""}`}
              aria-pressed={subject === "all"}
              onClick={() => setSubject("all")}
            >
              All <span className="ld-chip-count">{total}</span>
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`ld-subject-chip${subject === g.id ? " is-on" : ""}`}
                aria-pressed={subject === g.id}
                onClick={() => setSubject(g.id)}
              >
                {g.label} <span className="ld-chip-count">{g.docs.length}</span>
              </button>
            ))}
          </div>
          <p className="ld-fine" role="status" aria-live="polite">
            Showing {shown} of {total} live document{total === 1 ? "" : "s"}
            {q.trim() ? ` matching “${q.trim()}”` : ""}
            {subject !== "all" ? " in " + (groups.find((g) => g.id === subject)?.label || subject) : ""}.
          </p>
        </section>

        {visibleGroups.length === 0 ? (
          <div className="ld-empty">
            <h2>No live document matches that search</h2>
            <p className="ld-fine">Try a shorter phrase such as “gas”, “interest”, “lens” or clear the subject chip.</p>
            <button
              type="button"
              className="ld-btn ld-btn-sm"
              onClick={() => {
                setQ("");
                setSubject("all");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          visibleGroups.map((g) => (
            <section key={g.id} className="ld-subject-sec" aria-labelledby={`ld-subj-${g.id}`}>
              <div className="ld-subject-head">
                <h2 id={`ld-subj-${g.id}`}>{g.label}</h2>
                <span className="ld-fine">
                  {g.docs.length} live document{g.docs.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="ld-doc-grid">
                {g.docs.map((d) => (
                  <a key={d.slug} href={`/live-document/${d.slug}`} className="ld-doc-card">
                    <span className="ld-doc-meta">
                      <span className="ld-doc-topic">{d.topicLabel}</span>
                      <span className="ld-doc-subject">{g.label}</span>
                    </span>
                    <h3>{d.title}</h3>
                    {d.subtitle ? <p className="ld-doc-sub">{d.subtitle}</p> : null}
                    {d.blurb ? <p className="ld-doc-blurb">{d.blurb}</p> : null}
                    <span className="ld-doc-open">Open the live document →</span>
                  </a>
                ))}
              </div>
            </section>
          ))
        )}

        <footer className="ld-foot">
          <p className="ld-fine">
            Each Live Document keeps your controls, marks, pins, attached notes and prediction record on this device
            for that document. There is no cross-device sync yet.
          </p>
        </footer>
      </div>
    </div>
  );
}
