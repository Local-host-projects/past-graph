/**
 * SVG scene builders for Live Document artifacts.
 *
 * Scenes are plain data (prims + optional handles + table) so they can be
 * produced in plain Node tests, sent across boundaries, and rendered by one
 * React SVG component. The palette follows Past Graph's paper/ink/zest theme.
 */
import type { ArtHandle, ArtScene, Prim } from "./types";
import { trimmed } from "./fmt";

export const C = {
  ink: "#201a11",
  paper: "#f5f0e4",
  card: "#fffcf3",
  zest: "#ff6320",
  zestSoft: "#ffd9c7",
  leaf: "#c8f55b",
  leafDeep: "#a5d63c",
  muted: "#6b6353",
  hair: "#d8cfbc",
  teal: "#1f8a8a",
  sky: "#3f7fd6",
  rose: "#c4547a",
  sand: "#ecdfc2",
};

export type SeriesDef = {
  points: [number, number][];
  color?: string;
  width?: number;
  dashed?: boolean;
  area?: boolean;
  label?: string;
};

export type MarkerDef = {
  x: number;
  y: number;
  color?: string;
  label?: string;
  /** label side: r = right, l = left, t = top, b = bottom */
  side?: "r" | "l" | "t" | "b";
  r?: number;
  hollow?: boolean;
};

export type GuideDef = { axis: "x" | "y"; at: number; label?: string; color?: string };

export type PlotHandle = {
  x: number;
  y?: number;
  axis?: "x" | "y";
  param: string;
  label: string;
  min: number;
  max: number;
  step: number;
  fmt?: (v: number) => string;
};

export type PlotOptions = {
  w?: number;
  h?: number;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  x: { min: number; max: number };
  y: { min: number; max: number };
  series: SeriesDef[];
  markers?: MarkerDef[];
  guides?: GuideDef[];
  handles?: PlotHandle[];
  table?: { label: string; value: string; ent?: string }[];
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  /** draw a subtle y=0 baseline even when not at the edge */
  zeroLine?: boolean;
};

function ticks(min: number, max: number, count = 4) {
  const span = max - min;
  if (!(span > 0)) return [min];
  const out: number[] = [];
  for (let i = 0; i <= count; i++) out.push(min + (span * i) / count);
  return out;
}

