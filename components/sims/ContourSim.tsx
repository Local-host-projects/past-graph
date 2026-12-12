"use client";

/**
 * Contour lab — a real height field with marching-squares contour lines.
 * Drag A or B across the relief; the readout gives elevation, horizontal
 * distance, rise, gradient and bearing. One world unit = 10 m across and
 * 5 m vertically, so the numbers are real map-work numbers.
 */
import { useEffect, useRef, useState } from "react";
import type * as ThreeTypes from "three";
import { mountStage, makeLabel, type Stage } from "./stage";

const W = 560;
const H = 340;
const NX = 112;
const NY = 68;
const M_PER_X = 10;
const M_PER_Z = 5;
const LEVELS = [14, 24, 34, 44, 54, 64];

function heightAt(x: number, y: number) {
  const hills = [
    { x: -150, y: 58, r: 120, h: 46 },
    { x: 122, y: -42, r: 146, h: 62 },
    { x: 36, y: 128, r: 96, h: 30 },
    { x: 212, y: 108, r: 82, h: 22 },
  ];
  let h = 6;
  for (const hill of hills) {
    h += hill.h * Math.exp(-(((x - hill.x) ** 2 + (y - hill.y) ** 2) / (2 * hill.r ** 2)));
  }
  h -= 14 * Math.exp(-(((x + 48) ** 2 + (y + 92) ** 2) / (2 * 84 ** 2)));
  return Math.max(2, h);
}

function terrainColor(h: number, T: typeof import("three")) {
  const stops = [
    { at: 2, c: 0x527a43 },
    { at: 18, c: 0x7e9a4f },
    { at: 34, c: 0xada35d },
    { at: 50, c: 0xbc8656 },
    { at: 68, c: 0xe7dcc7 },
  ];
  const x = Math.max(2, Math.min(68, h));
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (x >= stops[i].at && x <= stops[i + 1].at) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const t = b.at === a.at ? 0 : (x - a.at) / (b.at - a.at);
  return new T.Color(a.c).lerp(new T.Color(b.c), t);
}

function bearing(dx: number, dy: number) {
  return (Math.atan2(dx, dy) * 180) / Math.PI + 360;
}

