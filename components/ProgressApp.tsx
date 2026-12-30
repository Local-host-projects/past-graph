"use client";

import Link from "next/link";

/**
 * Post-JAMB / six-month performance graph (REQ-022).
 *
 * Reads the same Backlog recap endpoint as the monthly recap, but focuses on
 * the six-month slice: overall accuracy, one subject at a time, and the April
 * JAMB window when it falls inside the returned months. Missing months are
 * gaps, never zeroes.
 */

import { useEffect, useMemo, useState } from "react";
import { pct, type BacklogRecap, type BacklogSubjectTrend } from "@/lib/backlog";

type Response = {
  signedIn?: boolean;
  premium?: boolean;
  locked?: boolean;
  recap?: BacklogRecap | null;
  error?: string;
};

const W = 720;
const H = 268;
const LEFT = 46;
const RIGHT = 16;
const TOP = 18;
const BOTTOM = 42;

function minutesLabel(n: number) {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function pointsFrom(values: Array<number | null>) {
  return values.map((value, i) => ({ value, i }));
}

function linePath(values: Array<number | null>, count: number) {
  const plotW = W - LEFT - RIGHT;
  const plotH = H - TOP - BOTTOM;
  const x = (i: number) => LEFT + (count <= 1 ? plotW / 2 : (i / (count - 1)) * plotW);
  const y = (value: number) => TOP + (1 - value / 100) * plotH;

  let path = "";
  let pen = false;
  for (const point of pointsFrom(values)) {
    if (point.value == null) {
      pen = false;
      continue;
    }
    path += `${pen ? "L" : "M"}${x(point.i).toFixed(1)} ${y(point.value).toFixed(1)} `;
    pen = true;
  }
  return { path: path.trim(), x, y };
}

function Sparkline({ trend }: { trend: BacklogSubjectTrend }) {
  const values = trend.points.map((p) => p.accuracy);
  const count = Math.max(1, values.length);
  const width = 108;
  const height = 28;
  const x = (i: number) => 2 + (count <= 1 ? (width - 4) / 2 : (i / (count - 1)) * (width - 4));
  const y = (value: number) => 3 + (1 - value / 100) * (height - 6);
  let path = "";
  let pen = false;
  values.forEach((value, i) => {
    if (value == null) {
      pen = false;
      return;
    }
    path += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(value).toFixed(1)} `;
    pen = true;
  });
  const lastIndex = values.reduce<number | null>((found, value, i) => (value == null ? found : i), null);
  return (
    <svg className="progress-spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path.trim()} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {lastIndex != null && <circle cx={x(lastIndex)} cy={y(values[lastIndex] as number)} r="2.8" fill="currentColor" />}
    </svg>
  );
}

export default function ProgressApp() {
  const [recap, setRecap] = useState<BacklogRecap | null>(null);
  const [signedIn, setSignedIn] = useState(true);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string>("all");

  useEffect(() => {
    let dead = false;
    fetch("/api/backlog?view=progress")
      .then((response) => response.json())
      .then((data: Response) => {
        if (dead) return;
        setSignedIn(Boolean(data.signedIn));
        setLocked(Boolean(data.locked));
        setRecap(data.recap ?? null);
        if (data.error) setError(data.error);
      })
      .catch(() => {
        if (!dead) setError("The progress graph could not be loaded.");
      })
      .finally(() => {
        if (!dead) setLoading(false);
      });
    return () => {
      dead = true;
    };
  }, []);

  const total = useMemo(() => {
    if (!recap) return { questions: 0, correct: 0, minutes: 0, steps: 0, stepCorrect: 0 };
    return recap.months.reduce(
      (sum, month) => ({
        questions: sum.questions + month.questions,
        correct: sum.correct + month.correct,
        minutes: sum.minutes + month.minutes,
        steps: sum.steps + month.steps,
        stepCorrect: sum.stepCorrect + month.stepCorrect,
      }),
      { questions: 0, correct: 0, minutes: 0, steps: 0, stepCorrect: 0 }
    );
  }, [recap]);

  const activeTrend = useMemo(() => {
    if (!recap) return null;
    return recap.subjectTrends.find((trend) => trend.slug === selected) ?? null;
  }, [recap, selected]);

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-24 muted text-[14px]">Drawing six months…</p>;

  if (error && !recap) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>PAST GRAPH · PROGRESS</p>
        <h1 className="display text-[32px] mt-2">The graph could not open</h1>
        <p className="text-[14.5px] muted mt-2">{error}</p>
        <Link href="/account" className="btn btn-secondary mt-5">Back to account</Link>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>PAST GRAPH · PROGRESS</p>
        <h1 className="display text-[32px] mt-2">Six months, subject by subject</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[54ch]">
          The performance graph is built from real attempts and step moves. Sign in to see your own
          trajectory after the exam season.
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
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>PREMIUM · PROGRESS</p>
        <h1 className="display text-[32px] mt-2">Your six-month trajectory</h1>
        <p className="text-[14.5px] muted mt-2 leading-relaxed max-w-[56ch]">
          Premium opens the post-JAMB graph: accuracy month by month, a subject-level line for each
          course, and the April exam window marked where it falls inside the six months.
        </p>
        <div className="recap-locked-list mt-5">
          <span>Overall accuracy across six months</span>
          <span>Subject-level improvement and regression</span>
          <span>The JAMB window marked, not guessed</span>
          <span>Gaps left as gaps when a month has no graded work</span>
        </div>
        <div className="flex gap-2 mt-6 flex-wrap">
          <Link href="/pricing" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
          <Link href="/recap" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Open the monthly recap</Link>
        </div>
      </div>
    );
  }

  const months = recap.months;
  const count = Math.max(1, months.length);
  const overallValues = months.map((month) => (month.questions ? pct(month.correct, month.questions) : null));
  const overallLine = linePath(overallValues, count);
  const subjectLine = activeTrend ? linePath(activeTrend.points.map((point) => point.accuracy), count) : null;
  const examIndex = months.findIndex((month) => month.month === recap.exam.month);
  const sixAcc = total.questions ? pct(total.correct, total.questions) : 0;
  const stepAcc = total.steps ? pct(total.stepCorrect, total.steps) : 0;
  const hasEvidence = months.some((month) => month.questions > 0);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
      <header className="progress-head">
        <p className="mono text-[10.5px] tracking-[0.15em]" style={{ color: "var(--zest-deep)" }}>
          PAST GRAPH · SIX-MONTH PERFORMANCE
        </p>
        <h1 className="display text-[30px] sm:text-[42px] mt-1.5">After the exam, the graph keeps moving</h1>
        <p className="text-[13px] muted mt-1.5 max-w-[62ch] leading-relaxed">
          These are the six months ending {recap.monthLabel}. April is marked as the JAMB window when it
          falls inside the slice; a month with no graded work is left blank rather than drawn as zero.
        </p>
      </header>

      <section className="progress-hero" aria-label="Six-month totals">
        <div>
          <span className="progress-kicker">QUESTIONS</span>
          <span className="progress-big">{total.questions}</span>
          <span className="progress-sub">{total.correct} correct · {sixAcc}% across six months</span>
        </div>
        <div>
          <span className="progress-kicker">TIME ON TASK</span>
          <span className="progress-big">{minutesLabel(total.minutes)}</span>
          <span className="progress-sub">from recorded activity</span>
        </div>
        <div>
          <span className="progress-kicker">STEP MOVES</span>
          <span className="progress-big">{total.stepCorrect}<span className="progress-big-den">/{total.steps}</span></span>
          <span className="progress-sub">{total.steps ? `${stepAcc}% landed` : "none recorded yet"}</span>
        </div>
        <div>
          <span className="progress-kicker">JAMB WINDOW</span>
          <span className="progress-big progress-big-small">{recap.exam.label}</span>
          <span className="progress-sub">
            {recap.exam.inRange
              ? `inside this view · ${recap.exam.postExamMonths} months after`
              : "outside this view · all six months post-exam"}
          </span>
        </div>
      </section>

      {!hasEvidence ? (
        <section className="recap-empty mt-6">
          <p className="display text-[24px]">No graded months yet</p>
          <p className="text-[14px] muted mt-2 leading-relaxed max-w-[56ch]">
            Answer a few questions in practice and the graph will draw the month. Nothing is filled in
            on your behalf, and a quiet month stays quiet.
          </p>
          <div className="flex gap-2 mt-4 flex-wrap">
            <Link href="/practice" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Practice a question</Link>
            <Link href="/recap" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Open the monthly recap</Link>
          </div>
        </section>
      ) : (
        <div className="progress-grid">
          <section className="progress-card progress-chart-card">
            <div className="progress-card-head">
              <div>
                <h2>Accuracy over six months</h2>
                <p>Graded questions only · 0–100%</p>
              </div>
              <div className="progress-tabs" role="tablist" aria-label="Choose a subject line">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected === "all"}
                  className="progress-tab"
                  data-on={selected === "all" ? "1" : "0"}
                  onClick={() => setSelected("all")}
                >
                  All subjects
                </button>
                {recap.subjectTrends.slice(0, 6).map((trend) => (
                  <button
                    key={trend.slug}
                    type="button"
                    role="tab"
                    aria-selected={selected === trend.slug}
                    className="progress-tab"
                    data-on={selected === trend.slug ? "1" : "0"}
                    onClick={() => setSelected(trend.slug)}
                  >
                    {trend.slug.replace(/-/g, " ")}
                  </button>
                ))}
              </div>
            </div>

            <figure className="progress-figure">
              <svg
                className="progress-graph"
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label={`Accuracy from ${months[0]?.label ?? ""} to ${recap.monthLabel}, ${selected === "all" ? "all subjects" : selected.replace(/-/g, " ")} highlighted`}
              >
                {[0, 25, 50, 75, 100].map((tick) => (
                  <g key={tick}>
                    <line
                      x1={LEFT}
                      x2={W - RIGHT}
                      y1={overallLine.y(tick)}
                      y2={overallLine.y(tick)}
                      stroke="rgba(32,26,17,0.12)"
                      strokeWidth="1"
                      strokeDasharray={tick === 0 ? undefined : "3 5"}
                    />
                    <text x={LEFT - 10} y={overallLine.y(tick) + 3.5} textAnchor="end" className="progress-axis">
                      {tick}%
                    </text>
                  </g>
                ))}

                {examIndex >= 0 && (
                  <g>
                    <line
                      x1={overallLine.x(examIndex)}
                      x2={overallLine.x(examIndex)}
                      y1={TOP - 2}
                      y2={H - BOTTOM + 2}
                      stroke="var(--zest)"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                    <text
                      x={overallLine.x(examIndex)}
                      y={TOP - 6}
                      textAnchor="middle"
                      className="progress-exam-label"
                    >
                      JAMB · {recap.exam.label.split(" ")[0]}
                    </text>
                  </g>
                )}

                {/* every subject, faint, so the overall line has context */}
                {selected !== "all" &&
                  recap.subjectTrends.map((trend) => {
                    const faint = linePath(trend.points.map((point) => point.accuracy), count);
                    return (
                      <path
                        key={trend.slug}
                        d={faint.path}
                        fill="none"
                        stroke="rgba(32,26,17,0.18)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}

                <path
                  d={overallLine.path}
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {subjectLine && (
                  <path
                    d={subjectLine.path}
                    fill="none"
                    stroke="var(--zest)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {months.map((month, i) => (
                  <g key={month.month}>
                    {overallValues[i] != null && (
                      <circle cx={overallLine.x(i)} cy={overallLine.y(overallValues[i] as number)} r="3.4" fill="var(--ink)" />
                    )}
                    {activeTrend?.points[i]?.accuracy != null && (
                      <circle
                        cx={overallLine.x(i)}
                        cy={overallLine.y(activeTrend.points[i].accuracy as number)}
                        r="4.2"
                        fill="var(--zest)"
                        stroke="var(--card-bg)"
                        strokeWidth="1.5"
                      />
                    )}
                    <text x={overallLine.x(i)} y={H - BOTTOM + 20} textAnchor="middle" className="progress-axis">
                      {month.label.split(" ")[0]}
                    </text>
                    <text x={overallLine.x(i)} y={H - BOTTOM + 33} textAnchor="middle" className="progress-axis progress-axis-soft">
                      {month.questions ? `${month.questions} q` : "—"}
                    </text>
                  </g>
                ))}
              </svg>
              <figcaption className="progress-legend">
                <span className="progress-legend-key"><i data-kind="overall" /> Overall accuracy</span>
                {activeTrend && (
                  <span className="progress-legend-key">
                    <i data-kind="subject" /> {activeTrend.slug.replace(/-/g, " ")} · {activeTrend.accuracy}% overall
                  </span>
                )}
                <span className="progress-legend-note">A blank month is a gap, not a zero.</span>
              </figcaption>
            </figure>
          </section>

          <section className="progress-card">
            <div className="progress-card-head">
              <div>
                <h2>Subject movement</h2>
                <p>Latest month against the one before</p>
              </div>
            </div>
            {recap.subjectTrends.length ? (
              <ul className="progress-subjects">
                {recap.subjectTrends.map((trend) => (
                  <li key={trend.slug}>
                    <button
                      type="button"
                      className="progress-subject"
                      data-on={selected === trend.slug ? "1" : "0"}
                      onClick={() => setSelected(trend.slug)}
                    >
                      <span className="progress-subject-name">{trend.slug.replace(/-/g, " ")}</span>
                      <Sparkline trend={trend} />
                      <span className="progress-subject-n">{trend.accuracy}%</span>
                      <span
                        className="progress-subject-delta"
                        data-dir={trend.delta == null ? "flat" : trend.delta >= 0 ? "up" : "down"}
                      >
                        {trend.delta == null
                          ? "needs two months"
                          : `${trend.delta >= 0 ? "↑" : "↓"} ${Math.abs(trend.delta)} pts`}
                      </span>
                      <span className="progress-subject-meta">{trend.questions} questions · {minutesLabel(trend.minutes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] muted">No subject evidence yet.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
