"use client";

import Link from "next/link";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import TopicRooms from "./TopicRooms";
import { LITERATURE_TEXTS } from "@/lib/literature";
import type { ClubGroup } from "@/lib/clubs";
import {
  readGoalClubs,
  recordFeedSearch,
  saveGoalClub,
  type GoalClubSaved,
} from "@/lib/feed-signals";

const EXAMPLES = [
  "photosynthesis and respiration",
  "titration and mole calculations",
  "quadratic equations",
  "projectile motion",
  "genetics and variation",
  "organic hydrocarbons",
  "redox and electrolysis",
  "waves and sound",
];

function createErrText(code: string): string {
  switch (code) {
    case "no_match":
      return "No bank topic matched that goal yet. Name a subject or topic — e.g. titration, photosynthesis, projectiles, quadratic equations.";
    case "prompt_too_generic":
      return "Give the goal a little more shape — say what you want to master.";
    case "rate_limited":
      return "That was a lot of goals at once — try another in a minute.";
    case "bank_unavailable":
      return "The question bank did not answer. Try again in a moment.";
    case "prompt_required":
      return "Type what you want to master first.";
    default:
      return "Could not build that club right now. Try again.";
  }
}

export default function ClubsHome({
  groups,
  source = "db",
}: {
  groups: ClubGroup[];
  source?: "db" | "fallback";
}) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState<GoalClubSaved[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshSaved = useCallback(() => setSaved(readGoalClubs()), []);

  useEffect(() => {
    refreshSaved();
    function onGoals() {
      refreshSaved();
    }
    window.addEventListener("pg:goal-clubs", onGoals);
    window.addEventListener("storage", onGoals);
    return () => {
      window.removeEventListener("pg:goal-clubs", onGoals);
      window.removeEventListener("storage", onGoals);
    };
  }, [refreshSaved]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const clean = prompt.replace(/\s+/g, " ").trim();
    if (clean.length < 3 || busy) return;
    setBusy(true);
    setErr("");
    recordFeedSearch(clean);
    try {
      const res = await fetch("/api/clubs/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: clean }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        slug?: string;
        goal?: { prompt: string; title: string; topics: Array<{ key: string }> };
        error?: string;
      };
      if (res.ok && data.ok && data.slug && data.goal) {
        saveGoalClub({
          slug: data.slug,
          prompt: data.goal.prompt,
          title: data.goal.title,
          topics: data.goal.topics.map((t) => t.key),
        });
        router.push(`/clubs/${data.slug}`);
        return;
      }
      setErr(createErrText(data.error ?? ""));
    } catch {
      setErr("Network error — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function useExample(text: string) {
    setPrompt(text);
    setErr("");
    inputRef.current?.focus();
  }

  const shelf = [
    { slug: "wounds-to-wings", tag: "2027 set text · current" },
    { slug: "the-life-changer", tag: "2022–2025 archive" },
  ].filter((x) => Boolean(LITERATURE_TEXTS[x.slug]));

  return (
    <div className="clubs-home" id="top">
      <header className="clubs-hero">
        <div className="clubs-hero-top">
          <span className="clubs-hero-brand">PAST GRAPH · CLUBS</span>
          <nav className="clubs-hero-links" aria-label="Elsewhere">
            <Link href="/feed">Main feed</Link>
            <Link href="/practice">Practice</Link>
            <Link href="/literature">Literature notes</Link>
            <Link href="/">Home</Link>
          </nav>
        </div>

        <div className="clubs-hero-grid">
          <section className="clubs-prompt-card" aria-label="Build a goal club">
            <p className="clubs-prompt-kicker">PROMPT → CLUB</p>
            <h1 className="clubs-prompt-title">Say what you want to master. Get a club built around it.</h1>
            <p className="clubs-prompt-sub">
              Type a goal in your own words. Past Graph finds the topics behind it and opens one club with two
              sides: a <strong>Club Feed</strong> of complete practice questions blended for your goal, and a
              separate <strong>Club Chat</strong> to talk it through, send voice notes and share questions.
            </p>

            <form className="clubs-prompt-form" onSubmit={create}>
              <label className="clubs-prompt-label" htmlFor="clubs-goal-input">
                YOUR GOAL
              </label>
              <div className="clubs-prompt-row">
                <input
                  id="clubs-goal-input"
                  ref={inputRef}
                  type="text"
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    if (err) setErr("");
                  }}
                  placeholder="e.g. master titration and mole calculations before the exam"
                  maxLength={240}
                  autoComplete="off"
                  enterKeyHint="go"
                  disabled={busy}
                />
                <button type="submit" disabled={busy || prompt.trim().length < 3}>
                  {busy ? "Building…" : "Build my club →"}
                </button>
              </div>
              <div className="clubs-examples" aria-label="Example goals">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    className="clubs-example"
                    onClick={() => useExample(ex)}
                    disabled={busy}
                  >
                    {ex}
                  </button>
                ))}
              </div>
              {err ? (
                <p className="clubs-prompt-err" role="alert">
                  {err}
                </p>
              ) : null}
              {busy ? (
                <p className="clubs-prompt-status" role="status">
                  Reading the bank, deriving topics, blending questions…
                </p>
              ) : (
                <p className="clubs-prompt-note">
                  No account needed. Your club link rebuilds the same topics and questions on any device, and
                  saved clubs stay on this device so the main feed keeps their thread warm.
                </p>
              )}
            </form>
          </section>

          <aside className="clubs-hero-side">
            <section className="clubs-side-card" aria-label="Your goal clubs">
              <div className="clubs-side-head">
                <p className="clubs-side-kicker">YOUR GOAL CLUBS · THIS DEVICE</p>
                {saved.length > 0 ? (
                  <span className="clubs-side-link mono" style={{ fontSize: 10 }}>
                    {saved.length} saved
                  </span>
                ) : null}
              </div>
              {saved.length > 0 ? (
                <ul className="clubs-saved-list">
                  {saved.map((g) => (
                    <li key={g.slug} className="clubs-saved-item">
                      <a href={`/clubs/${g.slug}`}>
                        <span className="clubs-saved-title">{g.title}</span>
                        <span className="clubs-saved-prompt">“{g.prompt}”</span>
                        <span className="clubs-saved-meta">
                          {g.topics.length} topic{g.topics.length === 1 ? "" : "s"} · reopen club →
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="clubs-saved-empty">
                  Goal clubs you build show up here — and send their topics into the main feed so the walk
                  keeps returning to what you asked for.
                </p>
              )}
            </section>

            <section className="clubs-side-card" aria-label="Literature notes">
              <div className="clubs-side-head">
                <p className="clubs-side-kicker">LITERATURE · THE BOOK OF THE YEAR</p>
                <Link className="clubs-side-link" href="/literature">
                  All notes →
                </Link>
              </div>
              {shelf.map((s) => {
                const t = LITERATURE_TEXTS[s.slug];
                const circleSlug =
                  s.slug === "wounds-to-wings"
                    ? "wounds-to-wings-reading-circle"
                    : "life-changer-reading-circle";
                return (
                  <a
                    key={s.slug}
                    className="clubs-lit-card"
                    href={`/literature/${s.slug}`}
                    style={{ marginTop: 8 }}
                  >
                    <span className="clubs-lit-title">{t.title}</span>
                    <span className="clubs-lit-sub">
                      {t.author} · {s.tag}
                    </span>
                    <span className="clubs-lit-tags">
                      <span>{t.sections.length} chapter notes</span>
                      <span>checkpoint questions</span>
                      <span>reading circle</span>
                    </span>
                  </a>
                );
              })}
            </section>
          </aside>
        </div>
      </header>

      <div className="clubs-discover">
        <p className="clubs-discover-kicker">MORE WAYS TO PRACTISE</p>
        <p className="clubs-discover-line">
          Prefer one topic at a time? Browse the {groups.length}-room topic directory below, or open the
          literature book-of-the-year notes during the season.
        </p>
      </div>

      <TopicRooms groups={groups} source={source} />
    </div>
  );
}
