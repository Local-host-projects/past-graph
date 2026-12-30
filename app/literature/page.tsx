import Link from "next/link";
import type { Metadata } from "next";
import { LITERATURE_TEXTS } from "@/lib/literature";
import "./literature.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Literature notes — Wounds to Wings (2027) and The Life Changer archive | Past Graph",
  description:
    "Original chapter notes, exam facts and checkpoint questions for the 2027 JAMB set text Wounds to Wings, plus the 2022–2025 archive notes for The Life Changer. No publisher text is reproduced.",
};

/* Shelf copy keyed by literature slug. Summaries are Past Graph's own. */
const SHELF: Record<
  string,
  { current?: boolean; tags: string[]; summary: string; circle: string; circleSlug: string }
> = {
  "wounds-to-wings": {
    current: true,
    tags: ["2027 UTME set text", "Current season", "Prose"],
    summary:
      "The current set text: Ade Deji's first-person account of loss, eviction, a recording that changes a trial, and the long road to ophthalmology. Notes cover all eleven chapters, the title, and the exam facts worth holding.",
    circle: "Open the Wounds to Wings reading circle",
    circleSlug: "wounds-to-wings-reading-circle",
  },
  "the-life-changer": {
    tags: ["2022–2025 archive", "Prose", "Archive"],
    summary:
      "The archive set text: Ummi's cautionary tales to her children, Salma's campus years, the village stories and the kidnapping that drives the plot. Notes and checkpoints stay available for revision.",
    circle: "Open The Life Changer reading circle",
    circleSlug: "life-changer-reading-circle",
  },
};

const ORDER = ["wounds-to-wings", "the-life-changer"];

export default function LiteratureShelfPage() {
  const slugs = [
    ...ORDER.filter((s) => LITERATURE_TEXTS[s]),
    ...Object.keys(LITERATURE_TEXTS).filter((s) => !ORDER.includes(s)),
  ];

  return (
    <div className="lit-home">
      <header className="lit-home-top">
        <div className="lit-home-top-inner">
          <span className="lit-brand">PAST GRAPH · LITERATURE</span>
          <nav aria-label="Elsewhere">
            <Link href="/clubs">← Clubs</Link> <Link href="/feed">Main feed</Link> <Link href="/practice">Practice</Link>
          </nav>
        </div>
      </header>

      <main className="lit-home-main">
        <p className="lit-home-kicker">LITERATURE IN ENGLISH · THE BOOK OF THE YEAR</p>
        <h1 className="lit-home-title">Notes for the book on your desk.</h1>
        <p className="lit-home-sub">
          Original chapter-by-chapter study notes, exam facts and checkpoint questions for the Literature in
          English set texts, written for Past Graph. No passage, dialogue or chapter text from any novel is
          reproduced.
        </p>

        <p className="lit-season-rule">
          <strong>Seasons.</strong> The shelf lists a text only where the question archive or the current JAMB
          cycle gives it a season. The 2027 UTME cycle is the current one; 2022–2025 is kept as the archive.
          Where a year has no verified set text, nothing is listed rather than guessed — check the printed copy
          issued at your CBT centre for your own season.
        </p>

        <section className="lit-shelf" aria-label="Literature texts">
          {slugs.map((slug) => {
            const t = LITERATURE_TEXTS[slug];
            const shelf = SHELF[slug] ?? {
              tags: [t.seasons],
              summary: t.sections[0]?.body ?? t.note,
              circle: "Open the reading circle",
              circleSlug: slug === "wounds-to-wings" ? "wounds-to-wings-reading-circle" : "life-changer-reading-circle",
            };
            return (
              <article key={slug} className={`lit-book${shelf.current ? " is-current" : ""}`}>
                <div className="lit-book-tags">
                  {shelf.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <h2>{t.title}</h2>
                <p className="lit-book-by">
                  {t.author} · {t.form} · {t.seasons}
                </p>
                <p className="lit-book-sum">{shelf.summary}</p>
                <ul className="lit-book-facts">
                  {t.examFacts.slice(0, 4).map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <div className="lit-book-actions">
                  <a href={`/literature/${slug}`}>Read the notes →</a>
                  <a className="is-ghost" href={`/clubs/${shelf.circleSlug}`}>
                    {shelf.circle}
                  </a>
                </div>
                <p className="lit-source">
                  <strong>Source:</strong> {t.source}
                </p>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
