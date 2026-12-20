/**
 * Small reusable pieces shared by the authored live documents: scenario
 * option sets, the Shapley attribution sentence, import notes and artifact
 * tables. Keeps each doc focused on its own model and wording.
 */
import type { ArtScene, ImportDef, LDCtx, Move, PredictOption } from "./types";
import { plotScene, sample, C, type GuideDef } from "./art";
import { clamp } from "./fmt";

const compact = (v: number) => {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 10000) return `${(v / 1000).toFixed(0)}k`;
  if (a >= 1000) return `${(v / 1000).toFixed(1)}k`;
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1).replace(/\.0$/, "");
  return v.toFixed(2).replace(/\.?0+$/, "");
};

/** Plot one entity's response curve against one numeric control, with a draggable marker handle. */
export function sweepPlot(o: {
  c: LDCtx;
  xParam: string;
  yEntity: string;
  title?: string;
  xLabel?: string;
  yLabel?: string;
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  n?: number;
  guides?: GuideDef[];
  yMin?: number;
  yMax?: number;
  tableIds?: string[];
  markerLabel?: string;
  color?: string;
}): ArtScene {
  const c = o.c;
  const d = c.cfg.params[o.xParam];
  const ent = c.cfg.entities[o.yEntity];
  const min = d?.min ?? 0;
  const max = d?.max ?? 1;
  const hi = max > min ? max : min + 1;
  const cur = Number(c.p[o.xParam]);
  const fn = (x: number) => {
    try {
      return ent.metric(c.what({ ...c.p, [o.xParam]: x }), c);
    } catch {
      return 0;
    }
  };
  const pts = sample(fn, min, hi, o.n ?? 60).filter((p) => Number.isFinite(p[1]));
  const curY = Number.isFinite(c.v(o.yEntity)) ? c.v(o.yEntity) : 0;
  const vals = pts.map((p) => p[1]).concat([curY]);
  let y0 = o.yMin ?? Math.min(...vals);
  let y1 = o.yMax ?? Math.max(...vals);
  if (o.yMin == null && y0 > 0) y0 = 0;
  if (o.yMin == null && y1 < 0) y1 = 0;
  if (y1 - y0 < 1e-9) y1 = y0 + 1;
  const pad = (y1 - y0) * 0.08;
  if (o.yMax == null) y1 += pad;
  if (o.yMin == null && y0 < 0) y0 -= pad;
  const ids = o.tableIds ?? [o.yEntity, ...(c.cfg.naive || []).filter((x) => x !== o.yEntity)];
  return plotScene({
    title: o.title,
    x: { min, max: hi },
    y: { min: y0, max: y1 },
    xLabel: o.xLabel ?? d?.label,
    yLabel: o.yLabel ?? ent.label,
    xFmt: o.xFmt ?? compact,
    yFmt: o.yFmt ?? compact,
    series: [{ points: pts, color: o.color || C.zest, width: 2.6 }],
    markers: [{ x: Math.min(hi, Math.max(min, cur)), y: curY, color: C.ink, r: 5, label: o.markerLabel ?? `now ${c.f(o.yEntity)}`, side: "t" }],
    guides: o.guides,
    handles: d && !d.options
      ? [{ x: Math.min(hi, Math.max(min, cur)), y: curY, param: o.xParam, label: d.label, min, max: hi, step: d.step ?? (hi - min) / 100, fmt: d.fmt }]
      : undefined,
    table: tableOf(c, ids),
  });
}

/** Clamp helper exported for doc models. */
export { clamp };

export function dirOpts(
  threshold = 0.02,
  labels: { up: string; down: string; flat: string } = { up: "Rises", down: "Falls", flat: "Barely moves" }
): PredictOption[] {
  return [
    { id: "up", label: labels.up, test: (d) => d > threshold },
    { id: "flat", label: labels.flat, test: (d) => Math.abs(d) <= threshold },
    { id: "down", label: labels.down, test: (d) => d < -threshold },
  ];
}

