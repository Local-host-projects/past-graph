"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { monthLabel, pct, type BacklogRecap } from "@/lib/backlog";

/**
 * The monthly review. Three states matter:
 *  - the month that just closed (the Wrapped view),
 *  - the month in progress,
 *  - any of the five months before it.
 * Every number comes from /api/backlog; the optional AI paragraph is built
 * from the same aggregate lines, never from anything the page cannot show.
 */

function shiftMonth(offset: number) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function isMonth(value: string | null): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function sixMonths(anchor: string) {
  const [y, m] = anchor.split("-").map(Number);
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 6 + i, 1));
    const month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    return { month, label: monthLabel(month) };
  });
}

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

function aiErrorText(code: string) {
  if (code === "no_key") return "The AI reviewer is not configured on this deployment. The ledger read above is complete on its own.";
  if (code === "rate_limited") return "The reviewer is cooling down after a few requests. Try again in a few minutes.";
  if (code === "empty") return "The reviewer returned an empty answer. The numbers above are unaffected.";
  return "The reviewer could not answer just now. The ledger read above is unaffected.";
}

/** A deterministic paragraph so the card is useful even with AI switched off. */
function ledgerRead(recap: BacklogRecap) {
  const t = recap.totals;
  const bits: string[] = [];
  if (t.minutes) {
    bits.push(
      `You put in ${minutesLabel(t.minutes)} across ${t.activeDays} active day${t.activeDays === 1 ? "" : "s"}.`
    );
  } else if (t.questions) {
    bits.push(`You answered ${t.questions} graded question${t.questions === 1 ? "" : "s"} without recorded reading time.`);
  } else {
    bits.push("No study time was recorded this month.");
  }
  if (t.questions) {
    bits.push(`You got ${t.correct} of ${t.questions} right (${t.accuracy}%).`);
  }
  if (recap.strongest) {
    bits.push(
      `Your strongest subject with enough evidence was ${recap.strongest.slug.replace(/-/g, " ")} at ${recap.strongest.accuracy}%.`
    );
  }
  if (recap.weakest && recap.weakest.slug !== recap.strongest?.slug) {
    bits.push(
      `The clearest focus is ${recap.weakest.slug.replace(/-/g, " ")} at ${recap.weakest.accuracy}%.`
    );
  }
  if (recap.improvement) {
    bits.push(
      `${recap.improvement.subject.replace(/-/g, " ")} moved from ${recap.improvement.before}% to ${recap.improvement.now}%.`
    );
  }
  if (t.steps) {
    bits.push(`${t.stepCorrect} of ${t.steps} step moves landed.`);
  }
  if (t.questions || t.minutes) {
    bits.push("One deliberate pass on the focus subject is the honest next move.");
  }
  return bits.join(" ");
}

type RecapResponse = {
  signedIn?: boolean;
  premium?: boolean;
  locked?: boolean;
  recap?: BacklogRecap | null;
};

