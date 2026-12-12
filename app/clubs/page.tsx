import type { Metadata } from "next";
import { CLUBS, clubStatus } from "@/lib/clubs";

export const metadata: Metadata = {
  title: "Clubs — read together · Past Graph",
  description:
    "Book and article clubs with shared reading windows, section prompts and checkpoint questions. Free and premium circles.",
};

/* Reading windows are real dates, so the status must be computed at request
   time rather than frozen into a build. */
export const dynamic = "force-dynamic";

const STATUS_LABEL = { open: "Open now", upcoming: "Opens soon", closed: "Window closed" } as const;

export default function ClubsPage() {
  return (
    <div className="clubs-page">
      <header className="clubs-head">
        <p className="clubs-kicker">PAST GRAPH · CLUBS</p>
        <h1 className="display">Read together, answer together</h1>
        <p className="clubs-sub">
          A book club is not a reading list with a badge. Each circle has a shared text, a real reading
          window, section prompts and checkpoint questions pulled from the same topic. Mark passages,
          leave margin notes, and bring the questions back to the discussion.
        </p>
      </header>

      <section className="clubs-grid" aria-label="Club catalogue">
        {CLUBS.map((club) => {
          const status = clubStatus(club);
          return (
            <a
              key={club.slug}
              href={`/clubs/${club.slug}`}
              className="club-card"
              data-locked={club.premium ? "1" : "0"}
              data-status={status}
            >
              <div className="club-card-top">
                <span className="club-kicker">{club.kicker}</span>
                <span className={club.premium ? "club-badge is-premium" : "club-badge is-free"}>
                  {club.premium ? "Premium" : "Free"}
                </span>
              </div>
              <h2 className="club-card-title">{club.title}</h2>
              <p className="club-card-desc">{club.description}</p>
              <div className="club-card-meta">
                <span>{club.window.label}</span>
                <span>{club.window.weeks} weeks</span>
                <span>{club.sections.length} sections</span>
              </div>
              <div className="club-card-foot">
                <span className="club-card-status" data-status={status}>
                  <i aria-hidden="true" /> {STATUS_LABEL[status]}
                </span>
                <span className="club-card-open">Open the circle →</span>
              </div>
            </a>
          );
        })}
      </section>

      <section className="clubs-how" aria-label="How a club works">
        <div>
          <p className="clubs-how-n">01</p>
          <h2>Read inside the window</h2>
          <p>The text and section prompts sit on the same page, so the reading and the discussion stay together.</p>
        </div>
        <div>
          <p className="clubs-how-n">02</p>
          <h2>Mark what matters</h2>
          <p>Select any sentence to highlight it or leave a margin note. Notes stay on the device you read on.</p>
        </div>
        <div>
          <p className="clubs-how-n">03</p>
          <h2>Answer the checkpoint</h2>
          <p>Each section has a question from the same topic. Your pick is saved to the Backlog when signed in.</p>
        </div>
      </section>

      <p className="clubs-note">
        Literature circles use original Past Graph study notes. No passage from a set text is reproduced,
        and the season is stated on every literature page.
      </p>
    </div>
  );
}
