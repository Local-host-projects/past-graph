/**
 * Live Document runtime context and planning helpers — pure, no DOM.
 * Mirrors the supplied livedoc-v2 runtime behaviour inside Past Graph:
 * derived state, context helpers, plan overlay (absorbed sources, pins, AI
 * wording), inverse solving and claim evidence.
 */
import {
  L,
  claimTruth,
  diffTokens,
  entitiesIn,
  invert,
  parse,
  plan as corePlan,
  plain,
  resolveClaim,
  sanitize,
  shapley,
  witness,
} from "./core";
import type {
  ClaimDef,
  ClaimTruth,
  ImportDef,
  LDCtx,
  LDParams,
  LDState,
  LiveDocConfig,
  PlanResult,
  PlannedSentence,
} from "./types";
import { clamp } from "./fmt";

export type Extras = {
  marks?: { important: Record<string, number>; entity: Record<string, number>; confused: Record<string, number> };
  tethers?: { a: string; b: string; auto?: boolean }[];
  focus?: string | null;
  weights?: Record<string, number>;
  preds?: any[];
  importIds?: string[];
  prevState?: LDState | null;
};

export type Runtime = {
  cfg: LiveDocConfig;
  params: LDParams;
  p0: LDParams;
  state: LDState;
  base: LDState;
  ctx: LDCtx;
  claimMap: Record<string, ClaimDef>;
};

export function defaultParams(cfg: LiveDocConfig): LDParams {
  const p: LDParams = {};
  for (const k of Object.keys(cfg.params)) p[k] = cfg.params[k].value;
  return p;
}

function relChange(a: number, x: number) {
  if (a === 0) return x === 0 ? 0 : x > 0 ? 1 : -1;
  return (x - a) / Math.abs(a);
}

export function makeRuntime(cfg: LiveDocConfig, params: LDParams, extras: Extras = {}): Runtime {
  const p0 = defaultParams(cfg);
  const state = cfg.what(params, null);
  const baseCache = (cfg as any).__base ?? ((cfg as any).__base = cfg.base ? cfg.base(p0, null) : cfg.what(p0, null));
  const base: LDState = baseCache;
  const marks = extras.marks || { important: {}, entity: {}, confused: {} };
  const tethers = extras.tethers || [];
  const weights = extras.weights || {};
  const importIds = extras.importIds || [];
  const anchored: Record<string, number> = {};
  for (const t of tethers) anchored[t.a] = anchored[t.b] = 1;

  const claimMap: Record<string, ClaimDef> = {};
  for (const cl of cfg.claims || []) claimMap[cl.id] = cl;
  const getClaim = (id: string): ClaimDef | null => {
    if (claimMap[id]) return claimMap[id];
    const g = resolveClaim(cfg, id);
    if (g) claimMap[id] = g;
    return g || null;
  };

  const cache = new Map<string, any>();
  const ctx: LDCtx = {
    cfg,
    p: params,
    p0,
    s: state,
    b: base,
    prev: extras.prevState ?? null,
    t: 0,
    L,
    marks,
    anchored,
    focus: extras.focus ?? null,
    weights,
    preds: extras.preds || [],
    tethers,
    claims: claimMap,
    moved: cfg.factors.some((f) => f.keys.some((k) => params[k] !== p0[k])),
    v: (id: string) => {
      const e = cfg.entities[id];
      return e ? e.metric(state, ctx) : 0;
    },
    v0: (id: string) => {
      const e = cfg.entities[id];
      return e ? e.metric(base, ctx) : 0;
    },
    vp: (id: string) => {
      const e = cfg.entities[id];
      return e && extras.prevState ? e.metric(extras.prevState, ctx) : ctx.v(id);
    },
    f: (id: string, val?: number) => {
      const e = cfg.entities[id];
      if (!e) return val === undefined ? "" : String(val);
      return (e.fmt || ((v: number) => String(Math.round(v * 100) / 100)))(val === undefined ? ctx.v(id) : val, ctx);
    },
    chg: (id: string) => relChange(ctx.v0(id), ctx.v(id)),
    dlt: (id: string) => ctx.v(id) - ctx.v0(id),
    drift: (id: string) => relChange(ctx.vp(id), ctx.v(id)),
    e: (id: string, text?: string) => `[[${id}|${text || cfg.entities[id]?.label || id}]]`,
    n: (id: string, val?: number) => `[[#${id}|${ctx.f(id, val)}]]`,
    term: (id: string, text?: string) => {
      const imp = (cfg.imports || []).find((i) => i.id === id);
      return `[[+${id}|${text || imp?.title || id}]]`;
    },
    claim: (id: string) => {
      const cl = getClaim(id);
      if (!cl) return "?";
      return `[[?${id}|${cl.words[claimTruth(cl, params, ctx)] || "?"}]]`;
    },
    imp: (id: string) => !!marks.entity[id],
    has: (id: string) => importIds.includes(id),
    what: (p: LDParams) => cfg.what(p, ctx),
    withP: (mod: LDParams) => cfg.what({ ...params, ...mod }, ctx),
    shap: (key: string, fn: (s: LDState, p: LDParams) => number) => {
      const ck = "s:" + key + JSON.stringify(params) + JSON.stringify(weights);
      if (cache.has(ck)) return cache.get(ck);
      const r = shapley((p) => fn(cfg.what(p, ctx), p), p0, params, cfg.factors);
      if (cache.size > 80) cache.delete(cache.keys().next().value as string);
      cache.set(ck, r);
      return r;
    },
    memo: <T,>(key: string, fn: () => T): T => {
      const ck = "m:" + key + JSON.stringify(params);
      if (!cache.has(ck)) {
        if (cache.size > 80) cache.delete(cache.keys().next().value as string);
        cache.set(ck, fn());
      }
      return cache.get(ck);
    },
  };
  return { cfg, params, p0, state, base, ctx, claimMap };
}

