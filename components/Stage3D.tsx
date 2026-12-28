"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/* ---------------------------------------------------------------------------
   Stage3D — the real construction stage.

   This is not an SVG in a perspective frame. Every world below is built from
   actual Three.js geometry, lit by actual lights, seen through a perspective
   camera. The construction grammar is finite (bridge, circuit, trajectory,
   wave, atom, reaction, cell, punnett, geometry, bars, molecule, network,
   force, market, ruler, number line, graph, sentence, osmosis, mesh,
   droplets). The topic chooses the family; the landed step chooses which
   chunk of that family exists. Each step therefore changes the geometry, not
   just its opacity.
--------------------------------------------------------------------------- */

const PAPER = "#f5f0e4";
const LEAF = "#c8f55b";
const ZEST = "#ff6320";
const STONE = "#d8d0bf";
const STEEL = "#93a07c";
const INK = "#201a11";

type Ctx = { total: number; labels: string[] };
type Part = { step: number; obj: THREE.Group };
type Build = {
  group: THREE.Group;
  parts: Part[];
  tick?: (t: number, built: number, complete: boolean) => void;
};

type Assembly = Build & { add: (obj: THREE.Group, step: number) => void };

function makeAssembly(): Assembly {
  const group = new THREE.Group();
  const parts: Part[] = [];
  const add = (obj: THREE.Group, step: number) => {
    obj.visible = false;
    group.add(obj);
    parts.push({ step: Math.max(0, step), obj });
  };
  return { group, parts, add };
}

function slot(total: number, n: number, i: number) {
  return Math.min(Math.max(0, total - 1), Math.floor((i * total) / n));
}

function mat(color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.14, ...extra });
}

function box(w: number, h: number, d: number, color: string, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rt: number, rb: number, h: number, color: string, seg = 20, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function sph(r: number, color: string, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), mat(color, extra));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function edge(a: THREE.Vector3, b: THREE.Vector3, color: string, r = 0.028) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const m = cyl(r, r, Math.max(0.001, len), color, 10);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}

function arrow(from: THREE.Vector3, to: THREE.Vector3, color: string, r = 0.032) {
  const g = new THREE.Group();
  const dir = to.clone().sub(from);
  const len = dir.length();
  const shaft = cyl(r, r, Math.max(0.001, len - 0.16), color, 10);
  shaft.position.copy(from).add(dir).multiplyScalar(0.5);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 12), mat(color));
  head.position.copy(to).sub(dir.clone().normalize().multiplyScalar(0.09));
  head.quaternion.copy(shaft.quaternion);
  g.add(shaft, head);
  return g;
}

function linePath(points: THREE.Vector3[], color: string, dashed = false, opacity = 0.85) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const m = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.09, gapSize: 0.07, transparent: true, opacity })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geo, m);
  if (dashed) line.computeLineDistances();
  return line;
}

function tubePath(points: THREE.Vector3[], radius: number, color: string, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, "catmullrom", 0.35);
  const geo = new THREE.TubeGeometry(curve, Math.max(16, points.length * 12), radius, 8, closed);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.4, metalness: 0.3 }));
  m.castShadow = true;
  return m;
}

function labelSprite(text: string, color = PAPER, bg = "rgba(32,26,17,0.86)") {
  const pad = 16;
  const fs = 30;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
  const w = Math.max(64, Math.ceil(measure.measureText(text).width) + pad * 2);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
  g.fillStyle = bg;
  g.beginPath();
  const r = 16;
  g.moveTo(r, 0);
  g.arcTo(w, 0, w, 64, r);
  g.arcTo(w, 64, 0, 64, r);
  g.arcTo(0, 64, 0, 0, r);
  g.arcTo(0, 0, w, 0, r);
  g.closePath();
  g.fill();
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set((w / 64) * 0.42, 0.42, 1);
  return sprite;
}

function floorShadow(group: THREE.Group) {
  const plate = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 64),
    new THREE.MeshStandardMaterial({ color: "#15120d", roughness: 0.96, metalness: 0.04 })
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = -1.18;
  plate.receiveShadow = true;
  group.add(plate);
}

/* ------------------------------------------------------------------------- */
/* Family builders                                                           */
/* ------------------------------------------------------------------------- */

function buildBridge({ total }: Ctx): Build {
  const a = makeAssembly();
  const piers = new THREE.Group();
  [-1.55, 1.55].forEach((x) => {
    const p = box(0.3, 1.35, 0.6, STONE);
    p.position.set(x, -0.5, 0);
    piers.add(p);
    const cap = box(0.44, 0.12, 0.78, STONE);
    cap.position.set(x, 0.19, 0);
    piers.add(cap);
  });
  [-2.5, 2.5].forEach((x) => {
    const ab = box(0.5, 0.55, 0.9, STONE);
    ab.position.set(x, -0.92, 0);
    piers.add(ab);
  });
  a.add(piers, slot(total, 4, 0));

  const deck = new THREE.Group();
  const d = box(5.6, 0.16, 0.85, ZEST);
  d.position.y = 0.3;
  deck.add(d);
  a.add(deck, slot(total, 4, 1));

  const truss = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const x = -2.4 + i * 0.8;
    const v = box(0.07, 0.74, 0.08, LEAF);
    v.position.set(x, 0.75, 0);
    truss.add(v);
    if (i < 6) {
      const diag = box(0.07, 0.96, 0.08, LEAF);
      diag.position.set(x + 0.4, 0.75, 0);
      diag.rotation.z = 0.7;
      truss.add(diag);
    }
  }
  const chord = box(5.0, 0.08, 0.12, LEAF);
  chord.position.y = 1.12;
  truss.add(chord);
  a.add(truss, slot(total, 4, 2));

  const loads = new THREE.Group();
  [-1.1, 0, 1.1].forEach((x) => {
    loads.add(arrow(new THREE.Vector3(x, 0.55, 0), new THREE.Vector3(x, -0.45, 0), ZEST));
  });
  const tag = labelSprite("load", ZEST);
  tag.position.set(0, -0.75, 0.3);
  loads.add(tag);
  a.add(loads, slot(total, 4, 3));
  return a;
}

function buildCircuit({ total }: Ctx): Build {
  const a = makeAssembly();
  const board = new THREE.Group();
  const b = box(5.2, 0.14, 2.3, "#2b251c");
  b.position.y = -1.05;
  board.add(b);
  const bat = cyl(0.22, 0.22, 0.92, LEAF, 22);
  bat.rotation.z = Math.PI / 2;
  bat.position.set(-1.95, -0.55, 0.28);
  board.add(bat);
  const cap = cyl(0.07, 0.07, 0.2, PAPER, 12);
  cap.rotation.z = Math.PI / 2;
  cap.position.set(-1.4, -0.55, 0.28);
  board.add(cap);
  a.add(board, slot(total, 4, 0));

  const wireA = new THREE.Group();
  wireA.add(tubePath([
    new THREE.Vector3(-1.95, -0.55, 0.28),
    new THREE.Vector3(-1.95, 0.45, 0.28),
    new THREE.Vector3(-1.0, 0.45, 0.28),
  ], 0.026, PAPER));
  const r1 = box(0.55, 0.3, 0.3, ZEST);
  r1.position.set(-0.55, 0.45, 0.28);
  wireA.add(r1);
  const l1 = labelSprite("R₁", PAPER);
  l1.position.set(-0.55, 0.78, 0.28);
  wireA.add(l1);
  a.add(wireA, slot(total, 4, 1));

  const wireB = new THREE.Group();
  wireB.add(tubePath([
    new THREE.Vector3(-0.2, 0.45, 0.28),
    new THREE.Vector3(1.55, 0.45, 0.28),
    new THREE.Vector3(1.55, -0.55, 0.28),
  ], 0.026, PAPER));
  const r2 = box(0.55, 0.3, 0.3, ZEST);
  r2.position.set(0.65, 0.45, 0.28);
  wireB.add(r2);
  const l2 = labelSprite("R₂", PAPER);
  l2.position.set(0.65, 0.78, 0.28);
  wireB.add(l2);
  a.add(wireB, slot(total, 4, 2));

  const close = new THREE.Group();
  close.add(tubePath([
    new THREE.Vector3(1.55, -0.55, 0.28),
    new THREE.Vector3(-1.95, -0.55, 0.28),
  ], 0.026, PAPER));
  const sw = box(0.36, 0.08, 0.16, LEAF);
  sw.position.set(-1.0, -0.55, 0.28);
  sw.rotation.z = -0.5;
  close.add(sw);
  const particles: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const p = sph(0.055, LEAF);
    close.add(p);
    particles.push(p);
  }
  a.add(close, slot(total, 4, 3));

  const loop = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.95, -0.55, 0.28),
    new THREE.Vector3(-1.95, 0.45, 0.28),
    new THREE.Vector3(1.55, 0.45, 0.28),
    new THREE.Vector3(1.55, -0.55, 0.28),
  ], true, "catmullrom", 0.2);

  a.tick = (t, built, complete) => {
    if (!complete || built < total) return;
    particles.forEach((p, i) => {
      const at = (t * 0.11 + i / particles.length) % 1;
      p.position.copy(loop.getPointAt(at));
    });
  };
  return a;
}

