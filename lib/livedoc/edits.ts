/**
 * Typed edit interpretation — the reverse direction of a Live Document.
 *
 * Forward: model state -> live numbers -> planned prose.
 * Backward: a reader's edited sentence -> typed intents -> new model state.
 *
 * The deterministic interpreter below is the always-available fallback. It
 * only proposes changes the document can verify itself:
 *   - a changed live number is inverted through the document's levers;
 *   - a changed checked claim word is made true by searching for a witness
 *     setting of the controls;
 *   - anything else stays a note / reader pin.
 *
 * The server AI route may refine this into the same typed intent shape; it can
 * never invent a parameter or claim, and every value is clamped here.
 */
import type { ClaimDef, ClaimTruth, LDCtx, LDParams, LiveDocConfig, PlannedSentence } from "./types";
import { claimTruth, fmtParam, parse, plain, resolveClaim, sanitize, witness } from "./core";
import { solveTarget, type Runtime } from "./engine";

export type EditIntent =
  | { kind: "set"; param: string; value: number; why?: string; entity?: string }
  | { kind: "claim"; claimId: string; said: ClaimTruth; why?: string }
  | { kind: "note"; text: string };

export type EditChange = { param: string; label: string; from: string; to: string };

export type EditInterpretation = {
  source: "rules" | "ai";
  intents: EditIntent[];
  params: LDParams;
  changes: EditChange[];
  notes: string[];
  message: string;
  /** Short label for the strongest intent, used in the preview heading. */
  headline: string;
};

const DIR: Record<ClaimTruth, RegExp> = {
  flat: /\b(same|flat|unchanged|unchanging|stay|stays|steady|unmoved|barely|stable)\b/i,
  down: /\b(fall|falls|falling|fell|drop|drops|dropping|decrease|decreases|decreasing|decline|declines|declining|lower|less|down|shrink|shrinks|shorter|smaller|reduc|cut|fade|fades)\b/i,
  up: /\b(rise|rises|rising|rose|increase|increases|increasing|grow|grows|growing|climb|climbs|higher|more|up|swell|expand|expands|longer|larger|bigger|gain|gains|jump|jumps)\b/i,
};

export function clampParamValue(def: LiveDocConfig["params"][string], raw: unknown): any {
  if (def.options) return typeof raw === "string" && def.options.includes(raw) ? raw : def.value;
  let n = Number(raw);
  if (!Number.isFinite(n)) return def.value;
  const mn = def.min ?? 0;
  const mx = def.max ?? 1;
  n = Math.min(mx, Math.max(mn, n));
  if (def.step && def.step > 0) {
    const dec = Math.max(0, Math.min(6, Math.ceil(-Math.log10(def.step) + 1e-9)));
    n = parseFloat((mn + Math.round((n - mn) / def.step) * def.step).toFixed(dec));
    n = Math.min(mx, Math.max(mn, n));
  }
  return n;
}

type NumTok = { raw: string; value: number; start: number; end: number };

function numberTokens(text: string): NumTok[] {
  const out: NumTok[] = [];
  const rx = /-?\d[\d,]*(?:\.\d+)?/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text))) {
    const raw = m[0];
    const value = parseFloat(raw.replace(/,/g, ""));
    if (!Number.isFinite(value)) continue;
    out.push({ raw, value, start: m.index, end: m.index + raw.length });
  }
  return out;
}

type Tok = { raw: string; norm: string; start: number; end: number; num?: number };

