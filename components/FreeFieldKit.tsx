"use client";

import type { Question } from "@/lib/types";
import { fieldKitFor } from "@/lib/field-kit";
import { externalLabsFor } from "@/lib/external-labs";
import MathText from "./MathText";

/**
 * The free field kit. It appears only after a free question is answered and
 * locked, so the method cannot spoil the construction. Everything is specific
 * to the topic: the rule, the trap, one drill, the earned method, and a next
 * place to go.
 */
export default function FreeFieldKit({ q }: { q: Question }) {
  if (!q.is_free) return null;
  const kit = fieldKitFor(q.topic_slug);
  if (!kit) return null;

  const lab = externalLabsFor(q.subject_slug, q.topic_slug)[0] ?? null;
  const steps = q.kind === "multi" && q.steps && q.steps.length > 1 ? q.steps : null;

  return (
    <section className="fieldkit" aria-label={`Free field kit for ${kit.name}`}>
      <div className="fieldkit-head">
        <span className="fieldkit-stamp">FREE FIELD KIT</span>
        <span className="fieldkit-topic">{kit.name}</span>
      </div>

      <div className="fieldkit-grid">
        <div className="fieldkit-cell">
          <span className="fieldkit-label">RULE</span>
          <p>{kit.rule}</p>
        </div>
        <div className="fieldkit-cell">
          <span className="fieldkit-label">TRAP</span>
          <p>{kit.trap}</p>
        </div>
        <div className="fieldkit-cell">
          <span className="fieldkit-label">DRILL</span>
          <p>{kit.drill}</p>
        </div>
      </div>

      {steps && (
        <div className="fieldkit-method">
          <span className="fieldkit-label">THE METHOD, EARNED</span>
          <ol>
            {steps.map((step, index) => (
              <li key={`${step.title}-${index}`}>
                <span className="fieldkit-step-title">{step.title}</span>
                {step.content && (
                  <span className="fieldkit-step-content">
                    <MathText text={step.content} />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="fieldkit-links">
        <span className="fieldkit-label">TAKE IT FURTHER</span>
        <div className="fieldkit-link-row">
          {kit.sim && (
            <a className="fieldkit-link" href={`/sims#${kit.sim}`}>
              Open the in-house lab <span aria-hidden="true">→</span>
            </a>
          )}
          {lab && (
            <a className="fieldkit-link" href={lab.url} target="_blank" rel="noreferrer">
              {lab.title} · {lab.source.name.split(",")[0]} <span aria-hidden="true">↗</span>
            </a>
          )}
          <a
            className="fieldkit-link"
            href={`/videos?subject=${encodeURIComponent(q.subject_slug)}&topic=${encodeURIComponent(q.topic_slug)}`}
          >
            Videos for this topic <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
