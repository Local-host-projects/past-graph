"use client";

/**
 * Pythagoras, as an area proof you can pull apart.
 *
 * Drag the end of either leg. The two leg-squares and the square on the
 * hypotenuse rebuild from the same numbers, so a² + b² = c² is an area
 * identity you can see rather than a formula you recite. Presets load real
 * triples; the readout reports the areas, not just the sides.
 */
import { useEffect, useRef, useState } from "react";
import { mountStage, makeLabel, type Stage } from "./stage";

const ORIGIN = { x: -185, y: -125 };
const SCALE = 10;
const MIN_A = 2;
const MAX_A = 18;
const MIN_B = 2;
const MAX_B = 15;

type Values = { a: number; b: number };

function near(px: number, py: number, x: number, y: number, r = 28) {
  return Math.hypot(px - x, py - y) <= r;
}

export default function PythagorasSim() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<Values>({ a: 3, b: 4 });
  const valuesRef = useRef(values);
  const dragRef = useRef<"a" | "b" | null>(null);
  const drawRef = useRef<() => void>(() => {});

  function set(next: Values) {
    valuesRef.current = next;
    setValues(next);
    drawRef.current();
  }

  function preset(a: number, b: number) {
    dragRef.current = null;
    set({ a, b });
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
      const green = 0x7fb069;
      const blue = 0x5b8def;
      const orange = 0xe8722a;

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

      function plane(w: number, h: number, color: number, opacity: number, x: number, y: number, rot = 0) {
        const mesh = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color, transparent: true, opacity, side: T.DoubleSide })
        );
        mesh.position.set(x, y, 2);
        mesh.rotation.z = rot;
        return mesh;
      }

      function outline(points: [number, number][], color: number, z = 8) {
        const geo = new T.BufferGeometry().setFromPoints(points.map(([x, y]) => new T.Vector3(x, y, z)));
        return new T.LineLoop(geo, new T.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
      }

      function edge(x1: number, y1: number, x2: number, y2: number, color: number, width = 4, z = 6) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const mesh = new T.Mesh(
          new T.BoxGeometry(1, width, width),
          new T.MeshBasicMaterial({ color })
        );
        mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
        mesh.rotation.z = Math.atan2(dy, dx);
        mesh.scale.x = Math.hypot(dx, dy);
        return mesh;
      }

      function grid(w: number, h: number, x: number, y: number, color: number, rot = 0) {
        const pts: import("three").Vector3[] = [];
        const step = 10;
        for (let gx = -w / 2; gx <= w / 2 + 0.1; gx += step) {
          pts.push(new T.Vector3(gx, -h / 2, 1), new T.Vector3(gx, h / 2, 1));
        }
        for (let gy = -h / 2; gy <= h / 2 + 0.1; gy += step) {
          pts.push(new T.Vector3(-w / 2, gy, 1), new T.Vector3(w / 2, gy, 1));
        }
        const geo = new T.BufferGeometry().setFromPoints(pts);
        const line = new T.LineSegments(
          geo,
          new T.LineBasicMaterial({ color, transparent: true, opacity: 0.28 })
        );
        line.position.set(x, y, 3);
        line.rotation.z = rot;
        return line;
      }

      function label(text: string, x: number, y: number, color = "#2a2118", size = 15) {
        const spr = makeLabel(T, text, { color, size });
        spr.position.set(x, y, 30);
        return spr;
      }

      function draw() {
        disposeBoard();
        const { a, b } = valuesRef.current;
        const aw = a * SCALE;
        const bw = b * SCALE;
        const c = Math.hypot(a, b);
        const cw = c * SCALE;
        const p1 = { x: ORIGIN.x + aw, y: ORIGIN.y };
        const p2 = { x: ORIGIN.x, y: ORIGIN.y + bw };

        /* the two leg squares, built outward from the right angle */
        board.add(plane(aw, aw, green, 0.3, ORIGIN.x + aw / 2, ORIGIN.y - aw / 2));
        board.add(grid(aw, aw, ORIGIN.x + aw / 2, ORIGIN.y - aw / 2, green));
        board.add(outline([
          [ORIGIN.x, ORIGIN.y], [ORIGIN.x + aw, ORIGIN.y],
          [ORIGIN.x + aw, ORIGIN.y - aw], [ORIGIN.x, ORIGIN.y - aw],
        ], green));

        board.add(plane(bw, bw, blue, 0.3, ORIGIN.x - bw / 2, ORIGIN.y + bw / 2));
        board.add(grid(bw, bw, ORIGIN.x - bw / 2, ORIGIN.y + bw / 2, blue));
        board.add(outline([
          [ORIGIN.x, ORIGIN.y], [ORIGIN.x, ORIGIN.y + bw],
          [ORIGIN.x - bw, ORIGIN.y + bw], [ORIGIN.x - bw, ORIGIN.y],
        ], blue));

        /* the hypotenuse square, rotated onto the hypotenuse */
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        const nx = dy / len;
        const ny = -dx / len;
        const cx = mx + nx * (cw / 2);
        const cy = my + ny * (cw / 2);
        const rot = Math.atan2(dy, dx);
        board.add(plane(cw, cw, orange, 0.24, cx, cy, rot));
        board.add(grid(cw, cw, cx, cy, orange, rot));
        board.add(outline([
          [p1.x, p1.y],
          [p1.x + nx * cw, p1.y + ny * cw],
          [p2.x + nx * cw, p2.y + ny * cw],
          [p2.x, p2.y],
        ], orange));

        /* triangle itself */
        const tri = new T.BufferGeometry();
        tri.setAttribute("position", new T.BufferAttribute(new Float32Array([
          ORIGIN.x, ORIGIN.y, 12,
          p1.x, p1.y, 12,
          p2.x, p2.y, 12,
        ]), 3));
        tri.setIndex([0, 1, 2]);
        board.add(new T.Mesh(tri, new T.MeshBasicMaterial({
          color: 0xfff6e8, transparent: true, opacity: 0.9, side: T.DoubleSide,
        })));
        board.add(edge(ORIGIN.x, ORIGIN.y, p1.x, p1.y, ink, 5));
        board.add(edge(ORIGIN.x, ORIGIN.y, p2.x, p2.y, ink, 5));
        board.add(edge(p1.x, p1.y, p2.x, p2.y, orange, 6));

        /* right-angle mark */
        const mark = 16;
        board.add(edge(ORIGIN.x, ORIGIN.y + mark, ORIGIN.x + mark, ORIGIN.y + mark, ink, 2, 9));
        board.add(edge(ORIGIN.x + mark, ORIGIN.y + mark, ORIGIN.x + mark, ORIGIN.y, ink, 2, 9));

        /* labels live on the squares */
        board.add(label(`a² = ${(a * a).toFixed(0)}`, ORIGIN.x + aw / 2, ORIGIN.y - aw / 2, "#1d4d1f", 16));
        board.add(label(`b² = ${(b * b).toFixed(0)}`, ORIGIN.x - bw / 2, ORIGIN.y + bw / 2, "#173f73", 16));
        board.add(label(`c² = ${(c * c).toFixed(1)}`, cx, cy, "#8a3d10", 16));
        board.add(label(`a = ${a.toFixed(1)}`, ORIGIN.x + aw / 2, ORIGIN.y + 13, "#1d4d1f", 13));
        board.add(label(`b = ${b.toFixed(1)}`, ORIGIN.x - 13, ORIGIN.y + bw / 2, "#173f73", 13));
        board.add(label(`c = ${c.toFixed(2)}`, (p1.x + p2.x) / 2 - 20, (p1.y + p2.y) / 2 + 18, "#8a3d10", 13));

        /* drag handles */
        const handle = (x: number, y: number, color: number) => {
          const h = new T.Mesh(new T.CircleGeometry(9, 24), new T.MeshBasicMaterial({ color }));
          h.position.set(x, y, 40);
          return h;
        };
        board.add(handle(p1.x, p1.y, green));
        board.add(handle(p2.x, p2.y, blue));
      }

      drawRef.current = draw;
      draw();

      s.onPointer((e, type) => {
        const p = s.toWorld(e);
        const { a, b } = valuesRef.current;
        if (type === "down") {
          if (near(p.x, p.y, ORIGIN.x + a * SCALE, ORIGIN.y)) {
            dragRef.current = "a";
            s.canvas.style.cursor = "grabbing";
          } else if (near(p.x, p.y, ORIGIN.x, ORIGIN.y + b * SCALE)) {
            dragRef.current = "b";
            s.canvas.style.cursor = "grabbing";
          }
        } else if (type === "move" && dragRef.current) {
          if (dragRef.current === "a") {
            const next = Math.max(MIN_A, Math.min(MAX_A, (p.x - ORIGIN.x) / SCALE));
            if (Math.abs(next - a) >= 0.08) set({ a: next, b });
          } else {
            const next = Math.max(MIN_B, Math.min(MAX_B, (p.y - ORIGIN.y) / SCALE));
            if (Math.abs(next - b) >= 0.08) set({ a, b: next });
          }
        } else if (type === "up") {
          dragRef.current = null;
          s.canvas.style.cursor = "grab";
        }
      });
    })().catch((err) => console.error("[pythagoras sim] mount failed", err));

    return () => {
      dead = true;
      stage?.dispose();
    };
  }, []);

  const c = Math.hypot(values.a, values.b);
  const triple = Math.abs(c - Math.round(c)) < 0.001;
  const presets: [string, number, number][] = [
    ["3 · 4 · 5", 3, 4],
    ["5 · 12 · 13", 5, 12],
    ["8 · 15 · 17", 8, 15],
    ["6 · 8 · 10", 6, 8],
  ];

  return (
    <div>
      <div className="relative rounded-xl overflow-hidden" style={{ height: 330, background: "var(--bg-2)" }}>
        <div ref={hostRef} className="absolute inset-0" />
        <div className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap gap-3 text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          <span>a {values.a.toFixed(1)}</span>
          <span>b {values.b.toFixed(1)}</span>
          <span>c {c.toFixed(2)}</span>
          <span>{triple ? "PYTHAGOREAN TRIPLE" : "a² + b² = c²"}</span>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2.5 text-[11.5px]" style={{ color: "var(--muted)" }}>
          drag either leg handle
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {presets.map(([label, a, b]) => (
          <button
            key={label}
            type="button"
            className="chip !py-1 !px-2.5 text-[11px]"
            style={{ cursor: "pointer" }}
            onClick={() => preset(a, b)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