function tokens(text: string): Tok[] {
  const out: Tok[] = [];
  const rx = /-?\d[\d,]*(?:\.\d+)?|[A-Za-z]+(?:['\u2019-][A-Za-z]+)*/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text))) {
    const raw = m[0];
    const isNum = /^-?\d/.test(raw);
    out.push({
      raw,
      norm: raw.toLowerCase().replace(/,/g, ""),
      start: m.index,
      end: m.index + raw.length,
      num: isNum ? parseFloat(raw.replace(/,/g, "")) : undefined,
    });
  }
  return out;
}

/**
 * Pair the number tokens that changed between two sentences.
 *
 * A token-level longest-common-subsequence alignment anchors the words and
 * numbers the reader kept. Inside each gap, unmatched numbers are paired in
 * order, so changing one number maps to that number even when the same value
 * appears elsewhere in the sentence. Added numbers are ignored; deleted
 * numbers produce no pair.
 */
function numberPairs(original: string, edited: string): { orig: NumTok; edit: NumTok }[] {
  const a = tokens(original);
  const b = tokens(edited);
  const n = a.length;
  const m = b.length;
  if (!n || !m) return [];
  // n*m stays small for one sentence; keep a ceiling for safety.
  if (n * m > 250_000) return [];
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i].norm === b[j].norm ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const matchA = new Array<number>(n).fill(-1);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].norm === b[j].norm) {
      matchA[i] = j;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  const pairs: { orig: NumTok; edit: NumTok }[] = [];
  let ia = 0;
  let ib = 0;
  const flush = (aEnd: number, bEnd: number) => {
    const an = a.slice(ia, aEnd).filter((t) => t.num != null);
    const bn = b.slice(ib, bEnd).filter((t) => t.num != null);
    const k = Math.min(an.length, bn.length);
    for (let x = 0; x < k; x++) {
      const o = an[x];
      const e = bn[x];
      pairs.push({
        orig: { raw: o.raw, value: o.num as number, start: o.start, end: o.end },
        edit: { raw: e.raw, value: e.num as number, start: e.start, end: e.end },
      });
    }
  };
  for (let x = 0; x < n; x++) {
    if (matchA[x] < 0) continue;
    flush(x, matchA[x]);
    ia = x + 1;
    ib = matchA[x] + 1;
  }
  flush(n, m);
  return pairs;
}

type Align = {
  a: Tok[];
  b: Tok[];
  /** For each original token, its index in the edited token list, or -1. */
  matchA: number[];
  /** For each unmatched original token, the edited gap it falls in. */
  gapForA: ({ from: number; to: number } | null)[];
};

/** LCS alignment of original and edited tokens; exposes gap ranges for changed words. */
function alignTokens(original: string, edited: string): Align {
  const a = tokens(original);
  const b = tokens(edited);
  const n = a.length;
  const m = b.length;
  const matchA = new Array<number>(n).fill(-1);
  const gapForA = new Array<{ from: number; to: number } | null>(n).fill(null);
  if (!n || !m || n * m > 250_000) {
    for (let x = 0; x < n; x++) gapForA[x] = { from: 0, to: m };
    return { a, b, matchA, gapForA };
  }
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i].norm === b[j].norm ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i].norm === b[j].norm) {
      matchA[i] = j;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  let aPrev = 0;
  let bPrev = 0;
  for (let x = 0; x <= n; x++) {
    if (x < n && matchA[x] < 0) continue;
    const bEnd = x === n ? m : matchA[x];
    for (let k = aPrev; k < x; k++) gapForA[k] = { from: bPrev, to: bEnd };
    if (x < n) {
      aPrev = x + 1;
      bPrev = matchA[x] + 1;
    }
  }
  return { a, b, matchA, gapForA };
}

type SlotMark = { id: string; value: number; valueText: string; start: number; end: number };

/** Locate each live slot's current value in the realized plain text. */
function slotMarks(cfg: LiveDocConfig, ctx: LDCtx, liveMarkup: string): SlotMark[] {
  const text = plain(liveMarkup);
  const marks: SlotMark[] = [];
  const used: { start: number; end: number }[] = [];
  for (const t of parse(liveMarkup)) {
    if (t.type !== "slot" || !t.id) continue;
    const e = cfg.entities[t.id];
    if (!e) continue;
    const value = ctx.v(t.id);
    const valueText = ctx.f(t.id);
    let found = -1;
    let from = 0;
    // Find the first unused occurrence of the formatted value.
    while (true) {
      const idx = text.indexOf(valueText, from);
      if (idx < 0) break;
      const end = idx + valueText.length;
      if (!used.some((u) => idx < u.end && end > u.start)) {
        found = idx;
        break;
      }
      from = idx + 1;
    }
    if (found < 0) {
      // Fallback: find a number token matching the value.
      const toks = numberTokens(text).filter((n) => Math.abs(n.value - value) < Math.max(1e-9, Math.abs(value) * 1e-6));
      const t0 = toks.find((n) => !used.some((u) => n.start < u.end && n.end > u.start));
      if (t0) found = t0.start;
    }
    if (found < 0) continue;
    used.push({ start: found, end: found + Math.max(1, valueText.length) });
    marks.push({ id: t.id, value, valueText, start: found, end: found + valueText.length });
  }
  return marks;
}

