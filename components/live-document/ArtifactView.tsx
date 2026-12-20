"use client";

import { useRef, useState } from "react";
import type { ArtHandle, ArtScene, Prim } from "@/lib/livedoc/types";
import { C } from "@/lib/livedoc/art";

type Props = {
  scene: ArtScene;
  onParam: (param: string, value: number) => void;
  onFocus?: (ent: string | null) => void;
  focused?: string | null;
};

function n(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function PrimView({ p, focused }: { p: Prim; focused?: string | null }) {
  const sw = p.sw ?? p.strokeWidth ?? 1;
  const stroke = p.stroke ?? "none";
  const fill = p.fill ?? "none";
  const dash = p.dash ?? p.strokeDasharray;
  const faint = focused && p.ent && focused !== p.ent;
  switch (p.t) {
    case "rect":
      return (
        <rect
          x={n(p.x)} y={n(p.y)} width={n(p.w ?? p.width)} height={n(p.h ?? p.height)}
          rx={n(p.rx)} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash}
          opacity={p.opacity ?? (faint ? 0.45 : 1)} data-ent={p.ent}
        />
      );
    case "circle":
      return (
        <circle
          cx={n(p.cx)} cy={n(p.cy)} r={n(p.r)} fill={fill} stroke={stroke} strokeWidth={sw}
          strokeDasharray={dash} opacity={p.opacity ?? (faint ? 0.45 : 1)} data-ent={p.ent}
        />
      );
    case "line":
      return (
        <line
          x1={n(p.x1)} y1={n(p.y1)} x2={n(p.x2)} y2={n(p.y2)} stroke={stroke === "none" ? C.hair : stroke}
          strokeWidth={sw} strokeDasharray={dash} opacity={p.opacity ?? 1} strokeLinecap={p.linecap || "round"}
        />
      );
    case "path":
      return (
        <path
          d={String(p.d || "")} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash}
          strokeLinecap={p.linecap || "round"} strokeLinejoin={p.linejoin || "round"}
          opacity={p.opacity ?? 1} data-ent={p.ent}
        />
      );
    case "poly": {
      const pts = (p.points || []).map((q: [number, number]) => `${q[0]},${q[1]}`).join(" ");
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} opacity={p.opacity ?? 1} />;
    }
    case "arrow": {
      const x1 = n(p.x1), y1 = n(p.y1), x2 = n(p.x2), y2 = n(p.y2);
      return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke === "none" ? C.ink : stroke} strokeWidth={sw || 1.6} strokeLinecap="round" />;
    }
    case "text": {
      const mono = p.mono ? "var(--font-mono, ui-monospace, monospace)" : "var(--font-body, system-ui, sans-serif)";
      const anchor = p.anchor === "middle" ? "middle" : p.anchor === "end" ? "end" : "start";
      const rot = p.rotate != null;
      const ra = p.rotateAt;
      const common: any = {
        x: n(p.x), y: n(p.y), fontSize: p.size ?? 11, fontWeight: p.weight ?? 500,
        fill: p.fill === "none" ? "none" : p.fill || C.ink, textAnchor: anchor, fontFamily: mono,
        opacity: p.opacity ?? 1, style: { userSelect: "none" as const },
      };
      if (rot) common.transform = `rotate(${p.rotate} ${ra ? ra[0] : n(p.x)} ${ra ? ra[1] : n(p.y)})`;
      if (p.halo) {
        common.paintOrder = "stroke";
        common.stroke = C.card;
        common.strokeWidth = 3.5;
        common.strokeLinejoin = "round";
      }
      return <text {...common}>{String(p.text ?? "")}</text>;
    }
    default:
      return null;
  }
}