function buildTrajectory({ total }: Ctx): Build {
  const a = makeAssembly();
  const ground = new THREE.Group();
  const g = box(6.4, 0.1, 2.6, "#332d22");
  g.position.y = -1.08;
  ground.add(g);
  const ramp = box(0.5, 0.08, 0.7, LEAF);
  ramp.position.set(-2.3, -0.92, 0);
  ramp.rotation.z = -0.5;
  ground.add(ramp);
  a.add(ground, slot(total, 4, 0));

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.2, -0.85, 0),
    new THREE.Vector3(-1.2, 0.2, 0),
    new THREE.Vector3(-0.1, 1.0, 0),
    new THREE.Vector3(1.0, 0.62, 0),
    new THREE.Vector3(2.25, -0.9, 0),
  ]);
  const arc = new THREE.Group();
  const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.022, 8, false), mat(LEAF, { metalness: 0.4 }));
  arc.add(arcMesh);
  a.add(arc, slot(total, 4, 1));

  const flight = new THREE.Group();
  const ball = sph(0.12, ZEST);
  ball.position.copy(curve.getPointAt(0));
  flight.add(ball);
  const vel = arrow(curve.getPointAt(0), curve.getPointAt(0).clone().add(new THREE.Vector3(0.7, 0.5, 0)), PAPER);
  flight.add(vel);
  a.add(flight, slot(total, 4, 2));

  const marks = new THREE.Group();
  const apex = new THREE.Vector3(-0.1, 1.0, 0);
  const dash = linePath([new THREE.Vector3(-0.1, -1.03, 0), new THREE.Vector3(-0.1, 1.0, 0)], PAPER, true, 0.5);
  marks.add(dash);
  const range = box(1.4, 0.02, 0.08, ZEST);
  range.position.set(0, -1.0, 0.5);
  marks.add(range);
  const apexTag = labelSprite("apex", LEAF);
  apexTag.position.copy(apex).add(new THREE.Vector3(0.45, 0.1, 0));
  marks.add(apexTag);
  a.add(marks, slot(total, 4, 3));

  a.tick = (t, built, complete) => {
    if (!complete || built < total) return;
    const at = (t * 0.16) % 1;
    ball.position.copy(curve.getPointAt(at));
    vel.visible = at < 0.2;
  };
  return a;
}

function buildWave({ total }: Ctx): Build {
  const a = makeAssembly();
  const axis = new THREE.Group();
  axis.add(linePath([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.6, 0, 0)], PAPER, false, 0.4));
  a.add(axis, slot(total, 4, 0));

  const sine = (x: number) => Math.sin(((x + 2.6) / 5.2) * Math.PI * 4) * 0.62;
  const segment = (x0: number, x1: number, color: string) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = x0 + ((x1 - x0) * i) / 40;
      pts.push(new THREE.Vector3(x, sine(x), 0));
    }
    return tubePath(pts, 0.03, color);
  };

  const s1 = new THREE.Group();
  s1.add(segment(-2.6, -0.9, LEAF));
  a.add(s1, slot(total, 4, 1));
  const s2 = new THREE.Group();
  s2.add(segment(-0.9, 0.9, LEAF));
  a.add(s2, slot(total, 4, 2));

  const marks = new THREE.Group();
  marks.add(segment(0.9, 2.6, ZEST));
  const aLine = linePath([new THREE.Vector3(-1.9, 0, 0), new THREE.Vector3(-1.9, 0.62, 0)], ZEST, true, 0.8);
  marks.add(aLine);
  const aTag = labelSprite("A", ZEST);
  aTag.position.set(-1.75, 0.72, 0);
  marks.add(aTag);
  const lambda = linePath([new THREE.Vector3(-1.3, -0.86, 0), new THREE.Vector3(1.3, -0.86, 0)], PAPER, false, 0.5);
  marks.add(lambda);
  const lTag = labelSprite("λ", PAPER);
  lTag.position.set(0, -1.02, 0);
  marks.add(lTag);
  a.add(marks, slot(total, 4, 3));
  return a;
}

function buildAtom({ total }: Ctx): Build {
  const a = makeAssembly();
  const nucleus = new THREE.Group();
  const core = sph(0.32, ZEST);
  nucleus.add(core);
  const n1 = sph(0.12, LEAF);
  n1.position.set(0.18, 0.16, 0.1);
  nucleus.add(n1);
  const n2 = sph(0.12, PAPER);
  n2.position.set(-0.16, -0.1, -0.12);
  nucleus.add(n2);
  a.add(nucleus, slot(total, 4, 0));

  const spins: THREE.Group[] = [];
  const shells = [0.78, 1.22, 1.66];
  shells.forEach((radius, i) => {
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    pivot.rotation.x = 0.34 * (i - 1);
    pivot.rotation.z = 0.22 * i;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 8, 64), mat(i === 2 ? LEAF : PAPER, { metalness: 0.5, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    spin.add(ring);
    const count = 2 + i * 2;
    for (let j = 0; j < count; j++) {
      const angle = (j / count) * Math.PI * 2;
      const e = sph(0.055, i === 2 ? LEAF : ZEST);
      e.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      spin.add(e);
    }
    pivot.add(spin);
    spins.push(spin);
    const holder = new THREE.Group();
    holder.add(pivot);
    a.add(holder, slot(total, 4, i + 1));
  });

  a.tick = (t) => {
    spins.forEach((s, i) => {
      s.rotation.y = t * (0.5 + i * 0.18) * (i % 2 ? -1 : 1);
    });
  };
  return a;
}

function buildReaction({ total }: Ctx): Build {
  const a = makeAssembly();
  const rig = new THREE.Group();
  const base = box(1.9, 0.12, 1.2, STONE);
  base.position.y = -1.05;
  rig.add(base);
  const rod = cyl(0.035, 0.035, 2.6, STEEL, 10);
  rod.position.set(-0.9, -0.1, 0);
  rig.add(rod);
  const clamp = box(0.3, 0.08, 0.2, STEEL);
  clamp.position.set(-0.72, 1.0, 0);
  rig.add(clamp);
  const glass = cyl(0.6, 0.18, 1.15, PAPER, 26, {
    transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.25, side: THREE.DoubleSide,
  });
  glass.position.set(0, -0.28, 0);
  rig.add(glass);
  const neck = cyl(0.17, 0.17, 0.32, PAPER, 20, { transparent: true, opacity: 0.18, roughness: 0.1 });
  neck.position.set(0, 0.46, 0);
  rig.add(neck);
  a.add(rig, slot(total, 4, 0));

  const liquid = new THREE.Group();
  const lq = cyl(0.5, 0.15, 0.58, LEAF, 24, { transparent: true, opacity: 0.62, roughness: 0.2 });
  lq.position.set(0, -0.55, 0);
  liquid.add(lq);
  a.add(liquid, slot(total, 4, 1));

  const burette = new THREE.Group();
  const tube = cyl(0.05, 0.05, 1.2, PAPER, 12, { transparent: true, opacity: 0.45 });
  tube.position.set(0, 1.35, 0);
  burette.add(tube);
  const stop = cyl(0.09, 0.09, 0.1, ZEST, 12);
  stop.position.set(0, 0.8, 0);
  burette.add(stop);
  const drop = sph(0.05, LEAF);
  drop.position.set(0, 0.62, 0);
  burette.add(drop);
  a.add(burette, slot(total, 4, 2));

  const endpoint = new THREE.Group();
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const bub = sph(0.035, ZEST, { transparent: true, opacity: 0.8 });
    bub.position.set((i % 3 - 1) * 0.18, -0.85, ((i * 7) % 5) * 0.06 - 0.12);
    endpoint.add(bub);
    bubbles.push(bub);
  }
  const tag = labelSprite("endpoint", ZEST);
  tag.position.set(0.9, 0.05, 0);
  endpoint.add(tag);
  a.add(endpoint, slot(total, 4, 3));

  a.tick = (t, built, complete) => {
    if (!complete || built < total) return;
    (lq.material as THREE.MeshStandardMaterial).color.set(ZEST);
    bubbles.forEach((bub, i) => {
      const at = (t * 0.35 + i * 0.11) % 1;
      bub.position.y = -0.9 + at * 0.55;
      (bub.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - at);
    });
  };
  return a;
}

function buildCell({ total }: Ctx): Build {
  const a = makeAssembly();
  const membrane = new THREE.Group();
  const shell = sph(1.08, PAPER, { transparent: true, opacity: 0.1, roughness: 0.2 });
  membrane.add(shell);
  const wire = new THREE.Mesh(
    new THREE.SphereGeometry(1.09, 18, 12),
    new THREE.MeshBasicMaterial({ color: PAPER, wireframe: true, transparent: true, opacity: 0.12 })
  );
  membrane.add(wire);
  a.add(membrane, slot(total, 4, 0));

  const nucleus = new THREE.Group();
  const nuc = sph(0.34, LEAF, { roughness: 0.4 });
  nucleus.add(nuc);
  const nucleolus = sph(0.12, ZEST);
  nucleolus.position.set(0.1, 0.1, 0.1);
  nucleus.add(nucleolus);
  a.add(nucleus, slot(total, 4, 1));

  const organelles = new THREE.Group();
  [
    [0.55, 0.4, 0.2, 0.5],
    [-0.55, 0.5, -0.1, -0.7],
    [0.5, -0.55, 0.2, 0.2],
  ].forEach(([x, y, z, rot]) => {
    const o = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 6, 12), mat(ZEST));
    o.position.set(x, y, z);
    o.rotation.z = rot;
    o.castShadow = true;
    organelles.add(o);
  });
  a.add(organelles, slot(total, 4, 2));

  const proteins = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const p = sph(0.06, LEAF);
    p.position.set(
      Math.cos(theta) * Math.sin(phi) * 1.06,
      Math.cos(phi) * 1.06,
      Math.sin(theta) * Math.sin(phi) * 1.06
    );
    proteins.add(p);
  }
  a.add(proteins, slot(total, 4, 3));
  return a;
}

