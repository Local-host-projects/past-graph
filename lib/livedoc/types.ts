/**
 * Native Live Document runtime types.
 *
 * The supplied livedoc-v1/v2 prototypes are the definition of the behaviour;
 * this module is the type contract for Past Graph's rebuild. Nothing here
 * touches the DOM so models, planners and tests can run in plain Node.
 */

export type LDValue = number | string;
export type LDParams = Record<string, any>;
export type LDState = any;

export type ParamDef = {
  value: LDValue;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  kind?: string;
  options?: string[];
  optLabels?: Record<string, string>;
  fmt?: (v: any) => string;
  /** UI hint: show the control only when this holds */
  when?: (p: LDParams) => boolean;
};

export type EntityDef = {
  label: string;
  metric: (s: LDState, c: any) => number;
  fmt?: (v: number, c?: any) => string;
  parse?: (text: string, c?: any) => number;
  /** when set, editing this number moves the parameter directly */
  param?: string;
  /** optional custom inversion evaluator */
  inv?: (p: LDParams, c: any) => number;
  kind?: string;
};

export type FactorDef = { id: string; label: string; keys: string[] };

export type ClaimTruth = "up" | "down" | "flat";

export type ClaimDef = {
  id: string;
  label?: string;
  words: Record<string, string>;
  options?: string[];
  tol?: number;
  floor?: number;
  mod: (p: LDParams) => LDParams;
  measure: (p: LDParams, c: any) => number;
  run?: (a: number, b: number, c: any) => string;
  why?: (c: any, truth: string) => string;
};

export type ClaimSpec = {
  id: string;
  /** generic experiment: move param by delta (number or option string) */
  param?: string;
  delta?: number | string;
  entity?: string;
  words?: Record<string, string>;
  tol?: number;
  floor?: number;
  why?: (c: any, truth: string) => string;
  run?: (a: number, b: number, c: any) => string;
  /** custom experiment (then param/delta/entity are unused) */
  custom?: Omit<ClaimDef, "id" | "words" | "options"> & { words?: Record<string, string> };
  /** sentence in the what-if section (omit to skip a move) */
  say?: (c: any) => string;
  weight?: number;
  order?: number;
  para?: number;
  entities?: string[];
  group?: string;
  section?: string;
};

export type MoveVariant = {
  lens?: string;
  fit?: (c: any) => number;
  say: (c: any) => string | string[];
};

export type Move = {
  id: string;
  section: string;
  group?: string;
  when?: (c: any) => boolean;
  weight?: number | ((c: any) => number);
  order?: number;
  para?: number;
  watch?: string[];
  entities?: string[];
  suggest?: string[];
  variants?: MoveVariant[];
  say?: (c: any) => string | string[];
  unpack?: (c: any) => string[];
  pin?: boolean;
  cls?: string;
};

export type ImportDef = {
  id: string;
  title: string;
  source?: string;
  keys: string[];
  gist?: string;
  lens?: string;
  levels: ((c: any) => string | string[])[];
};

export type PredictOption = {
  id: string;
  label: string;
  test: (d: number, after: number, before: number) => boolean;
};

export type PredictQuestion = {
  id: string;
  q: string;
  entity: string;
  opts: PredictOption[];
  why?: (c: any, pr?: any) => string;
};

export type ScenarioDef = {
  id: string;
  label: string;
  hint?: string;
  mod: (p: LDParams) => LDParams;
  predict?: PredictQuestion[];
};

export type SectionDef = { id: string; title: string; budget?: number; kicker?: string };

export type ControlDef = { param: string; ent?: string; when?: (p: LDParams) => boolean };

export type LeverDef = { param: string; label: string | ((p: LDParams) => string); when?: (p: LDParams) => boolean };

export type Prim = {
  t: "rect" | "circle" | "line" | "path" | "poly" | "text" | "arrow";
  [key: string]: any;
};