export function plotScene(o: PlotOptions): ArtScene {
  const W = o.w ?? 420;
  const H = o.h ?? 252;
  const L = 48;
  const R = 14;
  const T = 16;
  const B = 34;
  const pw = W - L - R;
  const ph = H - T - B;
  const x0 = o.x.min;
  const x1 = o.x.max === o.x.min ? o.x.min + 1 : o.x.max;
  const y0 = o.y.min;
  const y1 = o.y.max === o.y.min ? o.y.min + 1 : o.y.max;
  const px = (v: number) => L + ((v - x0) / (x1 - x0)) * pw;
  const py = (v: number) => T + ph - ((v - y0) / (y1 - y0)) * ph;
  const prims: Prim[] = [];

  // plot background
  prims.push({ t: "rect", x: L, y: T, w: pw, h: ph, rx: 8, fill: o.x && o.y ? "#fffcf3" : undefined, stroke: C.hair, sw: 1 });

  // grid + ticks
  const yt = ticks(y0, y1, 4);
  for (const v of yt) {
    const y = py(v);
    prims.push({ t: "line", x1: L, y1: y, x2: L + pw, y2: y, stroke: C.hair, sw: 1, dash: "2 4" });
    prims.push({
      t: "text", x: L - 6, y: y + 3.5, text: (o.yFmt || ((n: number) => trimmed(n, 1)))(v), size: 9.5, fill: C.muted, anchor: "end", mono: true,
    });
  }
  const xt = ticks(x0, x1, 4);
  for (const v of xt) {
    const x = px(v);
    prims.push({ t: "line", x1: x, y1: T, x2: x, y2: T + ph, stroke: C.hair, sw: 1, dash: "2 4" });
    prims.push({
      t: "text", x, y: T + ph + 14, text: (o.xFmt || ((n: number) => trimmed(n, 1)))(v), size: 9.5, fill: C.muted, anchor: "middle", mono: true,
    });
  }
  if (o.zeroLine && y0 < 0 && y1 > 0) {
    prims.push({ t: "line", x1: L, y1: py(0), x2: L + pw, y2: py(0), stroke: C.muted, sw: 1.2 });
  }

  // guides
  for (const g of o.guides || []) {
    const col = g.color || C.zest;
    if (g.axis === "x") {
      const x = px(g.at);
      prims.push({ t: "line", x1: x, y1: T, x2: x, y2: T + ph, stroke: col, sw: 1.4, dash: "4 4" });
      if (g.label) prims.push({ t: "text", x: Math.min(Math.max(x, L + 4), L + pw - 4), y: T + 11, text: g.label, size: 10, fill: col, anchor: x > L + pw - 60 ? "end" : "start", weight: 600 });
    } else {
      const y = py(g.at);
      prims.push({ t: "line", x1: L, y1: y, x2: L + pw, y2: y, stroke: col, sw: 1.4, dash: "4 4" });
      if (g.label) prims.push({ t: "text", x: L + 4, y: y - 3, text: g.label, size: 10, fill: col, weight: 600 });
    }
  }

  // series
  for (const s of o.series) {
    const pts = s.points.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
    if (!pts.length) continue;
    const col = s.color || C.zest;
    if (s.area) {
      const d =
        `M ${px(pts[0][0]).toFixed(1)} ${py(Math.max(y0, Math.min(y1, 0))).toFixed(1)} ` +
        pts.map((p) => `L ${px(p[0]).toFixed(1)} ${py(Math.max(y0, Math.min(y1, p[1]))).toFixed(1)}`).join(" ") +
        ` L ${px(pts[pts.length - 1][0]).toFixed(1)} ${py(Math.max(y0, Math.min(y1, 0))).toFixed(1)} Z`;
      prims.push({ t: "path", d, fill: col, opacity: 0.12, stroke: "none" });
    }
    const d = pts
      .map((p, i) => `${i ? "L" : "M"} ${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`)
      .join(" ");
    prims.push({ t: "path", d, fill: "none", stroke: col, sw: s.width ?? 2.4, dash: s.dashed ? "5 4" : undefined, linecap: "round", linejoin: "round" });
    if (s.label) {
      const last = pts[pts.length - 1];
      prims.push({ t: "text", x: Math.min(px(last[0]) + 5, L + pw - 4), y: py(last[1]) - 5, text: s.label, size: 9.5, fill: col, weight: 600, anchor: px(last[0]) > L + pw - 60 ? "end" : "start" });
    }
  }

  // markers
  for (const m of o.markers || []) {
    const mx = px(m.x);
    const my = py(m.y);
    prims.push({ t: "circle", cx: mx, cy: my, r: m.r ?? 4, fill: m.hollow ? C.card : m.color || C.ink, stroke: m.color || C.ink, sw: 1.6 });
    if (m.label) {
      const side = m.side || "r";
      const dx = side === "l" ? -7 : side === "r" ? 7 : 0;
      const dy = side === "t" ? -8 : side === "b" ? 13 : 3;
      prims.push({
        t: "text", x: mx + dx, y: my + dy, text: m.label, size: 10, fill: m.color || C.ink, weight: 650, anchor: side === "l" ? "end" : side === "r" ? "start" : "middle",
        halo: true,
      });
    }
  }

  // axis labels
  if (o.xLabel) prims.push({ t: "text", x: L + pw / 2, y: H - 3, text: o.xLabel, size: 10, fill: C.muted, anchor: "middle" });
  if (o.yLabel) prims.push({ t: "text", x: 12, y: T + ph / 2, text: o.yLabel, size: 10, fill: C.muted, anchor: "middle", rotate: -90, rotateAt: [12, T + ph / 2] });

  // handles
  const handles: ArtHandle[] = [];
  for (const hd of o.handles || []) {
    const axis = hd.axis || "x";
    const hx = px(hd.x);
    const hy = py(hd.y ?? y0 + (y1 - y0) * 0.5);
    const handle: ArtHandle = {
      id: hd.param, param: hd.param, label: hd.label, x: hx, y: hy, r: 8, drag: axis, from: axis === "x" ? { x1: L, x2: L + pw } : { y1: T + ph, y2: T },
      min: hd.min, max: hd.max, step: hd.step, fmt: hd.fmt,
    };
    handles.push(handle);
    prims.push({ t: "circle", cx: hx, cy: hy, r: 9, fill: C.zest, stroke: C.ink, sw: 1.6, handle: hd.param });
    prims.push({ t: "circle", cx: hx, cy: hy, r: 3, fill: C.card, stroke: "none", handle: hd.param });
  }

  return { w: W, h: H, title: o.title, prims, handles, table: o.table };
}

