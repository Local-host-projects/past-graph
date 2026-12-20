"use client";

import { Fragment } from "react";
import type { LDCtx, LiveDocConfig, PlannedSentence } from "@/lib/livedoc/types";
import { claimTruth, parse, resolveClaim, plain } from "@/lib/livedoc/core";

type SectionView = {
  id: string;
  title: string;
  kicker?: string;
  sentences: PlannedSentence[];
};

export type ProseActions = {
  onSelect: (s: PlannedSentence | null) => void;
  onEntity: (id: string) => void;
  onSlot: (id: string) => void;
  onClaim: (id: string, s: PlannedSentence) => void;
  onTerm: (id: string) => void;
  onMark: (s: PlannedSentence, kind: "important" | "confused") => void;
  onEdit: (s: PlannedSentence) => void;
  onWhy: (s: PlannedSentence) => void;
  onUnpin: (s: PlannedSentence) => void;
};

type Props = {
  cfg: LiveDocConfig;
  ctx: LDCtx;
  sections: SectionView[];
  selectedKey: string | null;
  wet: Record<string, Record<number, boolean>>;
  ghosts: Record<string, PlannedSentence[]>;
  xray: boolean;
  showOrigins: boolean;
  focus: string | null;
  actions: ProseActions;
};

function isPinned(s: PlannedSentence) {
  return !!s.pinned || s.variant === "user";
}

function ActionBar({
  s,
  ctx,
  actions,
}: {
  s: PlannedSentence;
  ctx: LDCtx;
  actions: ProseActions;
}) {
  const pinned = isPinned(s);
  const important = !!ctx.marks.important[s.mv];
  const confused = !!ctx.marks.confused[s.mv] || !!s.unpacked;
  return (
    <span className="ld-actions" role="toolbar" aria-label="Sentence actions">
      {pinned ? (
        <>
          <button type="button" className="ld-abtn" onClick={() => actions.onEdit(s)}>
            Edit my note
          </button>
          <button type="button" className="ld-abtn" onClick={() => actions.onUnpin(s)}>
            Remove pin
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className={`ld-abtn${important ? " is-on" : ""}`}
            aria-pressed={important}
            onClick={() => actions.onMark(s, "important")}
          >
            {important ? "★ Important" : "☆ Important"}
          </button>
          {s.hasUnpack ? (
            <button
              type="button"
              className={`ld-abtn${confused ? " is-on" : ""}`}
              aria-pressed={confused}
              onClick={() => actions.onMark(s, "confused")}
            >
              {confused ? "Got it" : "I don't get this"}
            </button>
          ) : null}
          <button type="button" className="ld-abtn" onClick={() => actions.onEdit(s)}>
            Edit / pin
          </button>
          <button type="button" className="ld-abtn" onClick={() => actions.onWhy(s)}>
            Why this sentence?
          </button>
        </>
      )}
    </span>
  );
}