/** Scenario option for a percentage-like quantity where "after" matters more than change. */
export function levelOpts(tests: { id: string; label: string; test: (after: number, d: number, before: number) => boolean }[]): PredictOption[] {
  return tests.map((t) => ({ id: t.id, label: t.label, test: (d, after, before) => t.test(after, d, before) }));
}

/** Shapley attribution sentence for a chosen entity. */
export function shapMove(entityId: string, labelFor: (id: string) => string, weight = 1.05): Move {
  return {
    id: "shap." + entityId,
    section: "drivers",
    group: "shap",
    weight,
    order: 4,
    watch: [entityId],
    entities: [entityId],
    when: (c) => c.moved && Math.abs(c.chg(entityId)) > 0.004,
    say: (c) => {
      const r = c.shap("attr:" + entityId, (s: any) => c.cfg.entities[entityId].metric(s, c));
      if (!r.parts.length) return "";
      const sum = r.parts.reduce((a: number, p: any) => a + Math.abs(p.value), 0) || 1;
      const top = [...r.parts].sort((a: any, b: any) => Math.abs(b.value) - Math.abs(a.value)).filter((p: any) => Math.abs(p.value) > sum * 0.02);
      if (!top.length) return "";
      const lead = top[0];
      const others = top.slice(1);
      const total = r.total;
      if (Math.abs(total) < Math.abs(lead.value) * 0.15) {
        return `The moves you made pull [[${entityId}|${c.cfg.entities[entityId].label}]] in different directions and nearly cancel out. On its own, ${labelFor(lead.id)} accounts for the largest push (${c.n(entityId, c.v(entityId))} now, ${c.f(entityId, c.v0(entityId))} at the start).`;
      }
      let s = `Of the change in [[${entityId}|${c.cfg.entities[entityId].label}]] since the start, `;
      if (others.length === 0) s += `all of it comes from ${labelFor(lead.id)}.`;
      else {
        s += `${labelFor(lead.id)} contributes ${Math.round((Math.abs(lead.value) / sum) * 100)}% and ${others
          .map((p) => `${labelFor(p.id)} ${Math.round((Math.abs(p.value) / sum) * 100)}%`)
          .join(", ")}.`;
      }
      const against = top.filter((p) => p.value * total < 0);
      if (against.length) s += ` ${labelFor(against[0].id)} is pulling in the opposite direction.`;
      return s;
    },
    unpack: () => [
      "Several controls interact, so the page re-runs the model once for every combination of the changes you made and shares the interaction out fairly. The contributions add up to the whole change.",
    ],
  };
}

export function tableOf(c: LDCtx, ids: string[]) {
  return ids
    .filter((id) => c.cfg.entities[id])
    .map((id) => ({ label: c.cfg.entities[id].label, value: c.f(id), ent: id }));
}

/** Build a four-level import note: gist → detail → worked example → live readout. */
export function noteImport(o: {
  id: string;
  title: string;
  source: string;
  gist: string;
  detail: string;
  worked: (c: LDCtx) => string;
  liveIds: string[];
  lens?: string;
}): ImportDef {
  return {
    id: o.id,
    title: o.title,
    source: o.source,
    gist: o.gist,
    lens: o.lens || o.id,
    keys: o.title.toLowerCase().split(/\s+/),
    levels: [
      () => o.gist,
      () => o.detail,
      (c) => o.worked(c),
      (c) =>
        `Live from the model: ${o.liveIds
          .filter((id) => c.cfg.entities[id])
          .map((id) => `${c.cfg.entities[id].label} is ${c.f(id)}`)
          .join("; ")}.`,
    ],
  };
}

export function noteImportKeys(extraKeys: string[]) {
  return extraKeys;
}

/** Common claim for quantities where words "rise / fall / stay about the same" read naturally. */
export function dirWhy(text: string) {
  return () => text;
}