export { claimTruth, parse, plain, entitiesIn, diffTokens, sanitize };

/* ------------------------------------------------------------------ */
/* Planning with overlays: rules → AI → absorbed sources → pins        */
/* ------------------------------------------------------------------ */

export type Pin = {
  id: string;
  section: string;
  para: number;
  replaceKey?: string | null;
  afterKey?: string | null;
  text: string;
  note?: string;
};

export type AiPlan = {
  sections: Record<string, { text: string; para?: number }[]>;
  note?: string;
  at: number;
  model?: string;
};

export type AbsorbedImport = { id: string; zoom: number; addedAt?: number };
export type ExternalSource = { id: string; title: string; extract: string; url: string; retrievedAt: string; zoom?: number };

export type PlanOverlays = {
  mem?: { shown: Record<string, boolean> };
  pins?: Pin[];
  absorbed?: AbsorbedImport[];
  external?: ExternalSource[];
  aiPlan?: AiPlan | null;
};

export type ImportLevel = { level: number; text: string; live?: boolean };

/** All authored levels up to the reader's current zoom for an import. */
export function importLevels(im: ImportDef, ctx: LDCtx, zoom: number): ImportLevel[] {
  const max = Math.max(1, Math.min(im.levels.length, zoom));
  const out: ImportLevel[] = [];
  for (let i = 0; i < max; i++) {
    try {
      const raw = im.levels[i](ctx);
      const text = (Array.isArray(raw) ? raw : [raw]).filter(Boolean).join(" ");
      out.push({ level: i + 1, text, live: i === max - 1 });
    } catch {
      /* a live level can fail on odd state; skip it honestly */
    }
  }
  return out;
}

export function absorbedSentence(cfg: LiveDocConfig, rt: Runtime, im: ImportDef, zoom: number, idx: number): PlannedSentence | null {
  const lv = importLevels(im, rt.ctx, zoom).pop();
  if (!lv) return null;
  const markup = `From [[+${im.id}|${im.title}]]: ${lv.text}`;
  const toks = parse(markup);
  return {
    key: `abs:${im.id}:${idx}`,
    mv: `abs:${im.id}`,
    markup,
    variant: lv.live ? "live" : "source",
    vi: 1,
    idx,
    para: idx,
    score: 1,
    parts: { base: 1, novelty: 1, absorbed: true },
    entities: entitiesIn(toks),
    suggest: [],
    hasUnpack: false,
    section: "sources",
    cls: "is-abs",
    citeLabels: [im.title],
    fromLabels: [im.title],
    fromIds: [im.id],
  } as PlannedSentence;
}

