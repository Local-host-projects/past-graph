"use client";

/**
 * Annotation blanks — the token-tray / drag-and-drop question kind.
 *
 * The stem carries slots marked ___1___, ___2___, …; `options` is the word
 * bank (label = the token's letter, text = the token itself) and `answer` is
 * the comma-joined token labels in slot order ("B,A,D,C").
 *
 * A stem can also start with [[figure:digestive]] to turn the blanks into an
 * image-label diagram: the same word-bank tokens drag onto numbered hotspots
 * on the built-in SVG (stomach, pancreas, intestine, liver, …). Grading stays
 * identical to ordinary blanks.
 *
 * Interaction: pointer-based drag works with mouse, pen and touch; a quick
 * tap/click still arms a token for tap-then-slot placement, and slots can be
 * cleared by tapping a filled slot. Tokens are single-use. One commit locks
 * the arrangement and records it.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { Question } from "@/lib/types";
import MathText from "./MathText";

const SLOT_RE = /___(\d+)___/g;
const FIGURE_RE = /\[\[figure:([a-zA-Z0-9_-]+)\]\]/;

type Hotspot = { id: string; x: number; y: number };

type FigureSpec = {
  title: string;
  hotspots: Hotspot[];
};

const FIGURES: Record<string, FigureSpec> = {
  digestive: {
    title: "The human digestive system",
    /* Ordered hotspots are slots 1..4: liver, stomach, pancreas, small intestine. */
    hotspots: [
      { id: "liver", x: 33, y: 39 },
      { id: "stomach", x: 63, y: 43 },
      { id: "pancreas", x: 53, y: 54 },
      { id: "small-intestine", x: 51, y: 71 },
    ],
  },
};

const FIGURE_LABEL: Record<string, string> = {
  liver: "Liver",
  stomach: "Stomach",
  pancreas: "Pancreas",
  "small-intestine": "Small intestine",
};

type DragState = { label: string; x: number; y: number; over: number | null };

