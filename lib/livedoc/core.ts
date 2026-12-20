/**
 * Live Document core — pure, no DOM. Ported and adapted from the supplied
 * livedoc-v2 runtime (runtime-core.js + AI fact table/sanitiser) so the same
 * mechanisms run inside Past Graph: markup, token diff, Shapley attribution,
 * inversion, witness search, planner and claim verification.
 */
import type {
  ClaimDef,
  ClaimTruth,
  ClaimSpec,
  FactorDef,
  LDCtx,
  LDParams,
  LiveDocConfig,
  Move,
  PlanResult,
  PlannedSentence,
} from "./types";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export { clamp };

/* ---------- language kit: words chosen from magnitudes ---------- */
export const L = {
  join(a: string[], conj = "and") {
    a = a.filter(Boolean);
    if (a.length < 2) return a[0] || "";
    if (a.length === 2) return a[0] + " " + conj + " " + a[1];
    return a.slice(0, -1).join(", ") + ", " + conj + " " + a[a.length - 1];
  },
  cap(s: string) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  },
  pct(x: number, d = 0) {
    return (x * 100).toFixed(d) + "%";
  },
  spct(x: number, d = 0) {
    return (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(d) + "%";
  },
  num(x: number) {
    return Math.round(x).toLocaleString("en-US");
  },
  size(rel: number) {
    const a = Math.abs(rel);
    return a < 0.02 ? "barely" : a < 0.06 ? "slightly" : a < 0.15 ? "noticeably" : a < 0.35 ? "sharply" : "dramatically";
  },
  amount(rel: number) {
    const a = Math.abs(rel);
    return a < 0.06 ? "a little" : a < 0.2 ? "a fair bit" : a < 0.5 ? "a lot" : "enormously";
  },
  dir(d: number, eps = 0, w = ["up", "down", "unchanged"]) {
    return Math.abs(d) <= eps ? w[2] : d > 0 ? w[0] : w[1];
  },
  share(f: number) {
    f = clamp(f, 0, 1);
    return f < 0.04 ? "almost none" : f < 0.2 ? "a small share" : f < 0.4 ? "about a third" : f < 0.58 ? "about half" : f < 0.75 ? "about two-thirds" : f < 0.92 ? "most" : "nearly all";
  },
  oneIn(f: number) {
    f = clamp(f, 0, 1);
    if (f < 0.03) return "almost nobody";
    if (f > 0.97) return "nearly everyone";
    if (f < 0.1) return "about 1 in " + Math.max(10, Math.round(1 / f));
    let best: { k: number; n: number; err: number } | null = null;
    for (let n = 2; n <= 10; n++) {
      const k = Math.round(f * n);
      if (k < 1 || k >= n) continue;
      const err = Math.abs(k / n - f);
      if (!best || err < best.err - 1e-9) best = { k, n, err };
    }
    return best ? "about " + best.k + " in " + best.n : "about half";
  },
  times(r: number) {
    if (r < 0.1) return "a tenth as much";
    if (r < 0.4) return "about a third as much";
    if (r < 0.65) return "about half as much";
    if (r < 0.9) return "somewhat less";
    if (r < 1.1) return "about the same";
    if (r < 1.4) return "about a third more";
    if (r < 1.8) return "about half again as much";
    if (r < 2.4) return "about twice as much";
    return "about " + r.toFixed(1) + " times as much";
  },
  minutes(m: number) {
    if (!isFinite(m)) return "never";
    if (m < 1) return Math.max(1, Math.round(m * 60)) + " seconds";
    if (m < 90) {
      const r = Math.round(m);
      return r + (r === 1 ? " minute" : " minutes");
    }
    const h = m / 60;
    return (h < 10 ? h.toFixed(1) : Math.round(h)) + " hours";
  },
  plural(n: number, one: string, many?: string) {
    return Math.round(n) === 1 ? one : many || one + "s";
  },
};

