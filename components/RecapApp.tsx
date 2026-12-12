"use client";

import { useEffect, useState } from "react";
import { pct, type BacklogRecap } from "@/lib/backlog";

function minutesLabel(n: number) {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const TYPE_LABEL: Record<string, string> = {
  question: "Question",
  step: "Step",
  sim: "Simulation",
  video: "Video",
  article: "Article",
  share: "Shared questions",
};

export default function RecapApp() {
  const [recap, setRecap] = useState<BacklogRecap | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let dead = false;
    const month = new URLSearchParams(window.location.search).get("month");
    const query = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
      ? `/api/backlog?view=recap&month=${encodeURIComponent(month)}`
      : "/api/backlog?view=recap";
    fetch(query)
      .then((r) => r.json())
      .then((data: { signedIn?: boolean; premium?: boolean; locked?: boolean; recap?: BacklogRecap | null; error?: string }) => {
        if (dead) return;
        setSignedIn(Boolean(data.signedIn));
        setPremium(Boolean(data.premium));
        setLocked(Boolean(data.locked));
        setRecap(data.recap ?? null);
      })
      .catch(() => {
        if (!dead) setError("The recap could not be loaded.");
      })
      .finally(() => {
        if (!dead) setLoading(false);
      });
    return () => {
      dead = true;
    };
  }, []);

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-24 muted text-[14px]">Counting the month…</p>;

  if (!signedIn) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>PAST GRAPH · RECAP</p>
        <h1 className="display text-[32px] mt-2">A month worth keeping</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[52ch]">
          The recap is built from real attempts, steps, sims, videos and reading time. Sign in to see yours.
        </p>
        <div className="flex gap-2 mt-5 flex-wrap">
          <a href="/login" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</a>
          <a href="/signup" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create account</a>
        </div>
      </div>
    );
  }

  if (locked || !recap) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>PREMIUM · RECAP</p>
        <h1 className="display text-[32px] mt-2">Your month, wrapped in the graph</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[54ch]">
          Premium turns the Backlog into a monthly review: time on task, subject movement, step-level
          improvement, and the six months around it. Every number comes from your recorded activity.
        </p>
        <div className="recap-locked-list mt-5">
          <span>Minutes, attempts and accuracy</span>
          <span>Strongest and weakest subjects</span>
          <span>Step moves that started landing</span>
          <span>Six-month subject trajectory</span>
        </div>
        <div className="flex gap-2 mt-6 flex-wrap">
          <a href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</a>
          <a href="/account" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Back to account</a>
        </div>
      </div>
    );
  }

  const t = recap.totals;
  const stepAcc = t.steps ? pct(t.stepCorrect, t.steps) : 0;
  const maxQuestions = Math.max(1, ...recap.months.map((m) => m.questions));
  const prev = recap.months.length >= 2 ? recap.months[recap.months.length - 2] : null;
  const prevAcc = prev?.questions ? pct(prev.correct, prev.questions) : null;
  const delta = prevAcc == null ? null : t.accuracy - prevAcc;
  const hasActivity = t.questions > 0 || t.steps > 0 || t.minutes > 0;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
      <header className="recap-head">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          PAST GRAPH · MONTHLY RECAP · {recap.monthLabel.toUpperCase()}
        </p>
        <h1 className="display text-[30px] sm:text-[42px] mt-1.5">Your month in the graph</h1>
        <p className="text-[13px] muted mt-1.5">
          Built from your real activity — no invented achievements, no streak theatre.
        </p>
      </header>

      {!hasActivity ? (
        <section className="recap-empty mt-6">
          <p className="display text-[24px]">A quiet month</p>
          <p className="text-[14px] muted mt-2 leading-relaxed max-w-[54ch]">
            Nothing has been recorded this month yet. Answer a question, build a step path or spend a few
            minutes in a sim, and next time this page will have something honest to show.
          </p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <a href="/practice" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Practice a question</a>
            <a href="/sims" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Open a sim</a>
          </div>
        </section>
      ) : (
        <>
          <section className="recap-hero">
            <div className="recap-hero-main">
              <span className="recap-kicker">TIME ON TASK</span>
              <span className="recap-big">{minutesLabel(t.minutes)}</span>
              <span className="recap-hero-sub">
                {t.activeDays} active day{t.activeDays === 1 ? "" : "s"} · {recap.monthLabel}
              </span>
            </div>
            <div className="recap-hero-stat">
              <span className="recap-kicker">QUESTIONS</span>
              <span className="recap-big">{t.questions}</span>
              <span className="recap-hero-sub">{t.correct} correct · {t.accuracy}% accuracy</span>
            </div>
            <div className="recap-hero-stat">
              <span className="recap-kicker">STEPS LANDED</span>
              <span className="recap-big">{t.stepCorrect}<span className="recap-big-den">/{t.steps}</span></span>
              <span className="recap-hero-sub">{t.steps ? `${stepAcc}% of step moves` : "No step moves yet"}</span>
            </div>
          </section>

          {delta != null && (
            <p className={`recap-delta ${delta >= 0 ? "is-up" : "is-down"}`}>
              {delta >= 0 ? "↑" : "↓"} {Math.abs(delta)} points against {prev?.label ?? "last month"}
              {recap.improvement && (
                <> · {recap.improvement.subject.replace(/-/g, " ")} moved {recap.improvement.before}% → {recap.improvement.now}%</>
              )}
            </p>
          )}

          <div className="recap-body-grid">
            <section className="recap-card">
              <div className="recap-card-head">
                <h2>Subject movement</h2>
                <span className="mono text-[10px] muted">THIS MONTH</span>
              </div>
              {recap.subjects.length ? (
                <div className="recap-subjects">
                  {recap.subjects.map((s) => (
                    <div className="recap-subject" key={s.slug}>
                      <div className="recap-subject-top">
                        <span className="recap-subject-name">{s.slug}</span>
                        {recap.strongest?.slug === s.slug && <span className="recap-badge is-strong">strongest</span>}
                        {recap.weakest?.slug === s.slug && recap.subjects.length > 1 && <span className="recap-badge is-weak">needs work</span>}
                      </div>
                      <div className="recap-subject-bar">
                        <i style={{ width: `${s.accuracy}%` }} data-low={s.accuracy < 50 ? "1" : "0"} />
                      </div>
                      <span className="recap-subject-meta">
                        {s.questions ? `${s.correct}/${s.questions} · ${s.accuracy}%` : "reading only"}
                        {s.minutes ? ` · ${minutesLabel(s.minutes)}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] muted">No graded questions this month; time and steps still count.</p>
              )}
            </section>

            <section className="recap-card">
              <div className="recap-card-head">
                <h2>Six-month trajectory</h2>
                <span className="mono text-[10px] muted">QUESTIONS + ACCURACY</span>
              </div>
              <div className="recap-graph" role="img" aria-label="Questions and accuracy over the last six months">
                {recap.months.map((m) => {
                  const h = Math.max(6, Math.round((m.questions / maxQuestions) * 100));
                  const acc = m.questions ? pct(m.correct, m.questions) : null;
                  return (
                    <div className="recap-graph-col" key={m.month}>
                      <span className="recap-graph-n">{m.questions || ""}</span>
                      <div className="recap-graph-track">
                        <i style={{ height: `${h}%` }} data-empty={m.questions ? "0" : "1"} />
                      </div>
                      <span className="recap-graph-acc">{acc == null ? "—" : `${acc}%`}</span>
                      <span className="recap-graph-label">{m.label.split(" ")[0]}</span>
                    </div>
                  );
                })}
              </div>
              <p className="recap-graph-note">
                Bars are graded questions; the percentage under each bar is accuracy for that month.
              </p>
            </section>

            <section className="recap-card">
              <div className="recap-card-head">
                <h2>The month in surfaces</h2>
              </div>
              <div className="recap-surfaces">
                <div><span className="recap-surface-n">{t.sims}</span><span>sims opened</span></div>
                <div><span className="recap-surface-n">{t.videos}</span><span>videos watched</span></div>
                <div><span className="recap-surface-n">{t.articles}</span><span>articles read</span></div>
                <div><span className="recap-surface-n">{t.steps}</span><span>step moves</span></div>
              </div>
              {recap.weakest && (
                <p className="recap-focus-note">
                  The graph suggests one more careful pass on <strong>{recap.weakest.slug.replace(/-/g, " ")}</strong>.
                  That is a suggestion, not a label.
                </p>
              )}
            </section>

            <section className="recap-card">
              <div className="recap-card-head">
                <h2>What the Backlog remembers</h2>
              </div>
              {recap.recent.length ? (
                <ul className="recap-recent">
                  {recap.recent.map((e, i) => (
                    <li key={i}>
                      <span className="recap-recent-type">{TYPE_LABEL[e.type] ?? e.type}</span>
                      <span className="recap-recent-topic">
                        {e.topic ? e.topic.replace(/-/g, " ") : e.detail ?? e.ref ?? "untitled"}
                      </span>
                      {e.outcome && <span className="recap-recent-outcome">{e.outcome}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] muted">No recent items beyond what the monthly totals count.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
