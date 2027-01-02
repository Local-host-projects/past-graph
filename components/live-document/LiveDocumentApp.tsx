"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ArtScene, LDParams, LiveDocConfig, ParamDef, PlanResult, PlannedSentence, PredictOption, ScenarioDef } from "@/lib/livedoc/types";
import { docBySlug, subjectLabelOf, topicLabel } from "@/lib/livedoc/docs";
import {
  buildPlan,
  claimEvidence,
  defaultParams,
  importLevels,
  makeRuntime,
  markShown,
  solveTarget,
  type AbsorbedImport,
  type AiPlan,
  type ExternalSource,
  type InversionRow,
  type Pin,
  type Runtime,
} from "@/lib/livedoc/engine";
import { claimTruth, diffTokens, parse, plain, resolveClaim } from "@/lib/livedoc/core";
import { applyEditParams, interpretEdit, livePlain, type EditInterpretation } from "@/lib/livedoc/edits";
import { clamp } from "@/lib/livedoc/fmt";
import ArtifactView from "./ArtifactView";
import ProseView from "./ProseView";
import Sheet from "./Sheet";
import SourcesPanel from "./SourcesPanel";

/* ------------------------------------------------------------------ */
/* Types and small helpers                                             */
/* ------------------------------------------------------------------ */

type Marks = {
  important: Record<string, number>;
  entity: Record<string, number>;
  confused: Record<string, number>;
};

type PredRecord = {
  scenarioId: string;
  scenarioLabel: string;
  qId: string;
  q: string;
  entity: string;
  chosenId: string | null;
  chosenLabel: string | null;
  correctId: string | null;
  correctLabel: string | null;
  hit: boolean | null;
  why: string;
  at: number;
};

type Snapshot = {
  params: LDParams;
  marks: Marks;
  pins: Pin[];
  absorbed: AbsorbedImport[];
  external: ExternalSource[];
  weights: Record<string, number>;
  preds: PredRecord[];
  label: string;
  at: number;
};

type SavedShape = {
  params?: LDParams;
  marks?: Partial<Marks>;
  pins?: Pin[];
  absorbed?: AbsorbedImport[];
  external?: ExternalSource[];
  weights?: Record<string, number>;
  preds?: PredRecord[];
};

type SheetState =
  | null
  | { kind: "claim"; id: string; sentenceKey: string }
  | { kind: "slot"; id: string }
  | { kind: "scenario"; id: string }
  | { kind: "source"; id: string }
  | { kind: "external"; id: string }
  | { kind: "edit"; sentence: PlannedSentence }
  | { kind: "why"; sentence: PlannedSentence }
  | { kind: "plan" }
  | { kind: "history" }
  | { kind: "help" };

const EMPTY_MARKS = (): Marks => ({ important: {}, entity: {}, confused: {} });

function fmtParam(d: ParamDef, v: any): string {
  if (d.fmt) {
    try {
      return d.fmt(v);
    } catch {
      return String(v);
    }
  }
  if (d.optLabels && d.optLabels[v]) return d.optLabels[v];
  return String(v);
}

function roundToStep(d: ParamDef, n: number): number {
  const mn = d.min ?? 0;
  const mx = d.max ?? 1;
  n = Math.min(mx, Math.max(mn, n));
  const step = d.step && d.step > 0 ? d.step : 0;
  if (step > 0) {
    const dec = Math.max(0, Math.min(6, Math.ceil(-Math.log10(step) + 1e-9)));
    n = parseFloat((mn + Math.round((n - mn) / step) * step).toFixed(dec));
    n = Math.min(mx, Math.max(mn, n));
  }
  return n;
}

function clampParamValue(d: ParamDef, v: any): any {
  if (d.options) return d.options.includes(v) ? v : d.value;
  const n = Number(v);
  if (!Number.isFinite(n)) return d.value;
  return roundToStep(d, n);
}

function clampAllParams(cfg: LiveDocConfig, p: LDParams): LDParams {
  const out: LDParams = { ...p };
  for (const k of Object.keys(cfg.params)) {
    if (out[k] === undefined) out[k] = cfg.params[k].value;
    out[k] = clampParamValue(cfg.params[k], out[k]);
  }
  return out;
}

function cloneMarks(m: Marks): Marks {
  return { important: { ...m.important }, entity: { ...m.entity }, confused: { ...m.confused } };
}