export type ArtHandle = {
  id: string;
  param: string;
  label: string;
  x: number;
  y: number;
  r?: number;
  drag: "x" | "y";
  from: { x1: number; x2: number } | { y1: number; y2: number };
  min: number;
  max: number;
  step: number;
  fmt?: (v: number) => string;
};

export type ArtScene = {
  w: number;
  h: number;
  title?: string;
  prims: Prim[];
  handles?: ArtHandle[];
  table?: { label: string; value: string; ent?: string }[];
};

export type AIConfig = {
  about: string;
  headline?: string[];
  guide?: Record<string, string>;
  flags?: (c: any) => string[];
  extra?: (c: any) => string[];
  keywords?: Record<string, string[]>;
};

export type LDCtx = {
  cfg: LiveDocConfig;
  p: LDParams;
  p0: LDParams;
  s: LDState;
  b: LDState;
  prev: LDState | null;
  t: number;
  L: any;
  marks: { important: Record<string, number>; entity: Record<string, number>; confused: Record<string, number> };
  anchored: Record<string, number>;
  focus: string | null;
  weights: Record<string, number>;
  preds: any[];
  tethers: { a: string; b: string; auto?: boolean }[];
  claims: Record<string, ClaimDef>;
  moved: boolean;
  v: (id: string) => number;
  v0: (id: string) => number;
  vp: (id: string) => number;
  f: (id: string, val?: number) => string;
  chg: (id: string) => number;
  dlt: (id: string) => number;
  drift: (id: string) => number;
  e: (id: string, text?: string) => string;
  n: (id: string, val?: number) => string;
  term: (id: string, text?: string) => string;
  claim: (id: string) => string;
  imp: (id: string) => boolean;
  has: (id: string) => boolean;
  what: (p: LDParams) => LDState;
  withP: (mod: LDParams) => LDState;
  shap: (key: string, fn: (s: LDState, p: LDParams) => number) => { parts: { id: string; label: string; value: number }[]; total: number };
  memo: <T>(key: string, fn: () => T) => T;
  ghost?: LDState | null;
};

export type LiveDocConfig = {
  slug: string;
  subject: string;
  topic: string;
  title: string;
  subtitle?: string;
  blurb?: string;
  about: string;
  params: Record<string, ParamDef>;
  factors: FactorDef[];
  derive: (p: LDParams, rt?: any) => LDState;
  what: (p: LDParams, c?: any) => LDState;
  base?: (p0: LDParams, rt?: any) => LDState;
  entities: Record<string, EntityDef>;
  naive?: string[];
  levers?: LeverDef[];
  sideEffects?: string[];
  controls: ControlDef[];
  sections: SectionDef[];
  moves: Move[];
  claims: ClaimDef[];
  imports: ImportDef[];
  startImports?: string[];
  lenses?: Record<string, string>;
  scenarios: ScenarioDef[];
  artifact: (s: LDState, c: LDCtx, ghost: LDState | null) => ArtScene;
  ai: AIConfig;
  onParams?: (p: LDParams, changed: LDParams, rt: any) => void;
  onScenario?: (sc: ScenarioDef, S: any, rt: any) => void;
  onResolved?: (pr: any, rt: any) => void;
  onReset?: (rt: any) => void;
};

export type PlannedSentence = {
  key: string;
  mv: string;
  markup: string;
  variant: string;
  vi: number;
  idx: number;
  para: number;
  score: number;
  parts: Record<string, any>;
  entities: string[];
  suggest: string[];
  hasUnpack: boolean;
  unpacked?: boolean;
  section: string;
  cls?: string;
  pinned?: boolean;
  citeLabels?: string[];
  fromLabels?: string[];
  citeIds?: string[];
  fromIds?: string[];
};

export type PlanSection = { sentences: PlannedSentence[] };

export type PlanResult = {
  sections: Record<string, PlanSection>;
  inspector: {
    id: string;
    title: string;
    chosen: { id: string; score: number; parts: Record<string, any> }[];
    rejected: { id: string; why: string; score?: number }[];
  }[];
};