function buildPunnett({ total }: Ctx): Build {
  const a = makeAssembly();
  const board = new THREE.Group();
  const b = box(2.75, 0.1, 2.75, "#2b251c");
  b.position.y = -1.02;
  board.add(b);
  a.add(board, slot(total, 4, 0));

  const groups: THREE.Mesh[][] = [[], [], [], []];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const bucket = idx < 9 ? 0 : idx < 12 ? 1 : idx < 15 ? 2 : 3;
      const color = bucket === 0 ? LEAF : bucket === 1 ? ZEST : bucket === 2 ? PAPER : "#8a7c66";
      const cube = box(0.36, 0.3, 0.36, color);
      cube.position.set(-0.9 + c * 0.6, -0.78, -0.9 + r * 0.6);
      cube.userData.baseY = cube.position.y;
      cube.userData.phase = idx;
      groups[bucket].push(cube);
    }
  }
  groups.forEach((cubes, i) => {
    const g = new THREE.Group();
    cubes.forEach((c) => g.add(c));
    a.add(g, slot(total, 4, i));
  });
  a.tick = (t) => {
    groups.forEach((cubes) => cubes.forEach((c) => {
      c.position.y = (c.userData.baseY as number) + Math.sin(t * 1.4 + (c.userData.phase as number)) * 0.015;
    }));
  };
  return a;
}

function buildGeometry({ total }: Ctx): Build {
  const a = makeAssembly();
  const A = new THREE.Vector3(-1.5, -0.85, 0);
  const B = new THREE.Vector3(1.6, -0.85, 0);
  const C = new THREE.Vector3(0.1, 1.15, 0);

  const base = new THREE.Group();
  base.add(edge(A, B, LEAF, 0.04));
  a.add(base, slot(total, 4, 0));

  const sides = new THREE.Group();
  sides.add(edge(A, C, PAPER, 0.035));
  sides.add(edge(C, B, PAPER, 0.035));
  a.add(sides, slot(total, 4, 1));

  const height = new THREE.Group();
  const foot = new THREE.Vector3(C.x, A.y, 0);
  height.add(linePath([C, foot], ZEST, true, 0.9));
  const right = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.145, 16, 1, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: ZEST, side: THREE.DoubleSide }));
  right.position.set(foot.x + 0.001, foot.y + 0.001, 0.01);
  height.add(right);
  a.add(height, slot(total, 4, 2));

  const area = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(A.x, A.y);
  shape.lineTo(B.x, B.y);
  shape.lineTo(C.x, C.y);
  const plane = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: LEAF, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
  plane.position.z = -0.02;
  area.add(plane);
  const tag = labelSprite("h", ZEST);
  tag.position.set(C.x + 0.24, (C.y + A.y) / 2, 0);
  area.add(tag);
  a.add(area, slot(total, 4, 3));
  return a;
}

function buildBars({ total }: Ctx): Build {
  const a = makeAssembly();
  const axes = new THREE.Group();
  axes.add(edge(new THREE.Vector3(-2.0, -1.0, 0), new THREE.Vector3(-2.0, 1.5, 0), PAPER, 0.018));
  axes.add(edge(new THREE.Vector3(-2.0, -1.0, 0), new THREE.Vector3(2.1, -1.0, 0), PAPER, 0.018));
  a.add(axes, slot(total, 4, 0));

  const vals = [0.55, 0.85, 1.15, 1.45, 1.8];
  const colors = [LEAF, LEAF, ZEST, ZEST, PAPER];
  const bars: THREE.Mesh[] = [];
  vals.forEach((h, i) => {
    const bar = box(0.38, h, 0.5, colors[i]);
    bar.position.set(-1.45 + i * 0.62, -1.0 + h / 2, 0);
    bars.push(bar);
  });
  const g1 = new THREE.Group();
  g1.add(bars[0], bars[1]);
  a.add(g1, slot(total, 4, 1));
  const g2 = new THREE.Group();
  g2.add(bars[2], bars[3]);
  a.add(g2, slot(total, 4, 2));

  const g3 = new THREE.Group();
  g3.add(bars[4]);
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  g3.add(linePath([new THREE.Vector3(-2.0, -1.0 + mean, 0.3), new THREE.Vector3(2.0, -1.0 + mean, 0.3)], ZEST, true, 0.85));
  const tag = labelSprite("mean", ZEST);
  tag.position.set(2.15, -1.0 + mean, 0.3);
  g3.add(tag);
  a.add(g3, slot(total, 4, 3));
  return a;
}

function buildMolecule({ total }: Ctx): Build {
  const a = makeAssembly();
  const mol = new THREE.Group();
  a.group.add(mol);
  const add = (obj: THREE.Group, step: number) => {
    obj.visible = false;
    mol.add(obj);
    a.parts.push({ step, obj });
  };

  const core = new THREE.Group();
  const c = sph(0.3, LEAF);
  core.add(c);
  add(core, slot(total, 5, 0));

  const bonds = [
    { p: new THREE.Vector3(0, 0.95, 0), label: "H" },
    { p: new THREE.Vector3(0.9, -0.18, 0.1), label: "OH" },
    { p: new THREE.Vector3(-0.78, -0.42, 0.25), label: "CH₃" },
    { p: new THREE.Vector3(0.1, -0.92, -0.15), label: "H" },
  ];
  bonds.forEach((b, i) => {
    const g = new THREE.Group();
    g.add(edge(new THREE.Vector3(0, 0, 0), b.p, PAPER, 0.03));
    const atom = sph(0.15, ZEST);
    atom.position.copy(b.p);
    g.add(atom);
    const tag = labelSprite(b.label, PAPER);
    tag.position.copy(b.p).add(new THREE.Vector3(0, 0.22, 0));
    g.add(tag);
    add(g, slot(total, 5, i + 1));
  });

  a.tick = (t) => { mol.rotation.y = Math.sin(t * 0.28) * 0.22; };
  return a;
}

function buildNetwork({ total }: Ctx): Build {
  const a = makeAssembly();
  const nodes = [
    new THREE.Vector3(-1.9, -0.75, 0.3),
    new THREE.Vector3(-0.85, -0.15, 0),
    new THREE.Vector3(0.15, -0.7, 0.25),
    new THREE.Vector3(1.1, 0.15, 0),
    new THREE.Vector3(2.0, 0.9, -0.2),
  ];
  const labels = ["grass", "hopper", "frog", "snake", "hawk"];
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 2]];

  nodes.forEach((p, i) => {
    const g = new THREE.Group();
    const n = sph(i === 4 ? 0.15 : 0.12, i % 2 ? ZEST : LEAF);
    n.position.copy(p);
    g.add(n);
    const tag = labelSprite(labels[i], PAPER);
    tag.position.copy(p).add(new THREE.Vector3(0, 0.28, 0));
    g.add(tag);
    links.forEach(([x, y]) => {
      if (y === i && x < i) g.add(edge(nodes[x], p, PAPER, 0.012));
      if (x === i && y < i) g.add(edge(nodes[y], p, PAPER, 0.012));
    });
    a.add(g, slot(total, 5, i));
  });
  return a;
}

function buildFlow({ total, labels }: Ctx): Build {
  const a = makeAssembly();
  const n = Math.max(2, total);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 2 ? (i === 0 ? -1.25 : 1.25) : -1.8 + (3.6 * i) / (n - 1);
    const y = i % 2 === 0 ? 0.42 : -0.3;
    const z = 0.34 * Math.cos(i * 1.15);
    pts.push(new THREE.Vector3(x, y, z));
  }

  const plate = box(4.8, 0.08, 2.0, "#2b251c");
  plate.position.y = -1.12;
  const base = new THREE.Group();
  base.add(plate);
  a.add(base, 0);

  pts.forEach((p, i) => {
    const g = new THREE.Group();
    if (i > 0) {
      g.add(tubePath([pts[i - 1], p], 0.038, PAPER));
      const dir = p.clone().sub(pts[i - 1]).normalize();
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 12), mat(LEAF));
      head.position.copy(pts[i - 1]).add(p).multiplyScalar(0.5);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(head);
    }
    const organ = sph(0.27, i % 2 ? ZEST : LEAF);
    organ.scale.set(1.2, 0.86, 1);
    organ.position.copy(p);
    g.add(organ);
    const core = sph(0.1, PAPER, { roughness: 0.3 });
    core.position.copy(p).add(new THREE.Vector3(0.05, 0.04, 0.16));
    g.add(core);
    const tag = labelSprite((labels[i] ?? `stage ${i + 1}`).slice(0, 22), PAPER);
    tag.position.copy(p).add(new THREE.Vector3(0, i % 2 === 0 ? 0.54 : -0.54, 0.24));
    g.add(tag);
    a.add(g, i);
  });

  const pulse = sph(0.075, ZEST);
  pulse.visible = false;
  a.group.add(pulse);
  const path = new THREE.CatmullRomCurve3(pts);
  a.tick = (t, _built, complete) => {
    pulse.visible = complete;
    if (complete) pulse.position.copy(path.getPointAt((t * 0.24) % 1));
  };
  return a;
}

