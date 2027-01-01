"use client";

import { useRef, useState } from "react";
import {
  applyTrailOption,
  formatNaira,
  newTrailProgress,
  trailLogLine,
  trailOptions,
  trailPrompt,
  trailScore,
  trailStage,
  trailTried,
  type LedgerLine,
  type TrailItem,
  type TrailProgress,
} from "@/lib/step-feed";

type Props = {
  item: TrailItem;
  onComplete: (score: number, log: string) => void;
};

/* ------------------------------------------------------------------ */
/* Artifact boards — the visible state the learner's moves transform.  */
/* ------------------------------------------------------------------ */

function LinesBoard({
  item,
  progress,
  code,
}: {
  item: TrailItem;
  progress: TrailProgress;
  code?: boolean;
}) {
  const remaining = Math.max(0, item.steps.length - progress.applied.length);
  return (
    <div className="ts-board ts-board-ink" data-kind={item.kind}>
      <div className="ts-board-head">
        <span className="ts-board-tag mono">{code ? "PSEUDOCODE" : "EQUATION"}</span>
        <span className="ts-board-state mono">
          {progress.status === "done" ? "SOLVED" : `${remaining} step${remaining === 1 ? "" : "s"} left`}
        </span>
      </div>
      <div className={`ts-board-lines${code ? " is-code" : ""}`}>
        <div className="ts-line ts-line-start">
          <span className="ts-line-marker" aria-hidden="true">
            ●
          </span>
          <span className="ts-line-text">{item.initial}</span>
        </div>
        {progress.applied.map((step, i) => (
          <div className="ts-line ts-line-done" key={`${step.stageId}-${i}`}>
            <span className="ts-line-marker" aria-hidden="true">
              →
            </span>
            <span className="ts-line-text">{step.result}</span>
          </div>
        ))}
        {progress.applied.length === 0 && (
          <p className="ts-board-hint">Pick the first legal move below — the working line will appear here.</p>
        )}
      </div>
    </div>
  );
}