function parseTarget(cfg: LiveDocConfig, ctx: LDCtx, id: string, raw: string, value: number): number | null {
  const e = cfg.entities[id];
  if (!e) return null;
  if (e.parse) {
    try {
      const n = e.parse(raw, ctx);
      if (Number.isFinite(n)) return n;
    } catch {
      /* fall through to the numeric value */
    }
  }
  let n = value;
  // A percentage slot often stores a fraction. Only convert when the current
  // formatted value proves the slot is fractional (e.g. 0.42 shown as "42%").
  if (/%/.test(raw) && Math.abs(ctx.v(id)) <= 1.001 && Math.abs(n) > 1.001) n = n / 100;
  return Number.isFinite(n) ? n : null;
}

function findLever(
  cfg: LiveDocConfig,
  rt: Runtime,
  id: string,
  target: number
): { param: string; value: number; actual: number } | null {
  const e = cfg.entities[id];
  if (!e) return null;
  const actualAt = (param: string, value: number): number => {
    try {
      const state = cfg.what({ ...rt.params, [param]: value }, null);
      const n = Number(state?.[id]);
      return Number.isFinite(n) ? n : NaN;
    } catch {
      return NaN;
    }
  };
  if (e.param && cfg.params[e.param] && !cfg.params[e.param].options) {
    const d = cfg.params[e.param];
    const val = clampParamValue(d, target);
    if (Number.isFinite(Number(val)) && Math.abs(Number(val) - Number(rt.params[e.param])) > 1e-9) {
      return { param: e.param, value: Number(val), actual: actualAt(e.param, Number(val)) };
    }
  }
  let rows: ReturnType<typeof solveTarget> = [];
  try {
    rows = solveTarget(cfg, rt, id, target);
  } catch {
    rows = [];
  }
  const usable = rows
    .filter((r) => r.root != null && Number.isFinite(r.root))
    .map((r) => {
      const d = cfg.params[r.param];
      const span = Math.max(1e-9, (d?.max ?? 1) - (d?.min ?? 0));
      const cost = Math.abs((r.root as number) - r.cur) / span + r.sideEffects.length * 0.02;
      return { row: r, cost };
    })
    .sort((a, b) => a.cost - b.cost);
  if (!usable.length) return null;
  const best = usable[0].row;
  const d = cfg.params[best.param];
  const val = clampParamValue(d, best.root);
  if (Math.abs(Number(val) - Number(rt.params[best.param])) < 1e-9) return null;
  return { param: best.param, value: Number(val), actual: actualAt(best.param, Number(val)) };
}