export type BarItem = { label: string; value: number; display?: string; color?: string; sub?: string };

export function barScene(o: {
  title?: string;
  items: BarItem[];
  max?: number;
  fmt?: (v: number) => string;
  table?: { label: string; value: string; ent?: string }[];
  w?: number;
}): ArtScene {
  const W = o.w ?? 420;
  const rowH = 30;
  const T = 10;
  const L = 122;
  const R = 62;
  const H = T + o.items.length * rowH + 6;
  const vals = o.items.map((i) => i.value);
  const minV = Math.min(0, ...vals);
  const maxV = o.max ?? Math.max(1e-9, ...vals);
  const span = maxV - minV || 1;
  const pw = W - L - R;
  const zeroX = L + ((0 - minV) / span) * pw;
  const prims: Prim[] = [];
  o.items.forEach((it, i) => {
    const y = T + i * rowH;
    const val = Math.max(minV, Math.min(maxV, Number.isFinite(it.value) ? it.value : 0));
    const vx = L + ((val - minV) / span) * pw;
    const bx = Math.min(zeroX, vx);
    const bw = Math.max(1.5, Math.abs(vx - zeroX));
    prims.push({ t: "text", x: L - 8, y: y + 17, text: it.label, size: 10.5, fill: C.ink, anchor: "end", weight: 550 });
    prims.push({ t: "rect", x: L, y: y + 5, w: pw, h: 17, rx: 5, fill: "#f3ecdc", stroke: "none" });
    prims.push({ t: "rect", x: bx, y: y + 5, w: bw, h: 17, rx: 5, fill: it.color || C.zest, stroke: C.ink, sw: 1.1 });
    const shown = it.display ?? (o.fmt ? o.fmt(it.value) : trimmed(it.value, 1));
    prims.push({ t: "text", x: Math.min(W - 4, Math.max(L + pw + 6, vx + 6)), y: y + 17, text: shown, size: 10.5, fill: C.ink, anchor: "start", weight: 650, mono: true });
    if (it.sub) prims.push({ t: "text", x: W - 2, y: y + 17 + 0.1, text: "", size: 1, fill: "none" });
  });
  return { w: W, h: H, title: o.title, prims, table: o.table };
}

/** Convenience: sample a function over [a,b] into plot points. */
export function sample(fn: (x: number) => number, a: number, b: number, n = 64): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    out.push([x, fn(x)]);
  }
  return out;
}

/** Convenience builders for bespoke scenes. */
export const prim = {
  rect: (x: number, y: number, w: number, h: number, extra: Partial<Prim> = {}): Prim => ({ t: "rect", x, y, w, h, ...extra }),
  circle: (cx: number, cy: number, r: number, extra: Partial<Prim> = {}): Prim => ({ t: "circle", cx, cy, r, ...extra }),
  line: (x1: number, y1: number, x2: number, y2: number, extra: Partial<Prim> = {}): Prim => ({ t: "line", x1, y1, x2, y2, ...extra }),
  text: (x: number, y: number, text: string, extra: Partial<Prim> = {}): Prim => ({ t: "text", x, y, text, ...extra }),
  path: (d: string, extra: Partial<Prim> = {}): Prim => ({ t: "path", d, ...extra }),
  poly: (points: [number, number][], extra: Partial<Prim> = {}): Prim => ({ t: "poly", points, ...extra }),
};

export function scene(w: number, h: number, prims: Prim[], extra: Partial<ArtScene> = {}): ArtScene {
  return { w, h, prims, ...extra };
}

export function linear(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}