function TimelineBoard({ item, progress }: { item: TrailItem; progress: TrailProgress }) {
  return (
    <div className="ts-board ts-board-paper" data-kind={item.kind}>
      <div className="ts-board-head">
        <span className="ts-board-tag mono">TIMELINE · ORDER THE STAGES</span>
        <span className="ts-board-state mono">
          {progress.applied.length}/{item.steps.length} stages placed
        </span>
      </div>
      <ol className="ts-timeline">
        {item.steps.map((stage, i) => {
          const done = progress.applied[i];
          const state = done ? "done" : i === progress.stageIndex ? "next" : "todo";
          return (
            <li key={stage.id} className="ts-tl-item" data-state={state}>
              <span className="ts-tl-dot" aria-hidden="true">
                {done ? "✓" : i + 1}
              </span>
              <div className="ts-tl-body">
                <span className="ts-tl-kicker mono">
                  {done ? stage.title : state === "next" ? `Next · ${stage.title}` : stage.title}
                </span>
                <span className="ts-tl-text">
                  {done ? done.result.replace(/^\d+\s*·\s*/, "") : "Not placed yet"}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function EssayBoard({ item, progress }: { item: TrailItem; progress: TrailProgress }) {
  const phases = [
    { n: 1, label: "Hook & thesis" },
    { n: 2, label: "Evidence" },
    { n: 3, label: "Synthesis" },
  ];
  return (
    <div className="ts-board ts-board-paper ts-essay" data-kind={item.kind}>
      <div className="ts-board-head">
        <span className="ts-board-tag mono">ESSAY PLAN · ONE THREAD</span>
        <span className="ts-board-state mono">
          {progress.applied.length}/{item.steps.length} phases built
        </span>
      </div>
      <div className="ts-essay-cards">
        {phases.map((phase, i) => {
          const done = progress.applied[i];
          return (
            <div key={phase.n} className="ts-essay-card" data-done={done ? "1" : "0"}>
              <div className="ts-essay-card-head">
                <span className="ts-essay-n mono">{phase.n}</span>
                <span className="ts-essay-label">{phase.label}</span>
                <span className="ts-essay-state mono">{done ? "BUILT" : "EMPTY"}</span>
              </div>
              {done ? (
                <p className="ts-essay-text">{done.result}</p>
              ) : (
                <p className="ts-essay-placeholder">Waiting for your move — this panel fills when the phase is built.</p>
              )}
            </div>
          );
        })}
      </div>
      <p className="ts-board-hint ts-essay-thread">Hook → Evidence → Synthesis: every sentence must pull the same thread.</p>
    </div>
  );
}

function LedgerBoard({ item, progress }: { item: TrailItem; progress: TrailProgress }) {
  const rows = progress.applied
    .map((step) => step.ledger)
    .filter((line): line is LedgerLine => Boolean(line));
  const last = rows[rows.length - 1];
  const balance = last?.balance ?? 0;
  const side = last?.side ?? "Dr";
  const totalDr = rows.reduce((sum, row) => sum + (row.debit ?? 0), 0);
  const totalCr = rows.reduce((sum, row) => sum + (row.credit ?? 0), 0);

  return (
    <div className="ts-board ts-board-paper ts-ledger" data-kind={item.kind}>
      <div className="ts-ledger-top">
        <div>
          <span className="ts-board-tag mono">LEDGER · CASH ACCOUNT</span>
          <p className="ts-ledger-sub">{item.title}</p>
        </div>
        <div className="ts-ledger-balance" data-empty={rows.length === 0 ? "1" : "0"}>
          <span className="mono">RUNNING BALANCE</span>
          <strong>
            {formatNaira(balance)} <em>{side}</em>
          </strong>
        </div>
      </div>

      <div className="ts-ledger-scroll">
        <table className="ts-ledger-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Particulars</th>
              <th scope="col">Folio</th>
              <th scope="col" className="num">
                Debit (₦)
              </th>
              <th scope="col" className="num">
                Credit (₦)
              </th>
              <th scope="col" className="num">
                Balance (₦)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="ts-ledger-row is-open">
              <td>—</td>
              <td>Balance b/d (opening)</td>
              <td>—</td>
              <td className="num muted">—</td>
              <td className="num muted">—</td>
              <td className="num">0 Dr</td>
            </tr>
            {rows.map((row, i) => (
              <tr key={`${row.date}-${row.particulars}`} className="ts-ledger-row" data-latest={i === rows.length - 1 ? "1" : "0"}>
                <td>{row.date}</td>
                <td>{row.particulars}</td>
                <td>{row.folio ?? "—"}</td>
                <td className="num">{row.debit != null ? formatNaira(row.debit) : <span className="muted">—</span>}</td>
                <td className="num">{row.credit != null ? formatNaira(row.credit) : <span className="muted">—</span>}</td>
                <td className="num ts-ledger-bal">
                  {formatNaira(row.balance)} {row.side}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="ts-ledger-empty-row">
                <td colSpan={6}>No postings yet — tap the first transaction below and the ledger fills line by line.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="ts-ledger-foot">
        <span className="mono">
          Dr posted {formatNaira(totalDr)} · Cr posted {formatNaira(totalCr)}
        </span>
        <span className="mono ts-ledger-note">Debit = money in · Credit = money out</span>
      </div>
    </div>
  );
}

function CalcBoard({ item, progress }: { item: TrailItem; progress: TrailProgress }) {
  const given = item.initial.replace(/^One year's figures \(₦ million\):\s*/i, "");
  const chips = given.split(" · ");
  const rows = progress.applied;
  const lastCalc = rows[rows.length - 1]?.calc;
  return (
    <div className="ts-board ts-board-paper ts-calc" data-kind={item.kind}>
      <div className="ts-board-head">
        <span className="ts-board-tag mono">NATIONAL INCOME · EXPENDITURE APPROACH</span>
        <span className="ts-board-state mono">
          {rows.length}/{item.steps.length} lines built
        </span>
      </div>
      <div className="ts-calc-given">
        <span className="mono ts-calc-given-tag">GIVEN · ₦ MILLION</span>
        <div className="ts-calc-chips">
          {chips.map((chip) => (
            <span key={chip} className="ts-calc-chip">
              {chip}
            </span>
          ))}
        </div>
      </div>
      <div className="ts-calc-rows">
        {item.steps.map((stage, i) => {
          const done = rows[i];
          return (
            <div key={stage.id} className="ts-calc-row" data-done={done ? "1" : "0"}>
              <span className="ts-calc-label">
                {done?.calc?.label ?? stage.title.replace(/^Step \d+ · /, "")}
              </span>
              <span className="ts-calc-working mono">{done?.calc?.working ?? "—"}</span>
              <span className="ts-calc-value">{done?.calc?.value ?? "…"}</span>
            </div>
          );
        })}
      </div>
      {progress.status === "done" && lastCalc && (
        <p className="ts-calc-final">
          <span className="mono">FINAL ANSWER</span>
          <strong>
            {lastCalc.label}: {lastCalc.value}
          </strong>
        </p>
      )}
    </div>
  );
}

function ArtifactBoard({ item, progress }: { item: TrailItem; progress: TrailProgress }) {
  if (item.kind === "ledger") return <LedgerBoard item={item} progress={progress} />;
  if (item.kind === "national-income") return <CalcBoard item={item} progress={progress} />;
  if (item.kind === "timeline") return <TimelineBoard item={item} progress={progress} />;
  if (item.kind === "essay") return <EssayBoard item={item} progress={progress} />;
  if (item.kind === "algorithm") return <LinesBoard item={item} progress={progress} code />;
  return <LinesBoard item={item} progress={progress} />;
}

/* ------------------------------------------------------------------ */
/* The slide                                                           */
/* ------------------------------------------------------------------ */

export default function TrailSlide({ item, onComplete }: Props) {
  const [progress, setProgress] = useState<TrailProgress>(() => newTrailProgress());
  const reported = useRef(false);

  const stage = trailStage(item, progress);
  const prompt = trailPrompt(item, progress);
  const options = trailOptions(item, progress);
  const tried = trailTried(item, progress);
  const score = trailScore(progress);
  const lastApplied = progress.applied[progress.applied.length - 1];
  const done = progress.status === "done";

  function pick(optionId: string) {
    const outcome = applyTrailOption(item, progress, optionId);
    if (!outcome) return;
    setProgress(outcome.progress);
    if (outcome.finished && !reported.current) {
      reported.current = true;
      onComplete(trailScore(outcome.progress), trailLogLine(item, outcome.progress));
    }
  }

  return (
    <section
      className="steps-slide ts-slide"
      data-kind={item.kind}
      data-done={done ? "1" : "0"}
      aria-label={`${item.kicker}: ${item.title}`}
    >
      <div className="steps-slide-inner">
        <header className="ts-head">
          <div className="ts-head-main">
            <p className="ts-kicker">
              {item.kicker} <span className="ts-tag mono">MULTI-STEP TRAIL</span>
            </p>
            <h2 className="ts-title">{item.title}</h2>
            <p className="ts-goal">
              <span className="mono ts-goal-tag">TARGET</span>
              {item.goal}
            </p>
          </div>
          <div className="ts-score" data-low={score < 80 ? "1" : "0"} aria-label={`Score ${score} out of 100`}>
            <strong>{score}</strong>
            <span>/100</span>
          </div>
        </header>

        <div className="ts-term" data-solved={done ? "1" : "0"}>
          <div className="ts-term-chrome" aria-hidden="true">
            <i />
            <i />
            <i />
            <span className="ts-term-title mono">MULTI-STEP · {item.title}</span>
          </div>
          <div className="ts-term-screen">
            <ArtifactBoard item={item} progress={progress} />
            {lastApplied && (
              <div className="ts-worked" role="status">
                <span className="ts-worked-check" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <p className="ts-worked-head">
                    <strong>{lastApplied.stageTitle}</strong> · {lastApplied.label}
                  </p>
                  <p className="ts-worked-why">{lastApplied.why}</p>
                  <p className="ts-worked-result mono">→ {lastApplied.result}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {!done && stage && (
          <div className="ts-play">
            <div className="ts-prompt-head">
              <span className="ts-stage-pill">{stage.title}</span>
              <span className="ts-dots" aria-hidden="true">
                {item.steps.map((s, i) => (
                  <i
                    key={s.id}
                    data-state={i < progress.stageIndex ? "done" : i === progress.stageIndex ? "now" : "todo"}
                  />
                ))}
              </span>
            </div>
            <p className="ts-prompt">{prompt}</p>

            {tried.length > 0 && (
              <div className="ts-tried" aria-label="Moves already ruled out">
                <p className="ts-tried-head mono">RULED OUT · −5 EACH</p>
                <ul>
                  {tried.map((opt) => (
                    <li key={opt.id} className="ts-tried-item">
                      <span className="ts-tried-x" aria-hidden="true">
                        ✕
                      </span>
                      <div>
                        <p className="ts-tried-label">{opt.label}</p>
                        <p className="ts-tried-why">{opt.why}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="ts-options" role="group" aria-label="Legal moves">
              {options.map((opt, i) => (
                <button key={opt.id} type="button" className="ts-option" onClick={() => pick(opt.id)}>
                  <span className="ts-option-key mono" aria-hidden="true">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="ts-option-body">
                    <span className="ts-option-label">{opt.label}</span>
                    {opt.note && <span className="ts-option-note">{opt.note}</span>}
                  </span>
                  <span className="ts-option-go" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
            <p className="ts-rule-note">
              No skipping: a wrong move leaves the state unchanged, shows you why, and costs 5 points. One legal move unlocks the next step.
            </p>
          </div>
        )}

        {done && (
          <div className="ts-finale" role="status">
            <span className="ts-finale-check" aria-hidden="true">
              ✓
            </span>
            <span className="ts-finale-badge mono">TRAIL COMPLETE · {score}/100</span>
            <h3>{item.finale.heading}</h3>
            <p>{item.finale.body}</p>
            <p className="ts-finale-meta">
              {progress.wrongCount === 0
                ? "No wrong moves — full marks. Tap Next below to keep going."
                : `${progress.wrongCount} wrong move${progress.wrongCount === 1 ? "" : "s"} ruled out · −${progress.wrongCount * 5} from 100. Tap Next below to keep going.`}
            </p>
          </div>
        )}

        {progress.applied.length > 0 && (
          <details className="ts-path">
            <summary>
              Your trail so far · {progress.applied.length} move{progress.applied.length === 1 ? "" : "s"}
            </summary>
            <ol>
              {progress.applied.map((step, i) => (
                <li key={`${step.stageId}-${i}`}>
                  <span className="ts-path-step mono">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="ts-path-label">{step.label}</p>
                    <p className="ts-path-result mono">{step.result}</p>
                  </div>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </section>
  );
}
