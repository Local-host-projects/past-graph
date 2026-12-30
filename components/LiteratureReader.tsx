"use client";

import Link from "next/link";

import { useMemo, useState } from "react";
import type { LiteratureText } from "@/lib/literature";
import type { LitCheckpoint } from "@/lib/literature-circles";

type Answer = { letter: string; correct: boolean; tries: number };

export default function LiteratureReader({
  text,
  checkpoints,
  circle,
  isCurrent = false,
}: {
  text: LiteratureText;
  checkpoints: LitCheckpoint[];
  circle?: { slug: string; title: string; kicker: string; window: string; note: string; literature: string };
  isCurrent?: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  function pick(q: LitCheckpoint, letter: string) {
    setAnswers((prev) => {
      const cur = prev[q.id];
      if (cur?.correct) return prev;
      const correct = letter === q.answer;
      return { ...prev, [q.id]: { letter, correct, tries: (cur?.tries ?? 0) + 1 } };
    });
    if (letter === q.answer) setOpen((prev) => ({ ...prev, [q.id]: true }));
  }

  return (
    <div className="lit-shell">
      <header className="lit-bar">
        <a className="lit-bar-link" href={circle ? "/literature" : "/clubs"}>
          ← {circle ? "Literature shelf" : "Clubs"}
        </a>
        <span className="lit-bar-title mono">{circle ? "READING CIRCLE" : "LITERATURE NOTES"}</span>
        <a className="lit-bar-link" href={circle ? "/feed" : "/clubs"}>
          {circle ? "Main feed →" : "Clubs →"}
        </a>
      </header>

      <main className="lit-main">
        <article className="lit-card">
          <section className="lit-hero">
            <p className="lit-kicker mono">
              {circle ? circle.kicker : isCurrent ? "CURRENT SET TEXT · 2027 UTME" : "LITERATURE IN ENGLISH"}
            </p>
            <h1 className="lit-title">{text.title}</h1>
            <p className="lit-byline">
              {text.author} · {text.form} · {text.seasons}
            </p>
            {circle ? (
              <p className="lit-window mono">
                {circle.window} · {circle.note}
              </p>
            ) : null}
            <p className="lit-note">{text.note}</p>
            <p className="lit-source">
              <strong>Source:</strong> {text.source} <span className="lit-licence">{text.licence}</span>
            </p>
            <div className="lit-jump">
              <a href="#notes">Chapter notes</a>
              <a href="#facts">Exam facts</a>
              <a href="#checkpoints">
                Checkpoints {checkpoints.length ? `(${answeredCount}/${checkpoints.length} tried)` : ""}
              </a>
              {!circle ? (
                <a href={`/clubs/${text.slug === "wounds-to-wings" ? "wounds-to-wings-reading-circle" : "life-changer-reading-circle"}`}>
                  Reading circle →
                </a>
              ) : (
                <a href={`/literature/${text.slug}`}>Notes page →</a>
              )}
            </div>
          </section>

          <section id="notes" className="lit-sections" aria-label="Chapter notes">
            <h2 className="lit-h2">Chapter notes</h2>
            <ol className="lit-list">
              {text.sections.map((s, i) => {
                const cpIndex = typeof s.checkpoint === "number" && s.checkpoint >= 0 ? s.checkpoint : -1;
                const cp = cpIndex >= 0 ? checkpoints[cpIndex] ?? null : null;
                return (
                  <li key={s.title} className="lit-section">
                    <div className="lit-section-head">
                      <span className="lit-num mono">{String(i + 1).padStart(2, "0")}</span>
                      <h3>{s.title}</h3>
                      {cp ? (
                        <a className="lit-check-link mono" href={`#cp-${cp.id}`}>
                          Checkpoint {cpIndex + 1} ↓
                        </a>
                      ) : null}
                    </div>
                    <p>{s.body}</p>
                    {s.bullets?.length ? (
                      <ul className="lit-bullets">
                        {s.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>

          <section id="facts" className="lit-facts" aria-label="Exam facts">
            <h2 className="lit-h2">Exam facts to hold</h2>
            <ul>
              {text.examFacts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>

          <section id="checkpoints" className="lit-checkpoints" aria-label="Checkpoint questions">
            <h2 className="lit-h2">Checkpoint questions</h2>
            {checkpoints.length === 0 ? (
              <p className="lit-empty">
                Checkpoints for this text are read from the English novel bank inside the app. Open the{" "}
                <Link href="/practice?mode=wander&subject=english&topic=novel">novel practice set</Link>.
              </p>
            ) : (
              <ol className="lit-cp-list">
                {checkpoints.map((q, i) => {
                  const a = answers[q.id];
                  const show = Boolean(a?.correct || open[q.id]);
                  return (
                    <li key={q.id} id={`cp-${q.id}`} className={`lit-cp${a?.correct ? " is-correct" : a ? " is-wrong" : ""}`}>
                      <p className="lit-cp-kicker mono">
                        CHECKPOINT {i + 1} / {checkpoints.length}
                        {a?.correct ? " · CRACKED" : a ? " · TRY AGAIN" : ""}
                      </p>
                      <p className="lit-cp-stem">{q.stem}</p>
                      <div className="lit-cp-options" role="group" aria-label={q.stem}>
                        {q.options.map((o) => {
                          const chosen = a?.letter === o.label;
                          const reveal = show && o.label === q.answer;
                          const wrong = chosen && !a?.correct;
                          return (
                            <button
                              key={o.label}
                              type="button"
                              className={`lit-cp-opt${reveal ? " is-answer" : ""}${wrong ? " is-wrong" : ""}${chosen ? " is-chosen" : ""}`}
                              onClick={() => pick(q, o.label)}
                              disabled={Boolean(a?.correct)}
                              aria-pressed={chosen}
                            >
                              <span className="mono">{o.label}</span>
                              <span>{o.text}</span>
                            </button>
                          );
                        })}
                      </div>
                      {show ? (
                        <div className="lit-cp-explain" role="status">
                          <p className="mono">
                            ANSWER {q.answer}
                            {a?.tries && a.tries > 1 ? ` · ${a.tries} tries` : ""}
                          </p>
                          <p>{q.explanation}</p>
                        </div>
                      ) : a ? (
                        <div className="lit-cp-explain is-nudge" role="status">
                          <p>That pick is not right. Read the chapter note above and try another option.</p>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <footer className="lit-foot">
            <Link className="lit-foot-link" href="/clubs">
              ← Prompt-built clubs
            </Link>
            <Link className="lit-foot-link" href="/feed">
              Practice the bank →
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