export function externalSentence(src: ExternalSource, idx: number): PlannedSentence {
  const clean = (s: string) => String(s).replace(/\[\[/g, "[ [").replace(/\s+/g, " ").trim();
  const excerpt = clean(src.extract).slice(0, 180);
  const markup = `Imported note from "${clean(src.title)}" (${src.url ? "search result" : "source"}, retrieved ${src.retrievedAt.slice(0, 10)}): ${excerpt}${src.extract.length > 180 ? "…" : ""}`;
  return {
    key: `ext:${src.id}:${idx}`,
    mv: `abs:ext:${src.id}`,
    markup,
    variant: "imported",
    vi: 2,
    idx,
    para: 100 + idx,
    score: 1,
    parts: { base: 1, novelty: 1, absorbed: true },
    entities: [],
    suggest: [],
    hasUnpack: false,
    section: "sources",
    cls: "is-abs",
    citeLabels: [src.title],
    fromLabels: [src.title],
  };
}

export function buildPlan(cfg: LiveDocConfig, rt: Runtime, overlays: PlanOverlays = {}): PlanResult {
  const mem = overlays.mem || { shown: {} };
  const rules = corePlan(cfg, rt.ctx, mem);
  const res: PlanResult = {
    sections: {},
    inspector: rules.inspector,
  };
  for (const sec of cfg.sections) {
    res.sections[sec.id] = { sentences: [...(rules.sections[sec.id]?.sentences || [])] };
  }

  // AI wording replaces section sentences when present (already sanitised server-side)
  const ai = overlays.aiPlan;
  if (ai && ai.sections) {
    for (const sec of cfg.sections) {
      const items = ai.sections[sec.id];
      if (!items || !items.length) continue;
      res.sections[sec.id] = {
        sentences: items.slice(0, 6).map((it, i) => {
          const mk = sanitize(cfg, rt.ctx, it.text);
          const toks = parse(mk);
          const key = `ai:${sec.id}:${i}:${it.text.slice(0, 24)}`;
          return {
            key,
            mv: key,
            markup: mk,
            variant: "ai",
            vi: -1,
            idx: i,
            para: it.para ?? (i < 2 ? 0 : 1),
            score: 1,
            parts: { base: 1, novelty: 1, ai: true },
            entities: entitiesIn(toks),
            suggest: [],
            hasUnpack: false,
            section: sec.id,
            cls: "is-ai",
          } as PlannedSentence;
        }),
      };
    }
  }

  // absorbed imports get their own prose section (not budgeted by the planner)
  const srcSents: PlannedSentence[] = [];
  const seen = new Set<string>();
  (overlays.absorbed || []).forEach((a, i) => {
    if (seen.has(a.id)) return;
    seen.add(a.id);
    if (a.id.startsWith("ext:")) {
      const ext = (overlays.external || []).find((e) => "ext:" + e.id === a.id);
      if (ext) srcSents.push(externalSentence(ext, srcSents.length));
      return;
    }
    const im = (cfg.imports || []).find((x) => x.id === a.id);
    if (!im) return;
    const s = absorbedSentence(cfg, rt, im, a.zoom || 1, srcSents.length);
    if (s) srcSents.push(s);
  });
  if (srcSents.length) res.sections.sources = { sentences: srcSents };

  // reader pins (V2 free editing)
  const pins = overlays.pins || [];
  if (pins.length) {
    for (const pn of pins) {
      const target = res.sections[pn.section] || (res.sections[pn.section] = { sentences: [] });
      const arr = target.sentences;
      const safeMarkup = pn.text.replace(/\[\[/g, "[ [");
      const rec: PlannedSentence = {
        key: `u:${pn.id}`,
        mv: `u:${pn.id}`,
        markup: safeMarkup,
        variant: "user",
        vi: -3,
        idx: 0,
        para: pn.para,
        score: 9,
        parts: { base: 1, novelty: 1, user: true },
        entities: [],
        suggest: [],
        hasUnpack: false,
        section: pn.section,
        cls: "is-user",
        pinned: true,
      };
      const ins: PlannedSentence[] = [rec];
      if (pn.note) {
        ins.push({
          ...rec,
          key: `u:${pn.id}#n`,
          mv: `u:${pn.id}#n`,
          markup: pn.note,
          idx: 1,
          cls: "is-note",
        });
      }
      const idx = pn.replaceKey ? arr.findIndex((s) => s.key === pn.replaceKey) : pn.afterKey ? arr.findIndex((s) => s.key === pn.afterKey) : -1;
      if (pn.replaceKey && idx >= 0) {
        rec.para = arr[idx].para;
        if (ins[1]) ins[1].para = rec.para;
        arr.splice(idx, 1, ...ins);
      } else if (pn.afterKey && idx >= 0) {
        rec.para = arr[idx].para;
        if (ins[1]) ins[1].para = rec.para;
        arr.splice(idx + 1, 0, ...ins);
      } else {
        arr.push(...ins);
      }
    }
  }

  return res;
}

export function markShown(mem: { shown: Record<string, boolean> }, pl: PlanResult) {
  for (const secId of Object.keys(pl.sections)) {
    for (const s of pl.sections[secId].sentences) {
      if (!String(s.mv).startsWith("abs:") && !String(s.mv).startsWith("u:")) mem.shown[s.mv] = true;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Inverse solving: make a live number equal to something              */
/* ------------------------------------------------------------------ */

export type InversionRow = {
  param: string;
  label: string;
  cur: number;
  root: number | null;
  range: [number, number];
  pinned: boolean;
  sideEffects: { id: string; label: string; rel: number }[];
};

export function solveTarget(cfg: LiveDocConfig, rt: Runtime, entityId: string, target: number): InversionRow[] {
  const e = cfg.entities[entityId];
  if (!e) return [];
  const evalFn = (p: LDParams) => (e.inv ? e.inv(p, rt.ctx) : e.metric(cfg.what(p, rt.ctx), rt.ctx));
  const levers = (cfg.levers || []).filter((l) => !l.when || l.when(rt.params));
  const rows: InversionRow[] = [];
  for (const lv of levers) {
    const d = cfg.params[lv.param];
    if (!d || d.options || d.min === undefined || d.max === undefined) continue;
    const cur = Number(rt.params[lv.param]);
    const r = invert(evalFn, { min: d.min, max: d.max, fmt: d.fmt }, lv.param, target, rt.params);
    const label = typeof lv.label === "function" ? lv.label(rt.params) : lv.label;
    let side: InversionRow["sideEffects"] = [];
    if (r.root != null) {
      const np = { ...rt.params, [lv.param]: r.root };
      const s2 = cfg.what(np, rt.ctx);
      side = (cfg.sideEffects || [])
        .filter((x) => x !== entityId && cfg.entities[x])
        .map((x) => ({ id: x, label: cfg.entities[x].label, rel: relChange(e.metric(rt.state, rt.ctx), cfg.entities[x].metric(s2, rt.ctx)) }))
        .filter((z) => Math.abs(z.rel) > 0.012)
        .sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel))
        .slice(0, 2);
    }
    rows.push({ param: lv.param, label: String(label), cur, root: r.root, range: r.range, pinned: r.pinned, sideEffects: side });
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Claim evidence + witness search                                     */
/* ------------------------------------------------------------------ */

export type ClaimEvidence = {
  id: string;
  truth: ClaimTruth;
  said?: string;
  status?: "held" | "refuted";
  a: number;
  b: number;
  run: string;
  why: string;
  witnesses: { q: LDParams; diff: string[]; score: number }[];
};

export function claimEvidence(
  cfg: LiveDocConfig,
  rt: Runtime,
  id: string,
  said?: string,
  wantWitness = false
): ClaimEvidence | null {
  const cl = resolveClaim(cfg, id);
  if (!cl) return null;
  const truth = claimTruth(cl, rt.params, rt.ctx);
  const p1 = cl.mod(rt.params);
  const a = cl.measure(rt.params, rt.ctx);
  const b = cl.measure(p1, rt.ctx);
  const run = cl.run ? cl.run(a, b, rt.ctx) : `${cl.label || id}: ${a.toFixed(2)} to ${b.toFixed(2)}.`;
  const why = cl.why ? cl.why(rt.ctx, truth) : "";
  const witnesses: ClaimEvidence["witnesses"] = [];
  if (wantWitness && said && said !== truth) {
    const extra = (cfg.scenarios || []).map((sc) => sc.mod({ ...rt.params }));
    const found = witness((q) => claimTruth(cl, q, rt.ctx) === said, cfg.params, rt.params, extra);
    for (const x of found) {
      const diff = Object.keys(x.q)
        .filter((k) => x.q[k] !== rt.params[k])
        .map((k) => {
          const d = cfg.params[k];
          return `${(d.label || k).toLowerCase()} at ${d.fmt ? d.fmt(x.q[k]) : (d.optLabels || {})[x.q[k]] || x.q[k]}`;
        });
      witnesses.push({ q: x.q, diff, score: x.cost });
    }
  }
  return { id, truth, said, status: said ? (said === truth ? "held" : "refuted") : undefined, a, b, run, why, witnesses };
}

export { witness, invert, clamp };
