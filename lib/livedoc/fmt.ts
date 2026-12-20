/**
 * Number formatting helpers shared by Live Document configs.
 * Kept tiny and dependency-free so docs stay short and readable.
 */

const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function trimmed(v: number, d = 1) {
  if (!Number.isFinite(v)) return "—";
  const f = Math.pow(10, d);
  const r = Math.round(v * f) / f;
  if (Math.abs(r) >= 1000) return (d >= 2 ? nf2 : d === 1 ? nf1 : nf0).format(r);
  return d >= 2 ? r.toFixed(2) : String(r);
}

/** Fixed decimal places with a unit, e.g. unit("m", 1) → "12.4 m". */
export const unit = (suffix: string, d = 1) => (v: number) => `${trimmed(v, d)}${suffix ? " " + suffix : ""}`;

/** Locale number with up to d decimals. */
export const num = (d = 0, suffix = "") => (v: number) => `${(d === 0 ? nf0 : d === 1 ? nf1 : nf2).format(v)}${suffix ? " " + suffix : ""}`;

/** Fraction (0–1) shown as a percentage. */
export const pct = (d = 0) => (v: number) => `${(v * 100).toFixed(d)}%`;
/** Already-percentage quantity. */
export const pctPlain = (d = 0) => (v: number) => `${v.toFixed(d)}%`;
export const signedPct = (d = 0) => (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(d)}%`;

/** Nigerian naira, compact for big numbers. */
export const naira = (d = 0) => (v: number) => {
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1_000_000) return `${sign}₦${trimmed(a / 1_000_000, 1)}m`;
  if (a >= 100_000) return `${sign}₦${trimmed(a / 1000, 0)}k`;
  if (a >= 1000) return `${sign}₦${trimmed(a / 1000, 1)}k`;
  return `${sign}₦${trimmed(a, d)}`;
};

export const nairaFull = (v: number) => `₦${nf0.format(v)}`;

/** Degrees. */
export const deg = (d = 0) => (v: number) => `${v.toFixed(d)}°`;

/** Read a number out of a formatted string ("₦12.5k", "40%", "1,200 m"). */
export function parseNum(text: string): number {
  const s = String(text).trim().replace(/−/g, "-").replace(/,/g, "");
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return NaN;
  let v = parseFloat(m[0]);
  if (/k\b/i.test(s)) v *= 1_000;
  if (/m\b/i.test(s) && !/m(?:m|ol|s|g|A|Pa|V|W|J|³|²)/.test(s)) v *= 1_000_000;
  return v;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