function buildFluids({ total }: Ctx): Build {
  const a = makeAssembly();
  const vessel = new THREE.Group();
  const wall = cyl(0.88, 0.88, 1.7, PAPER, 30, {
    transparent: true, opacity: 0.14, roughness: 0.08, metalness: 0.25, side: THREE.DoubleSide,
  });
  wall.position.y = -0.22;
  vessel.add(wall);
  const water = cyl(0.82, 0.82, 1.18, LEAF, 30, { transparent: true, opacity: 0.58, roughness: 0.16 });
  water.position.y = -0.46;
  vessel.add(water);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 10, 40), mat(PAPER));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.63;
  vessel.add(rim);
  const foot = cyl(0.9, 0.94, 0.06, PAPER, 30);
  foot.position.y = -1.1;
  vessel.add(foot);
  for (let i = 0; i < 4; i++) {
    const tick = box(0.24, 0.02, 0.02, PAPER);
    tick.position.set(0.86, -0.96 + i * 0.34, 0.55);
    vessel.add(tick);
  }
  for (let i = 0; i < 6; i++) {
    const bub = sph(0.035, PAPER, { transparent: true, opacity: 0.55 });
    bub.position.set((i % 3 - 1) * 0.3, -0.9 + i * 0.12, ((i * 5) % 4) * 0.12 - 0.18);
    bub.userData.baseY = bub.position.y;
    bub.userData.phase = i * 0.8;
    vessel.add(bub);
  }
  a.add(vessel, slot(total, 4, 0));

  const block = new THREE.Group();
  const solid = box(0.62, 0.5, 0.62, STONE);
  solid.position.set(0, -0.28, 0);
  block.add(solid);
  block.add(edge(new THREE.Vector3(0, 0.0, 0), new THREE.Vector3(0, 1.12, 0), STEEL, 0.016));
  a.add(block, slot(total, 4, 1));

  const forces = new THREE.Group();
  forces.add(arrow(new THREE.Vector3(0, -0.12, 0), new THREE.Vector3(0, 0.72, 0), LEAF));
  forces.add(arrow(new THREE.Vector3(0, -0.42, 0), new THREE.Vector3(0, -1.12, 0), ZEST));
  const up = labelSprite("U", LEAF);
  up.position.set(0.28, 0.7, 0);
  forces.add(up);
  const down = labelSprite("W", ZEST);
  down.position.set(0.28, -1.08, 0);
  forces.add(down);
  a.add(forces, slot(total, 4, 2));

  const pressure = new THREE.Group();
  [-0.88, -0.52, -0.16].forEach((y, i) => {
    pressure.add(arrow(new THREE.Vector3(-2.3, y, 0.1), new THREE.Vector3(-1.2, y, 0.1), ZEST, 0.024));
    const tag = labelSprite(`h${i + 1}`, ZEST);
    tag.position.set(-2.48, y, 0.1);
    pressure.add(tag);
  });
  const pTag = labelSprite("P = ρgh", PAPER);
  pTag.position.set(-1.8, 0.5, 0.1);
  pressure.add(pTag);
  a.add(pressure, slot(total, 4, 3));

  a.tick = (t) => {
    vessel.children.forEach((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.SphereGeometry) {
        const base = o.userData.baseY as number | undefined;
        if (typeof base !== "number") return;
        o.position.y = base + Math.sin(t * 1.1 + (o.userData.phase as number)) * 0.04;
      }
    });
  };
  return a;
}

function buildThermo({ total }: Ctx): Build {
  const a = makeAssembly();
  const vessel = new THREE.Group();
  const jacket = cyl(0.92, 0.86, 1.32, "#4a4132", 30, {
    transparent: true, opacity: 0.55, roughness: 0.32, metalness: 0.28, side: THREE.DoubleSide,
  });
  jacket.position.y = -0.48;
  vessel.add(jacket);
  const inner = cyl(0.74, 0.7, 1.02, PAPER, 30, { transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide });
  inner.position.y = -0.44;
  vessel.add(inner);
  const liquid = cyl(0.68, 0.66, 0.72, LEAF, 30, { transparent: true, opacity: 0.72, roughness: 0.16 });
  liquid.position.y = -0.6;
  vessel.add(liquid);
  const foot = cyl(0.9, 0.94, 0.08, "#3a3328", 30);
  foot.position.y = -1.1;
  vessel.add(foot);
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 10, 40), mat(PAPER));
  lid.rotation.x = Math.PI / 2;
  lid.position.y = 0.2;
  vessel.add(lid);
  a.add(vessel, slot(total, 4, 0));

  const ice = new THREE.Group();
  [
    [-0.3, 0.02, 0.2, 0.4],
    [0.24, 0.06, -0.18, -0.3],
    [0.03, -0.02, 0.3, 0.8],
    [-0.12, 0.04, -0.32, -0.7],
  ].forEach(([x, y, z, rot]) => {
    const cube = box(0.28, 0.22, 0.26, "#d9f5ff", { transparent: true, opacity: 0.82, roughness: 0.15 });
    cube.position.set(x, y, z);
    cube.rotation.y = rot;
    ice.add(cube);
  });
  a.add(ice, slot(total, 4, 1));

  const thermometer = new THREE.Group();
  const strip = box(0.15, 1.24, 0.03, PAPER, { roughness: 0.7 });
  strip.position.set(0.62, 0.24, 0.06);
  thermometer.add(strip);
  for (let i = 0; i < 7; i++) {
    const tick = box(i % 3 === 0 ? 0.1 : 0.06, 0.014, 0.012, INK);
    tick.position.set(0.62, -0.25 + i * 0.16, 0.085);
    thermometer.add(tick);
  }
  const tube = cyl(0.035, 0.035, 1.25, PAPER, 12, { transparent: true, opacity: 0.55 });
  tube.position.set(0.62, 0.26, 0.1);
  thermometer.add(tube);
  const column = cyl(0.026, 0.026, 0.56, ZEST, 10);
  column.position.set(0.62, 0.02, 0.1);
  thermometer.add(column);
  const bulb = sph(0.09, ZEST);
  bulb.position.set(0.62, -0.38, 0.1);
  thermometer.add(bulb);
  const tag = labelSprite("θ", PAPER);
  tag.position.set(0.92, 0.64, 0.1);
  thermometer.add(tag);
  a.add(thermometer, slot(total, 4, 2));

  const energy = new THREE.Group();
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const puff = sph(0.07 + i * 0.012, PAPER, { transparent: true, opacity: 0.38 });
    puff.position.set(-0.3 + i * 0.16, 0.5 + (i % 3) * 0.1, 0.15);
    puff.userData.baseY = puff.position.y;
    puff.userData.phase = i * 0.9;
    energy.add(puff);
    steam.push(puff);
  }
  const qTag = labelSprite("Q = mcΔθ", ZEST);
  qTag.position.set(0.1, 1.12, 0.1);
  energy.add(qTag);
  a.add(energy, slot(total, 4, 3));

  a.tick = (t) => {
    steam.forEach((puff) => {
      const base = puff.userData.baseY as number;
      puff.position.y = base + Math.sin(t * 1.2 + (puff.userData.phase as number)) * 0.05;
      (puff.material as THREE.MeshStandardMaterial).opacity = 0.24 + 0.16 * Math.sin(t + (puff.userData.phase as number));
    });
  };
  return a;
}

function buildForce({ total }: Ctx): Build {
  const a = makeAssembly();
  const scene = new THREE.Group();
  const ground = box(5.4, 0.08, 2.4, "#332d22");
  ground.position.y = -1.08;
  scene.add(ground);
  const block = box(0.95, 0.72, 0.95, STONE);
  block.position.set(0, -0.62, 0);
  scene.add(block);
  a.add(scene, slot(total, 4, 0));

  const w = new THREE.Group();
  w.add(arrow(new THREE.Vector3(0, -0.45, 0), new THREE.Vector3(0, -1.0, 0), ZEST));
  const wt = labelSprite("W", ZEST);
  wt.position.set(0.22, -0.95, 0);
  w.add(wt);
  a.add(w, slot(total, 4, 1));

  const n = new THREE.Group();
  n.add(arrow(new THREE.Vector3(0, -0.26, 0), new THREE.Vector3(0, 0.35, 0), LEAF));
  const nt = labelSprite("N", LEAF);
  nt.position.set(0.22, 0.4, 0);
  n.add(nt);
  a.add(n, slot(total, 4, 2));

  const f = new THREE.Group();
  f.add(arrow(new THREE.Vector3(0.48, -0.62, 0), new THREE.Vector3(1.35, -0.62, 0), LEAF));
  f.add(arrow(new THREE.Vector3(-0.48, -0.62, 0), new THREE.Vector3(-1.25, -0.62, 0), ZEST));
  const ft = labelSprite("F", LEAF);
  ft.position.set(1.35, -0.35, 0);
  f.add(ft);
  const ff = labelSprite("f", ZEST);
  ff.position.set(-1.25, -0.35, 0);
  f.add(ff);
  const resultant = arrow(new THREE.Vector3(0.5, -0.62, 0), new THREE.Vector3(1.2, -0.3, 0), PAPER);
  resultant.visible = false;
  f.add(resultant);
  a.add(f, slot(total, 4, 3));

  a.tick = (_t, built, complete) => {
    resultant.visible = complete && built >= total;
  };
  return a;
}