export default function RecapApp() {
  const [recap, setRecap] = useState<BacklogRecap | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");
  const [viewMonth, setViewMonth] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const seqRef = useRef(0);

  const load = useCallback(
    async (month: string, opts: { ai?: boolean; silent?: boolean } = {}) => {
      const seq = ++seqRef.current;
      const ai = Boolean(opts.ai);
      setError("");
      if (ai) setAiLoading(true);
      else if (opts.silent) setSwitching(true);
      else setLoading(true);

      try {
        const res = await fetch(
          `/api/backlog?view=recap&month=${encodeURIComponent(month)}${ai ? "&ai=1" : ""}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`recap ${res.status}`);
        const data = (await res.json()) as RecapResponse;
        if (seq !== seqRef.current) return;
        setSignedIn(Boolean(data.signedIn));
        setPremium(Boolean(data.premium));
        setLocked(Boolean(data.locked));
        setRecap(data.recap ?? null);
        if (data.recap) setViewMonth(data.recap.month);
        if (ai) setAiError(data.recap?.aiError ?? "");
      } catch {
        if (seq === seqRef.current) setError("The recap could not be loaded.");
      } finally {
        if (seq === seqRef.current) {
          setLoading(false);
          setSwitching(false);
          setAiLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("month");
    /* Default to the current month — even in the first days of a month.
       The completed month is one explicit "Last month" click away. */
    const first = isMonth(asked) ? asked : shiftMonth(0);
    setViewMonth(first);
    void load(first);
  }, [load]);

  const currentMonth = shiftMonth(0);
  const previousMonth = shiftMonth(-1);
  const options = useMemo(
    () => recap?.months ?? sixMonths(viewMonth || currentMonth),
    [recap, viewMonth, currentMonth]
  );

  function pick(month: string) {
    if (!month) return;
    setAiError("");
    window.history.replaceState(null, "", `/recap?month=${month}`);
    setViewMonth(month);
    void load(month, { silent: true });
  }

  if (loading) {
    return <p className="max-w-3xl mx-auto px-6 py-24 muted text-[14px]">Counting the month…</p>;
  }

  if (error && !recap) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          RECAP
        </p>
        <h1 className="display text-[30px] mt-2">The ledger did not answer</h1>
        <p className="text-[14px] muted mt-2">{error}</p>
        <button className="btn btn-primary !py-2.5 !px-5 !text-[14px] mt-5" onClick={() => void load(viewMonth || currentMonth)}>
          Try again →
        </button>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          PAST GRAPH · RECAP
        </p>
        <h1 className="display text-[32px] mt-2">A month worth keeping</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[52ch]">
          The recap is built from real attempts, steps, sims, videos and reading time. Sign in to see yours.
        </p>
        <div className="flex gap-2 mt-5 flex-wrap">
          <Link href="/login" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</Link>
          <Link href="/signup" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create account</Link>
        </div>
      </div>
    );
  }

  if (locked || !recap) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          PREMIUM · RECAP
        </p>
        <h1 className="display text-[32px] mt-2">Your month, wrapped in the graph</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[54ch]">
          Premium turns the Backlog into a monthly review: time on task, subject movement, step-level
          improvement, the completed-month Wrapped, and the optional AI explanation. Every number comes
          from your recorded activity.
        </p>
        <div className="recap-locked-list mt-5">
          <span>Minutes, attempts and accuracy</span>
          <span>Strongest and weakest subjects</span>
          <span>Step moves that started landing</span>
          <span>Six-month subject trajectory</span>
          <span>Completed-month Wrapped + AI review</span>
        </div>
        <div className="flex gap-2 mt-6 flex-wrap">
          <Link href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
          <Link href="/account" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Back to account</Link>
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
  const closed = !recap.isCurrentMonth;
  const ai = recap.ai ?? null;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
      <div className="recap-monthnav" aria-busy={switching}>
        <div className="recap-monthnav-pills" role="group" aria-label="Choose recap month">
          <button type="button" data-on={recap.month === currentMonth ? "1" : "0"} onClick={() => pick(currentMonth)}>
            This month
          </button>
          <button type="button" data-on={recap.month === previousMonth ? "1" : "0"} onClick={() => pick(previousMonth)}>
            Last month
          </button>
        </div>
        <label className="recap-monthnav-jump">
          <span>Jump to</span>
          <select value={recap.month} onChange={(e) => pick(e.target.value)}>
            {options.map((m) => (
              <option key={m.month} value={m.month}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <header className="recap-head">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          {closed ? "PAST GRAPH · WRAPPED · MONTH CLOSED" : "PAST GRAPH · MONTHLY RECAP"} · {recap.monthLabel.toUpperCase()}
        </p>
        <h1 className="display text-[30px] sm:text-[42px] mt-1.5">
          {closed ? `${recap.monthLabel} Wrapped` : "Your month in the graph"}
        </h1>
        <p className="text-[13px] muted mt-1.5">
          {closed
            ? "The month has closed. This is the final ledger, kept beside the current month."
            : "Built from your real activity — no invented achievements, no streak theatre."}
        </p>
      </header>

      {recap.justClosed && closed && (
        <div className="recap-ribbon">
          <strong>The month just closed.</strong> Everything here is the completed ledger: time, questions,
          subject movement, surfaces and step moves.
        </div>
      )}

      {!hasActivity ? (
        <section className="recap-empty mt-6">
          <p className="display text-[24px]">A quiet month</p>
          <p className="text-[14px] muted mt-2 leading-relaxed max-w-[54ch]">
            Nothing has been recorded for {recap.monthLabel} yet. Answer a question, build a step path or
            spend a few minutes in a sim, and this page will have something honest to show.
          </p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <Link href="/practice" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Practice a question</Link>
            <Link href="/sims" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Open a sim</Link>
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

          <section className="recap-ai" aria-labelledby="recap-ai-title" aria-live="polite">
            <div className="recap-ai-head">
              <div>
                <span className="recap-kicker">AI REVIEW · OPTIONAL</span>
                <h2 id="recap-ai-title">What the month actually says</h2>
              </div>
              <span className="recap-ai-source">
                {ai ? `${ai.model} · generated from your ledger` : "built only from the numbers on this page"}
              </span>
            </div>

            {ai ? (
              <div className="recap-ai-text">
                {ai.text.split(/\n{2,}/).filter(Boolean).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ) : (
              <p className="recap-ai-fallback">{ledgerRead(recap)}</p>
            )}

            {aiLoading && <p className="recap-ai-note">Reading the ledger…</p>}
            {aiError && <p className="recap-ai-error">{aiErrorText(aiError)}</p>}
            {!aiLoading && recap.aiError && !aiError && <p className="recap-ai-error">{aiErrorText(recap.aiError)}</p>}

            <div className="recap-ai-actions">
              {!ai && recap.aiReady !== false && (
                <button
                  type="button"
                  className="btn btn-primary !py-2 !px-4 !text-[13px]"
                  onClick={() => void load(recap.month, { ai: true })}
                  disabled={aiLoading}
                >
                  {aiLoading ? "Reading…" : "Explain this month →"}
                </button>
              )}
              {recap.aiReady === false && (
                <span className="recap-ai-note">
                  AI is off on this deployment. The ledger read above is complete on its own.
                </span>
              )}
              <span className="recap-ai-note">
                Only the totals and subject lines shown here are sent; no name, email or attempt text.
              </span>
            </div>
          </section>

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
