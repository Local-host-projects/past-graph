"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { RoleMood, RoleQuality, RoleSetting } from "@/lib/roleplay-feed";

/**
 * Role-play stage: a small Three.js diorama of the scenario's world.
 *
 * The protagonist stands in the centre in the brand citrus with a lime ring
 * and a "YOU" plate. Other parties stand behind in their own colours; each
 * has a speech bubble (emoji), a name plate and a floor halo that all react
 * to their mood — pleased bounces, uneasy sways, angry trembles and glows red.
 * The scene rebuilds only when the setting (farm / market / chamber) or the
 * cast changes; moods flow in through refs, so reactions never rebuild WebGL.
 * Falls back to a readable text panel when WebGL is unavailable, and renders
 * a still frame when the user prefers reduced motion.
 */

export type StageParty = {
  id: string;
  name: string;
  color: string;
  mood: RoleMood;
};

type Props = {
  setting: RoleSetting;
  parties: StageParty[];
  label: string;
  /** bump to send a consequence wave from the protagonist's ring */
  pulseKey?: number;
  pulseTone?: RoleQuality;
  /** bump to make the protagonist and reacting party act out the move */
  actionKey?: number;
  actionTone?: RoleQuality;
  /** party that should step forward / wave / recoil; null = whole cast */
  actionActorId?: string | null;
};

const MOOD_EMOJI: Record<RoleMood, string> = {
  pleased: "\u{1F642}",
  uneasy: "\u{1F610}",
  angry: "\u{1F620}",
};

const MOOD_HEX: Record<RoleMood, string> = {
  pleased: "#c8f55b",
  uneasy: "#ffb23f",
  angry: "#ff5a4d",
};

const TONE_HEX: Record<RoleQuality, string> = {
  sound: "#c8f55b",
  costly: "#ffb23f",
  wrong: "#ff5a4d",
};

function pillPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function makeTextTexture(text: string, bg: string, fg: string, fontSize = 34): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let font = fontSize;
  if (ctx) {
    ctx.font = `800 ${font}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    const measured = ctx.measureText(text).width;
    if (measured > 292) font = Math.max(18, Math.floor((fontSize * 292) / measured));
  }
  canvas.width = 320;
  canvas.height = 84;
  const c = canvas.getContext("2d");
  if (c) {
    c.clearRect(0, 0, canvas.width, canvas.height);
    pillPath(c, 8, 12, 304, 60, 22);
    c.fillStyle = bg;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = "rgba(245,240,228,0.28)";
    c.stroke();
    c.font = `800 ${font}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = fg;
    c.fillText(text, 160, 43);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMoodTexture(mood: RoleMood): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 136;
  const c = canvas.getContext("2d");
  if (c) {
    c.clearRect(0, 0, canvas.width, canvas.height);
    /* bubble */
    pillPath(c, 8, 8, 112, 88, 30);
    c.fillStyle = "#fffcf3";
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = "#201a11";
    c.stroke();
    /* tail */
    c.beginPath();
    c.moveTo(46, 93);
    c.lineTo(78, 93);
    c.lineTo(54, 122);
    c.closePath();
    c.fillStyle = "#fffcf3";
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = "#201a11";
    c.beginPath();
    c.moveTo(46, 95);
    c.lineTo(54, 122);
    c.lineTo(78, 95);
    c.stroke();
    /* emoji */
    c.font = '58px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#201a11";
    c.fillText(MOOD_EMOJI[mood], 64, 53);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Figure = {
  group: THREE.Group;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  head: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
};

function makeFigure(color: string, lead: boolean): Figure {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.04 });
  const skinMat = new THREE.MeshStandardMaterial({ color: lead ? "#f6d4ad" : "#eec49b", roughness: 0.72 });
  const darkMat = new THREE.MeshBasicMaterial({ color: "#201a11" });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.5, 6, 18), bodyMat);
  body.position.y = 0.6;
  body.castShadow = true;
  body.receiveShadow = false;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 18), skinMat);
  head.position.y = 1.23;
  head.castShadow = true;

  const eyeGeo = new THREE.SphereGeometry(0.027, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.072, 1.27, 0.193);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat);
  eyeR.position.set(0.072, 1.27, 0.193);

  const armGeo = new THREE.CapsuleGeometry(0.072, 0.36, 4, 10);
  const armL = new THREE.Mesh(armGeo, bodyMat);
  armL.position.set(-0.35, 0.8, 0.02);
  armL.rotation.z = 0.24;
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, bodyMat);
  armR.position.set(0.35, 0.8, 0.02);
  armR.rotation.z = -0.24;
  armR.castShadow = true;

  /* feet: two little ink shoes */
  const footGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const footMat = new THREE.MeshStandardMaterial({ color: "#201a11", roughness: 0.8 });
  const footL = new THREE.Mesh(footGeo, footMat);
  footL.position.set(-0.14, 0.09, 0.09);
  footL.scale.set(1, 0.6, 1.35);
  const footR = new THREE.Mesh(footGeo, footMat);
  footR.position.set(0.14, 0.09, 0.09);
  footR.scale.set(1, 0.6, 1.35);

  group.add(body, head, eyeL, eyeR, armL, armR, footL, footR);
  return { group, armL, armR, head, bodyMat };
}