function buildMarket({ total }: Ctx): Build {
  const a = makeAssembly();
  const axes = new THREE.Group();
  axes.add(edge(new THREE.Vector3(-1.7, -1.0, 0), new THREE.Vector3(-1.7, 1.55, 0), PAPER, 0.018));
  axes.add(edge(new THREE.Vector3(-1.7, -1.0, 0), new THREE.Vector3(2.0, -1.0, 0), PAPER, 0.018));
  a.add(axes, slot(total, 5, 0));

  const d = new THREE.Group();
  d.add(tubePath([new THREE.Vector3(-1.3, 1.2, 0), new THREE.Vector3(1.7, -0.85, 0)], 0.026, PAPER));
  const dt = labelSprite("D", PAPER);
  dt.position.set(1.85, -0.85, 0);
  d.add(dt);
  a.add(d, slot(total, 5, 1));

  const s = new THREE.Group();
  s.add(tubePath([new THREE.Vector3(-1.3, -0.85, 0), new THREE.Vector3(1.7, 1.2, 0)], 0.026, LEAF));
  const st = labelSprite("S", LEAF);
  st.position.set(1.85, 1.2, 0);
  s.add(st);
  a.add(s, slot(total, 5, 2));

  const eq = new THREE.Group();
  const point = sph(0.09, ZEST);
  point.position.set(0.2, 0.18, 0);
  eq.add(point);
  eq.add(linePath([new THREE.Vector3(-1.7, 0.18, 0), new THREE.Vector3(0.2, 0.18, 0)], ZEST, true, 0.7));
  eq.add(linePath([new THREE.Vector3(0.2, -1.0, 0), new THREE.Vector3(0.2, 0.18, 0)], ZEST, true, 0.7));
  const pe = labelSprite("Pe", ZEST);
  pe.position.set(-1.95, 0.18, 0);
  eq.add(pe);
  a.add(eq, slot(total, 5, 3));

  const shift = new THREE.Group();
  shift.add(tubePath([new THREE.Vector3(-1.0, 1.2, 0.35), new THREE.Vector3(2.0, -0.85, 0.35)], 0.02, ZEST));
  const d2 = labelSprite("D′", ZEST);
  d2.position.set(2.15, -0.85, 0.35);
  shift.add(d2);
  const point2 = sph(0.07, LEAF);
  point2.position.set(0.55, 0.36, 0.35);
  shift.add(point2);
  a.add(shift, slot(total, 5, 4));
  return a;
}

function buildRuler({ total }: Ctx): Build {
  const a = makeAssembly();
  const ruler = new THREE.Group();
  const body = box(3.7, 0.52, 0.7, PAPER, { roughness: 0.75 });
  body.position.set(0, -0.55, 0);
  ruler.add(body);
  for (let i = 0; i < 21; i++) {
    const major = i % 5 === 0;
    const tick = box(0.018, major ? 0.24 : 0.14, 0.02, INK);
    tick.position.set(-1.7 + i * 0.17, -0.55 + (major ? 0.06 : 0.12), 0.36);
    ruler.add(tick);
  }
  a.add(ruler, slot(total, 4, 0));

  const obj = new THREE.Group();
  const measured = box(0.95, 0.34, 0.42, ZEST);
  measured.position.set(-0.5, -0.12, 0.1);
  obj.add(measured);
  a.add(obj, slot(total, 4, 1));

  const jaws = new THREE.Group();
  const j1 = box(0.07, 0.5, 0.5, STEEL);
  j1.position.set(-1.0, -0.42, 0.1);
  jaws.add(j1);
  const j2 = box(0.07, 0.5, 0.5, STEEL);
  j2.position.set(0.02, -0.42, 0.1);
  jaws.add(j2);
  a.add(jaws, slot(total, 4, 2));

  const read = new THREE.Group();
  read.add(linePath([new THREE.Vector3(-1.0, 0.1, 0.42), new THREE.Vector3(0.02, 0.1, 0.42)], ZEST, false, 0.95));
  const tag = labelSprite("1.6 cm", ZEST);
  tag.position.set(-0.5, 0.32, 0.42);
  read.add(tag);
  a.add(read, slot(total, 4, 3));
  return a;
}

function buildNumberline({ total }: Ctx): Build {
  const a = makeAssembly();
  const line = new THREE.Group();
  line.add(linePath([new THREE.Vector3(-2.5, -0.25, 0), new THREE.Vector3(2.5, -0.25, 0)], PAPER, false, 0.7));
  for (let i = 0; i < 21; i++) {
    const x = -2.5 + i * 0.25;
    line.add(linePath([new THREE.Vector3(x, -0.25, 0), new THREE.Vector3(x, i % 5 === 0 ? -0.42 : -0.34, 0)], PAPER, false, i % 5 === 0 ? 0.8 : 0.35));
  }
  a.add(line, slot(total, 4, 0));

  const marks = [
    { x: -1.0, label: "1" },
    { x: 0.05, label: "√2" },
    { x: 1.1, label: "2" },
  ];
  marks.forEach((m, i) => {
    const g = new THREE.Group();
    const dot = sph(0.085, i === 2 ? ZEST : LEAF);
    dot.position.set(m.x, -0.25, 0);
    g.add(dot);
    const tag = labelSprite(m.label, PAPER);
    tag.position.set(m.x, 0.02, 0);
    g.add(tag);
    a.add(g, slot(total, 4, i + 1));
  });
  return a;
}

function buildGraph({ total }: Ctx): Build {
  const a = makeAssembly();
  const axes = new THREE.Group();
  axes.add(edge(new THREE.Vector3(-2.1, -1.0, 0), new THREE.Vector3(-2.1, 1.55, 0), PAPER, 0.018));
  axes.add(edge(new THREE.Vector3(-2.1, -1.0, 0), new THREE.Vector3(2.1, -1.0, 0), PAPER, 0.018));
  a.add(axes, slot(total, 4, 0));

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const x = -1.9 + (i / 60) * 3.8;
    pts.push(new THREE.Vector3(x, Math.min(1.45, -0.85 + 0.45 * x * x), 0));
  }
  const curve = new THREE.Group();
  curve.add(tubePath(pts, 0.028, LEAF));
  a.add(curve, slot(total, 4, 1));

  const pointX = 1.25;
  const pointY = -0.85 + 0.45 * pointX * pointX;
  const point = new THREE.Group();
  const p = sph(0.1, ZEST);
  p.position.set(pointX, pointY, 0);
  point.add(p);
  point.add(linePath([new THREE.Vector3(pointX, -1.0, 0), new THREE.Vector3(pointX, pointY, 0)], ZEST, true, 0.55));
  point.add(linePath([new THREE.Vector3(-2.1, pointY, 0), new THREE.Vector3(pointX, pointY, 0)], ZEST, true, 0.55));
  a.add(point, slot(total, 4, 2));

  const tangent = new THREE.Group();
  const slope = 0.9 * pointX;
  const t1 = new THREE.Vector3(pointX - 1.1, pointY - slope * 1.1, 0);
  const t2 = new THREE.Vector3(pointX + 1.1, pointY + slope * 1.1, 0);
  tangent.add(linePath([t1, t2], PAPER, false, 0.8));
  a.add(tangent, slot(total, 4, 3));
  return a;
}

function buildSentence({ total }: Ctx): Build {
  const a = makeAssembly();
  const base = new THREE.Group();
  const beam = box(5.1, 0.12, 0.55, "#2b251c");
  beam.position.y = -0.98;
  base.add(beam);
  a.add(base, slot(total, 5, 0));

  const words = ["Subject", "Verb", "Object", "Close"];
  const colors = [LEAF, PAPER, ZEST, STEEL];
  words.forEach((w, i) => {
    const g = new THREE.Group();
    const block = box(1.02, 0.62, 0.5, colors[i], { roughness: 0.65 });
    block.position.set(-1.72 + i * 1.15, -0.55, 0);
    g.add(block);
    const tag = labelSprite(w, i === 0 ? INK : PAPER, i === 0 ? "rgba(200,245,91,0.95)" : "rgba(32,26,17,0.86)");
    tag.position.set(-1.72 + i * 1.15, -0.55, 0.32);
    g.add(tag);
    a.add(g, slot(total, 5, i + 1));
  });
  return a;
}

function buildOsmosis({ total }: Ctx): Build {
  const a = makeAssembly();
  const chambers = new THREE.Group();
  [-0.92, 0.92].forEach((x) => {
    const wall = box(1.5, 1.7, 1.25, PAPER, { transparent: true, opacity: 0.1, roughness: 0.1, side: THREE.DoubleSide });
    wall.position.set(x, -0.2, 0);
    chambers.add(wall);
    const rim = box(1.56, 0.05, 1.31, PAPER);
    rim.position.set(x, 0.67, 0);
    chambers.add(rim);
  });
  a.add(chambers, slot(total, 4, 0));

  const membrane = new THREE.Group();
  const mem = box(0.035, 1.55, 1.15, ZEST, { transparent: true, opacity: 0.6 });
  mem.position.set(0, -0.18, 0);
  membrane.add(mem);
  a.add(membrane, slot(total, 4, 1));

  const liquid = new THREE.Group();
  const left = cyl(0.66, 0.66, 1.1, LEAF, 24, { transparent: true, opacity: 0.5 });
  left.position.set(-0.92, -0.5, 0);
  liquid.add(left);
  const right = cyl(0.66, 0.66, 0.82, ZEST, 24, { transparent: true, opacity: 0.45 });
  right.position.set(0.92, -0.64, 0);
  liquid.add(right);
  a.add(liquid, slot(total, 4, 2));

  const flow = new THREE.Group();
  flow.add(arrow(new THREE.Vector3(-0.5, 0.35, 0.2), new THREE.Vector3(0.5, 0.35, 0.2), LEAF));
  const tag = labelSprite("water", LEAF);
  tag.position.set(0, 0.62, 0.2);
  flow.add(tag);
  a.add(flow, slot(total, 4, 3));
  return a;
}