export default function BlankView({
  q,
  answered,
  picked,
  onPick,
}: {
  q: Question;
  answered: boolean;
  picked: string | null;
  onPick: (q: Question, answer: string) => void;
}) {
  const figureMatch = q.stem.match(FIGURE_RE);
  const figureKey = figureMatch?.[1] ?? null;
  const figure = figureKey ? FIGURES[figureKey] ?? null : null;
  const stemText = useMemo(() => q.stem.replace(FIGURE_RE, "").trim(), [q.stem]);

  const slots = useMemo(() => {
    if (figure) return figure.hotspots.map((_, i) => i + 1);
    return [...q.stem.matchAll(SLOT_RE)].map((m) => Number(m[1]));
  }, [q.stem, figure]);
  const tokens = q.options ?? [];
  const byLabel = useMemo(() => new Map(tokens.map((t) => [t.label, t.text])), [tokens]);

  /* review: the committed arrangement, colored against the real answer */
  const review = useMemo(
    () => (picked ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    [picked]
  );
  const truth = useMemo(() => q.answer.split(",").map((s) => s.trim()), [q.answer]);

  const [place, setPlace] = useState<Record<number, string>>({});
  const [armed, setArmed] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const suppressClick = useRef(false);
  const dragCleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => dragCleanup.current?.(), []);

  const usedLabels = new Set(Object.values(place));

  function dropIn(slot: number, label: string | null) {
    if (!label) return;
    if (!slots.includes(slot)) return;
    setPlace((p) => {
      const next = { ...p };
      /* a token sits in exactly one slot: moving it vacates wherever it was */
      for (const k of Object.keys(next)) {
        const n = Number(k);
        if (n !== slot && next[n] === label) delete next[n];
      }
      next[slot] = label;
      return next;
    });
    setArmed(null);
  }

  function clearSlot(slot: number) {
    setPlace((p) => {
      const next = { ...p };
      delete next[slot];
      return next;
    });
  }

  function commit() {
    if (!slots.length) return;
    const order = slots.map((s) => place[s] ?? "");
    if (order.some((x) => !x)) return;
    onPick(q, order.join(","));
  }

  function slotAtPoint(x: number, y: number): number | null {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const host = el?.closest<HTMLElement>("[data-slot]");
    if (!host) return null;
    const n = Number(host.dataset.slot);
    return Number.isFinite(n) ? n : null;
  }

  function startTokenPointer(e: ReactPointerEvent<HTMLButtonElement>, label: string, used: boolean) {
    if (used || answered) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;
    let over: number | null = null;

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      dragCleanup.current = null;
    };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 7) return;
      moved = true;
      ev.preventDefault();
      over = slotAtPoint(ev.clientX, ev.clientY);
      setDrag({ label, x: ev.clientX, y: ev.clientY, over });
    };
    const onUp = (ev: PointerEvent) => {
      cleanup();
      if (moved) {
        suppressClick.current = true;
        window.setTimeout(() => { suppressClick.current = false; }, 60);
        const target = slotAtPoint(ev.clientX, ev.clientY) ?? over;
        setDrag(null);
        if (target != null) dropIn(target, label);
        else setArmed(null);
      } else {
        setDrag(null);
        setArmed((cur) => (cur === label ? null : label));
      }
    };
    const onCancel = () => {
      cleanup();
      setDrag(null);
    };

    dragCleanup.current?.();
    dragCleanup.current = cleanup;
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    /* Keep the browser from starting a text selection/scroll on touch. */
    if (e.pointerType === "touch") e.preventDefault();
  }

  /* ---------- review (answered): static, colored, honest ---------- */
  if (answered) {
    if (figure) {
      return (
        <div className="mt-3.5">
          {stemText && (
            <p className="text-[13px] muted leading-relaxed mb-2">{stemText}</p>
          )}
          <FigureBoard figure={figure}>
            {(slot, i) => {
              const got = review[i] ?? "";
              const ok = got === truth[i];
              return (
                <span
                  className="blank-slot blank-slot-static"
                  data-ok={ok ? "1" : "0"}
                  data-got={got ? "1" : "0"}
                >
                  {got ? byLabel.get(got) ?? got : "—"}
                </span>
              );
            }}
          </FigureBoard>
          <div className="blank-figure-key">
            {figure.hotspots.map((h, i) => {
              const got = review[i] ?? "";
              const ok = got === truth[i];
              return (
                <span key={h.id} className="blank-figure-key-item" data-ok={ok ? "1" : "0"}>
                  <strong>{FIGURE_LABEL[h.id] ?? h.id}</strong>: {byLabel.get(got) ?? "—"}
                  {!ok && got ? ` (${byLabel.get(truth[i]) ?? truth[i]})` : ""}
                </span>
              );
            })}
          </div>
        </div>
      );
    }
    return (
      <p className="leading-relaxed qtext mt-3.5 text-[15.5px]">
        {renderStem(q.stem, (slot, i) => {
          const got = review[i] ?? "";
          const ok = got === truth[i];
          return (
            <span
              key={slot}
              className="blank-slot blank-slot-static"
              data-ok={ok ? "1" : "0"}
              data-got={got ? "1" : "0"}
            >
              {got ? byLabel.get(got) ?? got : "—"}
            </span>
          );
        })}
      </p>
    );
  }

  if (!slots.length) {
    return <p className="muted text-[14px]">This fill-in question is missing its slots — skip it.</p>;
  }

  /* ---------- play: drag on pointer, tap to arm, tap slot to place -------- */
  const filled = slots.every((s) => place[s]);

  const slotNode = (slot: number, i: number) => {
    const label = place[slot];
    const isOver = drag?.over === slot && !!drag.label;
    return (
      <button
        key={slot}
        type="button"
        data-slot={slot}
        className={`blank-slot ${label ? "filled" : ""} ${armed && !label ? "armed-target" : ""} ${isOver ? "drag-over" : ""}`}
        onClick={(e) => {
          if (suppressClick.current) return;
          e.preventDefault();
          if (label) clearSlot(slot);
          else if (armed) dropIn(slot, armed);
        }}
        aria-label={`Slot ${i + 1}${label ? `, filled with ${byLabel.get(label)}` : ", empty"}`}
      >
        {label ? byLabel.get(label) : `＿${i + 1}`}
      </button>
    );
  };

  return (
    <div className="mt-3.5">
      <div className="blank-tray" role="listbox" aria-label="Word bank">
        <span className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>
          WORD BANK · drag a label onto a blank
        </span>
        <div className="blank-tokens">
          {tokens.map((t) => {
            const used = usedLabels.has(t.label);
            const isArmed = armed === t.label;
            const isDragging = drag?.label === t.label;
            return (
              <button
                key={t.label}
                type="button"
                className={`blank-token ${isArmed ? "armed" : ""} ${isDragging ? "is-dragging" : ""}`}
                disabled={used}
                data-used={used ? "1" : "0"}
                onPointerDown={(e) => startTokenPointer(e, t.label, used)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!used) setArmed((cur) => (cur === t.label ? null : t.label));
                  }
                }}
                aria-pressed={isArmed}
                draggable={false}
              >
                <span className="mono text-[10px] opacity-60">{t.label}</span> {t.text}
              </button>
            );
          })}
        </div>
      </div>

      {figure ? (
        <>
          {stemText && (
            <p className="leading-relaxed qtext text-[15.5px] mt-3">{stemText}</p>
          )}
          <FigureBoard figure={figure}>{(slot, i) => slotNode(slot, i)}</FigureBoard>
        </>
      ) : (
        <p className="leading-relaxed qtext text-[15.5px] mt-3">
          {renderStem(q.stem, (slot, i) => slotNode(slot, i))}
        </p>
      )}

      <div className="flex items-center gap-2.5 mt-3 flex-wrap">
        <button
          type="button"
          className="btn btn-primary !py-2 !px-4 !text-[13.5px]"
          disabled={!filled}
          style={{ opacity: filled ? 1 : 0.45 }}
          onClick={commit}
        >
          Lock in the blanks
        </button>
        <button type="button" className="chip chip-soft !py-1.5" onClick={() => { setPlace({}); setArmed(null); }}>
          Clear
        </button>
        <span className="text-[11.5px] muted">
          {armed ? "now tap the slot it belongs in" : "drag a label into a blank — or tap a label, then its blank"}
        </span>
      </div>

      {drag && (
        <div
          className="blank-ghost"
          style={{ left: drag.x, top: drag.y } as CSSProperties}
          aria-hidden="true"
        >
          {byLabel.get(drag.label) ?? drag.label}
        </div>
      )}
    </div>
  );
}