export default function ContourSim() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState({ ha: 0, hb: 0, dist: 0, rise: 0, grad: 0, bear: 0 });
  const st = useRef({ ax: -170, ay: -52, bx: 150, by: 70, drag: null as null | "a" | "b" });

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

      /* base slab */
      const base = new T.Mesh(
        new T.BoxGeometry(W + 20, H + 20, 14),
        new T.MeshStandardMaterial({ color: 0x2b251c, roughness: 0.92 })
      );
      base.position.set(0, 0, -12);
      s.scene.add(base);

      /* height field */
      const geo = new T.PlaneGeometry(W, H, NX, NY);
      const pos = geo.attributes.position as ThreeTypes.BufferAttribute;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = heightAt(x, y);
        pos.setZ(i, z);
        const c = terrainColor(z, T);
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const terrain = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02, side: T.DoubleSide })
      );
      s.scene.add(terrain);

      const extra = new T.DirectionalLight(0xfff2da, 0.75);
      extra.position.set(-260, -80, 240);
      s.scene.add(extra);

      /* contour lines by marching squares */
      const verts: number[] = [];
      const stepX = W / NX;
      const stepY = H / NY;
      const x0base = -W / 2;
      const y0base = -H / 2;
      for (let i = 0; i < NX; i++) {
        const x0 = x0base + i * stepX;
        const x1 = x0 + stepX;
        for (let j = 0; j < NY; j++) {
          const y0 = y0base + j * stepY;
          const y1 = y0 + stepY;
          const h00 = heightAt(x0, y0);
          const h10 = heightAt(x1, y0);
          const h11 = heightAt(x1, y1);
          const h01 = heightAt(x0, y1);
          for (const level of LEVELS) {
            const cross: [number, number][] = [];
            const edge = (ha: number, hb: number, ax: number, ay: number, bx: number, by: number) => {
              if ((ha < level) !== (hb < level)) {
                const t = (level - ha) / (hb - ha);
                cross.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
              }
            };
            edge(h00, h10, x0, y0, x1, y0);
            edge(h10, h11, x1, y0, x1, y1);
            edge(h11, h01, x1, y1, x0, y1);
            edge(h01, h00, x0, y1, x0, y0);
            if (cross.length === 2) {
              verts.push(cross[0][0], cross[0][1], level + 1.4, cross[1][0], cross[1][1], level + 1.4);
            } else if (cross.length === 4) {
              verts.push(cross[0][0], cross[0][1], level + 1.4, cross[1][0], cross[1][1], level + 1.4);
              verts.push(cross[2][0], cross[2][1], level + 1.4, cross[3][0], cross[3][1], level + 1.4);
            }
          }
        }
      }
      const cGeo = new T.BufferGeometry();
      cGeo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      const contours = new T.LineSegments(
        cGeo,
        new T.LineBasicMaterial({ color: 0x3f3122, transparent: true, opacity: 0.52 })
      );
      s.scene.add(contours);

      /* a river through the low ground */
      const riverPts: ThreeTypes.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = -250 + (i / 40) * 500;
        const y = -108 + Math.sin(i * 0.33) * 16 + Math.sin(i * 0.11) * 34;
        riverPts.push(new T.Vector3(x, y, heightAt(x, y) + 1.8));
      }
      const river = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(riverPts), 80, 2.6, 8, false),
        new T.MeshStandardMaterial({ color: 0x4f8fb8, roughness: 0.3, metalness: 0.1 })
      );
      s.scene.add(river);

      /* pins */
      function makePin(hex: number) {
        const g = new T.Group();
        const stem = new T.Mesh(
          new T.CylinderGeometry(2.2, 2.2, 28, 10),
          new T.MeshStandardMaterial({ color: hex, roughness: 0.4 })
        );
        stem.rotation.x = Math.PI / 2;
        stem.position.z = 14;
        g.add(stem);
        const head = new T.Mesh(
          new T.SphereGeometry(6.4, 18, 14),
          new T.MeshStandardMaterial({ color: hex, roughness: 0.35 })
        );
        head.position.z = 30;
        g.add(head);
        const ring = new T.Mesh(
          new T.TorusGeometry(8, 1.4, 8, 24),
          new T.MeshBasicMaterial({ color: 0xf5f0e4, transparent: true, opacity: 0.75 })
        );
        ring.position.z = 1.6;
        g.add(ring);
        s.scene.add(g);
        return g;
      }
      const pinA = makePin(0xe8722a);
      const pinB = makePin(0x0071e3);

      const labA = makeLabel(T, "A", { size: 13, bg: "rgba(232,114,42,0.94)", color: "#201a11" });
      const labB = makeLabel(T, "B", { size: 13, bg: "rgba(0,113,227,0.94)", color: "#f5f0e4" });
      s.scene.add(labA, labB);

      const lineGeo = new T.BufferGeometry();
      lineGeo.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(25 * 3), 3));
      const crossLine = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0x201a11, transparent: true, opacity: 0.7 }));
      s.scene.add(crossLine);

      /* scale bar */
      const scale = new T.Mesh(
        new T.BoxGeometry(100, 3, 2),
        new T.MeshBasicMaterial({ color: 0x201a11, transparent: true, opacity: 0.75 })
      );
      scale.position.set(-210, -192, 4);
      s.scene.add(scale);
      const scaleLabel = makeLabel(T, "1 km", { size: 9, bg: "rgba(245,240,228,0.9)", color: "#201a11" });
      scaleLabel.position.set(-210, -176, 4);
      s.scene.add(scaleLabel);

      function apply() {
        const { ax, ay, bx, by } = st.current;
        const ha = heightAt(ax, ay);
        const hb = heightAt(bx, by);
        pinA.position.set(ax, ay, ha);
        pinB.position.set(bx, by, hb);
        labA.position.set(ax, ay, ha + 46);
        labB.position.set(bx, by, hb + 46);

        const pts: ThreeTypes.Vector3[] = [];
        const n = 24;
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n;
          const y = ay + ((by - ay) * i) / n;
          pts.push(new T.Vector3(x, y, heightAt(x, y) + 2.6));
        }
        const attr = lineGeo.attributes.position as ThreeTypes.BufferAttribute;
        for (let i = 0; i <= n; i++) {
          attr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
        }
        attr.needsUpdate = true;
        lineGeo.computeBoundingSphere();

        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy) * M_PER_X;
        const rise = (hb - ha) * M_PER_Z;
        const grad = dist > 0 ? (rise / dist) * 100 : 0;
        setRead({ ha: ha * M_PER_Z, hb: hb * M_PER_Z, dist, rise, grad, bear: bearing(dx, dy) });
      }
      apply();

      s.onPointer((e, type) => {
        const p = s.toWorld(e);
        if (type === "down") {
          const da = Math.hypot(p.x - st.current.ax, p.y - st.current.ay);
          const db = Math.hypot(p.x - st.current.bx, p.y - st.current.by);
          if (da < 34) st.current.drag = "a";
          else if (db < 34) st.current.drag = "b";
          if (st.current.drag) s.canvas.style.cursor = "grabbing";
        } else if (type === "move" && st.current.drag) {
          const x = Math.max(-W / 2 + 18, Math.min(W / 2 - 18, p.x));
          const y = Math.max(-H / 2 + 18, Math.min(H / 2 - 18, p.y));
          if (st.current.drag === "a") { st.current.ax = x; st.current.ay = y; }
          else { st.current.bx = x; st.current.by = y; }
          apply();
        } else if (type === "up") {
          st.current.drag = null;
          s.canvas.style.cursor = "grab";
        }
      });
    })().catch(() => {});

    return () => {
      dead = true;
      stage?.dispose();
    };
  }, []);

  const direction = read.rise >= 0 ? "uphill" : "downhill";
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-2)" }}>
      <div className="relative" style={{ height: 320 }}>
        <div ref={hostRef} className="absolute inset-0" />
        <div className="pointer-events-none absolute left-3 top-2.5 flex flex-col gap-1 text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          <span>A {read.ha.toFixed(0)} m · B {read.hb.toFixed(0)} m</span>
          <span>{read.rise >= 0 ? "+" : ""}{read.rise.toFixed(0)} m {direction}</span>
        </div>
        <div className="pointer-events-none absolute right-3 top-2.5 text-right text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          <div>{read.dist.toFixed(0)} m apart</div>
          <div style={{ color: "var(--ink)", fontWeight: 650 }}>gradient {read.grad.toFixed(1)}%</div>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2.5 text-[11.5px]" style={{ color: "var(--muted)" }}>
          drag A or B · contours every 50 m · bearing {read.bear.toFixed(0)}°
        </div>
      </div>
      <div className="p-3.5 sm:p-4 border-t text-[12.5px] leading-relaxed" style={{ borderColor: "var(--hairline)" }}>
        <strong>Gradient = rise ÷ run.</strong>{" "}
        Here the run is {read.dist.toFixed(0)} m and the rise is {Math.abs(read.rise).toFixed(0)} m, so the gradient is{" "}
        {read.grad.toFixed(1)}% {read.rise >= 0 ? "up" : "down"} the slope. Closely packed contours mean a steep face; widely spaced
        contours mean gentle ground.
      </div>
    </div>
  );
}