function buildMesh({ total }: Ctx): Build {
  const a = makeAssembly();
  const frame = new THREE.Group();
  [
    [-1.5, -1.0, 0.5],
    [1.5, -1.0, 0.5],
    [-1.5, 1.0, -0.5],
    [1.5, 1.0, -0.5],
  ].forEach(([x, y, z]) => {
    const post = box(0.08, 0.08, 0.08, PAPER);
    post.position.set(x, y, z);
    frame.add(post);
  });
  a.add(frame, slot(total, 4, 0));

  const rows = [
    { y: -0.6, z: 0.2, n: 4, color: LEAF },
    { y: 0.0, z: 0.0, n: 4, color: LEAF },
    { y: 0.6, z: -0.2, n: 4, color: PAPER },
  ];
  rows.forEach((row, i) => {
    const g = new THREE.Group();
    for (let k = 0; k < row.n; k++) {
      const x = -1.25 + k * 0.82;
      g.add(edge(new THREE.Vector3(x - 0.35, row.y - 0.28, row.z), new THREE.Vector3(x + 0.35, row.y + 0.28, row.z), row.color, 0.016));
      g.add(edge(new THREE.Vector3(x - 0.35, row.y + 0.28, row.z), new THREE.Vector3(x + 0.35, row.y - 0.28, row.z), row.color, 0.016));
    }
    a.add(g, slot(total, 4, i + 1));
  });
  return a;
}

function buildDroplets({ total }: Ctx): Build {
  const a = makeAssembly();
  const big = new THREE.Group();
  const globe = sph(0.58, LEAF, { transparent: true, opacity: 0.45, roughness: 0.2 });
  globe.position.set(-1.3, 0, 0);
  big.add(globe);
  a.add(big, slot(total, 4, 0));

  const spots = [
    [-0.4, 0.35, 0.1, 0.17],
    [0.1, -0.25, 0.2, 0.13],
    [0.5, 0.4, -0.1, 0.2],
    [1.0, -0.1, 0.15, 0.15],
    [1.35, 0.5, 0, 0.12],
    [1.6, -0.45, 0.1, 0.18],
    [0.75, 0.75, 0.2, 0.11],
    [-0.2, 0.75, -0.1, 0.14],
    [1.9, 0.1, 0.2, 0.1],
  ];
  spots.forEach(([x, y, z, r], i) => {
    const g = new THREE.Group();
    const drop = sph(r, ZEST, { roughness: 0.25 });
    drop.position.set(x, y, z);
    drop.userData.baseY = y;
    drop.userData.phase = i;
    g.add(drop);
    a.add(g, slot(total, 4, Math.min(3, 1 + Math.floor(i / 3))));
  });
  a.tick = (t) => {
    a.parts.forEach((p) => {
      p.obj.children.forEach((c) => {
        if (c.userData.baseY != null) {
          c.position.y = (c.userData.baseY as number) + Math.sin(t * 1.2 + (c.userData.phase as number)) * 0.04;
        }
      });
    });
  };
  return a;
}

function buildBalance({ total }: Ctx): Build {
  const a = makeAssembly();
  const rig = new THREE.Group();
  const base = box(1.5, 0.14, 0.9, STONE);
  base.position.y = -1.05;
  rig.add(base);
  const post = box(0.16, 1.9, 0.16, STEEL);
  post.position.y = -0.02;
  rig.add(post);
  const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), mat(ZEST));
  fulcrum.position.y = 0.78;
  fulcrum.rotation.y = Math.PI / 4;
  rig.add(fulcrum);
  a.add(rig, slot(total, 4, 0));

  const beamGroup = new THREE.Group();
  beamGroup.position.set(0, 0.98, 0);
  a.group.add(beamGroup);
  const beamPart = new THREE.Group();
  const beam = box(4.1, 0.08, 0.26, PAPER);
  beamPart.add(beam);
  beamPart.visible = false;
  beamGroup.add(beamPart);
  a.parts.push({ step: slot(total, 4, 0), obj: beamPart });

  const pan = (x: number, color: string, spheres: number) => {
    const g = new THREE.Group();
    const plate = cyl(0.46, 0.46, 0.06, STEEL, 24);
    plate.position.set(x, -0.72, 0);
    g.add(plate);
    [-0.32, 0, 0.32].forEach((dx) => {
      g.add(edge(new THREE.Vector3(x + dx, -0.72, 0), new THREE.Vector3(x + dx * 0.4, 0.0, 0), PAPER, 0.008));
    });
    for (let i = 0; i < spheres; i++) {
      const s = sph(0.12, color);
      s.position.set(x + (i % 2) * 0.18 - 0.09, -0.6 + Math.floor(i / 2) * 0.2, (i % 2) * 0.16 - 0.08);
      g.add(s);
    }
    g.visible = false;
    beamGroup.add(g);
    return g;
  };
  a.parts.push({ step: slot(total, 4, 1), obj: pan(-1.8, LEAF, 3) });
  a.parts.push({ step: slot(total, 4, 2), obj: pan(1.8, ZEST, 2) });

  const labels = new THREE.Group();
  const lt = labelSprite("reactants", LEAF);
  lt.position.set(-1.8, 0.35, 0.4);
  labels.add(lt);
  const rt = labelSprite("products", ZEST);
  rt.position.set(1.8, 0.35, 0.4);
  labels.add(rt);
  const bt = labelSprite("balanced", PAPER);
  bt.position.set(0, 1.35, 0.3);
  labels.add(bt);
  labels.visible = false;
  beamGroup.add(labels);
  a.parts.push({ step: slot(total, 4, 3), obj: labels });

  a.tick = (_t, built, complete) => {
    const target = complete ? 0 : built < slot(total, 4, 2) ? -0.09 : 0.09;
    beamGroup.rotation.z += (target - beamGroup.rotation.z) * 0.08;
  };
  return a;
}

function buildOptics({ total }: Ctx): Build {
  const a = makeAssembly();
  const axis = new THREE.Group();
  axis.add(linePath([new THREE.Vector3(-2.7, 0, 0), new THREE.Vector3(2.7, 0, 0)], PAPER, false, 0.45));
  a.add(axis, slot(total, 4, 0));

  const lens = new THREE.Group();
  const glass = sph(0.82, PAPER, { transparent: true, opacity: 0.24, roughness: 0.05, metalness: 0.2 });
  glass.scale.set(0.16, 1, 1);
  lens.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.025, 8, 48), mat(LEAF, { metalness: 0.5 }));
  rim.rotation.y = Math.PI / 2;
  lens.add(rim);
  a.add(lens, slot(total, 4, 1));

  const object = new THREE.Group();
  object.add(arrow(new THREE.Vector3(-1.75, 0, 0), new THREE.Vector3(-1.75, 0.75, 0), ZEST));
  const ot = labelSprite("object", ZEST);
  ot.position.set(-1.75, 0.95, 0);
  object.add(ot);
  a.add(object, slot(total, 4, 2));

  const rays = new THREE.Group();
  rays.add(linePath([
    new THREE.Vector3(-1.75, 0.75, 0),
    new THREE.Vector3(0, 0.45, 0),
    new THREE.Vector3(2.0, -0.6, 0),
  ], LEAF, false, 0.85));
  rays.add(linePath([
    new THREE.Vector3(-1.75, 0.75, 0),
    new THREE.Vector3(0, 0.15, 0),
    new THREE.Vector3(2.0, -0.6, 0),
  ], LEAF, false, 0.6));
  rays.add(arrow(new THREE.Vector3(2.0, 0, 0), new THREE.Vector3(2.0, -0.6, 0), PAPER));
  const ft = labelSprite("image", PAPER);
  ft.position.set(2.0, -0.85, 0);
  rays.add(ft);
  a.add(rays, slot(total, 4, 3));
  return a;
}

function buildSequence({ total }: Ctx): Build {
  const a = makeAssembly();
  const base = new THREE.Group();
  base.add(edge(new THREE.Vector3(-2.4, -1.0, 0), new THREE.Vector3(2.4, -1.0, 0), PAPER, 0.018));
  a.add(base, slot(total, 4, 0));

  const heights = [0.35, 0.6, 0.85, 1.1, 1.35, 1.6];
  const colors = [LEAF, LEAF, ZEST, ZEST, PAPER, PAPER];
  const bars = heights.map((h, i) => {
    const b = box(0.5, h, 0.5, colors[i]);
    b.position.set(-1.7 + i * 0.68, -1 + h / 2, 0);
    return b;
  });
  const g1 = new THREE.Group();
  g1.add(bars[0], bars[1]);
  const t1 = labelSprite("a", LEAF);
  t1.position.set(-1.7, -0.45, 0.4);
  g1.add(t1);
  a.add(g1, slot(total, 4, 1));

  const g2 = new THREE.Group();
  g2.add(bars[2], bars[3]);
  const t2 = labelSprite("a + d", ZEST);
  t2.position.set(-0.34, -0.1, 0.4);
  g2.add(t2);
  a.add(g2, slot(total, 4, 2));

  const g3 = new THREE.Group();
  g3.add(bars[4], bars[5]);
  const tops = heights.map((h, i) => new THREE.Vector3(-1.7 + i * 0.68, -1 + h, 0));
  g3.add(linePath(tops, LEAF, true, 0.7));
  const t3 = labelSprite("a + nd", PAPER);
  t3.position.set(1.55, 0.85, 0.4);
  g3.add(t3);
  a.add(g3, slot(total, 4, 3));
  return a;
}