function sanitizeSaved(cfg: LiveDocConfig, raw: any): {
  params: LDParams;
  marks: Marks;
  pins: Pin[];
  absorbed: AbsorbedImport[];
  external: ExternalSource[];
  weights: Record<string, number>;
  preds: PredRecord[];
} {
  const out = {
    params: defaultParams(cfg),
    marks: EMPTY_MARKS(),
    pins: [] as Pin[],
    absorbed: [] as AbsorbedImport[],
    external: [] as ExternalSource[],
    weights: {} as Record<string, number>,
    preds: [] as PredRecord[],
  };
  if (!raw || typeof raw !== "object") return out;
  const s = raw as SavedShape;

  if (s.params && typeof s.params === "object") {
    for (const k of Object.keys(cfg.params)) {
      if (k in s.params) out.params[k] = clampParamValue(cfg.params[k], (s.params as any)[k]);
    }
  }
  const moveIds = new Set(cfg.moves.map((m) => m.id));
  const entIds = new Set(Object.keys(cfg.entities));
  if (s.marks && typeof s.marks === "object") {
    for (const kind of ["important", "confused"] as const) {
      const src = (s.marks as any)[kind];
      if (src && typeof src === "object") {
        for (const k of Object.keys(src)) {
          if (moveIds.has(k) && Number(src[k])) out.marks[kind][k] = 1;
        }
      }
    }
    const entSrc = (s.marks as any).entity;
    if (entSrc && typeof entSrc === "object") {
      for (const k of Object.keys(entSrc)) {
        if (entIds.has(k) && Number(entSrc[k])) out.marks.entity[k] = 1;
      }
    }
  }
  if (Array.isArray(s.external)) {
    const seen = new Set<string>();
    for (const e of s.external.slice(0, 20)) {
      if (!e || typeof e !== "object") continue;
      if (typeof e.id !== "string" || typeof e.title !== "string" || typeof e.extract !== "string") continue;
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      out.external.push({
        id: e.id.slice(0, 80),
        title: e.title.slice(0, 140),
        extract: e.extract.slice(0, 1400),
        url: typeof e.url === "string" ? e.url.slice(0, 400) : "",
        retrievedAt: typeof e.retrievedAt === "string" ? e.retrievedAt.slice(0, 40) : new Date().toISOString(),
        zoom: typeof e.zoom === "number" ? clamp(e.zoom, 1, 4) : undefined,
      });
    }
  }
  if (Array.isArray(s.absorbed)) {
    const seen = new Set<string>();
    for (const a of s.absorbed) {
      if (!a || typeof a !== "object" || typeof a.id !== "string") continue;
      const isImport = cfg.imports.some((im) => im.id === a.id);
      const isExt = a.id.startsWith("ext:") && out.external.some((e) => "ext:" + e.id === a.id);
      if ((!isImport && !isExt) || seen.has(a.id)) continue;
      seen.add(a.id);
      out.absorbed.push({ id: a.id, zoom: clamp(Number(a.zoom) || 1, 1, 4) });
    }
  }
  if (s.weights && typeof s.weights === "object") {
    for (const im of cfg.imports) {
      const w = (s.weights as any)[im.id];
      if (typeof w === "number" && Number.isFinite(w)) out.weights[im.id] = clamp(w, 0, 2);
    }
  }
  if (Array.isArray(s.pins)) {
    for (const p of s.pins.slice(0, 20)) {
      if (!p || typeof p !== "object" || typeof p.text !== "string" || !p.text.trim()) continue;
      if (typeof p.section !== "string") continue;
      out.pins.push({
        id: typeof p.id === "string" && p.id ? p.id.slice(0, 60) : `p-${Math.random().toString(36).slice(2, 8)}`,
        section: p.section,
        para: typeof p.para === "number" && Number.isFinite(p.para) ? p.para : 0,
        replaceKey: typeof p.replaceKey === "string" ? p.replaceKey : null,
        afterKey: typeof p.afterKey === "string" ? p.afterKey : null,
        text: p.text.replace(/\[\[/g, "[ [").slice(0, 400),
        note: typeof p.note === "string" ? p.note.replace(/\[\[/g, "[ [").slice(0, 600) : undefined,
      });
    }
  }
  if (Array.isArray(s.preds)) {
    for (const r of s.preds.slice(-120)) {
      if (!r || typeof r !== "object") continue;
      if (typeof r.scenarioId !== "string" || typeof r.qId !== "string") continue;
      out.preds.push({
        scenarioId: r.scenarioId.slice(0, 60),
        scenarioLabel: String(r.scenarioLabel || "").slice(0, 100),
        qId: r.qId.slice(0, 60),
        q: String(r.q || "").slice(0, 240),
        entity: String(r.entity || "").slice(0, 60),
        chosenId: r.chosenId == null ? null : String(r.chosenId).slice(0, 60),
        chosenLabel: r.chosenLabel == null ? null : String(r.chosenLabel).slice(0, 100),
        correctId: r.correctId == null ? null : String(r.correctId).slice(0, 60),
        correctLabel: r.correctLabel == null ? null : String(r.correctLabel).slice(0, 100),
        hit: r.hit === true ? true : r.hit === false ? false : null,
        why: String(r.why || "").slice(0, 500),
        at: typeof r.at === "number" ? r.at : Date.now(),
      });
    }
  }
  return out;
}

function naiveCaption(cfg: LiveDocConfig, rt: Runtime): string {
  const ids = (cfg.naive || Object.keys(cfg.entities)).slice(0, 7);
  return ids
    .filter((id) => cfg.entities[id])
    .map((id) => `${cfg.entities[id].label}: ${rt.ctx.f(id)}`)
    .join(" · ");
}

/* ------------------------------------------------------------------ */
/* Sheet contents                                                      */
/* ------------------------------------------------------------------ */

function ClaimSheetContent({
  cfg,
  rt,
  id,
  onTally,
  onApplyWitness,
}: {
  cfg: LiveDocConfig;
  rt: Runtime;
  id: string;
  onTally: (held: boolean) => void;
  onApplyWitness: (q: LDParams) => void;
}) {
  const cl = resolveClaim(cfg, id);
  const [picked, setPicked] = useState<string | null>(null);
  if (!cl) return <p className="ld-note">This claim does not resolve in the current document.</p>;
  const truth = claimTruth(cl, rt.params, rt.ctx);
  const truthWord = cl.words[truth] || truth;
  const options = cl.options || Object.keys(cl.words);
  let ev: ReturnType<typeof claimEvidence> = null;
  if (picked) {
    try {
      ev = claimEvidence(cfg, rt, id, picked, picked !== truth);
    } catch {
      ev = null;
    }
  }
  return (
    <div className="ld-sheet-stack">
      <p className="ld-lead">
        The page currently says <strong className="ld-truth">{truthWord}</strong> here. That word is not typed in by an
        author — it is the result of an experiment the model runs every time the controls change.
      </p>
      <p className="ld-fine">
        Disagree? Pick the word you would use and the model will test that claim against its own equations.
      </p>
      <div className="ld-claim-options" role="group" aria-label="Test a claim word">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            className={`ld-optbtn${picked === o ? " is-on" : ""}`}
            aria-pressed={picked === o}
            onClick={() => {
              if (picked !== o) {
                setPicked(o);
                onTally(o === truth);
              }
            }}
          >
            {cl.words[o] || o}
          </button>
        ))}
      </div>
      {ev ? (
        <div className={`ld-verdict ${ev.said === ev.truth ? "is-held" : "is-refuted"}`}>
          <strong>{ev.said === ev.truth ? "Held — the model agrees." : "Refuted — the model disagrees."}</strong>
          <p>{ev.run}</p>
          {ev.why ? <p className="ld-fine">{ev.why}</p> : null}
          {ev.said !== ev.truth && ev.witnesses.length > 0 ? (
            <div className="ld-witnesses">
              <h3>Where your word would be true</h3>
              {ev.witnesses.map((w, i) => (
                <div key={i} className="ld-witness">
                  <p>{w.diff.join(" · ") || "Different settings"}</p>
                  <button type="button" className="ld-btn ld-btn-sm" onClick={() => onApplyWitness(w.q)}>
                    Show me this setting
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          {ev.said !== ev.truth && ev.witnesses.length === 0 ? (
            <p className="ld-fine">
              The model searched the controls for a setting where your word holds and found none in range.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SlotSheetContent({
  cfg,
  rt,
  id,
  onApplyParam,
}: {
  cfg: LiveDocConfig;
  rt: Runtime;
  id: string;
  onApplyParam: (param: string, value: any) => void;
}) {
  const ent = cfg.entities[id];
  const directParam = ent?.param && cfg.params[ent.param] ? ent.param : cfg.params[id] && !cfg.params[id].options ? id : null;
  const [text, setText] = useState("");
  const [target, setTarget] = useState<number | null>(null);
  const [rows, setRows] = useState<InversionRow[] | null>(null);
  const [error, setError] = useState("");
  const [directText, setDirectText] = useState(directParam ? String(rt.params[directParam]) : "");
  if (!ent) return <p className="ld-note">Unknown quantity.</p>;

  function findTarget() {
    const raw = text.trim();
    if (!raw) {
      setError("Type a target value first.");
      return;
    }
    let n: number;
    try {
      n = ent!.parse ? ent!.parse(raw, rt.ctx) : Number(raw);
    } catch {
      n = NaN;
    }
    if (!Number.isFinite(n)) {
      setError(`Enter a numeric value (the current value reads ${rt.ctx.f(id)}).`);
      return;
    }
    setError("");
    setTarget(n);
    try {
      setRows(solveTarget(cfg, rt, id, n));
    } catch {
      setRows([]);
      setError("The model could not search its controls for that target.");
    }
  }

  return (
    <div className="ld-sheet-stack">
      <p className="ld-lead">
        <strong>{ent.label}</strong> is <strong>{rt.ctx.f(id)}</strong> right now. {directParam ? "This quantity is a control itself, or you can ask which other lever would reach a target." : "It is computed by the model. Set a target and the page searches its levers for a setting that gets there."}
      </p>
      {directParam ? (
        <div className="ld-direct">
          <label className="ld-field">
            <span>Set {cfg.params[directParam].label} directly</span>
            <input
              type="number"
              value={directText}
              min={cfg.params[directParam].min}
              max={cfg.params[directParam].max}
              step={cfg.params[directParam].step}
              onChange={(e) => setDirectText(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="ld-btn ld-btn-sm"
            onClick={() => {
              const n = Number(directText);
              if (!Number.isFinite(n)) {
                setError("Enter a finite number.");
                return;
              }
              onApplyParam(directParam, clampParamValue(cfg.params[directParam], n));
            }}
          >
            Set it
          </button>
        </div>
      ) : null}
      <div className="ld-target">
        <label className="ld-field">
          <span>Target value for {ent.label}</span>
          <input
            type="text"
            inputMode="decimal"
            value={text}
            placeholder={`now ${rt.ctx.f(id)}`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                findTarget();
              }
            }}
          />
        </label>
        <button type="button" className="ld-btn ld-btn-sm" onClick={findTarget}>
          Work backwards
        </button>
      </div>
      {error ? <p className="ld-note">{error}</p> : null}
      {target != null && rows ? (
        <div className="ld-lever-rows">
          <h3>Levers that can reach {ent.fmt ? ent.fmt(target) : String(target)}</h3>
          {rows.length === 0 ? (
            <p className="ld-note">No single lever is available for this quantity in the current state.</p>
          ) : null}
          {rows.map((r) => (
            <div key={r.param} className="ld-lever-row">
              <div className="ld-lever-main">
                <strong>{r.label}</strong>
                <span className="ld-fine">
                  now {fmtParam(cfg.params[r.param], r.cur)}
                </span>
              </div>
              {r.root != null ? (
                <>
                  <div className="ld-lever-root">
                    <span>
                      set to <strong>{fmtParam(cfg.params[r.param], r.root)}</strong>
                    </span>
                    {r.sideEffects.length > 0 ? (
                      <span className="ld-side">
                        also moves:{" "}
                        {r.sideEffects
                          .map((se) => `${se.label} ${se.rel >= 0 ? "+" : "−"}${Math.abs(se.rel * 100).toFixed(0)}%`)
                          .join(" · ")}
                      </span>
                    ) : (
                      <span className="ld-side">no large side effects on the readout</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="ld-btn ld-btn-sm"
                    onClick={() => onApplyParam(r.param, clampParamValue(cfg.params[r.param], r.root as number))}
                  >
                    Use this
                  </button>
                </>
              ) : (
                <div className="ld-lever-root">
                  <span className="ld-fine">
                    cannot reach this target in [{fmtParam(cfg.params[r.param], r.range[0] ?? 0)}, {fmtParam(cfg.params[r.param], r.range[1] ?? 0)}]
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SourceSheetContent({
  cfg,
  ctx,
  id,
  absorbed,
  onAbsorb,
  onRemove,
}: {
  cfg: LiveDocConfig;
  ctx: Runtime["ctx"];
  id: string;
  absorbed: AbsorbedImport | undefined;
  onAbsorb: (zoom: number) => void;
  onRemove: () => void;
}) {
  const im = cfg.imports.find((x) => x.id === id);
  const maxLevel = im ? Math.max(1, Math.min(im.levels.length, 4)) : 1;
  const [zoom, setZoom] = useState(absorbed?.zoom ? clamp(absorbed.zoom, 1, maxLevel) : Math.min(2, maxLevel));
  if (!im) return <p className="ld-note">This source is not in the document's library.</p>;
  const levels = importLevels(im, ctx, zoom);
  const levelNames = ["Gist", "Short", "Detail", "Worked example"];
  return (
    <div className="ld-sheet-stack">
      <p className="ld-import-meta">
        {im.source ? <span>{im.source}</span> : null}
        <span>Semantic zoom {zoom}/{maxLevel}</span>
      </p>
      <div className="ld-zoom-row">
        <label htmlFor="ld-zoom" className="ld-field">
          <span>How much of this note should the document read?</span>
        </label>
        <input
          id="ld-zoom"
          type="range"
          min={1}
          max={maxLevel}
          step={1}
          value={zoom}
          onChange={(e) => setZoom(parseInt(e.target.value, 10) || 1)}
        />
        <div className="ld-zoom-labels" aria-hidden="true">
          {Array.from({ length: maxLevel }, (_, i) => (
            <span key={i}>{levelNames[i] || `Level ${i + 1}`}</span>
          ))}
        </div>
      </div>
      <div className="ld-level-list">
        {levels.map((lv) => (
          <div key={lv.level} className={`ld-level${lv.live ? " is-live" : ""}`}>
            <span className="ld-level-tag">
              {levelNames[lv.level - 1] || `Level ${lv.level}`}
              {lv.live ? " · worked from your current state" : ""}
            </span>
            <p>{lv.text}</p>
          </div>
        ))}
      </div>
      <p className="ld-fine">
        Absorbing attaches the meaning of this note to the document: sentences re-plan around it, its lens becomes
        available in the planner, and a chip records its origin. Removing the chip recomputes the document without it.
      </p>
      <div className="ld-btn-row">
        <button type="button" className="ld-btn" onClick={() => onAbsorb(zoom)}>
          {absorbed ? "Update absorbed depth" : "Absorb into this document"}
        </button>
        {absorbed ? (
          <button type="button" className="ld-btn ld-btn-ghost" onClick={onRemove}>
            Remove absorbed note
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ExternalSheetContent({
  ext,
  absorbed,
  onAbsorb,
  onRemove,
}: {
  ext: ExternalSource;
  absorbed: boolean;
  onAbsorb: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="ld-sheet-stack">
      <p className="ld-import-meta">
        <span>{ext.url ? "Wikipedia search result" : "Pasted source"}</span>
        <span>retrieved {new Date(ext.retrievedAt).toLocaleString()}</span>
      </p>
      {ext.url ? (
        <p className="ld-fine">
          <a href={ext.url} target="_blank" rel="noopener noreferrer">
            {ext.url}
          </a>
        </p>
      ) : null}
      <blockquote className="ld-extract">{ext.extract}</blockquote>
      <p className="ld-fine">
        {absorbed
          ? "This source is absorbed. The document's source list includes it with its retrieval date; remove it to recompute without it."
          : "Absorbing adds a short, attributed excerpt to the source list. It never invents facts beyond the excerpt above."}
      </p>
      <div className="ld-btn-row">
        {absorbed ? (
          <button type="button" className="ld-btn ld-btn-ghost" onClick={onRemove}>
            Remove from this document
          </button>
        ) : (
          <button type="button" className="ld-btn" onClick={onAbsorb}>
            Absorb into this document
          </button>
        )}
      </div>
    </div>
  );
}

function ScenarioSheetContent({
  cfg,
  rt,
  sc,
  onRun,
  onClose,
}: {
  cfg: LiveDocConfig;
  rt: Runtime;
  sc: ScenarioDef;
  onRun: (afterParams: LDParams) => void;
  onClose: () => void;
}) {
  const preds = sc.predict || [];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    records: PredRecord[];
    changed: { label: string; from: string; to: string }[];
    after: Runtime;
  } | null>(null);

  function run(skipAll: boolean) {
    const before = rt.state;
    const afterParams = clampAllParams(cfg, sc.mod({ ...rt.params }));
    const afterRt = makeRuntime(cfg, afterParams, {});
    const records: PredRecord[] = [];
    for (const q of preds) {
      const ent = cfg.entities[q.entity];
      const chosenId = skipAll ? undefined : answers[q.id];
      const chosen = chosenId ? q.opts.find((o) => o.id === chosenId) || null : null;
      let correct: PredictOption | null = null;
      if (ent) {
        const a = ent.metric(before, rt.ctx);
        const b = ent.metric(afterRt.state, afterRt.ctx);
        const d = (b - a) / Math.max(Math.abs(a), 1e-9);
        correct = q.opts.find((o) => {
          try {
            return o.test(d, b, a);
          } catch {
            return false;
          }
        }) || null;
      }
      const accepted = chosenId ? (chosen ? chosen.id === correct?.id : null) : null;
      const rec: PredRecord = {
        scenarioId: sc.id,
        scenarioLabel: sc.label,
        qId: q.id,
        q: q.q,
        entity: q.entity,
        chosenId: chosen ? chosen.id : null,
        chosenLabel: chosen ? chosen.label : null,
        correctId: correct ? correct.id : null,
        correctLabel: correct ? correct.label : "No authored option matched the outcome",
        hit: accepted,
        why: "",
        at: Date.now(),
      };
      try {
        rec.why = q.why ? q.why(afterRt.ctx, rec) : "";
      } catch {
        rec.why = "";
      }
      records.push(rec);
    }
    const changed: { label: string; from: string; to: string }[] = [];
    for (const k of Object.keys(cfg.params)) {
      if (afterParams[k] !== rt.params[k]) {
        const d = cfg.params[k];
        changed.push({ label: d.label, from: fmtParam(d, rt.params[k]), to: fmtParam(d, afterParams[k]) });
      }
    }
    setResult({ records, changed, after: afterRt });
    onRun(afterParams);
  }

  if (result) {
    return (
      <div className="ld-sheet-stack">
        <p className="ld-lead">
          Scenario run: <strong>{sc.label}</strong>. The model moved to a new state and recorded your predictions.
        </p>
        {result.changed.length > 0 ? (
          <div className="ld-changed">
            <h3>What changed</h3>
            <ul>
              {result.changed.map((c) => (
                <li key={c.label}>
                  {c.label}: <s>{c.from}</s> → <strong>{c.to}</strong>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="ld-note">This scenario left the controls unchanged in the current state.</p>
        )}
        {result.records.length === 0 ? (
          <p className="ld-fine">This scenario has no prediction gate; it simply applies the shock.</p>
        ) : (
          <div className="ld-debrief">
            <h3>Prediction debrief</h3>
            {result.records.map((r) => (
              <div key={r.qId + r.at} className={`ld-pred ${r.hit === true ? "is-hit" : r.hit === false ? "is-miss" : "is-skip"}`}>
                <p className="ld-pred-q">{r.q}</p>
                <p className="ld-fine">
                  You predicted: <strong>{r.chosenLabel ?? "skipped"}</strong> · Model: <strong>{r.correctLabel ?? "—"}</strong>
                  {r.hit === true ? " · Correct" : r.hit === false ? " · Not quite" : " · No prediction recorded"}
                </p>
                {r.why ? <p>{r.why}</p> : null}
                <p className="ld-fine">
                  Now {cfg.entities[r.entity]?.label || r.entity} is <strong>{r.correctId ? result.after.ctx.f(r.entity) : result.after.ctx.f(r.entity)}</strong>.
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="ld-btn-row">
          <button type="button" className="ld-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ld-sheet-stack">
      <p className="ld-lead">
        {sc.hint || "Change the controls and see what the model does."} Predict first: the page records what you expected
        before showing the new state.
      </p>
      {preds.length === 0 ? (
        <p className="ld-fine">This shock has no prediction questions; it applies directly.</p>
      ) : (
        preds.map((q) => (
          <div key={q.id} className="ld-pred-qblock">
            <p className="ld-pred-q">{q.q}</p>
            <div className="ld-claim-options" role="group" aria-label={q.q}>
              {q.opts.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`ld-optbtn${answers[q.id] === o.id ? " is-on" : ""}`}
                  aria-pressed={answers[q.id] === o.id}
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: o.id }))}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
      <div className="ld-btn-row">
        <button type="button" className="ld-btn" onClick={() => run(false)}>
          {preds.length ? "Run scenario and check my predictions" : "Run scenario"}
        </button>
        {preds.length > 0 ? (
          <button type="button" className="ld-btn ld-btn-ghost" onClick={() => run(true)}>
            Skip predictions
          </button>
        ) : null}
      </div>
      <p className="ld-fine">
        You can skip any prediction; the debrief still shows what happened and why. The controls stay at the new state
        until you reset or run another scenario.
      </p>
    </div>
  );
}

function EditSheetContent({
  cfg,
  rt,
  sentence,
  aiEnabled,
  onApply,
  onSave,
}: {
  cfg: LiveDocConfig;
  rt: Runtime;
  sentence: PlannedSentence;
  aiEnabled: boolean;
  onApply: (interp: EditInterpretation) => void;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(() => livePlain(cfg, rt.ctx, sentence));
  const [interp, setInterp] = useState<EditInterpretation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  const pinned = !!sentence.pinned || sentence.variant === "user";

  async function checkEdit() {
    const edited = text.trim().replace(/\[\[/g, "[ [").slice(0, 400);
    if (!edited) {
      setError("Write your version first.");
      return;
    }
    if (edited === livePlain(cfg, rt.ctx, sentence).trim()) {
      setError("The sentence has not changed yet. Edit a number, a claim word or the wording first.");
      return;
    }
    setBusy(true);
    setError("");
    setSourceNote("");
    let rules: EditInterpretation | null = null;
    try {
      rules = interpretEdit(cfg, rt, sentence.markup, edited);
      setInterp(rules);
    } catch {
      setError("The rules interpreter could not read this edit.");
    }
    if (!aiEnabled) {
      setSourceNote("The rules interpreter read this edit. Turn on AI wording to let the AI interpreter try as well.");
      setBusy(false);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 8_000);
    try {
      const res = await fetch("/api/live-document/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          slug: cfg.slug,
          mode: "interpret",
          params: rt.params,
          input: { original: sentence.markup, edited },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && data.interpretation) {
        setInterp(data.interpretation as EditInterpretation);
        setSourceNote(
          data.source === "ai"
            ? "AI interpreted this edit. Every value was validated and clamped by the server."
            : data.note || "The rules interpreter read this edit."
        );
      } else if (rules) {
        setSourceNote(
          data.error === "premium_required"
            ? "Live Document AI is part of Premium; the rules interpreter read this edit."
            : "The rules interpreter read this edit; AI interpretation was unavailable."
        );
      }
    } catch {
      if (rules) setSourceNote("The rules interpreter read this edit; AI could not be reached in time.");
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  const hasModelChanges = !!interp && interp.changes.length > 0;

  return (
    <div className="ld-sheet-stack">
      <p className="ld-lead">
        This is the reverse direction of the document. Change a live number or a checked claim word and the page can
        move the model to agree: the artifact redraws, the controls settle at their new values, and the prose is
        re-planned from that state. Wording that names no quantity or claim stays your own pink pin.
      </p>
      <label className="ld-field">
        <span>Your version</span>
        <textarea
          rows={4}
          maxLength={400}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setInterp(null);
            setError("");
            setSourceNote("");
          }}
          autoFocus
        />
      </label>
      <p className="ld-fine">
        Live values are shown as plain text here so you can edit them. The interpreter reads numbers and checked claim
        words; {aiEnabled ? "AI is on, so it will try to interpret the edit first" : "the rules interpreter always works"}
        , and every proposed control is clamped to the document's real range.
      </p>
      {error ? <p className="ld-note">{error}</p> : null}
      <div className="ld-btn-row">
        <button type="button" className="ld-btn" onClick={checkEdit} disabled={busy || !text.trim()}>
          {busy ? "Reading the edit…" : "Check what this edit would change"}
        </button>
        <button type="button" className="ld-btn ld-btn-ghost" onClick={() => onSave(text.trim().replace(/\[\[/g, "[ [").slice(0, 400))} disabled={!text.trim()}>
          {pinned ? "Update my pin only" : "Keep as my wording only"}
        </button>
      </div>
      {interp ? (
        <div className={`ld-edit-preview${hasModelChanges ? " has-model" : ""}`}>
          <div className="ld-edit-preview-head">
            <h3>{interp.headline}</h3>
            <span className="ld-edit-source">{interp.source === "ai" ? "AI + server check" : "Rules interpreter"}</span>
          </div>
          <p>{interp.message}</p>
          {interp.changes.length > 0 ? (
            <div className="ld-edit-changes">
              {interp.changes.map((c) => (
                <div key={c.param} className="ld-edit-change">
                  <span>{c.label}</span>
                  <s>{c.from}</s>
                  <span aria-hidden="true">→</span>
                  <strong>{c.to}</strong>
                </div>
              ))}
            </div>
          ) : null}
          {interp.notes.length > 0 ? (
            <ul className="ld-edit-notes">
              {interp.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}
          {sourceNote ? <p className="ld-fine">{sourceNote}</p> : null}
          <div className="ld-btn-row">
            {hasModelChanges ? (
              <button type="button" className="ld-btn" onClick={() => onApply(interp)}>
                Apply to the model
              </button>
            ) : null}
            <button
              type="button"
              className={hasModelChanges ? "ld-btn ld-btn-ghost" : "ld-btn"}
              onClick={() => onSave(text.trim().replace(/\[\[/g, "[ [").slice(0, 400))}
            >
              {hasModelChanges ? (pinned ? "Update my pin only" : "Keep as my wording") : pinned ? "Update my pin" : "Save as my wording"}
            </button>
          </div>
        </div>
      ) : null}
      <p className="ld-fine">
        The model keeps the final say: if it cannot reach the number or claim you typed with one control in range, it
        says so instead of pretending. Your wording is never treated as a measured value.
      </p>
    </div>
  );
}

function WhySheetContent({
  cfg,
  plan,
  sentence,
  idxInInspector,
}: {
  cfg: LiveDocConfig;
  plan: PlanResult | null;
  sentence: PlannedSentence;
  idxInInspector?: number;
}) {
  const mv = cfg.moves.find((m) => m.id === sentence.mv);
  let chosen: { id: string; score: number; parts: Record<string, any> } | null = null;
  let rejected: { id: string; why: string; score?: number } | null = null;
  if (plan) {
    for (const sec of plan.inspector) {
      const c = sec.chosen.find((x) => x.id === sentence.mv);
      if (c) chosen = c;
      const r = sec.rejected.find((x) => x.id === sentence.mv);
      if (r) rejected = r;
    }
  }
  return (
    <div className="ld-sheet-stack">
      <p className="ld-lead">
        {sentence.pinned || sentence.variant === "user"
          ? "This sentence is yours — a reader-owned pin. The planner re-plans around it instead of overwriting it."
          : sentence.mv.startsWith("abs:")
            ? "This sentence comes from an absorbed source or note. Removing the attachment takes it back out."
            : sentence.mv.startsWith("ai:")
              ? "This sentence was worded by the AI writer from the fact table. Numbers and claim words are re-checked live against the model."
              : `This sentence is produced by the planner move “${sentence.mv}”.`}
      </p>
      {mv ? (
        <dl className="ld-kv">
          <dt>Section</dt>
          <dd>{sentence.section}</dd>
          <dt>Move</dt>
          <dd>{mv.id}</dd>
          <dt>Variant</dt>
          <dd>{sentence.variant}</dd>
          <dt>Has unpack</dt>
          <dd>{sentence.hasUnpack ? "Yes — “I don't get this” swaps in a simpler sentence" : "No"}</dd>
        </dl>
      ) : null}
      {chosen ? (
        <div className="ld-why-parts">
          <h3>Why the planner chose it</h3>
          <p>
            Score <strong>{chosen.score.toFixed(2)}</strong>
          </p>
          <div className="ld-part-chips">
            {Object.entries(chosen.parts).map(([k, v]) => (
              <span key={k} className="ld-part-chip">
                {k}: {typeof v === "number" ? v.toFixed(2) : String(v)}
              </span>
            ))}
          </div>
          <p className="ld-fine">
            Structure changes only after interaction settles. Numbers update live; marks, focus, absorbed sources and your
            pins adjust the planner's score.
          </p>
        </div>
      ) : rejected ? (
        <p className="ld-note">The planner considered this move but rejected it: {rejected.why}</p>
      ) : null}
      {sentence.citeLabels?.length ? (
        <p className="ld-fine">Cites facts: {sentence.citeLabels.join("; ")}</p>
      ) : null}
      {sentence.fromLabels?.length ? (
        <p className="ld-fine">Draws on attached sources: {sentence.fromLabels.join(", ")}</p>
      ) : null}
      {idxInInspector != null ? <span hidden>{idxInInspector}</span> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main surface                                                        */
/* ------------------------------------------------------------------ */

export default function LiveDocumentApp({ slug }: { slug: string }) {
  const cfg = useMemo(() => docBySlug(slug), [slug]);

  const [params, setParams] = useState<LDParams>(() => (cfg ? defaultParams(cfg) : {}));
  const [marks, setMarks] = useState<Marks>(EMPTY_MARKS);
  const [pins, setPins] = useState<Pin[]>([]);
  const [absorbed, setAbsorbed] = useState<AbsorbedImport[]>([]);
  const [external, setExternal] = useState<ExternalSource[]>([]);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [predRecords, setPredRecords] = useState<PredRecord[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [wet, setWet] = useState<Record<string, Record<number, boolean>>>({});
  const [ghosts, setGhosts] = useState<Record<string, PlannedSentence[]>>({});
  const [selectedSentence, setSelectedSentence] = useState<PlannedSentence | null>(null);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [xray, setXray] = useState(false);
  const [showNaive, setShowNaive] = useState(false);
  const [showOrigins, setShowOrigins] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiPlan, setAiPlan] = useState<AiPlan | null>(null);
  const [aiStatus, setAiStatus] = useState<"rules" | "loading" | "ai" | "error">("rules");
  const [aiNote, setAiNote] = useState("");

  const [claimTally, setClaimTally] = useState({ held: 0, refuted: 0 });
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [undoTick, setUndoTick] = useState(0);

  const memRef = useRef<Record<string, boolean>>({});
  const planRef = useRef<PlanResult | null>(null);
  const prevStateRef = useRef<any>(null);
  const wetTimerRef = useRef<number | null>(null);
  const ghostTimerRef = useRef<number | null>(null);
  const lastUndoAtRef = useRef(0);
  const undoRef = useRef<Snapshot[]>([]);
  const rafRef = useRef<number | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const lastAiAtRef = useRef(0);
  const lastAiKeyRef = useRef("");

  /* ---------- hydrate / persist ---------- */

  useEffect(() => {
    if (!cfg) return;
    let raw: any = null;
    try {
      const s = localStorage.getItem("ld:v1:" + cfg.slug);
      if (s) raw = JSON.parse(s);
    } catch {
      raw = null;
    }
    const loaded = sanitizeSaved(cfg, raw);
    setParams(loaded.params);
    setMarks(loaded.marks);
    setPins(loaded.pins);
    setAbsorbed(loaded.absorbed);
    setExternal(loaded.external);
    setWeights(loaded.weights);
    setPredRecords(loaded.preds);
    setFocus(null);
    setSelectedKey(null);
    setSelectedSentence(null);
    setSheet(null);
    if (aiAbortRef.current) {
      aiAbortRef.current.abort();
      aiAbortRef.current = null;
    }
    setAiEnabled(false);
    setAiPlan(null);
    setAiStatus("rules");
    setAiNote("");
    lastAiAtRef.current = 0;
    lastAiKeyRef.current = "";
    setClaimTally({ held: 0, refuted: 0 });
    setUndoStack([]);
    undoRef.current = [];
    memRef.current = {};
    prevStateRef.current = null;
    planRef.current = null;
    setPlan(null);
    setWet({});
    setGhosts({});
    setXray(false);
    setShowNaive(false);
    setShowOrigins(false);
    setHydrated(true);
  }, [cfg]);

  useEffect(() => {
    if (!hydrated || !cfg) return;
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(
          "ld:v1:" + cfg.slug,
          JSON.stringify({ v: 1, params, marks, pins, absorbed, external, weights, preds: predRecords })
        );
      } catch {
        /* storage may be blocked; the page still works in memory */
      }
    }, 260);
    return () => window.clearTimeout(t);
  }, [hydrated, cfg, params, marks, pins, absorbed, external, weights, predRecords]);

  /* ---------- live runtime ---------- */

  const absorbedKey = absorbed.map((a) => `${a.id}:${a.zoom ?? 1}`).join("|");
  const weightsKey = JSON.stringify(weights);
  const liveRt = useMemo(() => {
    if (!cfg) return null;
    return makeRuntime(cfg, params, {
      marks,
      focus,
      weights,
      importIds: absorbed.map((a) => a.id),
      preds: predRecords,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg, params, marks, focus, weightsKey, absorbedKey, predRecords]);

  const artifact = useMemo(() => {
    if (!cfg || !liveRt) return { scene: null as ArtScene | null, error: "" };
    try {
      return { scene: cfg.artifact(liveRt.state, liveRt.ctx, null), error: "" };
    } catch (e: any) {
      return { scene: null, error: "This model's artifact could not be drawn: " + (e?.message || "unknown error") };
    }
  }, [cfg, liveRt]);

  /* ---------- planning: live numbers, settled structure ---------- */

  useEffect(() => {
    if (!cfg) return;
    let cancelled = false;
    const delay = planRef.current ? 240 : 0;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const state = cfg.what(params, null);
        const rtPlan = makeRuntime(cfg, params, {
          marks,
          focus,
          weights,
          importIds: absorbed.map((a) => a.id),
          preds: predRecords,
          prevState: prevStateRef.current,
        });
        const next = buildPlan(cfg, rtPlan, {
          mem: { shown: memRef.current },
          pins,
          absorbed,
          external,
          aiPlan,
        });
        markShown({ shown: memRef.current }, next);
        const prev = planRef.current;
        if (prev) {
          const oldByKey = new Map<string, PlannedSentence>();
          for (const secId of Object.keys(prev.sections)) {
            for (const s of prev.sections[secId].sentences) oldByKey.set(s.key, s);
          }
          const newKeys = new Set<string>();
          const wetNext: Record<string, Record<number, boolean>> = {};
          for (const secId of Object.keys(next.sections)) {
            for (const s of next.sections[secId].sentences) {
              newKeys.add(s.key);
              const old = oldByKey.get(s.key);
              if (!old) {
                if (secId === "sources") continue;
                const toks = parse(s.markup);
                const w: Record<number, boolean> = {};
                toks.forEach((t, i) => {
                  if (t.type !== "text" || /\S/.test(t.text)) w[i] = true;
                });
                if (Object.keys(w).length) wetNext[s.key] = w;
              } else if (old.markup !== s.markup) {
                const dt = diffTokens(parse(old.markup), parse(s.markup));
                if (Object.keys(dt).length) wetNext[s.key] = dt;
              }
            }
          }
          const ghostsNext: Record<string, PlannedSentence[]> = {};
          for (const secId of Object.keys(prev.sections)) {
            for (const s of prev.sections[secId].sentences) {
              if (!newKeys.has(s.key)) {
                if (!ghostsNext[secId]) ghostsNext[secId] = [];
                ghostsNext[secId].push(s);
              }
            }
          }
          if (Object.keys(wetNext).length) {
            setWet(wetNext);
            if (wetTimerRef.current) window.clearTimeout(wetTimerRef.current);
            wetTimerRef.current = window.setTimeout(() => setWet({}), 3400);
          }
          if (Object.keys(ghostsNext).length) {
            setGhosts(ghostsNext);
            if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
            ghostTimerRef.current = window.setTimeout(() => setGhosts({}), 4200);
          }
        }
        planRef.current = next;
        prevStateRef.current = state;
        setPlan(next);
      } catch (e) {
        /* keep the previous plan on a transient planning error */
      }
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg, params, marks, pins, absorbedKey, external, weightsKey, focus, aiPlan, hydrated]);

  useEffect(() => {
    return () => {
      if (wetTimerRef.current) window.clearTimeout(wetTimerRef.current);
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      if (aiAbortRef.current) aiAbortRef.current.abort();
    };
  }, []);

  /* ---------- undo / mutations ---------- */

  const pushUndo = useCallback(
    (label: string, throttle = false) => {
      if (!hydrated) return;
      const now = Date.now();
      if (throttle && now - lastUndoAtRef.current < 450) return;
      lastUndoAtRef.current = now;
      const snap: Snapshot = {
        params: { ...params },
        marks: cloneMarks(marks),
        pins: pins.map((p) => ({ ...p })),
        absorbed: absorbed.map((a) => ({ ...a })),
        external: external.map((e) => ({ ...e })),
        weights: { ...weights },
        preds: predRecords.slice(-120),
        label,
        at: now,
      };
      const next = [...undoRef.current.slice(-29), snap];
      undoRef.current = next;
      setUndoStack(next);
      setUndoTick((t) => t + 1);
    },
    [hydrated, params, marks, pins, absorbed, external, weights, predRecords]
  );

  const applySnapshot = useCallback((snap: Snapshot) => {
    setParams({ ...snap.params });
    setMarks(cloneMarks(snap.marks));
    setPins(snap.pins.map((p) => ({ ...p })));
    setAbsorbed(snap.absorbed.map((a) => ({ ...a })));
    setExternal(snap.external.map((e) => ({ ...e })));
    setWeights({ ...snap.weights });
    setPredRecords(snap.preds.slice(-120));
    setSelectedKey(null);
    setSelectedSentence(null);
    memRef.current = {};
    prevStateRef.current = null;
  }, []);

  const animateParams = useCallback(
    (nextRaw: LDParams) => {
      if (!cfg) return;
      const next = clampAllParams(cfg, nextRaw);
      const from = { ...params };
      const keys = Object.keys(cfg.params);
      const changed = keys.some((k) => from[k] !== next[k]);
      if (!changed) return;
      let reduce = false;
      try {
        reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      } catch {
        reduce = false;
      }
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (reduce) {
        setParams(next);
        return;
      }
      const start = performance.now();
      const dur = 420;
      const opts = keys.filter((k) => cfg.params[k].options);
      const nums = keys.filter((k) => !cfg.params[k].options);
      const tick = (now: number) => {
        const f = Math.min(1, (now - start) / dur);
        const ease = 1 - Math.pow(1 - f, 3);
        const p: LDParams = { ...next };
        for (const k of opts) p[k] = f >= 1 ? next[k] : from[k];
        for (const k of nums) p[k] = (from[k] as number) + ((next[k] as number) - (from[k] as number)) * ease;
        setParams(f >= 1 ? next : p);
        if (f < 1) rafRef.current = requestAnimationFrame(tick);
        else rafRef.current = null;
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [cfg, params]
  );

  const applyWholeState = useCallback(
    (label: string, mutate: () => void) => {
      pushUndo(label, false);
      mutate();
    },
    [pushUndo]
  );

  const setParam = useCallback(
    (k: string, v: any) => {
      if (!cfg) return;
      const d = cfg.params[k];
      if (!d) return;
      pushUndo("Adjust " + d.label, true);
      const val = clampParamValue(d, v);
      setParams((prev) => ({ ...prev, [k]: val }));
    },
    [cfg, pushUndo]
  );

  const handleUndo = useCallback(() => {
    const stack = undoRef.current;
    if (!stack.length) return;
    const last = stack[stack.length - 1];
    const next = stack.slice(0, -1);
    undoRef.current = next;
    setUndoStack(next);
    setUndoTick((t) => t + 1);
    applySnapshot(last);
  }, [applySnapshot]);

  const resetAll = useCallback(
    (push = true) => {
      if (!cfg) return;
      if (push) pushUndo("Before reset", false);
      setParams(defaultParams(cfg));
      setMarks(EMPTY_MARKS());
      setPins([]);
      setAbsorbed([]);
      setExternal([]);
      setWeights({});
      setPredRecords([]);
      setFocus(null);
      setSelectedKey(null);
      setSelectedSentence(null);
      setAiEnabled(false);
      setAiPlan(null);
      setAiStatus("rules");
      setAiNote("");
      setClaimTally({ held: 0, refuted: 0 });
      setWet({});
      setGhosts({});
      memRef.current = {};
      prevStateRef.current = null;
      try {
        localStorage.removeItem("ld:v1:" + cfg.slug);
      } catch {
        /* ignore */
      }
      if (!push) {
        undoRef.current = [];
        setUndoStack([]);
        setUndoTick((t) => t + 1);
      }
    },
    [cfg, pushUndo]
  );

  /* ---------- overlays and sources ---------- */

  const absorbImport = useCallback(
    (id: string, zoom: number) => {
      const im = cfg?.imports.find((x) => x.id === id);
      if (!im) return;
      pushUndo("Absorb " + im.title, false);
      setAbsorbed((prev) => [...prev.filter((a) => a.id !== id), { id, zoom: clamp(zoom, 1, 4) }]);
      setWeights((prev) => (prev[id] == null ? { ...prev, [id]: 1 } : prev));
      setSheet(null);
    },
    [cfg, pushUndo]
  );

  const removeAbsorbed = useCallback(
    (id: string) => {
      pushUndo("Remove attachment", false);
      setAbsorbed((prev) => prev.filter((a) => a.id !== id));
    },
    [pushUndo]
  );

  const setWeight = useCallback(
    (id: string, w: number) => {
      pushUndo("Lens weight", true);
      setWeights((prev) => ({ ...prev, [id]: clamp(w, 0, 2) }));
    },
    [pushUndo]
  );

  const addExternal = useCallback((src: ExternalSource) => {
    setExternal((prev) => [...prev, src]);
    setSheet({ kind: "external", id: src.id });
  }, []);

  const absorbExternal = useCallback(
    (id: string) => {
      const e = external.find((x) => x.id === id);
      if (!e) return;
      pushUndo("Absorb source", false);
      setAbsorbed((prev) => [...prev.filter((a) => a.id !== "ext:" + id), { id: "ext:" + id, zoom: 1 }]);
      setSheet(null);
    },
    [external, pushUndo]
  );

  const removeExternal = useCallback(
    (id: string) => {
      pushUndo("Remove source", false);
      setExternal((prev) => prev.filter((e) => e.id !== id));
      setAbsorbed((prev) => prev.filter((a) => a.id !== "ext:" + id));
      setSheet((cur) => (cur && cur.kind === "external" && cur.id === id ? null : cur));
    },
    [pushUndo]
  );

  /* ---------- marks, pins, edits ---------- */

  const toggleMark = useCallback(
    (s: PlannedSentence, kind: "important" | "confused") => {
      if (s.mv.startsWith("u:")) return;
      pushUndo(kind === "important" ? "Mark important" : "Ask for simpler wording", false);
      setMarks((prev) => {
        const cur = { ...prev[kind] };
        if (kind === "confused" && (cur[s.mv] || s.unpacked)) delete cur[s.mv];
        else if (cur[s.mv]) delete cur[s.mv];
        else cur[s.mv] = 1;
        return { ...prev, [kind]: cur };
      });
    },
    [pushUndo]
  );

  const savePin = useCallback(
    (sentence: PlannedSentence, text: string) => {
      pushUndo("Save pinned sentence", false);
      setPins((prev) => {
        const existing = prev.find((p) => "u:" + p.id === sentence.mv);
        if (existing) {
          return prev.map((p) => (p.id === existing.id ? { ...p, text } : p));
        }
        const pin: Pin = {
          id: "p-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          section: sentence.section,
          para: sentence.para,
          replaceKey: sentence.key,
          afterKey: null,
          text,
        };
        return [...prev.slice(-19), pin];
      });
      setSheet(null);
      setSelectedKey(null);
      setSelectedSentence(null);
    },
    [pushUndo]
  );

  const applyModelEdit = useCallback(
    (interp: EditInterpretation) => {
      if (!cfg) return;
      pushUndo("Apply edit to the model", false);
      const next = applyEditParams(cfg, params, interp.intents);
      animateParams(next);
      setAiNote(interp.message);
      setSheet(null);
      setSelectedKey(null);
      setSelectedSentence(null);
    },
    [cfg, params, pushUndo, animateParams]
  );

  const removePin = useCallback(
    (sentence: PlannedSentence) => {
      pushUndo("Remove pin", false);
      setPins((prev) => prev.filter((p) => "u:" + p.id !== sentence.mv && "u:" + p.id + "#n" !== sentence.mv));
      setSelectedKey(null);
      setSelectedSentence(null);
    },
    [pushUndo]
  );

  /* ---------- scenarios ---------- */

  const applyScenarioParams = useCallback(
    (next: LDParams) => {
      if (!cfg) return;
      pushUndo("Scenario", false);
      animateParams(next);
    },
    [cfg, pushUndo, animateParams]
  );

  const recordPredictions = useCallback((records: PredRecord[]) => {
    if (!records.length) return;
    setPredRecords((prev) => [...prev.slice(-79), ...records]);
  }, []);

  /* ---------- AI writer ---------- */

  const writeWithAi = useCallback(async () => {
    if (!cfg) return;
    setAiStatus("loading");
    setAiNote("");
    lastAiAtRef.current = Date.now();
    lastAiKeyRef.current = JSON.stringify({ params, pins, absorbedKey, weightsKey });
    if (aiAbortRef.current) aiAbortRef.current.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    const timer = window.setTimeout(() => ctrl.abort(), 12_000);
    try {
      const res = await fetch("/api/live-document/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          slug: cfg.slug,
          mode: "write",
          params,
          overlays: {
            pins: pins.map((p) => ({ id: p.id, section: p.section, para: p.para, text: p.text, note: p.note })),
            absorbed: absorbed.map((a) => a.id),
            weights,
            marks,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (aiAbortRef.current !== ctrl) return;
      if (!res.ok || !data.ok || !data.sections) {
        setAiPlan(null);
        setAiStatus("error");
        setAiNote(
          data.error === "premium_required"
            ? "Live Document AI is part of Premium — the rules wording stays."
            : data.error === "no_key"
              ? "No AI key is configured on the server — the rules wording stays."
              : data.error === "rate_limit"
                ? "AI is busy right now — the rules wording stays."
                : "AI wording is unavailable — the rules wording stays."
        );
        return;
      }
      const sections: AiPlan["sections"] = {};
      for (const sec of cfg.sections) {
        const arr = Array.isArray(data.sections[sec.id]) ? data.sections[sec.id] : [];
        sections[sec.id] = arr
          .filter((it: any) => it && typeof it.text === "string" && it.text.trim())
          .slice(0, 6)
          .map((it: any, i: number) => ({
            text: String(it.text).slice(0, 500),
            para: typeof it.para === "number" ? it.para : i < 2 ? 0 : 1,
          }));
      }
      setAiPlan({ sections, note: typeof data.note === "string" ? data.note : undefined, at: Date.now(), model: data.model });
      setAiStatus("ai");
      if (data.report && Number(data.report.loose) > 0) {
        setAiNote(`${data.report.loose} loose digit${data.report.loose === 1 ? "" : "s"} outside live slots were reported by the guard.`);
      } else {
        setAiNote("");
      }
    } catch (e: any) {
      if (aiAbortRef.current !== ctrl) return;
      setAiPlan(null);
      setAiStatus("error");
      setAiNote(e?.name === "AbortError" ? "AI request timed out — the rules wording stays." : "AI request failed — the rules wording stays.");
    } finally {
      window.clearTimeout(timer);
    }
  }, [cfg, params, pins, absorbed, absorbedKey, weights, weightsKey, marks]);

  const toggleAi = useCallback(() => {
    if (aiEnabled) {
      const ctrl = aiAbortRef.current;
      aiAbortRef.current = null;
      if (ctrl) ctrl.abort();
      setAiEnabled(false);
      setAiPlan(null);
      setAiStatus("rules");
      setAiNote("");
    } else {
      setAiEnabled(true);
      writeWithAi();
    }
  }, [aiEnabled, writeWithAi]);

  useEffect(() => {
    if (!aiEnabled || !cfg) return;
    const key = JSON.stringify({ params, pins, absorbedKey, weightsKey });
    if (lastAiKeyRef.current === key) return;
    /* Snappy trailing debounce: wait ~850ms after the last control move,
       never stacking requests faster than ~1.4s apart. */
    const since = Date.now() - lastAiAtRef.current;
    const delay = Math.max(850, 1400 - since);
    const t = window.setTimeout(() => writeWithAi(), delay);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiEnabled, params, pins, absorbedKey, weightsKey]);

  /* ---------- derived view ---------- */

  const sectionsView = useMemo(() => {
    if (!cfg || !plan) return [];
    const out: { id: string; title: string; kicker?: string; sentences: PlannedSentence[] }[] = [];
    for (const sec of cfg.sections) {
      out.push({
        id: sec.id,
        title: sec.title,
        kicker: sec.kicker,
        sentences: plan.sections[sec.id]?.sentences || [],
      });
    }
    if (plan.sections.sources?.sentences.length) {
      out.push({
        id: "sources",
        title: "Sources & notes you attached",
        kicker: "Material absorbed into this page; remove an attachment to recompute without it",
        sentences: plan.sections.sources.sentences,
      });
    }
    return out;
  }, [cfg, plan]);

  const predAnswered = predRecords.filter((r) => r.hit !== null);
  const predHits = predAnswered.filter((r) => r.hit === true).length;
  const claimTotal = claimTally.held + claimTally.refuted;

  const proseActions = useMemo(
    () => ({
      onSelect: (s: PlannedSentence | null) => {
        setSelectedKey(s ? s.key : null);
        setSelectedSentence(s);
      },
      onEntity: (id: string) => setFocus(id),
      onSlot: (id: string) => setSheet({ kind: "slot", id }),
      onClaim: (id: string, s: PlannedSentence) => setSheet({ kind: "claim", id, sentenceKey: s.key }),
      onTerm: (id: string) => setSheet({ kind: "source", id }),
      onMark: toggleMark,
      onEdit: (s: PlannedSentence) => setSheet({ kind: "edit", sentence: s }),
      onWhy: (s: PlannedSentence) => setSheet({ kind: "why", sentence: s }),
      onUnpin: removePin,
    }),
    [toggleMark, removePin]
  );

  if (!cfg) {
    return (
      <div className="ld-page">
        <div className="ld-missing">
          <h1>Live Document not found</h1>
          <p>That document is not in the library.</p>
          <Link className="ld-btn" href="/live-document">
            Browse Live Documents
          </Link>
        </div>
      </div>
    );
  }

  if (!liveRt) return null;

  const controls = cfg.controls || Object.keys(cfg.params).map((param) => ({ param }));
  const subjectLabel = subjectLabelOf(cfg.subject);
  const activeAbsorbed = (id: string) => absorbed.find((a) => a.id === id);
  const sheetTitle =
    sheet == null
      ? ""
      : sheet.kind === "claim"
        ? "Test a claim"
        : sheet.kind === "slot"
          ? cfg.entities[sheet.id]?.label || "Live quantity"
          : sheet.kind === "scenario"
            ? cfg.scenarios.find((s) => s.id === sheet.id)?.label || "Scenario"
            : sheet.kind === "source"
              ? cfg.imports.find((i) => i.id === sheet.id)?.title || "Source"
              : sheet.kind === "external"
                ? external.find((e) => e.id === sheet.id)?.title || "Attached source"
                : sheet.kind === "edit"
                  ? "Edit this sentence"
                  : sheet.kind === "why"
                    ? "Why this sentence?"
                    : sheet.kind === "plan"
                      ? "Plan inspector"
                      : sheet.kind === "history"
                        ? "History"
                        : "How this page works";

  const aiLabel =
    aiStatus === "ai"
      ? `AI wording (${aiPlan?.model || "model"})`
      : aiStatus === "loading"
        ? "AI writing…"
        : aiStatus === "error"
          ? "Rules wording (AI fallback)"
          : "Rules wording";

  return (
    <div className="ld-page" data-slug={cfg.slug}>
      <div className="ld-wrap">
        {/* Header */}
        <header className="ld-header">
          <div className="ld-crumbs">
            <Link href="/live-document" className="ld-crumb-link">
              Live Documents
            </Link>
            <span aria-hidden="true">/</span>
            <span>{subjectLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="ld-crumb-topic">{topicLabel(cfg.topic)}</span>
          </div>
          <div className="ld-headrow">
            <div className="ld-titleblock">
              <h1>{cfg.title}</h1>
              {cfg.subtitle ? <p className="ld-sub">{cfg.subtitle}</p> : null}
            </div>
            <div className="ld-tools" role="toolbar" aria-label="Document tools">
              <button type="button" className="ld-tool" onClick={handleUndo} disabled={!undoStack.length} title="Undo the last change">
                Undo
              </button>
              <button type="button" className="ld-tool" onClick={() => setSheet({ kind: "history" })} title="History and reset">
                History
              </button>
              <button type="button" className="ld-tool" onClick={() => setSheet({ kind: "plan" })} title="Why these sentences?">
                Plan
              </button>
              <button type="button" className="ld-tool" onClick={() => setSheet({ kind: "help" })} title="How Live Documents work">
                How it works
              </button>
              <button
                type="button"
                className={`ld-tool ld-ai-toggle${aiEnabled ? " is-on" : ""}`}
                onClick={toggleAi}
                aria-pressed={aiEnabled}
                title="Let an AI model word the prose from the fact table"
              >
                {aiEnabled ? "Back to rules wording" : "Write with AI"}
              </button>
            </div>
          </div>
          <p className="ld-about">{cfg.about}</p>
          <div className="ld-statusline">
            <span className={`ld-pill ld-pill-ai is-${aiStatus}`} role="status" aria-busy={aiStatus === "loading"}>
              {aiLabel}
            </span>
            {aiNote ? <span className="ld-ai-note">{aiNote}</span> : null}
          </div>
        </header>

        {/* Bench */}
        <section className="ld-bench" aria-label="Interactive model and controls">
          <div className="ld-card ld-bench-art">
            <div className="ld-card-head">
              <h2>The model</h2>
              <span className="ld-fine">Drag a handle, or use the controls →</span>
            </div>
            {artifact.scene ? (
              <ArtifactView
                scene={artifact.scene}
                focused={focus}
                onParam={(param, value) => setParam(param, value)}
                onFocus={(ent) => setFocus((cur) => (cur === ent ? null : ent))}
              />
            ) : (
              <p className="ld-note">{artifact.error || "This model has no artifact."}</p>
            )}
            {focus && cfg.entities[focus] ? (
              <div className="ld-focusbar">
                <span>
                  Pointed at <strong>{cfg.entities[focus].label}</strong> · now <strong>{liveRt.ctx.f(focus)}</strong>
                </span>
                <button type="button" className="ld-linkbtn" onClick={() => setFocus(null)}>
                  Clear
                </button>
              </div>
            ) : null}
          </div>

          <div className="ld-card ld-bench-controls">
            <div className="ld-card-head">
              <h2>Controls</h2>
              <span className="ld-fine">Live numbers update at once; wording settles after you pause</span>
            </div>
            <div className="ld-controls">
              {controls.map((ct) => {
                const d = cfg.params[ct.param];
                if (!d) return null;
                if (d.when && !d.when(params)) return null;
                const val = params[ct.param];
                if (d.options) {
                  return (
                    <div key={ct.param} className="ld-control">
                      <span className="ld-control-label">{d.label}</span>
                      <div className="ld-seg" role="group" aria-label={d.label}>
                        {d.options.map((o) => (
                          <button
                            key={o}
                            type="button"
                            className={`ld-segbtn${val === o ? " is-on" : ""}`}
                            aria-pressed={val === o}
                            onClick={() => setParam(ct.param, o)}
                          >
                            {d.optLabels?.[o] || o}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={ct.param} className="ld-control">
                    <label htmlFor={`ld-ctl-${ct.param}`} className="ld-control-label">
                      <span>{d.label}</span>
                      <output className="ld-control-val" htmlFor={`ld-ctl-${ct.param}`}>
                        {fmtParam(d, val)}
                      </output>
                    </label>
                    <input
                      id={`ld-ctl-${ct.param}`}
                      type="range"
                      min={d.min ?? 0}
                      max={d.max ?? 1}
                      step={d.step ?? (Number(d.max) - Number(d.min)) / 100}
                      value={Number(val)}
                      onChange={(e) => setParam(ct.param, parseFloat(e.target.value))}
                    />
                  </div>
                );
              })}
            </div>
            {cfg.scenarios.length > 0 ? (
              <div className="ld-scenarios">
                <h3>Try a shock</h3>
                <div className="ld-scenario-chips">
                  {cfg.scenarios.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      className="ld-scenario-chip"
                      title={sc.hint || sc.label}
                      onClick={() => setSheet({ kind: "scenario", id: sc.id })}
                    >
                      {sc.label}
                      {sc.predict && sc.predict.length ? <span className="ld-chip-sub">predict ×{sc.predict.length}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {showNaive ? (
          <div className="ld-naive" role="note">
            <strong>The lazy version (numbers bound to text, no reasoning):</strong> {naiveCaption(cfg, liveRt)}
            <button type="button" className="ld-linkbtn" onClick={() => setShowNaive(false)}>
              Hide
            </button>
          </div>
        ) : null}

        {/* Prose + rail */}
        <div className="ld-main">
          <div className="ld-prose-col">
            {plan ? (
              <ProseView
                cfg={cfg}
                ctx={liveRt.ctx}
                sections={sectionsView}
                selectedKey={selectedKey}
                wet={wet}
                ghosts={ghosts}
                xray={xray}
                showOrigins={showOrigins}
                focus={focus}
                actions={proseActions}
              />
            ) : (
              <p className="ld-note ld-planning">Working out what is worth saying…</p>
            )}
            {plan && sectionsView.every((s) => s.sentences.length === 0) ? (
              <p className="ld-note">No authored wording applies to this exact state.</p>
            ) : null}
            <p className="ld-live-note" aria-live="polite">
              The explanation is derived from the model. Moving a control updates live numbers immediately and re-plans
              the wording once you pause.
            </p>
          </div>

          <aside className="ld-rail" aria-label="Document tools and context">
            <div className="ld-card ld-marks-card">
              <h2>Your checks</h2>
              <div className="ld-tally">
                <div>
                  <span className="ld-tally-n">{predAnswered.length ? `${predHits}/${predAnswered.length}` : "—"}</span>
                  <span className="ld-fine">predictions right</span>
                </div>
                <div>
                  <span className="ld-tally-n">{claimTotal ? `${claimTally.held}/${claimTotal}` : "—"}</span>
                  <span className="ld-fine">claims held</span>
                </div>
                <div>
                  <span className="ld-tally-n">{Object.keys(marks.important).length + Object.keys(marks.entity).length + Object.keys(marks.confused).length}</span>
                  <span className="ld-fine">marks placed</span>
                </div>
              </div>
              <p className="ld-fine">
                {predRecords.length > 0
                  ? `Last prediction: ${predRecords[predRecords.length - 1].scenarioLabel} — ${predRecords[predRecords.length - 1].q}`
                  : "Predictions and claim tests are recorded here. They are in-session practice, not a measured learning score."}
              </p>
              <div className="ld-rail-links">
                <button type="button" className="ld-linkbtn" onClick={() => setSheet({ kind: "plan" })}>
                  Inspect the plan
                </button>
                <button
                  type="button"
                  className="ld-linkbtn"
                  onClick={() => {
                    setShowNaive((v) => !v);
                  }}
                >
                  {showNaive ? "Hide lazy version" : "Show lazy version"}
                </button>
              </div>
            </div>

            <SourcesPanel
              cfg={cfg}
              ctx={liveRt.ctx}
              absorbed={absorbed}
              external={external}
              weights={weights}
              showOrigins={showOrigins}
              onShowOrigins={setShowOrigins}
              onOpenImport={(id) => setSheet({ kind: "source", id })}
              onRemoveAbsorbed={removeAbsorbed}
              onSetWeight={setWeight}
              onAddExternal={addExternal}
              onOpenExternal={(id) => setSheet({ kind: "external", id })}
              onRemoveExternal={removeExternal}
            />
          </aside>
        </div>

        <footer className="ld-foot">
          <p className="ld-fine">
            A Live Document is a stateful explanation: the model owns the truth, the prose is a computed view, your
            edits become pins or checked claims, and attachments change what the page says. Built-in models are
            illustrative teaching models; where a constant is assumed it is named in the text above.
          </p>
          <p className="ld-fine">
            <Link href="/live-document">All Live Documents</Link> · <Link href="/mirror">/mirror</Link> opens this library.
          </p>
        </footer>
      </div>

      {/* Sheets */}
      <Sheet open={sheet != null} title={sheetTitle} onClose={() => setSheet(null)}>
        {sheet?.kind === "claim" ? (
          <ClaimSheetContent
            cfg={cfg}
            rt={liveRt}
            id={sheet.id}
            onTally={(held) => setClaimTally((t) => (held ? { ...t, held: t.held + 1 } : { ...t, refuted: t.refuted + 1 }))}
            onApplyWitness={(q) => {
              pushUndo("Apply witness settings", false);
              setSheet(null);
              animateParams(q);
            }}
          />
        ) : null}
        {sheet?.kind === "slot" ? (
          <SlotSheetContent
            cfg={cfg}
            rt={liveRt}
            id={sheet.id}
            onApplyParam={(param, value) => {
              pushUndo("Set " + cfg.params[param].label, false);
              setSheet(null);
              animateParams({ ...params, [param]: clampParamValue(cfg.params[param], value) });
            }}
          />
        ) : null}
        {sheet?.kind === "scenario" ? (
          (() => {
            const sc = cfg.scenarios.find((s) => s.id === sheet.id);
            if (!sc) return <p className="ld-note">Unknown scenario.</p>;
            return (
              <ScenarioSheetContent
                cfg={cfg}
                rt={liveRt}
                sc={sc}
                onRun={(after) => {
                  applyScenarioParams(after);
                }}
                onClose={() => setSheet(null)}
              />
            );
          })()
        ) : null}
        {sheet?.kind === "scenario" ? null : null}
        {sheet?.kind === "source" ? (
          <SourceSheetContent
            cfg={cfg}
            ctx={liveRt.ctx}
            id={sheet.id}
            absorbed={activeAbsorbed(sheet.id)}
            onAbsorb={(zoom) => absorbImport(sheet.id, zoom)}
            onRemove={() => {
              removeAbsorbed(sheet.id);
              setSheet(null);
            }}
          />
        ) : null}
        {sheet?.kind === "external" ? (
          (() => {
            const ext = external.find((e) => e.id === sheet.id);
            if (!ext) return <p className="ld-note">That source is no longer attached.</p>;
            const isAbs = absorbed.some((a) => a.id === "ext:" + ext.id);
            return (
              <ExternalSheetContent
                ext={ext}
                absorbed={isAbs}
                onAbsorb={() => absorbExternal(ext.id)}
                onRemove={() => {
                  removeAbsorbed("ext:" + ext.id);
                  setSheet(null);
                }}
              />
            );
          })()
        ) : null}
        {sheet?.kind === "edit" && liveRt ? (
          <EditSheetContent
            cfg={cfg}
            rt={liveRt}
            sentence={sheet.sentence}
            aiEnabled={aiEnabled}
            onApply={applyModelEdit}
            onSave={(text) => savePin(sheet.sentence, text)}
          />
        ) : null}
        {sheet?.kind === "why" ? <WhySheetContent cfg={cfg} plan={plan} sentence={sheet.sentence} /> : null}
        {sheet?.kind === "plan" ? (
          <div className="ld-sheet-stack">
            <div className="ld-plan-toggles">
              <label className="ld-check">
                <input type="checkbox" checked={xray} onChange={(e) => setXray(e.target.checked)} />
                <span>X-ray move labels on the prose</span>
              </label>
              <label className="ld-check">
                <input type="checkbox" checked={showNaive} onChange={(e) => setShowNaive(e.target.checked)} />
                <span>Show the lazy version</span>
              </label>
            </div>
            <p className="ld-fine">
              The rules planner scores every applicable sentence against the current state, picks within each section's
              budget, and explains rejected moves. The AI writer (when available) only rewords from a fact table; the
              deterministic plan below is always computed as the fallback and oracle.
            </p>
            {showNaive ? <div className="ld-naive-inline">{naiveCaption(cfg, liveRt)}</div> : null}
            {plan?.inspector.map((sec) => (
              <div key={sec.id} className="ld-inspector-sec">
                <h3>{sec.title}</h3>
                <h4>Chosen</h4>
                {sec.chosen.length === 0 ? <p className="ld-fine">Nothing chosen.</p> : null}
                {sec.chosen.map((c) => (
                  <div key={c.id} className="ld-insp-row">
                    <div>
                      <strong>{c.id}</strong> <span className="ld-fine">score {c.score.toFixed(2)}</span>
                    </div>
                    <div className="ld-part-chips">
                      {Object.entries(c.parts).map(([k, v]) => (
                        <span key={k} className="ld-part-chip">
                          {k} {typeof v === "number" ? v.toFixed(2) : String(v)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                <h4>Rejected</h4>
                {sec.rejected.length === 0 ? <p className="ld-fine">None considered.</p> : null}
                {sec.rejected.map((r) => (
                  <div key={r.id} className="ld-insp-row ld-insp-rej">
                    <div>
                      <strong>{r.id}</strong>
                      {r.score != null ? <span className="ld-fine"> · score {r.score.toFixed(2)}</span> : null}
                    </div>
                    <span className="ld-fine">{r.why}</span>
                  </div>
                ))}
              </div>
            ))}
            {cfg.moves.length > 0 ? (
              <p className="ld-fine">
                {cfg.moves.length} authored moves compete for {cfg.sections.reduce((n, s) => n + (s.budget || 3), 0)}{" "}
                sentence slots across {cfg.sections.length} sections.
              </p>
            ) : null}
          </div>
        ) : null}
        {sheet?.kind === "history" ? (
          <div className="ld-sheet-stack">
            <p className="ld-lead">
              Every change you make records a snapshot of controls, marks, pins and attachments. Restore one to put the
              whole page back — the model, the wording and the context together.
            </p>
            <div className="ld-btn-row">
              <button type="button" className="ld-btn ld-btn-ghost" onClick={handleUndo} disabled={!undoStack.length}>
                Undo last change
              </button>
              <button
                type="button"
                className="ld-btn ld-btn-ghost"
                onClick={() => {
                  resetAll(true);
                  setSheet(null);
                }}
              >
                Reset everything
              </button>
            </div>
            {undoStack.length === 0 ? (
              <p className="ld-note">No history yet. Move a control, test a claim or absorb a source to begin.</p>
            ) : (
              <div className="ld-history-list">
                {[...undoStack].reverse().map((snap, i) => (
                  <div key={snap.at + "-" + i} className="ld-history-row">
                    <div>
                      <strong>{snap.label}</strong>
                      <span className="ld-fine"> · {new Date(snap.at).toLocaleTimeString()}</span>
                    </div>
                    <button
                      type="button"
                      className="ld-btn ld-btn-sm"
                      onClick={() => {
                        const target = snap;
                        const idx = undoRef.current.findIndex((x) => x.at === target.at && x.label === target.label);
                        if (idx >= 0) {
                          undoRef.current = undoRef.current.slice(0, idx);
                          setUndoStack(undoRef.current);
                          setUndoTick((t) => t + 1);
                        }
                        applySnapshot(target);
                        setSheet(null);
                      }}
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="ld-fine">
              Saved on this device for this document (controls, marks, pins, attachments, predictions). There is no
              cross-device sync yet.
            </p>
            <span hidden>{undoTick}</span>
          </div>
        ) : null}
        {sheet?.kind === "help" ? (
          <div className="ld-sheet-stack ld-help">
            <h3>What is a Live Document?</h3>
            <p>
              It is a page bound to a working model. The model is the source of truth; the prose is planned from its
              state, so when the state changes the explanation can change its reasoning, not just its numbers.
            </p>
            <ul>
              <li>
                <strong>Move the artifact or controls.</strong> Live numbers and the chart update immediately; the
                wording settles after a short pause with changed words marked in blue ink.
              </li>
              <li>
                <strong>Click a live number.</strong> Set it directly or work backwards: the page searches its levers
                and shows the side effects.
              </li>
              <li>
                <strong>Click a claim word.</strong> It is an experiment, not an author's assertion. Pick the word you
                believe and the model checks it, or shows a setting where you would be right.
              </li>
              <li>
                <strong>Run a scenario.</strong> Predict what will happen first; the debrief compares your prediction
                with the model.
              </li>
              <li>
                <strong>Absorb a source or note.</strong> It changes what the document draws on and adds its lens; the
                chip stays visible and removing it recomputes the page.
              </li>
              <li>
                <strong>Mark, edit or pin a sentence.</strong> Important and “I don't get this” steer the planner;
                edits become pink pins that belong to you.
              </li>
              <li>
                <strong>AI wording is optional.</strong> The rules writer always works. When AI is available it only
                rewords from a fact table; live slots and claim words are re-checked against the model.
              </li>
            </ul>
            <h3>What this page does not claim</h3>
            <p className="ld-fine">
              These are illustrative teaching models, not empirical measurements. Prediction and claim tallies are
              in-session practice, not a proven learning gain. AI context/reliance displays are not raw attention
              weights.
            </p>
            <Link className="ld-btn" href="/live-document">
              Browse the library
            </Link>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