/* Built-in schematic diagrams. Hotspots are positioned as % of the stage. */
function FigureBoard({
  figure,
  children,
}: {
  figure: FigureSpec;
  children: (slot: number, index: number) => ReactNode;
}) {
  return (
    <div className="blank-figure mt-3">
      {figure === FIGURES.digestive && <DigestiveSvg />}
      <div className="blank-figure-hotspots">
        {figure.hotspots.map((h, i) => (
          <div
            key={h.id}
            className="blank-hotspot"
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            data-organ={h.id}
          >
            {children(i + 1, i)}
          </div>
        ))}
      </div>
    </div>
  );
}

function DigestiveSvg() {
  return (
    <svg className="blank-figure-svg" viewBox="0 0 360 300" role="img" aria-label="Schematic outline of the human digestive system">
      <defs>
        <linearGradient id="pg-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbf4e6" />
          <stop offset="100%" stopColor="#f0e4cd" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="360" height="300" fill="#f7efdf" rx="14" />
      {/* torso outline */}
      <path
        d="M122 18 C112 48 96 68 82 96 C68 128 74 196 92 258 C104 284 136 290 180 290 C224 290 256 284 268 258 C286 196 292 128 278 96 C264 68 248 48 238 18 Z"
        fill="url(#pg-body)"
        stroke="#c9b79a"
        strokeWidth="2.5"
      />
      {/* oesophagus */}
      <path d="M174 24 C174 48 176 62 180 78" stroke="#d98c7a" strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* liver (viewer left) */}
      <path
        d="M108 100 C96 110 94 130 104 144 C120 152 146 146 162 134 C166 118 154 102 132 98 C122 96 114 97 108 100 Z"
        fill="#9c5a3c"
        stroke="#6f3b25"
        strokeWidth="2"
      />
      {/* stomach (viewer right) */}
      <path
        d="M202 102 C188 110 184 128 192 144 C200 162 224 168 238 154 C250 142 250 118 236 106 C226 98 212 96 202 102 Z"
        fill="#e48a76"
        stroke="#b55f4d"
        strokeWidth="2"
      />
      <path d="M196 88 C196 96 199 101 203 104" stroke="#d98c7a" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* pancreas */}
      <path
        d="M164 158 C180 166 204 166 222 158 C228 156 230 146 222 144 C202 150 182 150 166 146 C158 148 158 156 164 158 Z"
        fill="#e7c35e"
        stroke="#b08a2c"
        strokeWidth="1.8"
      />
      {/* large intestine frame + small intestine coils */}
      <path
        d="M124 196 C116 178 128 164 148 166 L220 166 C240 166 250 184 242 204 L238 238 C236 252 224 258 210 254 L160 254 C144 258 130 250 128 236 Z"
        fill="#d7a47c"
        stroke="#a06c47"
        strokeWidth="2"
      />
      <path
        d="M150 182 C170 172 200 174 216 184 C230 194 226 208 212 212 C196 218 178 210 170 220 C162 232 184 238 206 232 C218 228 226 236 218 246 C200 254 168 252 154 242 C142 234 144 220 156 212 C168 204 190 204 198 194 C204 186 186 182 170 186"
        fill="none"
        stroke="#c98d65"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* small labels in the diagram itself stay hidden; hotspots carry the answers */}
    </svg>
  );
}

/* Renders the stem, swapping ___n___ markers for interactive slot elements. */
function renderStem(stem: string, renderSlot: (slot: number, index: number) => ReactNode): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of stem.matchAll(SLOT_RE)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(<MathText key={`t${i}`} text={stem.slice(last, at)} />);
    parts.push(renderSlot(Number(m[1]), i));
    last = at + m[0].length;
    i++;
  }
  if (last < stem.length) parts.push(<MathText key={`t${i}`} text={stem.slice(last)} />);
  return parts;
}