function buildBook({ total }: Ctx): Build {
  const a = makeAssembly();
  const book = new THREE.Group();
  const left = box(1.9, 0.12, 1.45, PAPER);
  left.position.set(-0.96, -0.62, 0);
  left.rotation.z = 0.08;
  book.add(left);
  const right = box(1.9, 0.12, 1.45, PAPER);
  right.position.set(0.96, -0.62, 0);
  right.rotation.z = -0.08;
  book.add(right);
  const spine = box(0.14, 0.18, 1.45, ZEST);
  spine.position.set(0, -0.66, 0);
  book.add(spine);
  a.add(book, slot(total, 4, 0));

  const linesL = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const line = box(1.45, 0.035, 0.05, INK, { roughness: 0.8 });
    line.position.set(-0.96, -0.52 + i * 0.1, 0.28);
    line.rotation.z = 0.08;
    linesL.add(line);
  }
  a.add(linesL, slot(total, 4, 1));

  const linesR = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const line = box(1.45, 0.035, 0.05, INK, { roughness: 0.8 });
    line.position.set(0.96, -0.52 + i * 0.1, 0.28);
    line.rotation.z = -0.08;
    linesR.add(line);
  }
  a.add(linesR, slot(total, 4, 2));

  const marks = new THREE.Group();
  const bookmark = box(0.13, 0.62, 0.03, ZEST);
  bookmark.position.set(0.68, -0.35, 0.78);
  marks.add(bookmark);
  const tag = labelSprite("“the passage”", PAPER);
  tag.position.set(0.8, 0.35, 0.55);
  marks.add(tag);
  a.add(marks, slot(total, 4, 3));
  return a;
}

function buildPendulum({ total }: Ctx): Build {
  const a = makeAssembly();
  const rig = new THREE.Group();
  const beam = box(3.3, 0.12, 0.55, STONE);
  beam.position.y = 1.28;
  rig.add(beam);
  [-1.55, 1.55].forEach((x) => {
    const post = box(0.1, 2.45, 0.1, STEEL);
    post.position.set(x, 0.05, 0);
    rig.add(post);
  });
  a.add(rig, slot(total, 4, 0));

  const swing = new THREE.Group();
  swing.position.set(0, 1.22, 0);
  a.group.add(swing);

  const rodPart = new THREE.Group();
  const rod = cyl(0.024, 0.024, 1.45, PAPER, 10);
  rod.position.y = -0.72;
  rodPart.add(rod);
  rodPart.visible = false;
  swing.add(rodPart);
  a.parts.push({ step: slot(total, 4, 1), obj: rodPart });

  const bobPart = new THREE.Group();
  const bob = sph(0.24, ZEST);
  bob.position.y = -1.48;
  bobPart.add(bob);
  bobPart.visible = false;
  swing.add(bobPart);
  a.parts.push({ step: slot(total, 4, 2), obj: bobPart });

  const arc = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 30; i++) {
    const theta = -0.58 + (i / 30) * 1.16;
    pts.push(new THREE.Vector3(Math.sin(theta) * 1.48, 1.22 - Math.cos(theta) * 1.48, 0));
  }
  arc.add(linePath(pts, LEAF, true, 0.7));
  const ke = box(0.34, 0.55, 0.34, ZEST);
  ke.position.set(1.95, -0.72, 0);
  arc.add(ke);
  const pe = box(0.34, 0.95, 0.34, PAPER);
  pe.position.set(2.4, -0.52, 0);
  arc.add(pe);
  const kt = labelSprite("KE", ZEST);
  kt.position.set(1.95, -0.28, 0);
  arc.add(kt);
  const pt = labelSprite("PE", PAPER);
  pt.position.set(2.4, 0.1, 0);
  arc.add(pt);
  a.add(arc, slot(total, 4, 3));

  a.tick = (t, _built, complete) => {
    swing.rotation.z = complete ? Math.sin(t * 1.5) * 0.55 : 0;
  };
  return a;
}

function buildDecay({ total }: Ctx): Build {
  const a = makeAssembly();
  const heights = [1.15, 0.575, 0.29, 0.145];
  const labels = ["100%", "50%", "25%", "12.5%"];
  const colors = [LEAF, LEAF, ZEST, PAPER];
  heights.forEach((h, i) => {
    const g = new THREE.Group();
    const b = box(0.62, h, 0.62, colors[i]);
    b.position.set(-1.7 + i * 1.1, -1.02 + h / 2, 0);
    g.add(b);
    const tag = labelSprite(labels[i], colors[i] === PAPER ? PAPER : INK, colors[i] === PAPER ? "rgba(32,26,17,0.86)" : "rgba(200,245,91,0.95)");
    tag.position.set(-1.7 + i * 1.1, -1.02 + h + 0.26, 0);
    g.add(tag);
    if (i === 3) {
      const tops = heights.map((hh, j) => new THREE.Vector3(-1.7 + j * 1.1, -1.02 + hh, 0));
      g.add(linePath(tops, PAPER, true, 0.55));
    }
    a.add(g, slot(total, 4, i));
  });
  return a;
}

function buildDefault({ total, labels }: Ctx): Build {
  const a = makeAssembly();
  const base = new THREE.Group();
  const plate = box(3.4, 0.12, 1.8, "#2b251c");
  plate.position.y = -1.0;
  base.add(plate);
  a.add(base, slot(total, 4, 0));

  const colors = [LEAF, ZEST, PAPER];
  colors.forEach((c, i) => {
    const g = new THREE.Group();
    const b = box(0.9, 0.5, 0.9, c);
    b.position.set(-0.9 + i * 0.9, -0.7 + i * 0.5, 0);
    g.add(b);
    const tag = labelSprite((labels[i] ?? `step ${i + 1}`).slice(0, 18), c === PAPER ? INK : PAPER);
    tag.position.set(-0.9 + i * 0.9, -0.38 + i * 0.5, 0.6);
    g.add(tag);
    a.add(g, slot(total, 4, i + 1));
  });
  return a;
}

const BUILDERS: Record<string, (ctx: Ctx) => Build> = {
  bridge: buildBridge,
  circuit: buildCircuit,
  arc: buildTrajectory,
  trajectory: buildTrajectory,
  wave: buildWave,
  atom: buildAtom,
  flask: buildReaction,
  reaction: buildReaction,
  cell: buildCell,
  punnett: buildPunnett,
  shape: buildGeometry,
  geometry: buildGeometry,
  bars: buildBars,
  molecule: buildMolecule,
  web: buildNetwork,
  network: buildNetwork,
  force: buildForce,
  flow: buildFlow,
  fluids: buildFluids,
  thermo: buildThermo,
  market: buildMarket,
  ruler: buildRuler,
  numberline: buildNumberline,
  graph: buildGraph,
  sentence: buildSentence,
  osmosis: buildOsmosis,
  mesh: buildMesh,
  droplets: buildDroplets,
  sequence: buildSequence,
  book: buildBook,
  pendulum: buildPendulum,
  decay: buildDecay,
  balance: buildBalance,
  optics: buildOptics,
};

/* ------------------------------------------------------------------------- */
/* The React host                                                            */
/* ------------------------------------------------------------------------- */

