"use client";

import { useEffect, useRef } from "react";
import type { Question } from "@/lib/types";
import { isMultiStep, triesLeft } from "@/lib/attempts";
import { fieldKitFor } from "@/lib/field-kit";
import MathText from "./MathText";
import StepScene from "./StepScene";
import BlankView from "./BlankView";
import FreeFieldKit from "./FreeFieldKit";

export default function QuestionView({
  q,
  answered,
  picked,
  onPick,
  onConstructed,
  onRestart,
  onSlip,
  constructed = true,
  showSubject = false,
  compact = false,
  locked,
  tries,
}: {
  q: Question;
  answered: boolean;
  picked: string | null;
  onPick: (q: Question, letter: string) => void;
  onConstructed?: (id: string) => void;
  onRestart?: (id: string) => void;
  /** a wrong step move, for challenge scoring */
  onSlip?: (id: string) => void;
  constructed?: boolean;
  showSubject?: boolean;
  compact?: boolean;
  /** no more picks. defaults to `answered` (single-step, one shot). */
  locked?: boolean;
  /** attempts used so far; drives the "one try left" line on builders. */
  tries?: number;
}) {
  const steps = isMultiStep(q) ? q.steps : null;
  const isMulti = steps !== null;
  const isBlanks = q.kind === "blanks";
  const used = tries ?? (answered ? 1 : 0);
  /* once the question is locked the answers can't change, so re-hiding them
     behind the construction gate would only lose information */
  const isLocked = locked ?? answered;
  const holding = isMulti && !constructed && !isLocked;
  const remaining = triesLeft(q, used);
  const retrying = answered && !isLocked && !isBlanks;

  /* when construction is earned, pull the newly revealed answer options into
     view above the mobile tab bar instead of leaving them below the fold */
  const optionsRef = useRef<HTMLDivElement>(null);
  const wasHolding = useRef(holding);
  useEffect(() => {
    const becameReady = wasHolding.current && !holding && !isLocked && !isBlanks;
    wasHolding.current = holding;
    if (!becameReady) return;
    const t = window.setTimeout(() => optionsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 140);
    return () => window.clearTimeout(t);
  }, [holding, isLocked, isBlanks]);

  const hasKit = Boolean(q.is_free && fieldKitFor(q.topic_slug));

  const optionsBlock = isBlanks ? (
    <BlankView q={q} answered={answered} picked={picked} onPick={onPick} />
  ) : holding ? (
    <div
      className="mt-4 rounded-2xl p-3.5 text-center q-holding"
      style={{ border: "1.5px dashed rgba(32,26,17,0.35)", background: "var(--paper-2)" }}
    >
      <p className="mono text-[11px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>
        CONSTRUCT TO UNLOCK
      </p>
      <p className="text-[13px] muted mt-1">
        {compact
          ? "Options unlock when the build is complete."
          : "The choices appear the moment the construction is complete."}
      </p>
    </div>
  ) : (
    <div
      ref={optionsRef}
      className={`mt-4 grid gap-2 q-options ${isMulti ? "rise" : ""}`}
      role="listbox"
      aria-label="Answer choices"
      style={{ scrollMarginBottom: 96 }}
    >
      {q.options.map((o) => {
        let cls = "opt";
        if (isLocked && o.label === q.answer) cls += " opt-correct";
        else if (answered && o.label === picked) cls += " opt-wrong";
        else if (isLocked) cls += " opt-dim";
        return (
          <button
            key={o.label}
            disabled={isLocked}
            className={`${cls} text-left rounded-2xl qtext ${compact ? "p-3 text-[14px]" : "p-3.5 text-[15px]"}`}
            onClick={() => onPick(q, o.label)}
          >
            <span
              className="inline-flex font-semibold mr-2.5 mono text-[12px] items-center justify-center"
              style={{
                width: 24,
                height: 24,
                border: "1.5px solid var(--line)",
                borderRadius: 99,
                background: o.label === q.answer && isLocked ? "var(--leaf)" : "var(--card-bg)",
              }}
            >
              {o.label}
            </span>
            <MathText text={o.text} />
          </button>
        );
      })}
    </div>
  );

  const feedback = (
    <>
      {retrying && (
        <div
          className="mt-3.5 rise rounded-2xl border p-3.5"
          style={{ borderColor: "rgba(229,72,77,0.45)", background: "rgba(229,72,77,0.06)" }}
          role="status"
        >
          <p className="mono text-[10.5px] tracking-[0.14em] mb-1" style={{ color: "var(--red)" }}>
            NOT QUITE
          </p>
          <p className="text-[13.5px] leading-relaxed">
            That pick is spent.{" "}
            {remaining > 0
              ? `${remaining} ${remaining === 1 ? "try" : "tries"} left — read the construction again, then commit.`
              : "No tries left on this one."}
          </p>
        </div>
      )}

      {answered && isLocked && (
        <div className="mt-3.5 rise rounded-2xl border p-3.5 sm:p-4 q-note" style={{ borderColor: "rgba(32,26,17,0.35)", background: "var(--paper-2)" }}>
          <p className="mono text-[10.5px] tracking-[0.14em] mb-1.5" style={{ color: "var(--muted)" }}>
            EXAMINER&apos;S NOTE
          </p>
          <p className="text-[14px] font-semibold">
            {picked === q.answer
              ? "Correct — and here is why."
              : isBlanks
                ? `Answer: ${q.answer.split(",").map((l) => q.options.find((o) => o.label === l.trim())?.text ?? l.trim()).join(", ")}`
                : `Answer: ${q.answer}`}
          </p>
          <p className="text-[14px] leading-relaxed qtext mt-1"><MathText text={q.explanation} /></p>
        </div>
      )}

      {answered && isLocked && hasKit &&
        (compact ? (
          <details className="q-kit-fold">
            <summary>Free field kit · rule, trap, drill &amp; next steps</summary>
            <FreeFieldKit q={q} />
          </details>
        ) : (
          <FreeFieldKit q={q} />
        ))}
    </>
  );

  const stepScene = steps ? (
    <StepScene
      steps={steps}
      stem={q.stem}
      subjectSlug={q.subject_slug}
      topicSlug={q.topic_slug}
      questionId={q.id}
      triesLeft={isLocked ? undefined : remaining}
      onConstructed={() => onConstructed?.(q.id)}
      onRestart={() => onRestart?.(q.id)}
      onSlip={() => onSlip?.(q.id)}
      compact={compact}
      side={
        isMulti && compact ? (
          <div className="q-side">
            {optionsBlock}
            {feedback}
          </div>
        ) : undefined
      }
    />
  ) : null;

  return (
    <div
      className={`slip qview ${isMulti ? "qview-multi" : "qview-single"}${compact ? " qview-compact" : ""}${isLocked ? " qview-locked" : ""}${isMulti && compact && !holding ? " qview-built" : ""}${answered ? " qview-answered" : ""} ${compact ? "p-4 pl-7 sm:p-5 sm:pl-8" : "p-5 pl-8 sm:p-7 sm:pl-9"}`}
      data-kind={isMulti ? "steps" : q.kind}
    >
      {/* slip header: real data, mono, like the exam registry */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="mono text-[11px] tracking-[0.12em] px-2 py-1 rounded-full" style={{ background: "var(--paper-2)", color: "var(--ink)" }}>
          {showSubject ? `${q.subject_slug.toUpperCase()} · ` : ""}
          {q.year} · Q{String(q.qnum).padStart(2, "0")}
        </span>
        {isMulti && <span className="chip chip-zest !text-[11px] !py-1">Constructive</span>}
        {isBlanks && <span className="chip chip-soft !text-[11px] !py-1">Fill-in</span>}
        {q.difficulty >= 3 && <span className="chip chip-soft !text-[11px] !py-1 hard-chip">Hard</span>}
      </div>

      {/* blanks render their own stem (the slots live inside it) */}
      {isBlanks ? null : (
        <p className={`leading-relaxed qtext mt-3.5 ${compact ? "text-[15px]" : "text-[17px]"}`}>
          <MathText text={q.stem} />
        </p>
      )}

      {stepScene ? <div className={compact && isMulti ? "mt-4 q-step-wrap" : "mt-4"}>{stepScene}</div> : null}

      {steps && compact ? null : (
        <>
          {optionsBlock}
          {feedback}
        </>
      )}
    </div>
  );
}
