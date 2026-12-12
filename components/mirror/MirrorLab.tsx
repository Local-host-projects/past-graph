"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/* ------------------------------------------------------------------ */
/* Model and deterministic readout                                     */
/* ------------------------------------------------------------------ */

type Model = { angle: number; speed: number; gravity: number };

const START: Model = { angle: 45, speed: 40, gravity: 9.8 };

type Physics = {
  vx: number;
  vy: number;
  range: number;
  apex: number;
  flight: number;
  apexTime: number;
};

function physicsOf(model: Model): Physics {
  const rad = (model.angle * Math.PI) / 180;
  const vx = model.speed * Math.cos(rad);
  const vy = model.speed * Math.sin(rad);
  const g = Math.max(0.2, model.gravity);
  const flight = (2 * vy) / g;
  return {
    vx,
    vy,
    range: (model.speed * model.speed * Math.sin(2 * rad)) / g,
    apex: (vy * vy) / (2 * g),
    flight,
    apexTime: vy / g,
  };
}

function readoutSentences(model: Model): string[] {
  const p = physicsOf(model);
  return [
    `The launcher fires at ${model.angle.toFixed(0)}° with a speed of ${model.speed.toFixed(0)} m/s under gravity ${model.gravity.toFixed(1)} m/s².`,
    `The shot lands ${p.range.toFixed(1)} m away after ${p.flight.toFixed(2)} s in the air.`,
    `It peaks at ${p.apex.toFixed(1)} m above the launch line at ${p.apexTime.toFixed(2)} s.`,
    `The velocity splits into ${p.vx.toFixed(1)} m/s across and ${p.vy.toFixed(1)} m/s up.`,
  ];
}

/* ------------------------------------------------------------------ */
/* Claim and command checks                                            */
/* ------------------------------------------------------------------ */

type ClaimStatus = "true" | "false" | "untestable" | "command";
type Claim = {
  status: ClaimStatus;
  evidence: string;
  command?: { field: "angle" | "speed" | "gravity"; value: number };
};

function near(actual: number, said: number, tolerance = 0.65) {
  return Math.abs(actual - said) <= Math.max(tolerance, Math.abs(actual) * 0.02);
}

function checkClaim(text: string, model: Model): Claim {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length < 4) {
    return { status: "untestable", evidence: "Write a proposition with a measurable quantity." };
  }

  const command = (field: "angle" | "speed" | "gravity") => {
    const patterns: Record<typeof field, RegExp> = {
      angle: /(?:set|make|move|change|put)\s+(?:the\s+)?angle\s+(?:to\s+)?(\d+(?:\.\d+)?)/i,
      speed: /(?:set|make|move|change|put)\s+(?:the\s+)?speed\s+(?:to\s+)?(\d+(?:\.\d+)?)/i,
      gravity: /(?:set|make|move|change|put)\s+(?:the\s+)?gravity\s+(?:to\s+)?(\d+(?:\.\d+)?)/i,
    };
    const match = clean.match(patterns[field]);
    if (!match) return null;
    const value = Number(match[1]);
    if (!Number.isFinite(value)) return null;
    return { field, value };
  };

  for (const field of ["angle", "speed", "gravity"] as const) {
    const found = command(field);
    if (found) {
      return {
        status: "command",
        evidence: `This is a command (“${found.field} = ${found.value}”), not a claim. It changes nothing until you apply it.`,
        command: found,
      };
    }
  }

  const p = physicsOf(model);
  const lower = clean.toLowerCase();

  const angleMatch = clean.match(/(-?\d+(?:\.\d+)?)\s*(?:°|degrees?)/i);
  if (angleMatch && /angle|peak|maximum|maximi[sz]e|greatest|range/.test(lower)) {
    const said = Number(angleMatch[1]);
    const ok = near(model.angle, said);
    return {
      status: ok ? "true" : "false",
      evidence: ok
        ? `The artifact is at ${model.angle.toFixed(0)}°, so the sentence matches it.`
        : `The artifact is at ${model.angle.toFixed(0)}°, not ${said}°. The claim is false; the readout stays true to the artifact.`,
    };
  }

  const rangeMatch = clean.match(/(-?\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)\b/i);
  if (rangeMatch && /range|lands?|distance|far/.test(lower)) {
    const said = Number(rangeMatch[1]);
    const ok = near(p.range, said, 0.8);
    return {
      status: ok ? "true" : "false",
      evidence: `Range = v²·sin(2θ)/g = ${p.range.toFixed(2)} m for ${model.angle.toFixed(0)}° at ${model.speed.toFixed(0)} m/s. The claim says ${said} m.`,
    };
  }

  if (rangeMatch && /peak|height|high|apex/.test(lower)) {
    const said = Number(rangeMatch[1]);
    const ok = near(p.apex, said, 0.5);
    return {
      status: ok ? "true" : "false",
      evidence: `Apex = (v·sinθ)²/(2g) = ${p.apex.toFixed(2)} m. The claim says ${said} m.`,
    };
  }

  const timeMatch = clean.match(/(-?\d+(?:\.\d+)?)\s*(?:s|secs?|seconds?)\b/i);
  if (timeMatch && /flight|air|time|lasts?/.test(lower)) {
    const said = Number(timeMatch[1]);
    const ok = near(p.flight, said, 0.08);
    return {
      status: ok ? "true" : "false",
      evidence: `Flight = 2·v·sinθ/g = ${p.flight.toFixed(2)} s. The claim says ${said} s.`,
    };
  }

  if (rangeMatch && /across|horizontal|component/.test(lower)) {
    const said = Number(rangeMatch[1]);
    const ok = near(p.vx, said, 0.4);
    return {
      status: ok ? "true" : "false",
      evidence: `Horizontal component = v·cosθ = ${p.vx.toFixed(2)} m/s. The claim says ${said} m/s.`,
    };
  }

  return {
    status: "untestable",
    evidence:
      "No quantity was recognised. Name a quantity and its unit — range in m, apex in m, flight in s, or an angle in ° — then check again.",
  };
}

