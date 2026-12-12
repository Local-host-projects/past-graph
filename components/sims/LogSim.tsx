"use client";

/**
 * Logarithms as a reflection.
 *
 * The board draws y = b^x and its inverse x = log_b y in the same square
 * frame. Drag the probe along the exponential; the mirror point on the log
 * curve is the same statement with the axes swapped. The negative chip is a
 * deliberate counter-example: no real exponent makes b^x negative, so the log
 * has no real value there.
 */
import { useEffect, useRef, useState } from "react";
import { mountStage, makeLabel, type Stage } from "./stage";

const PLOT = { x: -180, y: -150, size: 300 };
const MIN = -2;

type BaseValue = number;

function maxFor(base: number) {
  return base >= 10 ? 100 : 8;
}

function stepFor(max: number) {
  return max > 10 ? 10 : 1;
}

function fmt(n: number) {
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return n.toFixed(2);
}

function near(px: number, py: number, x: number, y: number, r = 30) {
  return Math.hypot(px - x, py - y) <= r;
}

export default function LogSim() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState<BaseValue>(2);
  const [probe, setProbe] = useState(3);
  const [negative, setNegative] = useState(false);
  const baseRef = useRef<BaseValue>(base);
  const probeRef = useRef(probe);
  const negativeRef = useRef(negative);
  const drawRef = useRef<() => void>(() => {});
  const draggingRef = useRef(false);

  baseRef.current = base;
  probeRef.current = probe;
  negativeRef.current = negative;

  function chooseBase(next: BaseValue) {
    const max = maxFor(next);
    const xEnd = Math.log(max) / Math.log(next);
    const clamped = Math.max(MIN, Math.min(xEnd, probeRef.current));
    setBase(next);
    setProbe(Number(clamped.toFixed(2)));
  }

  function preset(nextBase: BaseValue, nextProbe: number) {
    setBase(nextBase);
    setProbe(nextProbe);
  }

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let stage: Stage | null = null;
    let dead = false;

    (async () => {
      const s = await mountStage(host);
      if (dead) { s.dispose(); return; }
      stage = s;
      const T = s.T;
      const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
      s.setCamera(cam);

      const ink = 0x2a2118;
      const orange = 0xe8722a;
      const blue = 0x5b8def;
      const green = 0x7fb069;
      const red = 0xd94b3a;

      const board = new T.Group();
      s.scene.add(board);

      function disposeBoard() {
        for (const child of [...board.children]) {
          board.remove(child);
          child.traverse((o) => {
            const any = o as unknown as {
              geometry?: { dispose?: () => void };
              material?: { map?: { dispose?: () => void }; dispose?: () => void } | { map?: { dispose?: () => void }; dispose?: () => void }[];
            };
            any.geometry?.dispose?.();
            const mats = Array.isArray(any.material) ? any.material : any.material ? [any.material] : [];
            for (const m of mats) { m.map?.dispose?.(); m.dispose?.(); }
          });
        }
      }

      function edge(x1: number, y1: number, x2: number, y2: number, color: number, width = 2, z = 6, opacity = 1) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const mesh = new T.Mesh(
          new T.BoxGeometry(1, width, width),
          new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })
        );
        mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
        mesh.rotation.z = Math.atan2(dy, dx);
        mesh.scale.x = Math.hypot(dx, dy);
        return mesh;
      }

      function dot(x: number, y: number, r: number, color: number, z = 30) {
        const mesh = new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshBasicMaterial({ color }));
        mesh.position.set(x, y, z);
        return mesh;
      }

      function label(text: string, x: number, y: number, color = "#2a2118", size = 12) {
        const spr = makeLabel(T, text, { color, size });
        spr.position.set(x, y, 40);
        return spr;
      }

      function draw() {
        disposeBoard();
        const b = baseRef.current;
        const max = maxFor(b);
        const step = stepFor(max);
        const xEnd = Math.log(max) / Math.log(b);
        const scale = PLOT.size / (max - MIN);
        const mx = (v: number) => PLOT.x + (v - MIN) * scale;
        const my = (v: number) => PLOT.y + (v - MIN) * scale;
        const cx = PLOT.x + PLOT.size / 2;
        const cy = PLOT.y + PLOT.size / 2;

        /* the square frame and a soft paper fill */
        const paper = new T.Mesh(
          new T.PlaneGeometry(PLOT.size, PLOT.size),
          new T.MeshBasicMaterial({ color: 0xfffaf2, transparent: true, opacity: 0.55, side: T.DoubleSide })
        );
        paper.position.set(cx, cy, 1);
        board.add(paper);
        board.add(edge(PLOT.x, PLOT.y, PLOT.x + PLOT.size, PLOT.y, ink, 2, 3, 0.55));
        board.add(edge(PLOT.x + PLOT.size, PLOT.y, PLOT.x + PLOT.size, PLOT.y + PLOT.size, ink, 2, 3, 0.55));
        board.add(edge(PLOT.x + PLOT.size, PLOT.y + PLOT.size, PLOT.x, PLOT.y + PLOT.size, ink, 2, 3, 0.55));
        board.add(edge(PLOT.x, PLOT.y + PLOT.size, PLOT.x, PLOT.y, ink, 2, 3, 0.55));

        /* grid */
        for (let v = 0; v <= max + 0.001; v += step) {
          board.add(edge(mx(v), PLOT.y, mx(v), PLOT.y + PLOT.size, ink, 1, 2, 0.08));
          board.add(edge(PLOT.x, my(v), PLOT.x + PLOT.size, my(v), ink, 1, 2, 0.08));
        }

        /* axes */
        board.add(edge(PLOT.x, my(0), PLOT.x + PLOT.size, my(0), ink, 2.4, 4, 0.7));
        board.add(edge(mx(0), PLOT.y, mx(0), PLOT.y + PLOT.size, ink, 2.4, 4, 0.7));

        /* the mirror line y = x */
        const diag = new T.BufferGeometry().setFromPoints([
          new T.Vector3(mx(MIN), my(MIN), 3),
          new T.Vector3(mx(max), my(max), 3),
        ]);
        board.add(new T.Line(diag, new T.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.28 })));
        board.add(label("y = x", mx(max) - 34, my(max) - 18, "#6b6259", 11));

        /* y = b^x */
        const expPts: import("three").Vector3[] = [];
        for (let i = 0; i <= 140; i++) {
          const x = MIN + (xEnd - MIN) * (i / 140);
          expPts.push(new T.Vector3(mx(x), my(Math.pow(b, x)), 8));
        }
        board.add(new T.Line(
          new T.BufferGeometry().setFromPoints(expPts),
          new T.LineBasicMaterial({ color: orange })
        ));

        /* x = log_b y, the reflection */
        const yStart = Math.pow(b, MIN);
        const logPts: import("three").Vector3[] = [];
        for (let i = 0; i <= 140; i++) {
          const y = yStart + (max - yStart) * (i / 140);
          logPts.push(new T.Vector3(mx(Math.log(y) / Math.log(b)), my(y), 8));
        }
        board.add(new T.Line(
          new T.BufferGeometry().setFromPoints(logPts),
          new T.LineBasicMaterial({ color: blue })
        ));

        const baseLabel = b === Math.E ? "e" : String(b);
        const expName = b === Math.E ? "y = eˣ" : `y = ${b}ˣ`;
        const logName = b === Math.E ? "x = ln y" : `x = log${b === 2 ? "₂" : b === 10 ? "₁₀" : "₃"} y`;
        const expAt = Math.min(xEnd, Math.max(MIN + 0.8, xEnd * 0.55));
        board.add(label(expName, mx(expAt) + 34, my(Math.pow(b, expAt)) + 20, "#8a3d10", 12));
        const logAt = Math.max(yStart, max * 0.55);
        board.add(label(logName, mx(Math.log(logAt) / Math.log(b)) - 18, my(logAt) + 24, "#173f73", 12));

        /* probe on the exponential and its reflection on the log */
        const p = Math.max(MIN, Math.min(xEnd, probeRef.current));
        const py = Math.pow(b, p);
        const px = mx(p);
        const pyw = my(py);
        const rx = mx(py);
        const ry = my(p);

        board.add(edge(px, my(0), px, pyw, orange, 1.6, 7, 0.5));
        board.add(edge(mx(0), pyw, px, pyw, orange, 1.6, 7, 0.5));
        board.add(edge(rx, my(0), rx, ry, blue, 1.6, 7, 0.5));
        board.add(edge(mx(0), ry, rx, ry, blue, 1.6, 7, 0.5));
        board.add(edge(px, pyw, rx, ry, green, 2, 9, 0.75));

        board.add(dot(px, pyw, 8, orange));
        board.add(dot(rx, ry, 7, blue));
        board.add(label(`(${fmt(p)}, ${fmt(py)})`, px + 44, pyw + 18, "#8a3d10", 11));
        board.add(label(`(${fmt(py)}, ${fmt(p)})`, rx + 44, ry - 18, "#173f73", 11));

        /* axis ticks, only a readable subset */
        const tickStep = max > 10 ? 20 : 2;
        for (let v = 0; v <= max + 0.001; v += tickStep) {
          board.add(label(String(v), mx(v), my(0) - 14, "#6b6259", 9));
          if (v > 0) board.add(label(String(v), mx(0) - 16, my(v), "#6b6259", 9));
        }

        /* the deliberate counter-example */
        if (negativeRef.current) {
          const nx = mx(0);
          const ny = my(-2);
          board.add(edge(nx - 8, ny - 8, nx + 8, ny + 8, red, 3, 30));
          board.add(edge(nx - 8, ny + 8, nx + 8, ny - 8, red, 3, 30));
          board.add(label("log_b(−2): no real value", nx + 80, ny + 16, "#a12d20", 11));
          board.add(label("bˣ is always positive", nx + 80, ny - 4, "#a12d20", 10));
        }

        /* drag hint at the probe */
        board.add(label("drag", px, pyw - 24, "#8a3d10", 10));
      }

      drawRef.current = draw;
      draw();

      s.onPointer((e, type) => {
        const p = s.toWorld(e);
        const inPlot = p.x >= PLOT.x && p.x <= PLOT.x + PLOT.size && p.y >= PLOT.y && p.y <= PLOT.y + PLOT.size;
        if (type === "down") {
          const b = baseRef.current;
          const max = maxFor(b);
          const xEnd = Math.log(max) / Math.log(b);
          const scale = PLOT.size / (max - MIN);
          const probeX = PLOT.x + (probeRef.current - MIN) * scale;
          const probeY = PLOT.y + (Math.pow(b, probeRef.current) - MIN) * scale;
          if (inPlot || near(p.x, p.y, probeX, probeY, 36)) {
            draggingRef.current = true;
            s.canvas.style.cursor = "grabbing";
            const value = MIN + ((p.x - PLOT.x) / PLOT.size) * (max - MIN);
            setProbe(Number(Math.max(MIN, Math.min(xEnd, value)).toFixed(2)));
          }
        } else if (type === "move" && draggingRef.current) {
          const b = baseRef.current;
          const max = maxFor(b);
          const xEnd = Math.log(max) / Math.log(b);
          const value = MIN + ((p.x - PLOT.x) / PLOT.size) * (max - MIN);
          setProbe(Number(Math.max(MIN, Math.min(xEnd, value)).toFixed(2)));
        } else if (type === "up") {
          draggingRef.current = false;
          s.canvas.style.cursor = "grab";
        }
      });
    })().catch((err) => console.error("[log sim] mount failed", err));

    return () => {
      dead = true;
      stage?.dispose();
    };
  }, []);

  useEffect(() => {
    drawRef.current();
  }, [base, probe, negative]);

  const max = maxFor(base);
  const xEnd = Math.log(max) / Math.log(base);
  const p = Math.max(MIN, Math.min(xEnd, probe));
  const y = Math.pow(base, p);
  const baseLabel = base === Math.E ? "e" : String(base);
  const presets: { label: string; base: BaseValue; probe: number }[] = [
    { label: "log₂ 8 = 3", base: 2, probe: 3 },
    { label: "log₁₀ 100 = 2", base: 10, probe: 2 },
    { label: "ln e = 1", base: Math.E, probe: 1 },
    { label: "log₂ ½ = −1", base: 2, probe: -1 },
  ];

  return (
    <div>
      <div className="relative rounded-xl overflow-hidden" style={{ height: 330, background: "var(--bg-2)" }}>
        <div ref={hostRef} className="absolute inset-0" />
        <div className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap gap-3 text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          <span>b = {baseLabel}</span>
          <span>{baseLabel}^{p.toFixed(2)} = {fmt(y)}</span>
          <span>log_{baseLabel}({fmt(y)}) = {p.toFixed(2)}</span>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2.5 text-[11.5px]" style={{ color: "var(--muted)" }}>
          drag the probe
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {([2, Math.E, 10] as BaseValue[]).map((value) => (
          <button
            key={value}
            type="button"
            className="chip !py-1 !px-2.5 text-[11px]"
            style={{ cursor: "pointer", ...(base === value ? { background: "var(--ink)", color: "var(--bg)" } : {}) }}
            onClick={() => chooseBase(value)}
          >
            base {value === Math.E ? "e" : value}
          </button>
        ))}
        <span className="w-px self-stretch mx-1" style={{ background: "var(--line)" }} />
        {presets.map((item) => (
          <button
            key={item.label}
            type="button"
            className="chip !py-1 !px-2.5 text-[11px]"
            style={{ cursor: "pointer" }}
            onClick={() => preset(item.base, item.probe)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          className="chip !py-1 !px-2.5 text-[11px]"
          style={{ cursor: "pointer", ...(negative ? { background: "var(--ink)", color: "var(--bg)" } : {}) }}
          onClick={() => setNegative((v) => !v)}
        >
          negative input
        </button>
      </div>
      <p className="text-[12px] muted mt-2 leading-relaxed">
        {negative
          ? "No real exponent turns bˣ negative, so log_b(−2) has no real value. The log curve lives only to the right of the y-axis."
          : `The orange point is b^${p.toFixed(2)} = ${fmt(y)}. Its blue mirror says log_${baseLabel} ${fmt(y)} = ${p.toFixed(2)} — the same fact with the axes swapped.`}
      </p>
    </div>
  );
}