function SentenceView({
  s,
  cfg,
  ctx,
  selected,
  wetTokens,
  xray,
  showOrigins,
  focus,
  actions,
}: {
  s: PlannedSentence;
  cfg: LiveDocConfig;
  ctx: LDCtx;
  selected: boolean;
  wetTokens?: Record<number, boolean>;
  xray: boolean;
  showOrigins: boolean;
  focus: string | null;
  actions: ProseActions;
}) {
  const tokens = parse(s.markup);
  const pinned = isPinned(s);
  const cls = [
    "ld-sent",
    selected ? "is-selected" : "",
    pinned ? "is-user" : "",
    s.variant === "unpacked" ? "is-unpacked" : "",
    s.variant === "ai" ? "is-ai" : "",
    s.cls || "",
    showOrigins && (s.fromIds?.length || s.citeIds?.length) ? "is-origin" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={cls} data-key={s.key} data-mv={s.mv}>
      {tokens.map((t, i) => {
        const wet = wetTokens?.[i] ? " is-wet" : "";
        if (t.type === "text") {
          return (
            <span key={i} className={`ld-tok${wet}`}>
              {t.text}
            </span>
          );
        }
        const id = t.id || "";
        if (t.type === "slot") {
          const ent = cfg.entities[id];
          const live = ent ? ctx.f(id) : t.text;
          return (
            <button
              key={i}
              type="button"
              className={`ld-num${wet}${focus === id ? " is-focus" : ""}`}
              title={ent ? `${ent.label}: click to edit or work backwards` : "Live value"}
              onClick={(e) => {
                e.stopPropagation();
                if (ent) actions.onSlot(id);
              }}
            >
              {live}
            </button>
          );
        }
        if (t.type === "claim") {
          const cl = resolveClaim(cfg, id);
          const truth = cl ? claimTruth(cl, ctx.p, ctx) : null;
          const word = cl && truth ? cl.words[truth] || t.text : t.text;
          return (
            <button
              key={i}
              type="button"
              className={`ld-claim${wet}`}
              title="A checked claim word: click to test or disagree"
              onClick={(e) => {
                e.stopPropagation();
                actions.onClaim(id, s);
              }}
            >
              {word}
            </button>
          );
        }
        if (t.type === "imp") {
          return (
            <button
              key={i}
              type="button"
              className={`ld-term${wet}`}
              title="Source term: open the import card"
              onClick={(e) => {
                e.stopPropagation();
                actions.onTerm(id);
              }}
            >
              {t.text}
            </button>
          );
        }
        const ent = cfg.entities[id];
        return (
          <button
            key={i}
            type="button"
            className={`ld-ent${wet}${focus === id ? " is-focus" : ""}`}
            title={ent ? `Point the model at ${ent.label}` : undefined}
            onClick={(e) => {
              e.stopPropagation();
              if (ent) actions.onEntity(id);
            }}
          >
            {t.text || ent?.label || id}
          </button>
        );
      })}
      {xray ? (
        <span className="ld-xray" aria-hidden="true">
          {s.mv} · {s.score.toFixed(2)}
        </span>
      ) : null}
      <button
        type="button"
        className="ld-sent-more"
        aria-label="Sentence actions"
        aria-expanded={selected}
        onClick={(e) => {
          e.stopPropagation();
          actions.onSelect(selected ? null : s);
        }}
      >
        ⋯
      </button>
    </span>
  );
}

/** Groups consecutive sentences sharing a paragraph number, preserving order. */
function groupParas(sents: PlannedSentence[]): { para: number; items: PlannedSentence[] }[] {
  const out: { para: number; items: PlannedSentence[] }[] = [];
  for (const s of sents) {
    const last = out[out.length - 1];
    if (last && last.para === s.para) last.items.push(s);
    else out.push({ para: s.para, items: [s] });
  }
  return out;
}

export default function ProseView({
  cfg,
  ctx,
  sections,
  selectedKey,
  wet,
  ghosts,
  xray,
  showOrigins,
  focus,
  actions,
}: Props) {
  return (
    <div className="ld-prose">
      {sections.map((sec) => {
        const paras = groupParas(sec.sentences);
        const ghostsHere = ghosts[sec.id] || [];
        return (
          <section key={sec.id} className="ld-prose-sec" aria-labelledby={`ld-h-${sec.id}`}>
            <h2 id={`ld-h-${sec.id}`}>{sec.title}</h2>
            {sec.kicker ? <p className="ld-sec-kicker">{sec.kicker}</p> : null}
            {paras.length === 0 && ghostsHere.length === 0 ? (
              <p className="ld-empty-sec">No sentence applies in this state.</p>
            ) : null}
            {paras.map((g, gi) => {
              const selectedHere = g.items.some((s) => s.key === selectedKey);
              const selectedSent = g.items.find((s) => s.key === selectedKey);
              return (
                <Fragment key={`${sec.id}-${gi}-${g.para}`}>
                  <p className="ld-para">
                    {g.items.map((s, si) => (
                      <Fragment key={s.key + si}>
                        <SentenceView
                          s={s}
                          cfg={cfg}
                          ctx={ctx}
                          selected={selectedKey === s.key}
                          wetTokens={wet[s.key]}
                          xray={xray}
                          showOrigins={showOrigins}
                          focus={focus}
                          actions={actions}
                        />
                        {si < g.items.length - 1 ? " " : null}
                      </Fragment>
                    ))}
                  </p>
                  {selectedHere && selectedSent ? (
                    <div className="ld-action-row">
                      <ActionBar s={selectedSent} ctx={ctx} actions={actions} />
                    </div>
                  ) : null}
                </Fragment>
              );
            })}
            {ghostsHere.map((s) => (
              <p key={"ghost-" + s.key} className="ld-ghost" aria-hidden="true">
                {plain(s.markup)}
              </p>
            ))}
          </section>
        );
      })}
    </div>
  );
}