function buildEnvironment(setting: RoleSetting): THREE.Group {
  const env = new THREE.Group();
  const wood = "#8a5a2b";
  const ink = "#201a11";

  if (setting === "farm") {
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: "#6d8a3c", roughness: 0.95 })
    );
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    env.add(ground);

    const soilMat = new THREE.MeshStandardMaterial({ color: "#7b5a36", roughness: 1 });
    for (let row = 0; row < 4; row++) {
      const furrow = new THREE.Mesh(new THREE.BoxGeometry(11, 0.09, 0.36), soilMat);
      furrow.position.set(0, 0.02, -1.15 - row * 0.68);
      furrow.receiveShadow = true;
      env.add(furrow);
    }

    const stemMat = new THREE.MeshStandardMaterial({ color: "#3f6b2a", roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: "#79b23c", roughness: 0.8 });
    const cobMat = new THREE.MeshStandardMaterial({ color: "#f2b23c", roughness: 0.65 });
    const stalkPositions: Array<[number, number]> = [
      [-4.1, -1.3], [-3.35, -1.62], [-2.55, -1.32], [-1.75, -1.72], [-0.95, -1.4], [-0.15, -1.75],
      [0.7, -1.38], [1.5, -1.7], [2.3, -1.3], [3.15, -1.66], [3.95, -1.34],
      [-3.8, -2.3], [-2.2, -2.42], [1.95, -2.38], [3.45, -2.45],
    ];
    stalkPositions.forEach(([x, z], i) => {
      const stalk = new THREE.Group();
      const h = 0.95 + (i % 3) * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 8), stemMat);
      stem.position.y = h / 2;
      stem.castShadow = true;
      const leafA = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 7), leafMat);
      leafA.position.set(0.14, h * 0.62, 0);
      leafA.rotation.z = -0.85;
      leafA.scale.set(0.55, 1, 0.9);
      const leafB = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 7), leafMat);
      leafB.position.set(-0.14, h * 0.48, 0);
      leafB.rotation.z = 0.85;
      leafB.scale.set(0.55, 1, 0.9);
      const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 10), cobMat);
      cob.position.set(0.1, h * 0.78, 0.05);
      cob.rotation.z = -0.35;
      cob.castShadow = true;
      stalk.add(stem, leafA, leafB, cob);
      stalk.position.set(x, 0.04, z);
      stalk.rotation.y = (i % 4) * 0.5;
      env.add(stalk);
    });

    /* barn on the left */
    const barn = new THREE.Group();
    const barnBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.05, 1.2),
      new THREE.MeshStandardMaterial({ color: "#b9502a", roughness: 0.85 })
    );
    barnBody.position.y = 0.55;
    barnBody.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.3, 0.75, 4),
      new THREE.MeshStandardMaterial({ color: "#5b3320", roughness: 0.9 })
    );
    roof.position.y = 1.45;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.62, 0.06),
      new THREE.MeshStandardMaterial({ color: "#f5f0e4", roughness: 0.8 })
    );
    door.position.set(0, 0.36, 0.61);
    barn.add(barnBody, roof, door);
    barn.position.set(-4.35, 0, -3.1);
    barn.rotation.y = 0.32;
    env.add(barn);

    /* sacks of maize near the barn */
    const sackMat = new THREE.MeshStandardMaterial({ color: "#e3cf9d", roughness: 0.95 });
    [[-3.2, 0.2, -2.3], [-2.85, 0.34, -2.45], [-3.55, 0.55, -2.5]].forEach(([x, y, z], i) => {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), sackMat);
      sack.position.set(x, y, z);
      sack.scale.set(1, 0.82, 1);
      if (i === 2) sack.scale.set(0.82, 0.7, 0.82);
      sack.castShadow = true;
      env.add(sack);
    });

    /* low sun behind the field */
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 32),
      new THREE.MeshBasicMaterial({ color: "#ffb23f", transparent: true, opacity: 0.55 })
    );
    sun.position.set(2.9, 2.55, -5.4);
    env.add(sun);
  } else if (setting === "market") {
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: "#cdbb98", roughness: 0.92 })
    );
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    env.add(ground);

    /* paving lines */
    const lineMat = new THREE.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.16 });
    for (let z = -3.5; z <= 2.6; z += 1.05) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(10, 0.012, 0.03), lineMat);
      line.position.set(0, 0.008, z);
      env.add(line);
    }

    const stall = (x: number, z: number, rotY: number, awning: string) => {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: wood, roughness: 0.85 });
      const postGeo = new THREE.CylinderGeometry(0.055, 0.06, 1.7, 8);
      const posts: Array<[number, number]> = [
        [-0.72, -0.34], [0.72, -0.34], [-0.72, 0.34], [0.72, 0.34],
      ];
      posts.forEach(([px, pz]) => {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(px, 0.85, pz);
        post.castShadow = true;
        g.add(post);
      });
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.5, 0.72),
        new THREE.MeshStandardMaterial({ color: "#a9743e", roughness: 0.85 })
      );
      counter.position.y = 0.5;
      counter.castShadow = true;
      counter.receiveShadow = true;
      g.add(counter);

      const canopyA = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 0.12, 0.95),
        new THREE.MeshStandardMaterial({ color: awning, roughness: 0.7 })
      );
      canopyA.position.y = 1.74;
      canopyA.castShadow = true;
      g.add(canopyA);
      const stripeMat = new THREE.MeshStandardMaterial({ color: "#f5f0e4", roughness: 0.8 });
      for (let s = -0.6; s <= 0.6; s += 0.6) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.965), stripeMat);
        stripe.position.set(s, 1.74, 0);
        g.add(stripe);
      }

      /* crates of produce */
      const crateMat = new THREE.MeshStandardMaterial({ color: "#7c4c24", roughness: 0.9 });
      const produceColours = ["#ff6320", "#c8f55b", "#ffb23f", "#e5484d"];
      [-0.45, 0, 0.45].forEach((cx, ci) => {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.34), crateMat);
        crate.position.set(cx, 0.85, 0.04);
        crate.castShadow = true;
        g.add(crate);
        const prodMat = new THREE.MeshStandardMaterial({ color: produceColours[(ci + Math.round(x * 10)) & 3], roughness: 0.6 });
        for (let p = 0; p < 4; p++) {
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), prodMat);
          ball.position.set(cx - 0.1 + (p % 2) * 0.2, 0.99, 0.04 - 0.08 + Math.floor(p / 2) * 0.16);
          g.add(ball);
        }
      });

      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      return g;
    };

    env.add(stall(-3.0, -2.5, 0.24, "#ff6320"));
    env.add(stall(3.0, -2.5, -0.24, "#2f9e6e"));
    env.add(stall(0, -3.55, 0, "#ffb23f"));

    /* lantern string overhead */
    const lanternMat = new THREE.MeshBasicMaterial({ color: "#ffd88a" });
    for (let i = -3; i <= 3; i++) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), lanternMat);
      lantern.position.set(i * 0.95, 2.5 - Math.abs(i) * 0.09, -3.1);
      env.add(lantern);
    }
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 7.2, 6),
      new THREE.MeshBasicMaterial({ color: ink })
    );
    rope.position.set(0, 2.65, -3.1);
    rope.rotation.z = Math.PI / 2;
    env.add(rope);
  } else {
    /* chamber */
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.85 })
    );
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    env.add(ground);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.04, 4.6),
      new THREE.MeshStandardMaterial({ color: "#2f6b3f", roughness: 0.95 })
    );
    carpet.position.set(0, 0.015, -0.65);
    carpet.receiveShadow = true;
    env.add(carpet);

    /* back wall with gold emblem */
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 2.6, 0.3),
      new THREE.MeshStandardMaterial({ color: "#3d2a1a", roughness: 0.9 })
    );
    wall.position.set(0, 1.3, -4.15);
    env.add(wall);
    const emblem = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 32),
      new THREE.MeshStandardMaterial({ color: "#d9a441", roughness: 0.45, metalness: 0.25 })
    );
    emblem.position.set(0, 1.75, -3.98);
    env.add(emblem);
    const emblemInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 32),
      new THREE.MeshStandardMaterial({ color: "#2f6b3f", roughness: 0.8 })
    );
    emblemInner.position.set(0, 1.75, -3.96);
    env.add(emblemInner);

    /* two curved rows of green benches behind */
    const benchMat = new THREE.MeshStandardMaterial({ color: "#2f6b3f", roughness: 0.85 });
    const benchRows = [
      { z: -1.95, count: 7, radius: 3.4, y: 0.3 },
      { z: -2.9, count: 9, radius: 4.4, y: 0.42 },
    ];
    benchRows.forEach((row) => {
      for (let i = 0; i < row.count; i++) {
        const angle = ((i / (row.count - 1)) - 0.5) * 1.42;
        const x = Math.sin(angle) * row.radius;
        const z = -0.2 - Math.cos(angle) * row.radius;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.42), benchMat);
        seat.position.set(x, row.y, z);
        seat.rotation.y = -angle;
        seat.castShadow = true;
        seat.receiveShadow = true;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 0.09), benchMat);
        back.position.set(x - Math.sin(angle) * 0.2, row.y + 0.24, z - Math.cos(angle) * 0.2 + 0.16);
        back.rotation.y = -angle;
        env.add(seat, back);
      }
    });

    /* clerk's desk & chair at the front of the chamber */
    const deskMat = new THREE.MeshStandardMaterial({ color: wood, roughness: 0.75 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.62), deskMat);
    desk.position.set(0, 0.36, -3.25);
    desk.castShadow = true;
    env.add(desk);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.76), deskMat);
    deskTop.position.set(0, 0.76, -3.25);
    env.add(deskTop);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.12), deskMat);
    chairBack.position.set(0, 1.05, -3.6);
    env.add(chairBack);

    /* side drape pillars */
    const pillarMat = new THREE.MeshStandardMaterial({ color: "#7a4a22", roughness: 0.85 });
    [-4.6, 4.6].forEach((x) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.6, 14), pillarMat);
      pillar.position.set(x, 1.3, -3.6);
      env.add(pillar);
    });
  }

  return env;
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const anyObj = obj as THREE.Mesh & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    anyObj.geometry?.dispose?.();
    const m = anyObj.material;
    if (Array.isArray(m)) m.forEach((x) => x.dispose());
    else m?.dispose?.();
    if (obj instanceof THREE.Sprite) {
      const sm = obj.material as THREE.SpriteMaterial;
      sm.map?.dispose();
    }
  });
}

