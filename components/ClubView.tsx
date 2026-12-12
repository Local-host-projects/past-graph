"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Article, Question } from "@/lib/types";
import { parseArticleBlocks } from "@/lib/connections";
import type { Club } from "@/lib/clubs";
import { clubStatus } from "@/lib/clubs";
import type { LiteratureText } from "@/lib/literature";
import MathText from "./MathText";
import QuestionView from "./QuestionView";
import ReadingAnnotations from "./ReadingAnnotations";

type Answer = { picked: string; correct: boolean };

export default function ClubView({ club, literature }: { club: Club; literature: LiteratureText | null }) {
  const supabase = useMemo(() => createClient(), []);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);

  const status = clubStatus(club);
  const gated = club.premium && premium === false;
  const readKey = `pg_club_read_${club.slug}`;
  const noteKey = `pg_club_note_${club.slug}`;

  useEffect(() => {
    try {
      const savedRead = JSON.parse(localStorage.getItem(readKey) ?? "{}") as Record<string, boolean>;
      if (savedRead && typeof savedRead === "object") setRead(savedRead);
      setNote(localStorage.getItem(noteKey) ?? "");
    } catch {
      /* private mode */
    }
  }, [readKey, noteKey]);

  useEffect(() => {
    let live = true;
    (async () => {
      const me = await fetch("/api/me")
        .then((r) => r.json())
        .catch(() => ({ premium: false }));
      if (!live) return;
      const isPremium = Boolean((me as { premium?: boolean }).premium);
      setPremium(isPremium);

      if (club.articleSlug) {
        const { data } = await supabase.from("articles").select("*").eq("slug", club.articleSlug).maybeSingle();
        if (live) setArticle((data as Article) ?? null);
      }

      const hasCustomDeck = Boolean(club.checkpointQuestions?.length);
      if ((!club.premium || isPremium) && !hasCustomDeck) {
        const { data } = await supabase
          .from("questions")
          .select("*")
          .eq("topic_slug", club.topic)
          .eq("kind", "single")
          .order("year", { ascending: false })
          .limit(4);
        if (live) setQuestions((data as Question[]) ?? []);
      }
      if (live) setLoading(false);
    })();
    return () => {
      live = false;
    };
  }, [club.articleSlug, club.checkpointQuestions, club.premium, club.topic, supabase]);

  function toggleRead(title: string) {
    setRead((prev) => {
      const next = { ...prev, [title]: !prev[title] };
      try {
        localStorage.setItem(readKey, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  }

  function saveNote(value: string) {
    setNote(value);
    try {
      localStorage.setItem(noteKey, value);
    } catch {
      /* private mode */
    }
  }

  function answer(q: Question, letter: string) {
    if (answers[q.id]) return;
    const correct = letter === q.answer;
    setAnswers((prev) => ({ ...prev, [q.id]: { picked: letter, correct } }));
    void fetch("/api/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question_id: q.id, picked: letter }),
    }).catch(() => {});
  }

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-16 muted text-[14px]">Opening the club…</p>;

  if (gated) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14">
        <a href="/clubs" className="link-muted text-[13px]">← All clubs</a>
        <p className="mono text-[10.5px] tracking-[0.15em] mt-5" style={{ color: "var(--zest-deep)" }}>
          {club.kicker.toUpperCase()}
        </p>
        <h1 className="display text-[34px] sm:text-[46px] mt-2">{club.title}</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[56ch]">{club.description}</p>
        <div className="club-gate">
          <p className="display text-[24px]">This circle is on the Premium shelf</p>
          <p className="text-[14px] muted mt-2 leading-relaxed max-w-[52ch]">
            Premium opens every club, the monthly recap, the six-month post-JAMB graph and the full
            article/video archive. The free Projectile Reading Room stays open.
          </p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <a href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</a>
            <a href="/clubs/projectile-reading-room" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">
              Try the free club
            </a>
          </div>
        </div>
      </div>
    );
  }

  const blocks = article ? parseArticleBlocks(article.body) : [];
  const literatureSections = literature?.sections ?? [];
  const done = club.sections.filter((s) => read[s.title]).length;
  const deck: Question[] = club.checkpointQuestions?.length
    ? club.checkpointQuestions.map((q, i) => ({
        id: q.id,
        subject_slug: club.subject,
        topic_slug: club.topic,
        year: 2027,
        qnum: i + 1,
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        kind: "single" as const,
        steps: null,
        difficulty: 2,
        is_free: !club.premium,
      }))
    : questions;

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
      <a href="/clubs" className="link-muted text-[13px]">← All clubs</a>

      <header className="club-head mt-5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="club-kicker">{club.kicker}</span>
          {club.premium ? <span className="club-badge is-premium">Premium</span> : <span className="club-badge is-free">Free</span>}
          <span className="club-badge" data-status={status}>{status === "open" ? "Open now" : status === "upcoming" ? "Opens soon" : "Window closed"}</span>
        </div>
        <h1 className="display text-[34px] sm:text-[46px] mt-2">{club.title}</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[62ch]">{club.description}</p>
        <div className="club-window">
          <span className="club-window-label">Shared reading window</span>
          <span className="club-window-value">{club.window.label}</span>
          <span className="club-window-meta">{club.window.weeks} weeks · {done}/{club.sections.length} sections marked read</span>
        </div>
      </header>

      <div className="club-grid">
        <section className="club-reading" aria-label="Shared text">
          <ReadingAnnotations storageKey={`club-${club.slug}`}>
          {literature ? (
            <>
              <div className="club-text-head">
                <p className="club-text-kicker">Original study notes · no text reproduced</p>
                <h2 className="club-text-title">{literature.title}</h2>
                <p className="club-text-sub">{literature.author} · {literature.form} · {literature.seasons}</p>
              </div>
              {literatureSections.map((section) => (
                <article className="club-section" key={section.title}>
                  <h3>{section.title}</h3>
                  <p><MathText text={section.body} /></p>
                  {section.bullets && (
                    <ul>
                      {section.bullets.map((b) => <li key={b}><MathText text={b} /></li>)}
                    </ul>
                  )}
                </article>
              ))}
              <div className="club-source">
                <p><strong>Source.</strong> {literature.source}</p>
                <p><strong>Licence.</strong> {literature.licence}</p>
                <p><strong>Season check.</strong> {literature.note}</p>
              </div>
              <div className="club-examfacts">
                <h3>Exam facts to keep</h3>
                <ul>{literature.examFacts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
              </div>
            </>
          ) : article ? (
            <>
              <div className="club-text-head">
                <p className="club-text-kicker">Shared article</p>
                <h2 className="club-text-title">{article.title}</h2>
                <p className="club-text-sub">{article.summary}</p>
              </div>
              {blocks.map((block, i) =>
                block.kind === "h2" ? (
                  <h3 className="club-article-h" key={i} id={`club-h-${i}`}>{block.text}</h3>
                ) : block.kind === "p" ? (
                  <p className="club-article-p" key={i}><MathText text={block.text} /></p>
                ) : (
                  <ul className="club-article-ul" key={i}>
                    {block.items.map((item) => <li key={item}><MathText text={item} /></li>)}
                  </ul>
                )
              )}
              <div className="club-source">
                <p><strong>Source.</strong> {club.source}</p>
                <p><strong>Licence.</strong> {club.licence}</p>
              </div>
            </>
          ) : (
            <p className="muted text-[14px]">The shared text could not be loaded right now.</p>
          )}
          </ReadingAnnotations>
        </section>

        <aside className="club-plan" aria-label="Reading plan and notes">
          <div className="club-plan-card">
            <div className="club-plan-head">
              <h2>Reading plan</h2>
              <span className="mono text-[10px] muted">{club.sections.length} SECTIONS</span>
            </div>
            {club.sections.map((section) => (
              <div className="club-plan-item" key={section.title} data-read={read[section.title] ? "1" : "0"}>
                <button
                  type="button"
                  className="club-check"
                  aria-pressed={Boolean(read[section.title])}
                  onClick={() => toggleRead(section.title)}
                  aria-label={`Mark ${section.title} read`}
                >
                  {read[section.title] ? "✓" : ""}
                </button>
                <div>
                  <p className="club-plan-title">{section.title}</p>
                  <p className="club-plan-prompt">{section.prompt}</p>
                  <div className="club-plan-links">
                    {section.heading && club.articleSlug && (
                      <a href={`/articles/${club.articleSlug}?section=${encodeURIComponent(section.heading)}`}>
                        Open section ↗
                      </a>
                    )}
                    {section.checkpoint != null && deck[section.checkpoint] && (
                      <a href={`#club-checkpoint-${section.checkpoint}`}>Checkpoint {section.checkpoint + 1} ↓</a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="club-plan-card">
            <div className="club-plan-head">
              <h2>Your notebook</h2>
              <span className="mono text-[10px] muted">LOCAL</span>
            </div>
            <textarea
              className="club-note"
              rows={5}
              value={note}
              onChange={(e) => saveNote(e.target.value)}
              placeholder="One line you want to bring to the discussion…"
              aria-label="Your club notebook"
            />
            <p className="club-plan-hint">
              Notes stay on this device. Use the article’s “Ask about this highlight” action to send a
              question to a teacher or peer.
            </p>
          </div>
        </aside>
      </div>

      {deck.length > 0 && (
        <section className="club-checkpoints" aria-label="Checkpoint questions">
          <div className="club-checkpoints-head">
            <div>
              <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>CHECKPOINT DECK</p>
              <h2 className="display text-[26px] mt-1">Answer the section questions</h2>
            </div>
            <p className="text-[12.5px] muted max-w-[38ch]">
              {club.checkpointQuestions?.length
                ? "These questions were written for this circle from the same notes. Your picks are saved when you are signed in."
                : "These questions come from the same topic as the shared text. Your picks are saved when you are signed in."}
            </p>
          </div>
          <div className="club-question-grid">
            {deck.map((q, i) => {
              const section = club.sections.find((s) => s.checkpoint === i);
              return (
                <div id={`club-checkpoint-${i}`} className="club-question" key={q.id}>
                  <p className="club-question-label">
                    Checkpoint {i + 1}{section ? ` · ${section.title}` : ""}
                  </p>
                  <QuestionView
                    q={q}
                    answered={Boolean(answers[q.id])}
                    picked={answers[q.id]?.picked ?? null}
                    onPick={answer}
                    compact
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