function desiredClaimTruth(cl: ClaimDef, edited: string, current: ClaimTruth): ClaimTruth | null {
  const options = cl.options && cl.options.length ? cl.options : Object.keys(cl.words);
  // Exact authored words first, longest first so "stay about the same" wins.
  const exact = options
    .map((o) => ({ o, word: cl.words[o] || o }))
    .filter((x) => x.word && new RegExp(`\\b${x.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(edited))
    .sort((a, b) => b.word.length - a.word.length);
  for (const x of exact) {
    const truth = (Object.keys(cl.words).find((k) => cl.words[k] === x.word) || x.o) as ClaimTruth;
    if (truth !== current) return truth;
  }
  // Generic direction vocabulary as a fallback.
  for (const truth of ["flat", "down", "up"] as ClaimTruth[]) {
    if (truth !== current && DIR[truth].test(edited)) return truth;
  }
  return null;
}

function addSet(
  cfg: LiveDocConfig,
  params: LDParams,
  intents: EditIntent[],
  param: string,
  value: number,
  why: string,
  entity?: string
) {
  const d = cfg.params[param];
  if (!d || d.options) return;
  const val = clampParamValue(d, value);
  if (Math.abs(Number(val) - Number(params[param])) < 1e-9) return;
  const existing = intents.find((i) => i.kind === "set" && i.param === param);
  if (existing && existing.kind === "set") {
    existing.value = Number(val);
    existing.why = why;
    params[param] = Number(val);
    return;
  }
  intents.push({ kind: "set", param, value: Number(val), why, entity });
  params[param] = Number(val);
}

/**
 * Interpret an edited sentence against the current runtime.
 * `markup` is the planner's markup for the sentence; it is re-sanitized first
 * so the comparison uses live values, not stale planned text.
 */
export function interpretEdit(
  cfg: LiveDocConfig,
  rt: Runtime,
  markup: string,
  editedRaw: string
): EditInterpretation {
  const liveMarkup = sanitize(cfg, rt.ctx, markup);
  const original = plain(liveMarkup);
  const edited = editedRaw.replace(/\[\[/g, "[ [").replace(/\s+/g, " ").trim();
  const intents: EditIntent[] = [];
  const notes: string[] = [];
  const whyBits: string[] = [];
  const params: LDParams = { ...rt.params };

  const marks = slotMarks(cfg, rt.ctx, liveMarkup);
  const changed = numberPairs(original, edited);

  const usedMarks = new Set<string>();
  for (const pair of changed) {
    if (Math.abs(pair.edit.value - pair.orig.value) < 1e-9) continue;
    // Match the changed original number back to the slot it belongs to.
    const mark = marks.find(
      (mk) =>
        !usedMarks.has(mk.id + ":" + mk.start) &&
        ((pair.orig.start >= mk.start - 1 && pair.orig.start <= mk.end + 1) ||
          Math.abs(pair.orig.value - mk.value) < Math.max(1e-9, Math.abs(mk.value) * 1e-6))
    );
    if (!mark) continue;
    usedMarks.add(mark.id + ":" + mark.start);
    const target = parseTarget(cfg, rt.ctx, mark.id, pair.edit.raw, pair.edit.value);
    if (target == null) continue;
    const lever = findLever(cfg, rt, mark.id, target);
    if (!lever) {
      notes.push(
        `The model cannot reach ${cfg.entities[mark.id]?.label || mark.id} = ${pair.edit.raw} with one control in its current range.`
      );
      continue;
    }
    const e = cfg.entities[mark.id];
    const actualText =
      Number.isFinite(lever.actual) && e
        ? (() => {
            try {
              return e.fmt ? e.fmt(lever.actual, rt.ctx) : String(lever.actual);
            } catch {
              return null;
            }
          })()
        : null;
    const reachable = actualText != null && actualText.replace(/\s+/g, "") !== pair.edit.raw.replace(/\s+/g, "");
    addSet(
      cfg,
      params,
      intents,
      lever.param,
      lever.value,
      `to make ${e?.label || mark.id} read ${pair.edit.raw}${reachable && actualText ? ` (closest reachable: ${actualText})` : ""}`,
      mark.id
    );
    whyBits.push(`${e?.label || mark.id} ${mark.valueText} → ${actualText || pair.edit.raw}`);
  }

  // Changed checked claim words: find a control setting where the reader's word holds.
  const al = alignTokens(original, edited);
  let claimCursor = 0;
  for (const t of parse(liveMarkup)) {
    if (t.type !== "claim" || !t.id) continue;
    const cl = resolveClaim(cfg, t.id);
    if (!cl) continue;
    const current = claimTruth(cl, params, rt.ctx);
    const currentWord = cl.words[current] || t.text || current;
    const at = original.indexOf(currentWord, claimCursor);
    if (at < 0) continue;
    claimCursor = at + currentWord.length;
    const ai = al.a.findIndex((tok) => tok.start <= at && tok.end > at);
    if (ai < 0 || al.matchA[ai] >= 0) continue; // the claim word itself was not changed
    const gap = al.gapForA[ai];
    if (!gap || gap.from >= gap.to) continue;
    const gapToks = al.b.slice(gap.from, gap.to);
    const scope = edited.slice(gapToks[0].start, gapToks[gapToks.length - 1].end);
    const desired = desiredClaimTruth(cl, scope, current);
    if (!desired) continue;
    const extra = (cfg.scenarios || []).map((sc) => sc.mod({ ...params }));
    let found: { q: LDParams; cost: number } | null = null;
    try {
      const list = witness((q) => claimTruth(cl, q, rt.ctx) === desired, cfg.params, params, extra);
      if (list.length) found = list[0];
    } catch {
      found = null;
    }
    if (!found) {
      notes.push(`The model could not find a setting where “${cl.words[desired] || desired}” is true.`);
      continue;
    }
    let changed = 0;
    for (const k of Object.keys(cfg.params)) {
      const d = cfg.params[k];
      if (d.options) continue;
      if (Math.abs(Number(found.q[k]) - Number(params[k])) < 1e-9) continue;
      const val = clampParamValue(d, Number(found.q[k]));
      if (Math.abs(Number(val) - Number(params[k])) < 1e-9) continue;
      addSet(cfg, params, intents, k, Number(val), `to make the claim word “${cl.words[desired] || desired}” true`);
      changed++;
    }
    if (changed) whyBits.push(`claim “${cl.words[desired] || desired}” made true`);
    else notes.push(`The claim already holds at these settings.`);
  }

  const changes: EditChange[] = [];
  for (const k of Object.keys(cfg.params)) {
    const d = cfg.params[k];
    if (d.options) continue;
    if (Math.abs(Number(params[k]) - Number(rt.params[k])) < 1e-9) continue;
    changes.push({ param: k, label: d.label, from: fmtParam(d, rt.params[k]), to: fmtParam(d, params[k]) });
  }

  let message: string;
  if (changes.length) {
    message = `This edit moves ${changes.length} control${changes.length === 1 ? "" : "s"}: ${changes
      .map((c) => `${c.label} ${c.from} → ${c.to}`)
      .join("; ")}.`;
  } else {
    message =
      "This edit does not name a live quantity or a checked claim the model can move. It can still be kept as your own wording.";
  }

  return {
    source: "rules",
    intents,
    params,
    changes,
    notes,
    message,
    headline: changes.length
      ? "This edit can move the model"
      : "This edit stays as wording",
  };
}

/** Apply only the typed set intents to a parameter object. */
export function applyEditParams(cfg: LiveDocConfig, base: LDParams, intents: EditIntent[]): LDParams {
  const p = { ...base };
  for (const it of intents) {
    if (it.kind !== "set") continue;
    const d = cfg.params[it.param];
    if (!d || d.options) continue;
    p[it.param] = clampParamValue(d, it.value);
  }
  return p;
}

/** Server-side validation for an AI-produced interpretation. */
export function validateAiInterpretation(
  cfg: LiveDocConfig,
  rt: Runtime,
  raw: any,
  allowedParams: Set<string>
): EditInterpretation | null {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.intents)) return null;
  const intents: EditIntent[] = [];
  const notes: string[] = [];
  const params: LDParams = { ...rt.params };

  for (const it of raw.intents.slice(0, 6)) {
    if (!it || typeof it !== "object") continue;
    if (it.kind === "set") {
      const param = typeof it.param === "string" ? it.param : "";
      const d = cfg.params[param];
      if (!d || d.options || !allowedParams.has(param)) continue;
      const n = Number(it.value);
      if (!Number.isFinite(n)) continue;
      const val = clampParamValue(d, n);
      if (Math.abs(Number(val) - Number(params[param])) < 1e-9) continue;
      const existing = intents.find((x) => x.kind === "set" && x.param === param);
      if (existing && existing.kind === "set") existing.value = Number(val);
      else intents.push({ kind: "set", param, value: Number(val), why: typeof it.why === "string" ? it.why.slice(0, 160) : undefined });
      params[param] = Number(val);
    } else if (it.kind === "claim") {
      const claimId = typeof it.claimId === "string" ? it.claimId : "";
      const cl = resolveClaim(cfg, claimId);
      if (!cl) continue;
      const options = cl.options && cl.options.length ? cl.options : Object.keys(cl.words);
      const said = typeof it.said === "string" && options.includes(it.said) ? (it.said as ClaimTruth) : null;
      if (!said) continue;
      const current = claimTruth(cl, params, rt.ctx);
      if (current === said) continue;
      const extra = (cfg.scenarios || []).map((sc) => sc.mod({ ...params }));
      let found: { q: LDParams; cost: number } | null = null;
      try {
        const list = witness((q) => claimTruth(cl, q, rt.ctx) === said, cfg.params, params, extra);
        if (list.length) found = list[0];
      } catch {
        found = null;
      }
      if (!found) {
        notes.push(`The model could not find a setting where “${cl.words[said] || said}” is true.`);
        continue;
      }
      for (const k of Object.keys(cfg.params)) {
        const d = cfg.params[k];
        if (d.options) continue;
        if (Math.abs(Number(found.q[k]) - Number(params[k])) < 1e-9) continue;
        const val = clampParamValue(d, Number(found.q[k]));
        const existing = intents.find((x) => x.kind === "set" && x.param === k);
        if (existing && existing.kind === "set") existing.value = Number(val);
        else intents.push({ kind: "set", param: k, value: Number(val), why: `to make “${cl.words[said] || said}” true` });
        params[k] = Number(val);
      }
    } else if (it.kind === "note") {
      const text = typeof it.text === "string" ? it.text.trim().slice(0, 300) : "";
      if (text) notes.push(text);
    }
  }

  const changes: EditChange[] = [];
  for (const k of Object.keys(cfg.params)) {
    const d = cfg.params[k];
    if (d.options) continue;
    if (Math.abs(Number(params[k]) - Number(rt.params[k])) < 1e-9) continue;
    changes.push({ param: k, label: d.label, from: fmtParam(d, rt.params[k]), to: fmtParam(d, params[k]) });
  }

  if (!intents.length && !notes.length) return null;
  const message = changes.length
    ? `This edit moves ${changes.length} control${changes.length === 1 ? "" : "s"}: ${changes
        .map((c) => `${c.label} ${c.from} → ${c.to}`)
        .join("; ")}.`
    : notes[0] || "This edit stays as wording.";
  return {
    source: "ai",
    intents,
    params,
    changes,
    notes,
    message,
    headline: changes.length ? "AI interpretation can move the model" : "AI interpretation stays as wording",
  };
}

/** The allowed params for an AI set intent: numeric levers named in the sentence. */
export function allowedParamsFor(cfg: LiveDocConfig, rt: Runtime, markup: string): Set<string> {
  const out = new Set<string>();
  const live = sanitize(cfg, rt.ctx, markup);
  for (const t of parse(live)) {
    if ((t.type === "slot" || t.type === "ent") && t.id && cfg.entities[t.id]) {
      const e = cfg.entities[t.id];
      if (e.param && cfg.params[e.param]) out.add(e.param);
      for (const lv of cfg.levers || []) {
        if (lv.when && !lv.when(rt.params)) continue;
        out.add(lv.param);
      }
    }
  }
  // If the sentence names no entity, allow the numeric controls so a claim-only
  // edit can still be resolved; the server still clamps every value.
  if (!out.size) for (const k of Object.keys(cfg.params)) if (!cfg.params[k].options) out.add(k);
  return out;
}

/** Small helper for UI copy: the sentence's plain live text. */
export function livePlain(cfg: LiveDocConfig, ctx: LDCtx, sentence: PlannedSentence | string): string {
  const markup = typeof sentence === "string" ? sentence : sentence.markup;
  return plain(sanitize(cfg, ctx, markup));
}