export default function RoleplayStage3D({
  setting,
  parties,
  label,
  pulseKey = 0,
  pulseTone = "sound",
  actionKey = 0,
  actionTone = "sound",
  actionActorId = null,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const partiesRef = useRef<StageParty[]>(parties);
  const pulseRef = useRef<{ at: number; tone: RoleQuality }>({ at: 0, tone: "sound" });
  const pulseKeyRef = useRef(pulseKey);
  const actionRef = useRef<{ at: number; tone: RoleQuality; actorId: string | null }>({
    at: 0,
    tone: "sound",
    actorId: null,
  });
  const actionKeyRef = useRef(actionKey);
  const lookRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const [failed, setFailed] = useState(false);

  /* live refs: mood / name updates never rebuild the scene */
  useEffect(() => {
    partiesRef.current = parties;
  }, [parties]);

  useEffect(() => {
    if (pulseKey === pulseKeyRef.current) return;
    pulseKeyRef.current = pulseKey;
    pulseRef.current = { at: performance.now(), tone: pulseTone };
  }, [pulseKey, pulseTone]);

  useEffect(() => {
    if (actionKey === actionKeyRef.current) return;
    actionKeyRef.current = actionKey;
    if (actionKey === 0) {
      actionRef.current = { at: 0, tone: actionTone, actorId: null };
      return;
    }
    actionRef.current = { at: performance.now(), tone: actionTone, actorId: actionActorId };
  }, [actionKey, actionTone, actionActorId]);

  const castKey = parties.map((p) => `${p.id}:${p.color}`).join("|");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const hostEl: HTMLDivElement = host;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#17130d");
    scene.fog = new THREE.Fog("#17130d", 8.5, 16);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 1.95, 6.7);
    camera.lookAt(0, 0.88, -0.3);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "stage3d-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight("#f5f0e4", "#201a11", 1.05);
    scene.add(hemi);
    const key = new THREE.DirectionalLight("#fff3d6", 2.3);
    key.position.set(4.2, 6.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    key.shadow.bias = -0.0005;
    scene.add(key);
    const rim = new THREE.DirectionalLight("#c8f55b", 0.7);
    rim.position.set(-5, 2.4, -3.5);
    scene.add(rim);

    const world = new THREE.Group();
    scene.add(world);

    /* ground shadow catcher disc under everything */
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7.6, 56),
      new THREE.MeshStandardMaterial({ color: "#241d13", roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.26;
    floor.receiveShadow = true;
    world.add(floor);

    /* base palette for the reacting environment (restored every frame) */
    const baseBg = new THREE.Color("#17130d");
    const baseFloor = new THREE.Color("#241d13");
    const baseKeyCol = new THREE.Color("#fff3d6");
    const baseHemiCol = new THREE.Color("#f5f0e4");
    const baseRimCol = new THREE.Color("#c8f55b");
    const toneCol = new THREE.Color();
    const floorMat = floor.material as THREE.MeshStandardMaterial;

    world.add(buildEnvironment(setting));

    /* ---------------- protagonist ---------------- */
    const lead = makeFigure("#ff6320", true);
    lead.group.scale.setScalar(1.16);
    lead.group.position.set(0, 0, 0.62);
    const leadRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.035, 10, 48),
      new THREE.MeshBasicMaterial({ color: "#c8f55b", transparent: true, opacity: 0.85 })
    );
    leadRing.rotation.x = Math.PI / 2;
    leadRing.position.set(0, 0.035, 0.62);
    world.add(leadRing, lead.group);

    const youTex = makeTextTexture("YOU", "#c8f55b", "#201a11", 36);
    const youSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: youTex, transparent: true, depthTest: false })
    );
    youSprite.scale.set(0.66, 0.175, 1);
    youSprite.position.set(0, 2.12, 0.62);
    youSprite.renderOrder = 30;
    world.add(youSprite);

    /* consequence wave ring */
    const wave = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.045, 8, 56),
      new THREE.MeshBasicMaterial({ color: "#c8f55b", transparent: true, opacity: 0 })
    );
    wave.rotation.x = Math.PI / 2;
    wave.position.set(0, 0.05, 0.62);
    wave.visible = false;
    world.add(wave);

    /* ---------------- background parties ---------------- */
    const initialParties = partiesRef.current;
    const moodTextures: Record<RoleMood, THREE.CanvasTexture> = {
      pleased: makeMoodTexture("pleased"),
      uneasy: makeMoodTexture("uneasy"),
      angry: makeMoodTexture("angry"),
    };

    type PartyRig = {
      id: string;
      fig: Figure;
      baseX: number;
      baseZ: number;
      baseRotY: number;
      halo: THREE.Mesh;
      bubble: THREE.Sprite;
      bubbleMat: THREE.SpriteMaterial;
      currentMood: RoleMood | null;
      index: number;
    };
    const rigs: PartyRig[] = [];
    const count = Math.max(1, initialParties.length);
    initialParties.forEach((party, i) => {
      const angle = count === 1 ? 0 : ((i / (count - 1)) - 0.5) * 1.72;
      const radius = 2.15;
      const baseX = Math.sin(angle) * radius;
      const baseZ = 0.1 - Math.cos(angle) * 1.95;
      const fig = makeFigure(party.color, false);
      fig.group.scale.setScalar(0.84);
      fig.group.position.set(baseX, 0, baseZ);
      const baseRotY = -angle * 0.42;
      fig.group.rotation.y = baseRotY;
      world.add(fig.group);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.46, 36),
        new THREE.MeshBasicMaterial({ color: "#c8f55b", transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(baseX, 0.022, baseZ);
      world.add(halo);

      const bubbleMat = new THREE.SpriteMaterial({ map: moodTextures.uneasy, transparent: true, depthTest: false });
      const bubble = new THREE.Sprite(bubbleMat);
      bubble.scale.set(0.46, 0.49, 1);
      bubble.position.set(baseX, 1.66, baseZ + 0.06);
      bubble.renderOrder = 25;
      world.add(bubble);

      const nameTex = makeTextTexture(party.name, "rgba(32,26,17,0.88)", "#f5f0e4", 32);
      const nameSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false })
      );
      nameSprite.scale.set(0.98, 0.26, 1);
      nameSprite.position.set(baseX, 2.02, baseZ);
      nameSprite.renderOrder = 26;
      world.add(nameSprite);

      rigs.push({
        id: party.id,
        fig,
        baseX,
        baseZ,
        baseRotY,
        halo,
        bubble,
        bubbleMat,
        currentMood: null,
        index: i,
      });
    });

    /* ---------------- animation ---------------- */
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let raf = 0;
    let inView = true;

    function start() {
      if (!raf && inView) raf = requestAnimationFrame(frame);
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

    /* drag-to-look: horizontal/vertical pointer drag nudges the camera */
    const look = lookRef.current;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      look.dragging = true;
      look.lastX = e.clientX;
      look.lastY = e.clientY;
      hostEl.style.cursor = "grabbing";
      try {
        hostEl.setPointerCapture(e.pointerId);
      } catch {
        /* pointer capture is best-effort */
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!look.dragging) return;
      const dx = e.clientX - look.lastX;
      const dy = e.clientY - look.lastY;
      look.lastX = e.clientX;
      look.lastY = e.clientY;
      look.targetYaw = Math.max(-0.5, Math.min(0.5, look.targetYaw + dx * 0.0045));
      look.targetPitch = Math.max(-0.1, Math.min(0.16, look.targetPitch + dy * 0.0022));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!look.dragging) return;
      look.dragging = false;
      hostEl.style.cursor = "grab";
      try {
        hostEl.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
    };
    hostEl.addEventListener("pointerdown", onPointerDown);
    hostEl.addEventListener("pointermove", onPointerMove);
    hostEl.addEventListener("pointerup", onPointerUp);
    hostEl.addEventListener("pointercancel", onPointerUp);

    function frame() {
      raf = 0;
      if (!inView) return;
      const now = performance.now();
      const t = reduce ? 0 : clock.getElapsedTime();

      /* reset the reacted environment to its base palette each frame */
      (scene.background as THREE.Color).copy(baseBg);
      (scene.fog as THREE.Fog).color.copy(baseBg);
      hemi.color.copy(baseHemiCol);
      hemi.intensity = 1.05;
      key.color.copy(baseKeyCol);
      key.intensity = 2.3;
      rim.color.copy(baseRimCol);
      floorMat.color.copy(baseFloor);
      let cameraPush = 0;

      /* protagonist idle */
      lead.group.position.x = 0;
      lead.group.position.z = 0.62;
      lead.group.position.y = Math.sin(t * 1.7) * 0.025;
      lead.group.rotation.x = 0;
      lead.head.rotation.y = 0;
      lead.head.rotation.z = Math.sin(t * 0.9) * 0.045;
      lead.armL.rotation.x = Math.sin(t * 1.3) * 0.16;
      lead.armR.rotation.x = -Math.sin(t * 1.3) * 0.16;
      leadRing.rotation.z = t * 0.25;
      (leadRing.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.sin(t * 2.2) * 0.16;
      youSprite.position.y = 2.12 + Math.sin(t * 1.7) * 0.02;

      /* parties react by mood */
      const latest = partiesRef.current;
      rigs.forEach((rig) => {
        const live = latest.find((p) => p.id === rig.id);
        const mood: RoleMood = live?.mood ?? "uneasy";
        if (rig.currentMood !== mood) {
          rig.currentMood = mood;
          rig.bubbleMat.map = moodTextures[mood];
          rig.bubbleMat.needsUpdate = true;
          (rig.halo.material as THREE.MeshBasicMaterial).color.set(MOOD_HEX[mood]);
        }
        const phase = rig.index * 1.7;
        let dy = 0;
        let dx = 0;
        let tilt = 0;
        rig.fig.armL.rotation.x = 0;
        rig.fig.armR.rotation.x = 0;
        rig.halo.scale.setScalar(1);
        if (mood === "pleased") {
          dy = Math.abs(Math.sin(t * 2.3 + phase)) * 0.075;
          tilt = Math.sin(t * 2.3 + phase) * 0.035;
          rig.fig.armL.rotation.z = 0.24 + Math.sin(t * 2.3 + phase) * 0.35;
          rig.fig.armR.rotation.z = -0.24 - Math.sin(t * 2.3 + phase) * 0.35;
        } else if (mood === "uneasy") {
          dx = Math.sin(t * 2.1 + phase) * 0.035;
          tilt = Math.sin(t * 1.6 + phase) * 0.05;
          rig.fig.armL.rotation.z = 0.24;
          rig.fig.armR.rotation.z = -0.24;
        } else {
          dx = Math.sin(t * 26 + phase) * 0.02;
          tilt = 0.1 + Math.sin(t * 18 + phase) * 0.02;
          rig.fig.armL.rotation.z = 0.55;
          rig.fig.armR.rotation.z = -0.55;
        }
        rig.fig.group.position.set(rig.baseX + dx, dy, rig.baseZ);
        rig.fig.group.rotation.set(tilt * 0.5, rig.baseRotY, tilt);
        const bubbleScale = 1 + Math.sin(t * 3 + phase) * 0.04;
        rig.bubble.scale.set(0.46 * bubbleScale, 0.49 * bubbleScale, 1);
        rig.bubble.position.y = 1.66 + dy;
        const haloMat = rig.halo.material as THREE.MeshBasicMaterial;
        haloMat.opacity = mood === "angry" ? 0.5 + Math.sin(t * 7 + phase) * 0.2 : 0.42 + Math.sin(t * 2.4 + phase) * 0.1;
      });

      /* acted-out choice: protagonist and reacting party gesture, world lights up */
      const act = actionRef.current;
      if (act.at > 0) {
        const k = (now - act.at) / 1500;
        if (k >= 1 || reduce) {
          actionRef.current = { at: 0, tone: act.tone, actorId: null };
        } else {
          const kk = Math.max(0, Math.min(0.999, k));
          const env = Math.sin(kk * Math.PI);
          const hit = Math.sin(Math.min(1, kk * 1.25) * Math.PI);
          toneCol.set(TONE_HEX[act.tone]);

          /* protagonist acts out the move */
          if (act.tone === "sound") {
            lead.group.position.z = 0.62 - 0.34 * hit;
            lead.group.position.y += Math.abs(Math.sin(kk * Math.PI * 3)) * 0.12 * (1 - kk);
            lead.armR.rotation.x += -1.55 * hit;
            lead.armL.rotation.x += -0.5 * hit;
            lead.group.rotation.x = -0.14 * hit;
          } else if (act.tone === "costly") {
            lead.group.position.z = 0.62 + 0.2 * hit;
            lead.group.rotation.x = 0.16 * hit;
            lead.head.rotation.y = Math.sin(kk * Math.PI * 4) * 0.32 * env;
            lead.armL.rotation.x += -0.55 * hit;
            lead.armR.rotation.x += 0.55 * hit;
          } else {
            lead.group.position.z = 0.62 + 0.38 * hit;
            lead.group.position.x = Math.sin(kk * Math.PI * 9) * 0.09 * (1 - kk);
            lead.group.rotation.x = 0.24 * hit;
            lead.armL.rotation.x += -1.1 * hit;
            lead.armR.rotation.x += -1.1 * hit;
          }

          /* reacting party steps forward, waves or recoils */
          rigs.forEach((rig) => {
            if (act.actorId && rig.id !== act.actorId) return;
            const liveMood: RoleMood = latest.find((p) => p.id === rig.id)?.mood ?? "uneasy";
            const delay = act.actorId ? 0 : rig.index * 0.08;
            const local = Math.max(0, Math.min(1, (kk - delay) / 0.9));
            const amp = Math.sin(local * Math.PI);
            if (amp <= 0) return;
            const strength = act.actorId ? 1 : 0.42;
            if (liveMood === "pleased") {
              rig.fig.group.position.y += Math.abs(Math.sin(local * Math.PI * 2)) * 0.26 * amp * strength;
              rig.fig.group.rotation.y += Math.sin(local * Math.PI * 2) * 0.3 * amp * strength;
              rig.fig.armL.rotation.z = 0.24 + 1.2 * amp * strength;
              rig.fig.armR.rotation.z = -0.24 - 1.2 * amp * strength;
            } else if (liveMood === "angry") {
              rig.fig.group.position.x += Math.sin(local * Math.PI * 10) * 0.07 * amp * strength;
              rig.fig.group.position.z = rig.baseZ - 0.26 * amp * strength;
              rig.fig.armL.rotation.x += -1.0 * amp * strength;
              rig.fig.armR.rotation.x += -1.0 * amp * strength;
              rig.halo.scale.setScalar(1 + 0.45 * amp * strength);
            } else {
              rig.fig.group.position.x += Math.sin(local * Math.PI * 4) * 0.14 * amp * strength;
              rig.fig.group.rotation.z += Math.sin(local * Math.PI * 4) * 0.12 * amp * strength;
              rig.fig.armL.rotation.z = 0.24 + 0.4 * amp * strength;
              rig.fig.armR.rotation.z = -0.24 - 0.4 * amp * strength;
            }
          });

          /* environment reacts: sky, key light, floor and rim wash in the tone */
          const envAmt = env * 0.85;
          (scene.background as THREE.Color).lerpColors(baseBg, toneCol, envAmt * 0.36);
          (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
          key.color.lerpColors(baseKeyCol, toneCol, envAmt * 0.8);
          rim.color.lerpColors(baseRimCol, toneCol, envAmt);
          hemi.intensity = 1.05 + envAmt * 0.45;
          key.intensity = 2.3 + envAmt * 0.9;
          floorMat.color.lerpColors(baseFloor, toneCol, envAmt * 0.42);
          cameraPush = env * 0.38;
        }
      }

      /* consequence wave */
      const pulse = pulseRef.current;
      if (pulse.at > 0) {
        const k = (now - pulse.at) / 720;
        if (k >= 1) {
          pulseRef.current = { at: 0, tone: pulse.tone };
          wave.visible = false;
        } else {
          const e = 1 - Math.pow(1 - k, 2);
          wave.visible = true;
          wave.scale.setScalar(1 + e * 2.6);
          (wave.material as THREE.MeshBasicMaterial).color.set(TONE_HEX[pulse.tone]);
          (wave.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
        }
      }

      /* interactive look-around drag */
      look.yaw += (look.targetYaw - look.yaw) * 0.09;
      look.pitch += (look.targetPitch - look.pitch) * 0.09;
      camera.position.x = (reduce ? 0 : Math.sin(t * 0.22) * 0.28) + look.yaw * 3.4;
      camera.position.y = 1.95 + (reduce ? 0 : Math.sin(t * 0.4) * 0.03) + look.pitch * 2.6;
      camera.position.z = 6.7 - cameraPush;
      camera.lookAt(0, 0.88 + look.pitch * 0.35, -0.3);
      world.rotation.y = (reduce ? 0 : Math.sin(t * 0.18) * 0.035) + look.yaw * 0.85;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }

    /* Completed slides stay mounted. Stop their WebGL loops once they are
       clipped out of the scroller so scrolling stays cheap and cool. */
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible === inView) return;
        inView = visible;
        if (inView) start();
        else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.01 }
    );
    io.observe(hostEl);
    start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      hostEl.removeEventListener("pointerdown", onPointerDown);
      hostEl.removeEventListener("pointermove", onPointerMove);
      hostEl.removeEventListener("pointerup", onPointerUp);
      hostEl.removeEventListener("pointercancel", onPointerUp);
      disposeScene(scene);
      moodTextures.pleased.dispose();
      moodTextures.uneasy.dispose();
      moodTextures.angry.dispose();
      youTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setting, castKey]);

  const fallbackLine = `${setting} · ${parties.map((p) => `${p.name} (${p.mood})`).join(" · ")}`;

  return (
    <div
      className={`rps-stage${failed ? " is-failed" : ""}`}
      ref={hostRef}
      role="img"
      aria-label={label}
    >
      {failed && (
        <div className="stage3d-fallback">
          <span className="mono">3D stage unavailable on this device</span>
          <span>{fallbackLine}</span>
        </div>
      )}
    </div>
  );
}