/* ------------------------------------------------------------------ */
/* Word diff for the “settles and highlights” behaviour                */
/* ------------------------------------------------------------------ */

type Token = { text: string; changed: boolean };

function diffWords(previous: string, next: string): Token[] {
  const a = previous.split(" ");
  const b = next.split(" ");
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const kept = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      kept.add(j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return b.map((text, index) => ({ text, changed: !kept.has(index) }));
}

/* ------------------------------------------------------------------ */
/* Portal + pull types                                                 */
/* ------------------------------------------------------------------ */

type Pull = {
  id: string;
  title: string;
  extract: string;
  url: string;
  thumbnail: string | null;
  retrievedAt: string;
};

type Portal = {
  kind: "artifact" | "image" | "source" | "explanation";
  title: string;
  body: string;
  image?: string | null;
  url?: string;
};

type Anchor = {
  id: string;
  para: number;
  quote: string;
  portal: Portal;
  createdAt: string;
};

const ANCHOR_KEY = "pg_mirror_anchors";

function uid() {
  try {
    return crypto.randomUUID();
  } catch {
    return `m${Date.now()}${Math.floor(Math.random() * 9999)}`;
  }
}

function firstSentence(text: string) {
  const match = text.match(/^.*?[.!?](?:\s|$)/);
  return (match?.[0] ?? text).trim().slice(0, 240);
}

function short(text: string, max = 22) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/* ------------------------------------------------------------------ */
/* Artifact                                                            */
/* ------------------------------------------------------------------ */

function Artifact({
  model,
  compact = false,
  flash = false,
}: {
  model: Model;
  compact?: boolean;
  flash?: boolean;
}) {
  const p = physicsOf(model);
  const W = 660;
  const H = compact ? 260 : 340;
  const left = 56;
  const right = W - 30;
  const ground = H - 48;
  const top = 24;
  const rangeMax = Math.max(8, p.range * 1.14);
  const heightMax = Math.max(5, p.apex * 1.32);
  const x = (metres: number) => left + (metres / rangeMax) * (right - left);
  const y = (metres: number) => ground - (metres / heightMax) * (ground - top);
  const steps = 44;
  const pts = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (p.flight * i) / steps;
    const xm = p.vx * t;
    const ym = p.vy * t - 0.5 * model.gravity * t * t;
    return `${x(xm).toFixed(1)},${y(Math.max(0, ym)).toFixed(1)}`;
  });
  const apexX = x(p.vx * p.apexTime);
  const apexY = y(p.apex);
  const rad = (model.angle * Math.PI) / 180;
  const arcR = compact ? 30 : 40;
  const arcEndX = left + Math.cos(rad) * arcR;
  const arcEndY = ground - Math.sin(rad) * arcR;

  return (
    <svg
      className={`mirror-artifact-svg ${flash ? "is-flash" : ""}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Projectile trajectory: ${model.angle} degrees at ${model.speed} metres per second, range ${p.range.toFixed(1)} metres, apex ${p.apex.toFixed(1)} metres`}
    >
      <defs>
        <linearGradient id="mirror-ground" x1="0" x2="1">
          <stop offset="0" stopColor="#e6dcc6" />
          <stop offset="1" stopColor="#f5f0e4" />
        </linearGradient>
        <linearGradient id="mirror-arc" x1="0" x2="1">
          <stop offset="0" stopColor="#ff6320" />
          <stop offset="0.6" stopColor="#1d5c4a" />
          <stop offset="1" stopColor="#20362c" />
        </linearGradient>
      </defs>
      {Array.from({ length: 7 }, (_, i) => {
        const gx = left + ((right - left) * i) / 6;
        return <line key={`v${i}`} x1={gx} y1={top} x2={gx} y2={ground} stroke="rgba(32,26,17,0.08)" strokeWidth="1" />;
      })}
      {Array.from({ length: 4 }, (_, i) => {
        const gy = top + ((ground - top) * i) / 3;
        return <line key={`h${i}`} x1={left} y1={gy} x2={right} y2={gy} stroke="rgba(32,26,17,0.08)" strokeWidth="1" />;
      })}
      <rect x={left} y={ground} width={right - left} height={14} fill="url(#mirror-ground)" rx="4" />
      <line x1={left} y1={ground} x2={right} y2={ground} stroke="rgba(32,26,17,0.55)" strokeWidth="1.5" />
      <polyline points={pts.join(" ")} fill="none" stroke="url(#mirror-arc)" strokeWidth={compact ? 3 : 4} strokeLinecap="round" />
      <circle cx={x(p.range)} cy={ground} r={compact ? 4 : 5} fill="#ff6320" />
      <circle cx={apexX} cy={apexY} r={compact ? 3 : 4} fill="#1d5c4a" />
      {!compact && (
        <>
          <line x1={apexX} y1={apexY} x2={apexX} y2={ground} stroke="rgba(29,92,74,0.45)" strokeDasharray="4 4" />
          <text x={apexX + 8} y={apexY - 8} fontSize="12" fill="#1d5c4a" fontFamily="var(--font-spline), monospace">
            apex {p.apex.toFixed(1)} m
          </text>
          <text x={x(p.range) + 8} y={ground - 10} fontSize="12" fill="#b8451a" fontFamily="var(--font-spline), monospace" textAnchor="end">
            range {p.range.toFixed(1)} m
          </text>
        </>
      )}
      {/* launcher + angle arc */}
      <rect x={left - 18} y={ground - 8} width={30} height={14} rx="5" fill="#20362c" />
      <line x1={left} y1={ground} x2={arcEndX} y2={arcEndY} stroke="#20362c" strokeWidth={compact ? 2 : 2.5} />
      <path
        d={`M ${left + arcR * 0.6} ${ground} A ${arcR * 0.6} ${arcR * 0.6} 0 0 0 ${left + Math.cos(rad) * arcR * 0.6} ${ground - Math.sin(rad) * arcR * 0.6}`}
        fill="none"
        stroke="#ff6320"
        strokeWidth="2"
      />
      <text x={left + 10} y={ground - 12} fontSize="11" fill="#20362c" fontFamily="var(--font-spline), monospace">
        {model.angle.toFixed(0)}°
      </text>
      {!compact && (
        <>
          <line x1={left} y1={ground - 52} x2={left + p.vx * 2.2} y2={ground - 52} stroke="#1d5c4a" strokeWidth="2.5" markerEnd="url(#mirror-arrow-x)" />
          <line x1={left} y1={ground - 52} x2={left} y2={ground - 52 - p.vy * 2.2} stroke="#ff6320" strokeWidth="2.5" markerEnd="url(#mirror-arrow-y)" />
          <text x={left + 4} y={ground - 58} fontSize="10" fill="#1d5c4a" fontFamily="var(--font-spline), monospace">
            vx {p.vx.toFixed(1)}
          </text>
          <text x={left + 4} y={ground - 58 - p.vy * 1.4} fontSize="10" fill="#b8451a" fontFamily="var(--font-spline), monospace">
            vy {p.vy.toFixed(1)}
          </text>
        </>
      )}
      <defs>
        <marker id="mirror-arrow-x" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
          <path d="M0,0 L6,3.5 L0,7 z" fill="#1d5c4a" />
        </marker>
        <marker id="mirror-arrow-y" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
          <path d="M0,0 L6,3.5 L0,7 z" fill="#ff6320" />
        </marker>
      </defs>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function MirrorLab() {
  const [model, setModel] = useState<Model>(START);
  const [settled, setSettled] = useState<Model>(START);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [skippedGate, setSkippedGate] = useState(false);
  const [claimDraft, setClaimDraft] = useState("");
  const [claim, setClaim] = useState<Claim | null>(null);
  const [flashWords, setFlashWords] = useState(false);
  const [prevSentences, setPrevSentences] = useState<string[]>(() => readoutSentences(START));
  const [pulls, setPulls] = useState<Pull[]>([]);
  const [query, setQuery] = useState("projectile motion");
  const [results, setResults] = useState<Pull[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState("");
  const [anchors, setAnchors] = useState<Anchor[]>([]);
  const [anchorsReady, setAnchorsReady] = useState(false);
  const [selection, setSelection] = useState<{ para: number; quote: string } | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<string | null>(null);
  const [openPortal, setOpenPortal] = useState<Anchor | null>(null);
  const [flashPara, setFlashPara] = useState<number | null>(null);
  const [artifactFlash, setArtifactFlash] = useState(false);

  const readout = useMemo(() => readoutSentences(settled), [settled]);
  const live = useMemo(() => physicsOf(settled), [settled]);
  const prevRef = useRef<string[]>(readout);
  const docRef = useRef<HTMLDivElement>(null);
  const contextRef = useRef<HTMLDivElement>(null);
  const paraRefs = useRef<Array<HTMLParagraphElement | null>>([]);
  const markRefs = useRef(new Map<string, HTMLElement>());
  const portalRefs = useRef(new Map<string, HTMLElement>());
  const [connector, setConnector] = useState<string | null>(null);
  const revealed = prediction !== null || skippedGate;

  /* Artifact → readout settles after the interaction, then highlights words. */
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(model), 260);
    return () => window.clearTimeout(timer);
  }, [model]);

  useEffect(() => {
    const previous = prevRef.current;
    if (readout.some((sentence, i) => sentence !== previous[i])) {
      setPrevSentences(previous);
      setFlashWords(true);
      prevRef.current = readout;
      const timer = window.setTimeout(() => setFlashWords(false), 1500);
      return () => window.clearTimeout(timer);
    }
    prevRef.current = readout;
  }, [readout]);

  /* Load persisted anchors. */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ANCHOR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Anchor[];
        if (Array.isArray(parsed)) {
          setAnchors(
            parsed
              .filter((a) => a && typeof a.quote === "string" && typeof a.para === "number" && a.portal)
              .slice(0, 24)
          );
        }
      }
    } catch {
      /* private mode */
    }
    setAnchorsReady(true);
  }, []);

  useEffect(() => {
    if (!anchorsReady) return;
    try {
      window.localStorage.setItem(ANCHOR_KEY, JSON.stringify(anchors.slice(0, 24)));
    } catch {
      /* private mode */
    }
  }, [anchors, anchorsReady]);

  /* Escape closes the portal, then the selection bar. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (openPortal) setOpenPortal(null);
      else if (selection) setSelection(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPortal, selection]);

  const captureSelection = useCallback(() => {
    const sel = window.getSelection();
    const text = sel?.toString().replace(/\s+/g, " ").trim() ?? "";
    if (!sel || sel.rangeCount === 0 || text.length < 3) {
      setSelection(null);
      return;
    }
    let node: Node | null = sel.getRangeAt(0).startContainer;
    while (node && node.nodeType !== 1) node = node.parentNode;
    const element = node as HTMLElement | null;
    const paraEl = element?.closest<HTMLElement>("[data-mirror-para]");
    if (!paraEl) {
      setSelection(null);
      return;
    }
    setSelection({ para: Number(paraEl.dataset.mirrorPara), quote: text.slice(0, 220) });
  }, []);

  const latestPull = pulls[0];

  function pinSelection() {
    if (!selection) return;
    const quote = selection.quote;
    const portal: Portal = latestPull
      ? {
          kind: latestPull.thumbnail ? "image" : "source",
          title: latestPull.title,
          body: firstSentence(latestPull.extract),
          image: latestPull.thumbnail,
          url: latestPull.url,
        }
      : {
          kind: "artifact",
          title: "The artifact state behind this sentence",
          body: `Pinned inside paragraph ${selection.para + 1}. At ${settled.angle.toFixed(0)}° and ${settled.speed.toFixed(0)} m/s, the shot lands ${live.range.toFixed(1)} m away and peaks at ${live.apex.toFixed(1)} m.`,
        };
    const anchor: Anchor = {
      id: uid(),
      para: selection.para,
      quote,
      portal,
      createdAt: new Date().toISOString(),
    };
    setAnchors((current) => [anchor, ...current].slice(0, 24));
    setActiveAnchor(anchor.id);
    setSelection(null);
    setOpenPortal(anchor);
    window.getSelection()?.removeAllRanges();
  }

  /* Draw the connector from the active underline to its portal card. */
  useLayoutEffect(() => {
    if (!activeAnchor || !docRef.current) {
      setConnector(null);
      return;
    }
    const measure = () => {
      const holder = docRef.current;
      const mark = markRefs.current.get(activeAnchor);
      const portal = portalRefs.current.get(activeAnchor);
      if (!holder || !mark || !portal) {
        setConnector(null);
        return;
      }
      const hr = holder.getBoundingClientRect();
      const mr = mark.getBoundingClientRect();
      const pr = portal.getBoundingClientRect();
      const x1 = mr.right - hr.left;
      const y1 = mr.top + mr.height / 2 - hr.top;
      /* Portal cards sit under the prose, so the tether runs down the right
         edge from the underline to the card's top-right corner. */
      if (pr.top >= mr.bottom) {
        const startX = mr.right - hr.left;
        const startY = mr.bottom - hr.top;
        const endX = pr.right - hr.left - 28;
        const endY = pr.top - hr.top + 18;
        setConnector(
          `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${(startX + 22).toFixed(1)} ${(startY + 18).toFixed(1)}, ${(endX + 30).toFixed(1)} ${(endY - 24).toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`
        );
        return;
      }
      const x2 = pr.left - hr.left;
      const y2 = pr.top + 26 - hr.top;
      if (x2 < x1) {
        setConnector(null);
        return;
      }
      const midX = x1 + Math.max(18, (x2 - x1) * 0.45);
      setConnector(`M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${midX.toFixed(1)} ${y1.toFixed(1)}, ${midX.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeAnchor, anchors, readout]);

  function applyCommand(command: { field: "angle" | "speed" | "gravity"; value: number }) {
    const bounds = { angle: [5, 85], speed: [5, 80], gravity: [1.6, 24] } as const;
    const value = Math.min(bounds[command.field][1], Math.max(bounds[command.field][0], command.value));
    setModel((current) => ({ ...current, [command.field]: value }));
    setClaim(null);
    setClaimDraft("");
  }

  async function runSearch() {
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    setSearchNote("");
    setResults([]);
    try {
      const res = await fetch(`/api/mirror/search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: Pull[]; retrievedAt?: string; error?: string };
      if (!res.ok || !data.results) {
        setSearchNote(
          data.error === "wiki_unreachable"
            ? "Wikipedia did not answer. No source was added — the page stays honest about what it has."
            : "That search did not return a usable source."
        );
        return;
      }
      setResults(data.results.slice(0, 5));
      if (!data.results.length) setSearchNote("No matching article. Try a broader phrase.");
    } catch {
      setSearchNote("The pull failed at the network. Nothing was added.");
    } finally {
      setSearching(false);
    }
  }

  function addPull(pull: Pull) {
    setPulls((current) => [pull, ...current.filter((entry) => entry.id !== pull.id)].slice(0, 4));
    setResults([]);
    setSearchNote("");
    window.setTimeout(() => contextRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function flashParagraph(index: number) {
    setFlashPara(index);
    paraRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => setFlashPara(null), 1600);
  }

  const sources = useMemo(
    () => [
      { id: "artifact", label: "artifact state", kicker: "subject" },
      ...pulls.map((pull) => ({ id: `pull-${pull.id}`, label: short(pull.title), kicker: "pull" })),
    ],
    [pulls]
  );

  const readoutNodes = useMemo(
    () =>
      readout.map((sentence, index) => ({
        id: `readout-${index}`,
        label: short(sentence, 26),
        index,
      })),
    [readout]
  );

  const graphEdges: { from: string; to: string; dashed?: boolean }[] = [];
  for (const source of sources) {
    for (const node of readoutNodes) {
      graphEdges.push({ from: source.id, to: node.id, dashed: source.id !== "artifact" });
    }
  }

  const graphH = Math.max(210, Math.max(sources.length, readoutNodes.length, anchors.length) * 50 + 40);
  const sourceY = (index: number) => 30 + (index * (graphH - 60)) / Math.max(1, sources.length - 1);
  const readoutY = (index: number) => 30 + (index * (graphH - 60)) / Math.max(1, readoutNodes.length - 1);
  const anchorY = (index: number) => 30 + (index * (graphH - 60)) / Math.max(1, Math.max(1, anchors.length - 1));
  const nodeCoords = new Map<string, { x: number; y: number }>();
  sources.forEach((source, index) => nodeCoords.set(source.id, { x: 88, y: sourceY(index) }));
  readoutNodes.forEach((node, index) => nodeCoords.set(node.id, { x: 328, y: readoutY(index) }));
  anchors.forEach((anchor, index) => nodeCoords.set(`anchor-${anchor.id}`, { x: 568, y: anchorY(index) }));

  return (
    <div className="mirror-page">
      <header className="mirror-head">
        <div>
          <p className="mirror-kicker">PAST GRAPH · MIRROR · PROJECTILE READING ROOM</p>
          <h1 className="display text-[38px] sm:text-[54px]">The page and the shot explain each other.</h1>
          <p className="mirror-sub">
            The artifact is the subject; the prose is its readout. Move the shot and the sentence settles.
            Edit the sentence and it becomes a claim, checked against the model — never silently obeyed.
          </p>
        </div>
        <div className="mirror-head-badges">
          <span>deterministic readout</span>
          <span>public Wikipedia pulls</span>
          <span>claim checks, not answers</span>
        </div>
      </header>

      {!revealed ? (
        <section className="mirror-gate" aria-labelledby="mirror-gate-title">
          <div className="mirror-gate-mark" aria-hidden="true">?</div>
          <div>
            <p className="mirror-kicker">ONE COMMITMENT BEFORE THE PROSE</p>
            <h2 id="mirror-gate-title" className="display text-[28px] sm:text-[36px]">
              At what angle is the range greatest?
            </h2>
            <p className="mirror-gate-sub">
              Fix your guess first. Watching a sentence rewrite itself can feel like learning; committing
              to a prediction is what makes the reveal checkable.
            </p>
            <div className="mirror-gate-options">
              {[30, 45, 60, 75].map((angle) => (
                <button key={angle} type="button" onClick={() => setPrediction(angle)}>
                  {angle}°
                </button>
              ))}
            </div>
            <button type="button" className="mirror-skip" onClick={() => setSkippedGate(true)}>
              Skip the prediction and explore
            </button>
          </div>
        </section>
      ) : (
        <>
          {prediction != null && (
            <div className={`mirror-prediction ${prediction === 45 ? "is-right" : "is-wrong"}`} role="status">
              <strong>
                {prediction === 45 ? "Correct — 45° maximises range" : `You predicted ${prediction}° — the peak is at 45°`}
              </strong>
              <span>
                {prediction === 45
                  ? "For a fixed speed with level launch and landing, sin(2θ) is largest at 45°."
                  : "For a fixed speed with level launch and landing, range = v²·sin(2θ)/g, and sin(2θ) peaks at 45°. Test it below."}
              </span>
            </div>
          )}

          <div className="mirror-layout">
            <section className="mirror-subject" aria-label="Artifact controls">
              <div className="mirror-artifact-head">
                <span className="mirror-kicker">SUBJECT · THE ARTIFACT</span>
                <span className="mirror-artifact-readout">
                  range <strong>{live.range.toFixed(1)} m</strong> · apex <strong>{live.apex.toFixed(1)} m</strong>
                </span>
              </div>
              <div className={`mirror-artifact ${artifactFlash ? "is-flash" : ""}`}>
                <Artifact model={model} />
              </div>
              <div className="mirror-sliders">
                {([
                  ["angle", "Angle", model.angle, 5, 85, 1, "°"],
                  ["speed", "Speed", model.speed, 5, 80, 1, " m/s"],
                  ["gravity", "Gravity", model.gravity, 1.6, 24, 0.1, " m/s²"],
                ] as const).map(([field, label, value, min, max, step, unit]) => (
                  <label className="mirror-slider" key={field}>
                    <span>
                      {label}
                      <strong>{value}{unit}</strong>
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={value}
                      onChange={(event) =>
                        setModel((current) => ({ ...current, [field]: Number(event.target.value) }))
                      }
                      aria-label={label}
                    />
                  </label>
                ))}
              </div>
              <p className="mirror-artifact-note">
                The readout settles 260 ms after the last drag, then highlights only the words that changed.
              </p>
            </section>

            <section className="mirror-readout-card" aria-label="Readout">
              <div className="mirror-readout-head">
                <span className="mirror-kicker">READOUT · GENERATED BY THE ARTIFACT</span>
                <span className="mirror-readout-live">single source of truth</span>
              </div>
              <div className="mirror-doc" ref={docRef}>
                <div className="mirror-readout" data-mirror-prose onMouseUp={captureSelection} onTouchEnd={captureSelection}>
                  {readout.map((sentence, index) => {
                    const tokens = diffWords(prevSentences[index] ?? sentence, sentence);
                    return (
                      <p
                        key={index}
                        data-mirror-para={index}
                        ref={(el) => {
                          paraRefs.current[index] = el;
                        }}
                        className={`mirror-sentence ${flashPara === index ? "is-flash" : ""} ${flashWords ? "is-settling" : ""}`}
                      >
                        <span className="mirror-sentence-n">{String(index + 1).padStart(2, "0")}</span>
                        <span className="mirror-sentence-text">
                          {renderAnchors(
                            tokens.map((token, tokenIndex) => (
                              <span key={tokenIndex} className={token.changed ? "mirror-word-changed" : undefined}>
                                {token.text}
                                {tokenIndex < tokens.length - 1 ? " " : ""}
                              </span>
                            )),
                            sentence,
                            index,
                            anchors,
                            activeAnchor,
                            markRefs,
                            (id) => setActiveAnchor(id)
                          )}
                        </span>
                      </p>
                    );
                  })}
                </div>

                {connector && (
                  <svg className="mirror-connector" aria-hidden="true">
                    <path d={connector} />
                    <circle cx={Number(connector.split(" ")[1])} cy={Number(connector.split(" ")[2])} r="3.5" />
                  </svg>
                )}

                <aside className="mirror-portals" aria-label="Pinned portals">
                  <div className="mirror-portals-head">
                    <span className="mirror-kicker">TETHERS · PORTALS</span>
                    <span>{anchors.length}</span>
                  </div>
                  {anchors.length === 0 && (
                    <p className="mirror-portals-empty">
                      Select any sentence, then <strong>Circle &amp; pin</strong>. The underline persists and a
                      spatial preview opens from it.
                    </p>
                  )}
                  {anchors.map((anchor) => (
                    <div
                      key={anchor.id}
                      ref={(el) => {
                        if (el) portalRefs.current.set(anchor.id, el);
                        else portalRefs.current.delete(anchor.id);
                      }}
                      className={`mirror-portal-card ${activeAnchor === anchor.id ? "is-active" : ""}`}
                      onClick={() => setActiveAnchor(anchor.id)}
                    >
                      <div className="mirror-portal-media">
                        {anchor.portal.kind === "image" && anchor.portal.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={anchor.portal.image} alt="" />
                        ) : (
                          <Artifact model={settled} compact />
                        )}
                        <span className="mirror-portal-glow" aria-hidden="true" />
                        <span className="mirror-portal-kind">{anchor.portal.kind}</span>
                      </div>
                      <p className="mirror-portal-title">{anchor.portal.title}</p>
                      <p className="mirror-portal-quote">“{short(anchor.quote, 64)}”</p>
                      <div className="mirror-portal-actions">
                        <button type="button" onClick={() => setOpenPortal(anchor)}>
                          Open portal
                        </button>
                        <button
                          type="button"
                          className="is-remove"
                          aria-label="Remove this anchor"
                          onClick={(event) => {
                            event.stopPropagation();
                            setAnchors((current) => current.filter((entry) => entry.id !== anchor.id));
                            if (activeAnchor === anchor.id) setActiveAnchor(null);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </aside>
              </div>

              {pulls.length > 0 && (
                <div className="mirror-context" ref={contextRef}>
                  <p className="mirror-kicker">LIVING CONTEXT · CHANGED BY THE PULL</p>
                  <p>
                    This readout now sits beside <strong>{pulls[0].title}</strong>: {firstSentence(pulls[0].extract)}{" "}
                    <a href={pulls[0].url} target="_blank" rel="noreferrer">source ↗</a>
                  </p>
                  <button type="button" onClick={() => setPulls((current) => current.slice(1))}>
                    Remove this pull and the context changes back
                  </button>
                </div>
              )}

              <div className="mirror-pull">
                <div className="mirror-pull-head">
                  <span className="mirror-kicker">PULLS · SEARCH CHANGES THE CONTEXT</span>
                  <span className="mirror-pull-note">Wikipedia · attributed, removable</span>
                </div>
                <form
                  className="mirror-search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void runSearch();
                  }}
                >
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search a concept to pull into the document"
                    aria-label="Search Wikipedia for a source"
                  />
                  <button type="submit" disabled={searching}>
                    {searching ? "Pulling…" : "Pull source"}
                  </button>
                </form>
                {searchNote && <p className="mirror-search-note">{searchNote}</p>}
                {results.length > 0 && (
                  <div className="mirror-results">
                    {results.map((result) => (
                      <div className="mirror-result" key={result.id}>
                        <div>
                          <p className="mirror-result-title">{result.title}</p>
                          <p className="mirror-result-extract">{short(result.extract, 180)}</p>
                        </div>
                        <button type="button" onClick={() => addPull({ ...result, retrievedAt: new Date().toISOString() })}>
                          Add to context
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {pulls.length > 0 && (
                  <div className="mirror-pull-list">
                    {pulls.map((pull) => (
                      <div className="mirror-pull-row" key={pull.id}>
                        <span>{pull.title}</span>
                        <span>{new Date(pull.retrievedAt).toLocaleDateString()}</span>
                        <button
                          type="button"
                          onClick={() => setPulls((current) => current.filter((entry) => entry.id !== pull.id))}
                          aria-label={`Remove ${pull.title}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mirror-claim">
                <div className="mirror-claim-head">
                  <span className="mirror-kicker">EDIT THE READOUT · IT BECOMES A CLAIM</span>
                  <button
                    type="button"
                    onClick={() => {
                      setClaimDraft(readout[1]);
                      setClaim(null);
                    }}
                  >
                    Load a sentence
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={claimDraft}
                  onChange={(event) => setClaimDraft(event.target.value)}
                  placeholder="e.g. The shot lands 120 m away — or: set the angle to 60"
                  aria-label="Claim or command"
                />
                <div className="mirror-claim-actions">
                  <button type="button" onClick={() => setClaim(checkClaim(claimDraft, settled))}>
                    Check claim
                  </button>
                  <button type="button" className="is-quiet" onClick={() => setClaimDraft(readout[1])}>
                    Reset to the generated sentence
                  </button>
                </div>
                {claim && (
                  <div className={`mirror-verdict is-${claim.status}`} role="status">
                    <strong>
                      {claim.status === "true"
                        ? "True against the artifact"
                        : claim.status === "false"
                          ? "False against the artifact"
                          : claim.status === "command"
                            ? "This is a command"
                            : "Not testable yet"}
                    </strong>
                    <p>{claim.evidence}</p>
                    {claim.command && (
                      <button
                        type="button"
                        className="mirror-apply"
                        onClick={() => applyCommand(claim.command!)}
                      >
                        Apply as command — {claim.command.field} = {claim.command.value}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="mirror-provenance-card" aria-label="Provenance graph">
            <div className="mirror-provenance-head">
              <div>
                <p className="mirror-kicker">PROVENANCE · WHAT AN ANSWER DEPENDS ON</p>
                <h2 className="display text-[26px]">Sources, readout, marks.</h2>
              </div>
              <p>
                Tap a node to flash where it lives. The graph is derived from the current document, not a
                model’s claim about its own attention.
              </p>
            </div>
            <div className="mirror-graph-wrap">
              <svg viewBox={`0 0 640 ${graphH}`} className="mirror-graph" role="img" aria-label="Source and attention graph">
                {graphEdges.map((edge, index) => {
                  const from = nodeCoords.get(edge.from);
                  const to = nodeCoords.get(edge.to);
                  if (!from || !to) return null;
                  return (
                    <path
                      key={index}
                      d={`M ${from.x} ${from.y} C ${from.x + 80} ${from.y}, ${to.x - 80} ${to.y}, ${to.x} ${to.y}`}
                      className={edge.dashed ? "is-source" : ""}
                    />
                  );
                })}
                {anchors.slice(0, 5).map((anchor, index) => {
                  const from = nodeCoords.get(`readout-${anchor.para}`);
                  const to = nodeCoords.get(`anchor-${anchor.id}`);
                  if (!from || !to) return null;
                  return (
                    <path
                      key={anchor.id}
                      d={`M ${from.x} ${from.y} C ${from.x + 70} ${from.y}, ${to.x - 70} ${to.y}, ${to.x} ${to.y}`}
                      className="is-mark"
                    />
                  );
                })}

                {sources.map((source, index) => (
                  <g
                    key={source.id}
                    className="mirror-node"
                    transform={`translate(88 ${sourceY(index)})`}
                    onClick={() => {
                      if (source.id === "artifact") {
                        setArtifactFlash(true);
                        window.setTimeout(() => setArtifactFlash(false), 1400);
                      } else {
                        contextRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }
                    }}
                  >
                    <circle r="7" />
                    <text x="-16" y="4" textAnchor="end">{source.label}</text>
                  </g>
                ))}
                {readoutNodes.map((node) => (
                  <g
                    key={node.id}
                    className="mirror-node is-readout"
                    transform={`translate(328 ${readoutY(node.index)})`}
                    onClick={() => flashParagraph(node.index)}
                  >
                    <circle r="8" />
                    <text x="0" y="0" textAnchor="middle">{node.index + 1}</text>
                    <text x="18" y="4">{node.label}</text>
                  </g>
                ))}
                {anchors.slice(0, 5).map((anchor, index) => (
                  <g
                    key={anchor.id}
                    className="mirror-node is-mark"
                    transform={`translate(568 ${anchorY(index)})`}
                    onClick={() => {
                      setActiveAnchor(anchor.id);
                      setOpenPortal(anchor);
                    }}
                  >
                    <circle r="7" />
                    <text x="-16" y="4" textAnchor="end">{short(anchor.portal.title, 20)}</text>
                  </g>
                ))}
              </svg>
            </div>
          </section>
        </>
      )}

      {selection && (
        <div className="mirror-select-bar" role="dialog" aria-label="Pin the selected sentence">
          <span>
            <strong>“{short(selection.quote, 72)}”</strong>
            <em>Circle the words and open a spatial portal.</em>
          </span>
          <button type="button" className="is-primary" onClick={pinSelection}>
            Circle &amp; pin
          </button>
          <button type="button" onClick={() => setSelection(null)}>Cancel</button>
        </div>
      )}

      {openPortal && (
        <div className="mirror-portal-backdrop" role="presentation" onClick={() => setOpenPortal(null)}>
          <div className="mirror-portal-modal" role="dialog" aria-modal="true" aria-label={openPortal.portal.title} onClick={(event) => event.stopPropagation()}>
            <div className="mirror-portal-modal-media">
              {openPortal.portal.kind === "image" && openPortal.portal.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={openPortal.portal.image} alt="" />
              ) : (
                <Artifact model={settled} compact />
              )}
              <span className="mirror-portal-glow" aria-hidden="true" />
            </div>
            <div className="mirror-portal-modal-copy">
              <p className="mirror-kicker">{openPortal.portal.kind.toUpperCase()} · PORTAL</p>
              <h3 className="display text-[26px] mt-1">{openPortal.portal.title}</h3>
              <p className="mirror-portal-body">{openPortal.portal.body}</p>
              <blockquote className="mirror-portal-quote-block">“{openPortal.quote}”</blockquote>
              <div className="mirror-portal-modal-actions">
                {openPortal.portal.url && (
                  <a href={openPortal.portal.url} target="_blank" rel="noreferrer" className="btn btn-secondary !py-2 !px-4 !text-[13px]">
                    Open the source ↗
                  </a>
                )}
                <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={() => setOpenPortal(null)}>
                  Close and keep the underline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Split a sentence around persisted anchor quotes; the mark is the tether. */
function renderAnchors(
  content: ReactNode,
  sentence: string,
  para: number,
  anchors: Anchor[],
  activeAnchor: string | null,
  markRefs: React.MutableRefObject<Map<string, HTMLElement>>,
  onPick: (id: string) => void
) {
  const hits = anchors
    .filter((anchor) => anchor.para === para && sentence.includes(anchor.quote))
    .sort((a, b) => sentence.indexOf(a.quote) - sentence.indexOf(b.quote));
  if (!hits.length) return content;

  const parts: ReactNode[] = [];
  let cursor = 0;
  let lastEnd = 0;
  for (const hit of hits) {
    const start = sentence.indexOf(hit.quote, cursor);
    if (start < 0 || start < lastEnd) continue;
    if (start > cursor) parts.push(<span key={`t${cursor}`}>{sentence.slice(cursor, start)}</span>);
    parts.push(
      <mark
        key={hit.id}
        ref={(el) => {
          if (el) markRefs.current.set(hit.id, el);
          else markRefs.current.delete(hit.id);
        }}
        className={`mirror-anchor-mark ${activeAnchor === hit.id ? "is-active" : ""}`}
        onClick={() => onPick(hit.id)}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") onPick(hit.id);
        }}
        role="button"
        aria-label={`Open portal for ${hit.quote}`}
      >
        {hit.quote}
      </mark>
    );
    cursor = start + hit.quote.length;
    lastEnd = cursor;
  }
  if (cursor < sentence.length) parts.push(<span key="tail">{sentence.slice(cursor)}</span>);
  return parts.length ? parts : content;
}