export default function Stage3D({
  family,
  built,
  total,
  labels = [],
  miss = 0,
  complete = false,
}: {
  family: string;
  built: number;
  total: number;
  /** the real step titles — builders may engrave them on the construction */
  labels?: string[];
  miss?: number;
  complete?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const builtRef = useRef(built);
  const completeRef = useRef(complete);
  const apiRef = useRef<{
    setBuilt: (b: number) => void;
    setComplete: (c: boolean) => void;
    setMiss: () => void;
  } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    builtRef.current = built;
    apiRef.current?.setBuilt(built);
  }, [built]);

  useEffect(() => {
    completeRef.current = complete;
    apiRef.current?.setComplete(complete);
  }, [complete]);

  useEffect(() => {
    if (miss > 0) apiRef.current?.setMiss();
  }, [miss]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const hostEl: HTMLDivElement = host;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#201a11", 9, 15);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 1.95, 8.3);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "stage3d-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight("#f5f0e4", "#201a11", 1.05);
    scene.add(hemi);
    const key = new THREE.DirectionalLight("#fff3d6", 2.35);
    key.position.set(4.5, 7, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    scene.add(key);
    const rim = new THREE.DirectionalLight("#c8f55b", 0.75);
    rim.position.set(-5, 2, -4);
    scene.add(rim);

    const world = new THREE.Group();
    scene.add(world);
    floorShadow(world);

    const grid = new THREE.GridHelper(9, 18, new THREE.Color(LEAF), new THREE.Color("#5b5445"));
    grid.position.y = -1.16;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.14;
    world.add(grid);

    const build = (BUILDERS[family] ?? buildDefault)({
      total: Math.max(1, total),
      labels: labels.slice(0, Math.max(1, total)),
    });
    world.add(build.group);

    const parts = build.parts;
    const ghosts: Array<{ step: number; obj: THREE.Group }> = [];

    /* The unbuilt construction is still visible as a blueprint. The student
       can see the shape they are raising, and the next chunk glows. */
    parts.forEach((p) => {
      const ghost = p.obj.clone(true);
      ghost.traverse((o) => {
        if (o instanceof THREE.Sprite) {
          o.visible = false;
          return;
        }
        const anyMesh = o as THREE.Mesh & { material?: THREE.Material | THREE.Material[] };
        if (!anyMesh.material) return;
        const mats = Array.isArray(anyMesh.material) ? anyMesh.material : [anyMesh.material];
        const ghostMats = mats.map((m) => {
          if (m instanceof THREE.LineDashedMaterial || m instanceof THREE.LineBasicMaterial) {
            return new THREE.LineBasicMaterial({ color: PAPER, transparent: true, opacity: 0.12, depthWrite: false });
          }
          return new THREE.MeshBasicMaterial({
            color: PAPER, transparent: true, opacity: 0.09, wireframe: true, depthWrite: false,
          });
        });
        anyMesh.material = Array.isArray(anyMesh.material) ? ghostMats : ghostMats[0];
        anyMesh.castShadow = false;
        anyMesh.receiveShadow = false;
      });
      ghost.visible = false;
      world.add(ghost);
      ghosts.push({ step: p.step, obj: ghost });
    });

    function paintGhost(ghost: THREE.Group, next: boolean) {
      ghost.traverse((o) => {
        const anyMesh = o as THREE.Mesh & { material?: THREE.Material | THREE.Material[] };
        if (!anyMesh.material) return;
        const mats = Array.isArray(anyMesh.material) ? anyMesh.material : [anyMesh.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshBasicMaterial) {
            m.color.set(next ? LEAF : PAPER);
            m.opacity = next ? 0.24 : 0.09;
          } else if (m instanceof THREE.LineBasicMaterial) {
            m.color.set(next ? LEAF : PAPER);
            m.opacity = next ? 0.3 : 0.13;
          }
        });
      });
    }

    const reveals: Array<{ obj: THREE.Group; t0: number }> = [];
    let builtNow = -1;
    let shakeStart = 0;
    let markers: THREE.Mesh[] = [];
    let markerRedUntil = 0;
    let completion: THREE.Mesh | null = null;

    const markerGeo = new THREE.TorusGeometry(0.13, 0.016, 8, 32);

    function clearMarkers() {
      markers.forEach((m) => {
        world.remove(m);
        (m.material as THREE.Material).dispose();
      });
      markers = [];
    }

    function placeMarkers(b: number) {
      clearMarkers();
      if (b >= Math.max(1, total) || completeRef.current) return;
      const next = parts.filter((p) => p.step === b).slice(0, 2);
      next.forEach((p) => {
        p.obj.updateMatrixWorld(true);
        const box3 = new THREE.Box3().setFromObject(p.obj);
        if (box3.isEmpty()) return;
        const center = box3.getCenter(new THREE.Vector3());
        const marker = new THREE.Mesh(
          markerGeo,
          new THREE.MeshBasicMaterial({ color: LEAF, transparent: true, opacity: 0.8, depthTest: false })
        );
        marker.position.copy(center);
        marker.renderOrder = 20;
        world.add(marker);
        markers.push(marker);
      });
    }

    function setBuilt(b: number) {
      builtNow = b;
      parts.forEach((p) => {
        const show = p.step < b;
        if (show && !p.obj.visible) {
          p.obj.visible = true;
          p.obj.scale.setScalar(0.01);
          p.obj.position.y = -0.42;
          reveals.push({ obj: p.obj, t0: performance.now() });
        } else if (!show && p.obj.visible) {
          p.obj.visible = false;
        }
      });
      ghosts.forEach((g) => {
        const show = g.step >= b && b < Math.max(1, total);
        g.obj.visible = show;
        if (show) paintGhost(g.obj, g.step === b);
      });
      placeMarkers(b);
      if (b >= Math.max(1, total)) {
        clearMarkers();
        if (!completion) {
          completion = new THREE.Mesh(
            new THREE.TorusGeometry(2.35, 0.014, 8, 96),
            new THREE.MeshBasicMaterial({ color: LEAF, transparent: true, opacity: 0.34 })
          );
          completion.rotation.x = Math.PI / 2;
          completion.position.y = -1.15;
          world.add(completion);
        }
      } else if (completion) {
        world.remove(completion);
        completion.geometry.dispose();
        (completion.material as THREE.Material).dispose();
        completion = null;
      }
    }

    function setComplete(c: boolean) {
      completeRef.current = c;
      if (c) {
        ghosts.forEach((g) => { g.obj.visible = false; });
        clearMarkers();
        if (!completion) {
          completion = new THREE.Mesh(
            new THREE.TorusGeometry(2.35, 0.014, 8, 96),
            new THREE.MeshBasicMaterial({ color: LEAF, transparent: true, opacity: 0.34 })
          );
          completion.rotation.x = Math.PI / 2;
          completion.position.y = -1.15;
          world.add(completion);
        }
      } else if (completion) {
        world.remove(completion);
        completion.geometry.dispose();
        (completion.material as THREE.Material).dispose();
        completion = null;
      }
    }

    function setMiss() {
      shakeStart = performance.now();
      markerRedUntil = performance.now() + 900;
      markers.forEach((m) => (m.material as THREE.MeshBasicMaterial).color.set("#ff5a4d"));
    }

    apiRef.current = { setBuilt, setComplete, setMiss };
    setBuilt(builtRef.current);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let inView = true;
    const clock = new THREE.Clock();

    function start() {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function resize() {
      const w = Math.max(1, hostEl.clientWidth);
      const h = Math.max(1, hostEl.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(hostEl);

    let camX = 0;
    let camLook = 0;

    function frame() {
      raf = 0;
      if (!inView || document.hidden) return;
      const now = performance.now();
      const t = reduce ? 0 : clock.getElapsedTime();

      if (reduce && reveals.length) {
        reveals.forEach((r) => {
          r.obj.scale.setScalar(1);
          r.obj.position.y = 0;
        });
        reveals.length = 0;
      }

      for (let i = reveals.length - 1; i >= 0; i--) {
        const r = reveals[i];
        const k = Math.min(1, (now - r.t0) / 540);
        const e = 1 - Math.pow(1 - k, 3);
        r.obj.scale.setScalar(Math.max(0.01, e * (1 + 0.05 * Math.sin(k * Math.PI))));
        r.obj.position.y = -0.42 * (1 - e);
        if (k >= 1) {
          r.obj.scale.setScalar(1);
          r.obj.position.y = 0;
          reveals.splice(i, 1);
        }
      }

      const ratio = Math.min(1, builtNow / Math.max(1, total));
      camX += ((ratio - 0.5) * 0.7 - camX) * 0.05;
      camLook += (camX * 0.4 - camLook) * 0.05;
      camera.position.x = camX;
      camera.position.y = 1.95 + Math.sin(t * 0.45) * 0.035;
      camera.lookAt(camLook, 0.08, 0);
      world.rotation.y += ((-0.28 + ratio * 0.52) - world.rotation.y) * 0.045;

      if (shakeStart && now - shakeStart < 460) {
        const k = 1 - (now - shakeStart) / 460;
        world.position.x = Math.sin((now - shakeStart) * 0.055) * 0.085 * k;
      } else {
        world.position.x = 0;
        shakeStart = 0;
      }

      markers.forEach((m, i) => {
        const pulse = 1 + Math.sin(t * 4 + i) * 0.16;
        m.scale.setScalar(pulse);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.25 * Math.sin(t * 4 + i);
        if (markerRedUntil && now > markerRedUntil) {
          (m.material as THREE.MeshBasicMaterial).color.set(LEAF);
        }
      });
      if (markerRedUntil && now > markerRedUntil) markerRedUntil = 0;

      if (completion) {
        const m = completion.material as THREE.MeshBasicMaterial;
        m.opacity = 0.22 + 0.12 * Math.sin(t * 2);
        completion.scale.setScalar(1 + Math.sin(t * 2) * 0.01);
      }

      build.tick?.(t, builtNow, completeRef.current);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }

    /* Offscreen slides stay mounted in feeds, so stop their WebGL loop while
       clipped out of the scroller (or while the tab is hidden) and resume as
       soon as they come back into view. This keeps scrolling cheap and cool. */
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) start();
        else stop();
      },
      { threshold: 0.01 }
    );
    io.observe(hostEl);
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      apiRef.current = null;
      clearMarkers();
      markerGeo.dispose();
      scene.traverse((obj) => {
        const anyObj = obj as THREE.Mesh & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] };
        anyObj.geometry?.dispose?.();
        const m = anyObj.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose?.();
        if (obj instanceof THREE.Sprite) {
          const sm = obj.material as THREE.SpriteMaterial;
          sm.map?.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family, total, labels.join("|")]);

  return (
    <div className={`stage3d${failed ? " is-failed" : ""}`} ref={hostRef}>
      {failed && (
        <div className="stage3d-fallback">
          <span className="mono">3D unavailable on this device</span>
          <span>{family.replace(/-/g, " ")} construction · step {built} of {total}</span>
        </div>
      )}
    </div>
  );
}