/* ---------- markup: [[id|text]] entity, [[#id|text]] number, [[?id|word]] claim, [[+id|term]] importable term ---------- */
export const RX = /\[\[([#?+]?)([^\]|]+?)(?:\|([^\]]*))?\]\]/g;

export type Token = { type: "text" | "ent" | "slot" | "claim" | "imp"; id?: string; text: string; k: string };

export function parse(markup: string): Token[] {
  const toks: Token[] = [];
  const str = String(markup);
  let last = 0;
  const pushText = (t: string) => {
    const parts = t.match(/\s+|[^\s]+/g) || [];
    for (const w of parts) toks.push({ type: "text", text: w, k: w });
  };
  RX.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = RX.exec(str))) {
    if (m.index > last) pushText(str.slice(last, m.index));
    const kind = m[1] === "#" ? "slot" : m[1] === "?" ? "claim" : m[1] === "+" ? "imp" : "ent";
    const text = m[3] ?? "";
    toks.push({ type: kind, id: m[2].trim(), text, k: kind + ":" + m[2].trim() + ":" + text });
    last = RX.lastIndex;
  }
  if (last < str.length) pushText(str.slice(last));
  return toks;
}

export function entitiesIn(toks: Token[]): string[] {
  const out: string[] = [];
  for (const t of toks) if ((t.type === "ent" || t.type === "slot") && t.id && !out.includes(t.id)) out.push(t.id);
  return out;
}

export function plain(markup: string): string {
  return String(markup).replace(RX, (_a, _b, c, d) => d ?? c);
}

/**
 * Expand shorthand markup `[[#id]]`, `[[id]]`, `[[?id]]`, `[[+id]]` into the
 * canonical piped form using the live context. Called when sentences are
 * realized so every downstream token has its current text and stable key.
 */
export function expandMarkup(cfg: LiveDocConfig, ctx: LDCtx, markup: string): string {
  return String(markup).replace(RX, (all, kind, rawId, text) => {
    const id = String(rawId).trim();
    const has = text != null && text !== "";
    if (kind === "#") {
      const e = cfg.entities[id];
      return e ? `[[#${id}|${has ? text : ctx.f(id)}]]` : has ? text : "";
    }
    if (kind === "?") {
      const cl = resolveClaim(cfg, id);
      if (!cl) return has ? text : "";
      const truth = claimTruth(cl, ctx.p, ctx);
      if (has) return `[[?${id}|${text}]]`;
      return `[[?${id}|${cl.words[truth] || truth}]]`;
    }
    if (kind === "+") {
      const im = (cfg.imports || []).find((x) => x.id === id);
      return `[[+${id}|${has ? text : im?.title || id}]]`;
    }
    const e = cfg.entities[id];
    return e ? `[[${id}|${has ? text : e.label}]]` : has ? text : "";
  });
}

/* ---------- token diff ---------- */
export function diffTokens(prev: Token[], next: Token[]): Record<number, boolean> {
  const n = prev.length, m = next.length;
  const dp: number[][] = [];
  for (let i = 0; i <= n; i++) {
    dp.push(new Array(m + 1).fill(0));
  }
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = prev[i].k === next[j].k ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const same: Record<number, boolean> = {};
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (prev[i].k === next[j].k) {
      same[j] = true;
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const changed: Record<number, boolean> = {};
  for (j = 0; j < m; j++) if (!same[j] && (next[j].type !== "text" || /\S/.test(next[j].text))) changed[j] = true;
  return changed;
}

/* ---------- attribution: Shapley over factors ---------- */
export function shapley(fn: (p: LDParams) => number, from: LDParams, to: LDParams, factors: FactorDef[]) {
  const changed = factors.filter((f) => f.keys.some((k) => from[k] !== to[k]));
  const n = changed.length;
  if (!n) return { parts: [] as { id: string; label: string; value: number }[], total: 0 };
  const cache: Record<number, number> = {};
  const val = (mask: number) => {
    if (cache[mask] !== undefined) return cache[mask];
    const p = { ...from };
    changed.forEach((f, idx) => {
      if (mask & (1 << idx)) f.keys.forEach((k) => (p[k] = to[k]));
    });
    return (cache[mask] = fn(p));
  };
  const fact = [1];
  for (let k = 1; k <= n; k++) fact[k] = fact[k - 1] * k;
  const parts = changed.map((f, idx) => {
    let v = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      if (mask & (1 << idx)) continue;
      let s = 0, t = mask;
      while (t) {
        s += t & 1;
        t >>= 1;
      }
      v += (fact[s] * fact[n - s - 1]) / fact[n] * (val(mask | (1 << idx)) - val(mask));
    }
    return { id: f.id, label: f.label, value: v };
  });
  return { parts, total: val((1 << n) - 1) - val(0) };
}

/* ---------- inversion ---------- */
export function invert(
  evalFn: (p: LDParams) => number,
  def: { min: number; max: number; fmt?: (v: number) => string },
  key: string,
  target: number,
  p: LDParams
) {
  const N = 90;
  const xs: number[] = [], fs: number[] = [];
  for (let k = 0; k <= N; k++) {
    const x = def.min + (def.max - def.min) * k / N;
    xs.push(x);
    fs.push(evalFn({ ...p, [key]: x }) - target);
  }
  const roots: number[] = [];
  for (let k = 0; k < N; k++) {
    if (Math.abs(fs[k]) < 1e-9) {
      roots.push(xs[k]);
      continue;
    }
    if (fs[k] * fs[k + 1] < 0) {
      let lo = xs[k], hi = xs[k + 1], flo = fs[k];
      for (let it = 0; it < 40; it++) {
        const mid = (lo + hi) / 2;
        const fm = evalFn({ ...p, [key]: mid }) - target;
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      roots.push((lo + hi) / 2);
    }
  }
  if (Math.abs(fs[N]) < 1e-9) roots.push(xs[N]);
  const cur = p[key] as number;
  roots.sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
  const lo2 = Math.min(...fs) + target;
  const hi2 = Math.max(...fs) + target;
  const span = Math.max(Math.abs(hi2), Math.abs(lo2), 1);
  return { param: key, root: roots.length ? roots[0] : null, range: [lo2, hi2] as [number, number], pinned: hi2 - lo2 < 1e-6 * span, cur };
}

/* ---------- witness search: where would a refuted claim be true? ---------- */
export function witness(
  holds: (p: LDParams) => boolean,
  defs: LiveDocConfig["params"],
  p: LDParams,
  extra?: LDParams[]
) {
  const cands: { q: LDParams; cost: number; key: string | null; val?: any }[] = [];
  const keys = Object.keys(defs);
  for (const k of keys) {
    const d = defs[k];
    if (d.options) {
      for (const o of d.options) {
        if (o !== p[k]) cands.push({ q: { ...p, [k]: o }, cost: 0.3, key: k, val: o });
      }
    } else if (d.min !== undefined && d.max !== undefined) {
      for (let i = 0; i <= 40; i++) {
        const v = d.min + (d.max - d.min) * i / 40;
        cands.push({ q: { ...p, [k]: v }, cost: Math.abs(v - p[k]) / (d.max - d.min), key: k, val: v });
      }
    }
  }
  for (const q of extra || []) {
    let c = 0;
    for (const k of keys) {
      const d = defs[k];
      c += d.options ? (q[k] !== p[k] ? 0.3 : 0) : Math.abs(q[k] - p[k]) / Math.max(1e-9, (d.max ?? 1) - (d.min ?? 0));
    }
    cands.push({ q, cost: c, key: null });
  }
  const good = cands.filter((c) => c.cost > 0 && holds(c.q)).sort((a, b) => a.cost - b.cost);
  const out: typeof good = [];
  const seen: Record<string, number> = {};
  for (const c of good) {
    const id = c.key || JSON.stringify(c.q);
    if (!seen[id] && out.length < 2) {
      seen[id] = 1;
      out.push(c);
    }
  }
  return out;
}

/* ---------- claims: custom + generic c~param~delta~entity ---------- */
export function genericClaimDef(cfg: LiveDocConfig, id: string): ClaimDef | null {
  const m = /^c~([\w]+)~([^~]+)~([\w]+)$/.exec(id);
  if (!m) return null;
  const k = m[1], dl = m[2], ent = m[3];
  const d = cfg.params[k];
  const e = cfg.entities[ent];
  if (!d || !e) return null;
  const baseTol = 0.012;
  return {
    id,
    words: { up: "rise", down: "fall", flat: "stay about the same" },
    options: ["up", "down", "flat"],
    tol: baseTol,
    floor: 1e-9,
    mod: (p) => {
      const o = { ...p };
      if (d.options) o[k] = dl;
      else o[k] = clamp(p[k] + parseFloat(dl), d.min ?? -1e9, d.max ?? 1e9);
      return o;
    },
    measure: (p, c) => e.metric(cfg.what(p, c), c),
    run: (a, b) => L.cap(e.label) + ": " + (e.fmt || defaultFmt)(a) + " to " + (e.fmt || defaultFmt)(b) + ".",
  };
}

export function resolveClaim(cfg: LiveDocConfig, id: string): ClaimDef | null {
  return cfg.claims.find((c) => c.id === id) || genericClaimDef(cfg, id);
}

export function claimTruth(cl: ClaimDef, p: LDParams, c: any): ClaimTruth {
  const a = cl.measure(p, c);
  const b = cl.measure(cl.mod(p), c);
  const floor = cl.floor ?? Math.max(1e-9, Math.abs(a) * 0.02);
  const rel = (b - a) / Math.max(Math.abs(a), floor);
  const tol = cl.tol == null ? 0.004 : cl.tol;
  return Math.abs(rel) < tol ? "flat" : rel > 0 ? "up" : "down";
}

export function defaultFmt(v: number) {
  return (Math.round(v * 100) / 100).toString();
}

/* ---------- planner ---------- */
export function lensWeight(ctx: LDCtx, lens?: string) {
  if (!lens || lens === "plain") return ctx.weights.plain == null ? 1 : ctx.weights.plain;
  return ctx.has(lens) ? (ctx.weights[lens] == null ? 1 : ctx.weights[lens]) : 0;
}

export function pickVariant(mv: Move, ctx: LDCtx) {
  if (!mv.variants) return -1;
  let best = -1, bw = 0;
  mv.variants.forEach((v, i) => {
    const w = lensWeight(ctx, v.lens) * (v.fit ? v.fit(ctx) : 1);
    if (w > bw + 1e-9) {
      bw = w;
      best = i;
    }
  });
  return best < 0 ? 0 : best;
}

export function realize(mv: Move, ctx: LDCtx): Omit<PlannedSentence, "score" | "parts" | "section">[] {
  const out: Omit<PlannedSentence, "score" | "parts" | "section">[] = [];
  if (ctx.marks.confused[mv.id] && mv.unpack) {
    mv.unpack(ctx).forEach((m, i) => {
      out.push({
        key: mv.id + "#u" + i, mv: mv.id, markup: m, variant: "unpacked", vi: -2, idx: i, unpacked: true,
        para: mv.para || 0, entities: entitiesIn(parse(m)), suggest: mv.suggest || [], hasUnpack: !!mv.unpack,
      } as any);
    });
    return out;
  }
  const vi = pickVariant(mv, ctx);
  const v = vi >= 0 && mv.variants ? mv.variants[vi] : null;
  const m = v ? v.say(ctx) : mv.say ? mv.say(ctx) : "";
  const arr = Array.isArray(m) ? m : [m];
  arr.forEach((s, i) => {
    if (!s) return;
    out.push({
      key: mv.id + (i ? "#" + i : ""), mv: mv.id, markup: s, variant: v ? v.lens || "plain" : "plain", vi, idx: i,
      para: mv.para || 0, entities: [], suggest: mv.suggest || [], hasUnpack: !!mv.unpack,
    } as any);
  });
  return out;
}

export function plan(cfg: LiveDocConfig, ctx: LDCtx, mem: { shown: Record<string, boolean> }, moves = cfg.moves): PlanResult {
  const res: PlanResult = { sections: {}, inspector: [] };
  for (const sec of cfg.sections) {
    const cands: { mv: Move; score: number; parts: Record<string, any> }[] = [];
    const rej: { id: string; why: string; score?: number }[] = [];
    for (const mv of moves) {
      if (mv.section !== sec.id) continue;
      let ok = false;
      try {
        ok = !mv.when || !!mv.when(ctx);
      } catch (e: any) {
        rej.push({ id: mv.id, why: "error: " + e.message });
        continue;
      }
      if (!ok) {
        rej.push({ id: mv.id, why: "not applicable here" });
        continue;
      }
      const base = typeof mv.weight === "function" ? mv.weight(ctx) : mv.weight == null ? 0.5 : mv.weight;
      const ents = mv.entities || [];
      let nov = 1;
      if (mem.shown[mv.id]) {
        if (!mv.watch || !mv.watch.length) nov = 0.3;
        else {
          let d = 0;
          for (const e of mv.watch) d = Math.max(d, Math.abs(ctx.drift(e)));
          nov = clamp(d * 6, 0.15, 1);
        }
      }
      const imp = ctx.marks.important[mv.id] || ents.some((e) => ctx.marks.entity[e]) ? 1 : 0;
      const anc = ents.some((e) => ctx.anchored[e]) ? 1 : 0;
      const foc = ctx.focus && ents.indexOf(ctx.focus) >= 0 ? 1 : 0;
      const inc = mem.shown[mv.id] ? 1 : 0;
      const conf = ctx.marks.confused[mv.id] ? 1 : 0;
      const score = base * (0.7 + 0.3 * nov) * (1 + 0.6 * imp) * (1 + 0.35 * anc) * (1 + 0.5 * foc) * (1 + 0.15 * inc) + (conf ? 0.4 : 0) + (mv.pin ? 10 : 0);
      cands.push({ mv, score, parts: { base: typeof base === "number" ? base : 0.5, novelty: nov, important: imp, tethered: anc, focus: foc, incumbent: inc, confused: conf } });
    }
    cands.sort((a, b) => b.score - a.score);
    const grp: Record<string, string> = {};
    const keep: typeof cands = [];
    for (const c of cands) {
      if (c.mv.group) {
        if (grp[c.mv.group]) {
          rej.push({ id: c.mv.id, why: 'lost group "' + c.mv.group + '" to ' + grp[c.mv.group], score: c.score });
          continue;
        }
        grp[c.mv.group] = c.mv.id;
      }
      keep.push(c);
    }
    const budget = sec.budget || 3;
    const chosen = keep.slice(0, budget);
    keep.slice(budget).forEach((c) => rej.push({ id: c.mv.id, why: "over the budget of " + budget, score: c.score }));
    chosen.sort((a, b) => (a.mv.order || 0) - (b.mv.order || 0));
    const sents: PlannedSentence[] = [];
    for (const c of chosen) {
      let outs: any[];
      try {
        outs = realize(c.mv, ctx);
      } catch (e: any) {
        rej.push({ id: c.mv.id, why: "error while wording: " + e.message });
        continue;
      }
      for (const s of outs) {
        s.markup = expandMarkup(cfg, ctx, s.markup);
        const toks = parse(s.markup);
        const final: PlannedSentence = {
          ...s,
          score: c.score,
          parts: c.parts,
          entities: entitiesIn(toks),
          section: sec.id,
        };
        if (c.mv.cls) final.cls = c.mv.cls;
        sents.push(final);
      }
    }
    res.sections[sec.id] = { sentences: sents };
    res.inspector.push({
      id: sec.id,
      title: sec.title,
      chosen: chosen.map((c) => ({ id: c.mv.id, score: c.score, parts: c.parts })),
      rejected: rej,
    });
  }
  return res;
}

/* ---------- AI fact table + sanitation ---------- */
export function fmtParam(d: any, v: any) {
  return d.fmt ? d.fmt(v) : (d.optLabels && d.optLabels[v]) || String(v);
}

function signed(e: any, v: number) {
  const s = v >= 0 ? "+" : "−";
  return s + (e.fmt || defaultFmt)(Math.abs(v));
}

export function buildFacts(cfg: LiveDocConfig, rt: { params: LDParams; p0: LDParams; ctx: LDCtx }): { id: string; text: string; kind: string }[] {
  const facts: { id: string; text: string; kind: string }[] = [];
  const c = rt.ctx;
  let n = 0;
  const add = (text: string, kind: string) => {
    const f = { id: "f" + ++n, text, kind };
    facts.push(f);
    return f;
  };
  for (const k of Object.keys(cfg.params)) {
    const d = cfg.params[k];
    const now = rt.params[k], st = rt.p0[k];
    const ch = now !== st && !(typeof now === "number" && Math.abs(now - st) < 1e-9);
    add(
      'Control "' + d.label + '" (param ' + k + "): now " + fmtParam(d, now) +
        (ch ? ", started at " + fmtParam(d, st) : ", unchanged") +
        (d.options ? "" : " (range " + fmtParam(d, d.min) + " to " + fmtParam(d, d.max) + ")"),
      "param"
    );
  }
  for (const id of Object.keys(cfg.entities)) {
    const e = cfg.entities[id];
    if (e.param) continue;
    const v = c.v(id), v0 = c.v0(id), rel = c.chg(id);
    add(
      "Quantity " + id + " (" + e.label + "): now " + c.f(id) + "; at start " + c.f(id, v0) +
        (Math.abs(rel) > 0.005 ? "; change " + L.spct(rel, 1) : "; unchanged"),
      "entity"
    );
  }
  (cfg.ai.flags ? cfg.ai.flags(c) : []).forEach((t) => add("State: " + t, "flag"));
  (cfg.ai.extra ? cfg.ai.extra(c) : []).forEach((t) => add(t, "extra"));
  for (const id of cfg.ai.headline || []) {
    const e = cfg.entities[id];
    if (!e) continue;
    try {
      const r = c.shap("ai:" + id, (d) => e.metric(d, c));
      if (r.parts.length)
        add(
          "Attribution of the change in " + id + " (" + e.label + ") since the start: total " + signed(e, r.total) + "; " +
            r.parts.map((x) => x.label + " " + signed(e, x.value)).join(", "),
          "attr"
        );
    } catch {}
  }
  const claimIds: string[] = [];
  const levers: { param: string; label: string | ((p: LDParams) => string); when?: (p: LDParams) => boolean }[] =
    cfg.levers ||
    Object.keys(cfg.params)
      .filter((k) => !cfg.params[k].options)
      .slice(0, 4)
      .map((k) => ({ param: k, label: cfg.params[k].label }));
  for (const lv of levers) {
    if (lv.when && !lv.when(rt.params)) continue;
    const d = cfg.params[lv.param];
    if (!d || d.options) continue;
    const step = Math.max(d.step ?? 1, ((d.max ?? 0) - (d.min ?? 0)) * 0.1);
    let tgt = Math.min(d.max ?? 0, Math.max(d.min ?? 0, rt.params[lv.param] + step));
    if (Math.abs(tgt - rt.params[lv.param]) < 1e-9) tgt = Math.max(d.min ?? 0, rt.params[lv.param] - step);
    const delta = Math.round((tgt - rt.params[lv.param]) * 1000) / 1000;
    const ent = (cfg.ai.headline || []).slice(0, 4);
    try {
      const st = c.what({ ...rt.params, [lv.param]: rt.params[lv.param] + delta });
      const lab = typeof lv.label === "function" ? (lv.label as any)(rt.params) : lv.label;
      add(
        "Counterfactual: if " + lab + " (param " + lv.param + ") changed by " + (delta > 0 ? "+" : "") + delta +
          " (to " + fmtParam(d, rt.params[lv.param] + delta) + "), then " +
          ent.map((id) => {
            const e = cfg.entities[id];
            return id + " goes " + c.f(id) + " to " + (e.fmt || defaultFmt)(e.metric(st, c));
          }).join("; "),
        "cf"
      );
      for (const id of ent.slice(0, 3)) {
        const cid = "c~" + lv.param + "~" + delta + "~" + id;
        const cl = resolveClaim(cfg, cid);
        if (!cl) continue;
        const truth = claimTruth(cl, rt.params, c);
        claimIds.push(cid + " (" + lab + " " + (delta > 0 ? "up" : "down") + ", effect on " + id + ": " + truth + ")");
      }
    } catch {}
  }
  if (claimIds.length) add("Testable claim ids you may use in [[?id|word]] (truth in brackets; page re-checks): " + claimIds.join("; "), "claims");
  return facts;
}

const LEX = {
  up: /\b(ris|increas|grow|climb|higher|more|up|swell|expand|longer|larger|bigger|worse|jump|gain|lengthen)/i,
  down: /\b(fall|fell|drop|decreas|declin|lower|less|down|shrink|smaller|shorter|milder|reduc|cut|fade)/i,
  flat: /\b(same|flat|unchang|nowhere|stay|stays|steady|unmoved|no change|not move|barely)/i,
};

function wordClass(w: string): string | null {
  if (LEX.flat.test(w)) return "flat";
  if (LEX.down.test(w)) return "down";
  if (LEX.up.test(w)) return "up";
  return null;
}

/** Guard between the AI writer and the page. Live slots and claims are re-derived from the model every frame. */
export function sanitize(cfg: LiveDocConfig, ctx: LDCtx, markup: string, report?: { bad: number; fixed: number; loose: number }) {
  const out = String(markup).replace(RX, (all, kind, rawId, text) => {
    const id = String(rawId).trim();
    if (kind === "#") {
      const e = cfg.entities[id];
      if (!e) {
        if (report) report.bad++;
        return text;
      }
      return "[[#" + id + "|" + ctx.f(id) + "]]";
    }
    if (kind === "?") {
      const cl = resolveClaim(cfg, id);
      if (!cl) {
        if (report) report.bad++;
        return text || "";
      }
      const truth = claimTruth(cl, ctx.p, ctx);
      const raw = text ?? "";
      const said = wordClass(raw);
      if (said === truth && raw.length < 30) return "[[?" + id + "|" + raw + "]]";
      if (report && text && said !== truth) report.fixed++;
      return "[[?" + id + "|" + cl.words[truth] + "]]";
    }
    if (kind === "+") {
      const im = (cfg.imports || []).find((x) => x.id === id);
      return im ? "[[+" + id + "|" + (text || im.title) + "]]" : text || "";
    }
    if (!cfg.entities[id]) {
      if (report) report.bad++;
      return text || "";
    }
    return "[[" + id + "|" + (text || cfg.entities[id].label) + "]]";
  });
  if (report) {
    const withoutSlots = out.replace(RX, (_a, _b, _c, t) => t);
    const nums = withoutSlots.match(/(?:^|[^\w.])(\d+(?:\.\d+)?)(?![\w])/g);
    if (nums) report.loose += nums.length;
  }
  return out;
}

/* ---------- shared formatting helpers ---------- */
export function sign(v: number, fmt: (v: number) => string) {
  return (v >= 0 ? "+" : "−") + fmt(Math.abs(v));
}