export default function ArtifactView({ scene, onParam, onFocus, focused }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<ArtHandle | null>(null);

  const applyFromEvent = (h: ArtHandle, clientX: number, clientY: number) => {
    const svg = ref.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = ((clientX - r.left) / r.width) * scene.w;
    const py = ((clientY - r.top) / r.height) * scene.h;
    let frac: number;
    if (h.drag === "x") {
      const from = h.from as { x1: number; x2: number };
      frac = (px - from.x1) / Math.max(1e-6, from.x2 - from.x1);
    } else {
      const from = h.from as { y1: number; y2: number };
      frac = (from.y1 - py) / Math.max(1e-6, from.y1 - from.y2);
    }
    frac = Math.max(0, Math.min(1, frac));
    let val = h.min + frac * (h.max - h.min);
    if (h.step > 0) {
      const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(h.step) + 1e-9)));
      val = Math.round(val / h.step) * h.step;
      val = parseFloat(val.toFixed(decimals));
    }
    val = Math.max(h.min, Math.min(h.max, val));
    onParam(h.param, val);
  };

  const nudge = (h: ArtHandle, dir: 1 | -1) => {
    const cur =
      h.drag === "x"
        ? h.min + ((h.x - (h.from as { x1: number; x2: number }).x1) / Math.max(1e-6, (h.from as { x1: number; x2: number }).x2 - (h.from as { x1: number; x2: number }).x1)) * (h.max - h.min)
        : h.min + ((h.from as { y1: number; y2: number }).y1 - h.y) / Math.max(1e-6, (h.from as { y1: number; y2: number }).y1 - (h.from as { y1: number; y2: number }).y2) * (h.max - h.min);
    const next = Math.max(h.min, Math.min(h.max, cur + dir * h.step));
    const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(h.step) + 1e-9)));
    onParam(h.param, parseFloat(next.toFixed(decimals)));
  };

  return (
    <div className="ld-artifact">
      <svg
        ref={ref}
        viewBox={`0 0 ${scene.w} ${scene.h}`}
        className={`ld-svg${drag ? " is-dragging" : ""}`}
        role="img"
        aria-label={scene.title || "Interactive model artifact"}
        onPointerMove={(e) => {
          if (drag) applyFromEvent(drag, e.clientX, e.clientY);
        }}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
      >
        {scene.prims.map((p, i) =>
          p ? <PrimView key={i} p={p} focused={focused} /> : null
        )}
        {(scene.handles || []).map((h) => {
          const cur =
            h.drag === "x"
              ? h.min + ((h.x - (h.from as { x1: number; x2: number }).x1) / Math.max(1e-6, (h.from as { x1: number; x2: number }).x2 - (h.from as { x1: number; x2: number }).x1)) * (h.max - h.min)
              : h.min + (((h.from as { y1: number; y2: number }).y1 - h.y) / Math.max(1e-6, (h.from as { y1: number; y2: number }).y1 - (h.from as { y1: number; y2: number }).y2)) * (h.max - h.min);
          return (
            <circle
              key={h.id}
              cx={h.x}
              cy={h.y}
              r={15}
              fill="rgba(255,99,32,0.001)"
              className="ld-handle"
              style={{ cursor: h.drag === "x" ? "ew-resize" : "ns-resize", touchAction: "none" }}
              tabIndex={0}
              role="slider"
              aria-label={`${h.label} handle`}
              aria-valuemin={h.min}
              aria-valuemax={h.max}
              aria-valuenow={Math.round(cur * 100) / 100}
              aria-valuetext={h.fmt ? h.fmt(cur) : String(Math.round(cur * 100) / 100)}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                try {
                  (e.currentTarget as Element).setPointerCapture(e.pointerId);
                } catch {}
                setDrag(h);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                  e.preventDefault();
                  nudge(h, 1);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                  e.preventDefault();
                  nudge(h, -1);
                }
              }}
            >
              <title>{h.label}</title>
            </circle>
          );
        })}
      </svg>
      {(scene.table || []).length > 0 && (
        <div className="ld-readout" aria-label="Live readout">
          {scene.table!.map((row) => (
            <button
              key={row.label + (row.ent || "")}
              type="button"
              className={`ld-readout-row${row.ent && focused === row.ent ? " is-focus" : ""}`}
              onClick={() => row.ent && onFocus && onFocus(focused === row.ent ? null : row.ent)}
              disabled={!row.ent || !onFocus}
              title={row.ent ? "Point the document at this quantity" : undefined}
            >
              <span className="ld-readout-label">{row.label}</span>
              <strong className="ld-readout-val">{row.value}</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
