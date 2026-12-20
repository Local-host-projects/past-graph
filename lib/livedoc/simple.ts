/**
 * defineDoc — the compact authoring wrapper used by Past Graph's 50 live
 * documents. A document supplies a pure model `(params) → numbers`, entity
 * labels/formats, rules-engine moves, claims, scenarios, imports and an SVG
 * artifact. Everything else (context, planner, sanitizer, inverse solving) is
 * supplied by the shared runtime in engine.ts / core.ts.
 */
import type {
  ArtScene,
  ClaimDef,
  ControlDef,
  EntityDef,
  FactorDef,
  ImportDef,
  LDCtx,
  LDParams,
  LDState,
  LeverDef,
  LiveDocConfig,
  Move,
  ParamDef,
  ScenarioDef,
  SectionDef,
} from "./types";

export type SimpleEntity = {
  label: string;
  fmt: (v: number, c?: any) => string;
  parse?: (text: string, c?: any) => number;
  param?: string;
  kind?: string;
};

export type SimpleClaim = {
  id: string;
  label?: string;
  words?: Record<string, string>;
  options?: string[];
  tol?: number;
  floor?: number;
  mod: (p: LDParams) => LDParams;
  measure: (p: LDParams, s: LDState, c?: any) => number;
  fmt?: (v: number, c?: any) => string;
  run?: (a: number, b: number, c: any) => string;
  why?: (c: any, truth: string) => string;
};

export type SimpleDocSpec = {
  slug: string;
  title: string;
  subject: string;
  topic: string;
  subtitle: string;
  blurb: string;
  about: string;
  params: Record<string, ParamDef>;
  model: (p: LDParams) => LDState;
  entities: Record<string, SimpleEntity>;
  moves: Move[];
  claims?: SimpleClaim[];
  imports?: ImportDef[];
  scenarios?: ScenarioDef[];
  levers?: LeverDef[];
  sideEffects?: string[];
  controls?: ControlDef[];
  factors?: FactorDef[];
  sections?: SectionDef[];
  artifact: (s: LDState, c: LDCtx) => ArtScene;
  naive?: string[];
  lenses?: Record<string, string>;
  ai?: { headline?: string[]; flags?: (c: any) => string[]; extra?: (c: any) => string[]; keywords?: Record<string, string[]>; guide?: Record<string, string> };
  startImports?: string[];
};

export const DEFAULT_SECTIONS: SectionDef[] = [
  { id: "now", title: "Right now", budget: 4, kicker: "What the model is doing with the controls where they stand" },
  { id: "drivers", title: "What's driving it", budget: 4, kicker: "The mechanism behind those numbers" },
  { id: "whatif", title: "What if…", budget: 3, kicker: "Counterfactuals the model can check for itself" },
];

export const DEFAULT_WORDS = { up: "rise", down: "fall", flat: "stay about the same" };

export function defineDoc(spec: SimpleDocSpec): LiveDocConfig {
  const claims: ClaimDef[] = (spec.claims || []).map((cl) => {
    const fmt = cl.fmt;
    const run =
      cl.run ||
      (fmt
        ? (a: number, b: number, c: any) => `${cl.label || cl.id}: ${fmt(a, c)} to ${fmt(b, c)}.`
        : undefined);
    return {
      id: cl.id,
      label: cl.label || cl.id,
      words: cl.words || DEFAULT_WORDS,
      options: cl.options || ["up", "down", "flat"],
      tol: cl.tol,
      floor: cl.floor,
      mod: cl.mod,
      measure: (p, c) => cl.measure(p, spec.model(p), c),
      run,
      why: cl.why,
    };
  });

  const entities: Record<string, EntityDef> = {};
  for (const [id, e] of Object.entries(spec.entities)) {
    entities[id] = {
      label: e.label,
      metric: (s: LDState) => (typeof s?.[id] === "number" ? s[id] : 0),
      fmt: e.fmt,
      parse: e.parse,
      param: e.param,
      kind: e.kind,
    };
  }

  const params = spec.params;
  const factors: FactorDef[] =
    spec.factors ||
    Object.keys(params).map((k) => ({ id: k, label: params[k].label, keys: [k] }));

  const controls: ControlDef[] =
    spec.controls ||
    Object.keys(params).map((k) => ({
      param: k,
      when: params[k].when ? (p) => !!params[k].when!(p) : undefined,
    }));

  const levers: LeverDef[] =
    spec.levers ||
    Object.keys(params)
      .filter((k) => !params[k].options)
      .map((k) => ({ param: k, label: params[k].label, when: params[k].when }));

  return {
    slug: spec.slug,
    subject: spec.subject,
    topic: spec.topic,
    title: spec.title,
    subtitle: spec.subtitle,
    blurb: spec.blurb,
    about: spec.about,
    params,
    factors,
    derive: (p) => spec.model(p),
    what: (p) => spec.model(p),
    base: (p0) => spec.model(p0),
    entities,
    naive: spec.naive || Object.keys(entities).slice(0, 8),
    levers,
    sideEffects: spec.sideEffects || Object.keys(entities).filter((k) => !entities[k].param),
    controls,
    sections: spec.sections || DEFAULT_SECTIONS,
    moves: spec.moves,
    claims,
    imports: spec.imports || [],
    startImports: spec.startImports || [],
    lenses: spec.lenses || { plain: "Plain", ...Object.fromEntries((spec.imports || []).map((im) => [im.id, im.title])) },
    scenarios: spec.scenarios || [],
    artifact: (s, c) => spec.artifact(s, c),
    ai: {
      about: spec.about,
      headline: spec.ai?.headline || Object.keys(entities).slice(0, 3),
      flags: spec.ai?.flags,
      extra: spec.ai?.extra,
      keywords: spec.ai?.keywords,
      guide: spec.ai?.guide,
    },
  };
}

/** Shorthand param builders used by doc files. */
export const P = {
  num: (label: string, value: number, min: number, max: number, step: number, fmt?: (v: number) => string, extra: Partial<ParamDef> = {}): ParamDef => ({
    label,
    value,
    min,
    max,
    step,
    fmt,
    ...extra,
  }),
  opt: (label: string, value: string, options: string[], optLabels?: Record<string, string>, extra: Partial<ParamDef> = {}): ParamDef => ({
    label,
    value,
    options,
    optLabels,
    ...extra,
  }),
};
