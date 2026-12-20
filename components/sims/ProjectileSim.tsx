"use client";

/**
 * Projectile motion — a launch board, not a video.
 *
 * Drag the cannon (angle + speed in one gesture) or use the sliders; release
 * to fire. The orange arc is the prediction, the ball follows it, and the
 * target on the ground keeps score. Height, gravity and air resistance are
 * real inputs, so the classic "45° is best" rule can be broken on purpose.
 */
import { useEffect, useRef, useState } from "react";
import { makeLabel, mountStage, type Stage } from "./stage";

const PX_PER_M = 1.2;
const PIVOT_X = -320;
const GROUND_Y = -150;
const DRAG_K = 0.004;
const MAX_POINTS = 3200;

type Planet = { id: "earth" | "moon" | "mars"; name: string; g: number; short: string };
const PLANETS: Planet[] = [
  { id: "earth", name: "Earth", g: 9.8, short: "9.8" },
  { id: "mars", name: "Mars", g: 3.7, short: "3.7" },
  { id: "moon", name: "Moon", g: 1.6, short: "1.6" },
];

type Settings = {
  angle: number;
  speed: number;
  height: number;
  target: number;
  gravity: number;
  drag: boolean;
};

const START: Settings = {
  angle: 45,
  speed: 40,
  height: 0,
  target: 140,
  gravity: 9.8,
  drag: false,
};

type Point = { x: number; y: number; t: number; vx: number; vy: number };
type Shot = { points: Point[]; range: number; apex: number; apexX: number; air: number; impact: number };
type Read = { range: number; apex: number; air: number; impact: number; delta: number | null; flying: boolean };

/** Cap the launch speed on low-gravity worlds so the arc stays on the board. */
function maxSpeed(gravity: number) {
  return Math.max(18, Math.min(50, Math.floor(Math.sqrt(340 * gravity))));
}

function simulate(s: Settings): Shot {
  const th = (s.angle * Math.PI) / 180;
  const k = s.drag ? DRAG_K : 0;
  let x = 0;
  let y = s.height;
  let vx = s.speed * Math.cos(th);
  let vy = s.speed * Math.sin(th);
  let t = 0;
  let apex = s.height;
  let apexX = 0;
  const dt = 0.01;
  const points: Point[] = [{ x, y, t, vx, vy }];

  while (t < 30) {
    const speed = Math.hypot(vx, vy);
    const ax = -k * speed * vx;
    const ay = -s.gravity - k * speed * vy;
    vx += ax * dt;
    vy += ay * dt;
    x += vx * dt;
    y += vy * dt;
    t += dt;
    if (y > apex) {
      apex = y;
      apexX = x;
    }
    points.push({ x, y, t, vx, vy });

    if (y <= 0 && t > 0.02) {
      const prev = points[points.length - 2];
      const span = prev.y - y;
      const f = span > 1e-6 ? prev.y / span : 0;
      const lx = prev.x + (x - prev.x) * f;
      const lt = prev.t + (t - prev.t) * f;
      const lvx = prev.vx + (vx - prev.vx) * f;
      const lvy = prev.vy + (vy - prev.vy) * f;
      points[points.length - 1] = { x: lx, y: 0, t: lt, vx: lvx, vy: lvy };
      return { points, range: lx, apex, apexX, air: lt, impact: Math.hypot(lvx, lvy) };
    }
  }

  const last = points[points.length - 1];
  return { points, range: last.x, apex, apexX, air: last.t, impact: Math.hypot(last.vx, last.vy) };
}

function publish(shot: Shot, last: Shot | null, target: number, flying: boolean): Read {
  return {
    range: shot.range,
    apex: shot.apex,
    air: shot.air,
    impact: shot.impact,
    delta: last ? last.range - target : null,
    flying,
  };
}

export default function ProjectileSim() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [settings, setSettings] = useState<Settings>(START);
  const [read, setRead] = useState<Read>(() => publish(simulate(START), null, START.target, false));
  const st = useRef({
    settings: START,
    shot: simulate(START),
    last: null as Shot | null,
    drag: null as null | "aim" | "target",
    flight: null as null | { t: number; shot: Shot },
  });
  const apiRef = useRef<{
    apply: (s: Settings) => void;
    fire: () => void;
    reset: () => void;
  } | null>(null);

  /* Keep the board in step with the sliders. */
  useEffect(() => {
    apiRef.current?.apply(settings);
  }, [settings]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let stage: Stage | null = null;
    let dead = false;

    (async () => {
      const s = await mountStage(host);
      if (dead) {
        s.dispose();
        return;
      }
      stage = s;
      const T = s.T;
      const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
      s.setCamera(cam);

      const ink = 0x2a2118;
      const accent = 0xe8722a;
      const muted = 0x8a8378;
      const leaf = 0x2f7d32;

      /* ground + metre ticks */
      const ground = new T.Mesh(
        new T.PlaneGeometry(1100, 4),
        new T.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.5 })
      );
      ground.position.set(PIVOT_X + 420, GROUND_Y - 2, 0);
      s.scene.add(ground);

      const tickMat = new T.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.16 });
      for (let m = 0; m <= 500; m += 20) {
        const big = m % 100 === 0;
        const g = new T.BufferGeometry().setFromPoints([
          new T.Vector3(PIVOT_X + m * PX_PER_M, GROUND_Y - (big ? 16 : 8), 0),
          new T.Vector3(PIVOT_X + m * PX_PER_M, GROUND_Y - 3, 0),
        ]);
        s.scene.add(new T.Line(g, tickMat));
      }
      for (let m = 100; m <= 500; m += 100) {
        const label = makeLabel(T, `${m} m`, { color: "#6b6257", size: 7.5 });
        label.position.set(PIVOT_X + m * PX_PER_M, GROUND_Y - 26, 0);
        s.scene.add(label);
      }

      /* launch platform (height) */
      const platform = new T.Mesh(
        new T.BoxGeometry(54, 1, 26),
        new T.MeshStandardMaterial({ color: 0x4a3f33, roughness: 0.72 })
      );
      platform.visible = false;
      s.scene.add(platform);

      /* cannon: base + barrel */
      const gun = new T.Group();
      gun.position.set(PIVOT_X, GROUND_Y, 12);
      const base = new T.Mesh(
        new T.CylinderGeometry(14, 19, 9, 28),
        new T.MeshStandardMaterial({ color: 0x4a3f33, roughness: 0.55 })
      );
      base.rotation.x = Math.PI / 2;
      gun.add(base);
      const barrel = new T.Mesh(
        new T.BoxGeometry(30, 9, 10),
        new T.MeshStandardMaterial({ color: ink, roughness: 0.5 })
      );
      barrel.position.x = 13;
      gun.add(barrel);
      const muzzle = new T.Mesh(
        new T.TorusGeometry(5, 1.6, 8, 24),
        new T.MeshBasicMaterial({ color: accent })
      );
      muzzle.position.x = 28;
      muzzle.rotation.y = Math.PI / 2;
      gun.add(muzzle);
      s.scene.add(gun);

      /* the aim handle: drag it to set angle + speed */
      const handle = new T.Mesh(
        new T.SphereGeometry(6, 20, 14),
        new T.MeshStandardMaterial({ color: accent, roughness: 0.35 })
      );
      s.scene.add(handle);

      /* predicted arc */
      const aimGeo = new T.BufferGeometry();
      const aimPts = new Float32Array(MAX_POINTS * 3);
      aimGeo.setAttribute("position", new T.BufferAttribute(aimPts, 3));
      const aimLine = new T.Line(aimGeo, new T.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85 }));
      s.scene.add(aimLine);

      /* last shot trail */
      const trailGeo = new T.BufferGeometry();
      const trailPts = new Float32Array(MAX_POINTS * 3);
      trailGeo.setAttribute("position", new T.BufferAttribute(trailPts, 3));
      const trailLine = new T.Line(
        trailGeo,
        new T.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.4 })
      );
      trailLine.visible = false;
      s.scene.add(trailLine);

      /* apex marker */
      const apexDot = new T.Mesh(
        new T.RingGeometry(3, 6, 24),
        new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.8 })
      );
      apexDot.visible = false;
      s.scene.add(apexDot);

      /* target */
      const targetMat = new T.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.9 });
      const targetGroup = new T.Group();
      [15, 10, 5].forEach((r) => {
        const ring = new T.Mesh(new T.RingGeometry(r - 2.4, r, 32), targetMat);
        ring.position.z = 2;
        targetGroup.add(ring);
      });
      const targetPole = new T.Mesh(new T.BoxGeometry(2, 42, 2), targetMat);
      targetPole.position.set(16, 21, 2);
      targetGroup.add(targetPole);
      const flag = new T.Mesh(new T.PlaneGeometry(18, 10), new T.MeshBasicMaterial({ color: accent, side: T.DoubleSide }));
      flag.position.set(25, 38, 2);
      targetGroup.add(flag);
      targetGroup.position.set(PIVOT_X + START.target * PX_PER_M, GROUND_Y, 0);
      s.scene.add(targetGroup);

      /* ball + impact mark */
      const ball = new T.Mesh(
        new T.SphereGeometry(7, 24, 18),
        new T.MeshStandardMaterial({ color: accent, roughness: 0.3 })
      );
      ball.visible = false;
      s.scene.add(ball);

      const impact = new T.Mesh(
        new T.RingGeometry(6, 11, 32),
        new T.MeshBasicMaterial({ color: leaf, transparent: true, opacity: 0.95 })
      );
      impact.visible = false;
      s.scene.add(impact);

      const arrow = new T.ArrowHelper(new T.Vector3(0, 1, 0), new T.Vector3(), 18, ink, 6, 4);
      arrow.visible = false;
      s.scene.add(arrow);

      function writeLine(line: import("three").Line, points: Point[], count: number) {
        const attr = line.geometry.attributes.position as import("three").BufferAttribute;
        const arr = attr.array as Float32Array;
        const n = Math.min(count, MAX_POINTS);
        for (let i = 0; i < n; i++) {
          arr[i * 3] = PIVOT_X + points[i].x * PX_PER_M;
          arr[i * 3 + 1] = GROUND_Y + points[i].y * PX_PER_M;
          arr[i * 3 + 2] = 0;
        }
        attr.needsUpdate = true;
        line.geometry.setDrawRange(0, n);
        line.geometry.computeBoundingSphere();
      }

      function clearShot() {
        st.current.last = null;
        trailLine.visible = false;
        impact.visible = false;
        targetMat.color.set(ink);
        arrow.visible = false;
      }

      function apply(next: Settings) {
        st.current.settings = next;
        const shot = simulate(next);
        st.current.shot = shot;

        const hPx = next.height * PX_PER_M;
        gun.position.set(PIVOT_X, GROUND_Y + hPx, 12);
        gun.rotation.z = (next.angle * Math.PI) / 180;
        platform.visible = hPx > 1;
        platform.scale.y = Math.max(1, hPx);
        platform.position.set(PIVOT_X, GROUND_Y + hPx / 2, 0);

        const th = (next.angle * Math.PI) / 180;
        const radius = next.speed * 5.2;
        handle.position.set(
          PIVOT_X + Math.cos(th) * radius,
          GROUND_Y + hPx + Math.sin(th) * radius,
          16
        );

        writeLine(aimLine, shot.points, shot.points.length);
        apexDot.visible = shot.apex > next.height + 2;
        apexDot.position.set(
          PIVOT_X + shot.apexX * PX_PER_M,
          GROUND_Y + shot.apex * PX_PER_M,
          1
        );
        targetGroup.position.x = PIVOT_X + next.target * PX_PER_M;
        setRead(publish(shot, st.current.last, next.target, Boolean(st.current.flight)));
      }

      function fire() {
        if (st.current.flight) return;
        const shot = st.current.shot;
        clearShot();
        st.current.flight = { t: 0, shot };
        ball.visible = true;
        ball.position.set(PIVOT_X, GROUND_Y + st.current.settings.height * PX_PER_M, 24);
        setRead((r) => ({ ...r, delta: null, flying: true }));
      }

      function reset() {
        st.current.flight = null;
        ball.visible = false;
        arrow.visible = false;
        clearShot();
        st.current.settings = START;
        apply(START);
        setRead(publish(st.current.shot, null, START.target, false));
      }

      apiRef.current = { apply, fire, reset };
      apply(st.current.settings);

      s.onPointer((e, type) => {
        if (st.current.flight) return;
        const p = s.toWorld(e);
        const hPx = st.current.settings.height * PX_PER_M;
        const pivotY = GROUND_Y + hPx;
        const targetX = targetGroup.position.x;

        if (type === "down") {
          if (Math.abs(p.x - targetX) < 28 && p.y < GROUND_Y + 48) {
            st.current.drag = "target";
            s.canvas.style.cursor = "grabbing";
          } else if (Math.hypot(p.x - PIVOT_X, p.y - pivotY) < 300) {
            st.current.drag = "aim";
            s.canvas.style.cursor = "grabbing";
            aimAt(p.x, p.y);
          }
        } else if (type === "move" && st.current.drag === "target") {
          const next = {
            ...st.current.settings,
            target: Math.max(20, Math.min(420, Math.round((p.x - PIVOT_X) / PX_PER_M))),
          };
          st.current.settings = next;
          setSettings(next);
          apply(next);
        } else if (type === "move" && st.current.drag === "aim") {
          aimAt(p.x, p.y);
        } else if (type === "up") {
          const wasAim = st.current.drag === "aim";
          st.current.drag = null;
          s.canvas.style.cursor = "grab";
          if (wasAim) fire();
        }
      });

      function aimAt(px: number, py: number) {
        const dx = px - PIVOT_X;
        const dy = py - (GROUND_Y + st.current.settings.height * PX_PER_M);
        const angle = Math.max(5, Math.min(85, Math.round((Math.atan2(dy, dx) * 180) / Math.PI)));
        const speed = Math.max(
          10,
          Math.min(maxSpeed(st.current.settings.gravity), Math.round(Math.hypot(dx, dy) / 5.2))
        );
        const next = { ...st.current.settings, angle, speed };
        st.current.settings = next;
        setSettings(next);
        apply(next);
      }

      s.onFrame((dt) => {
        const f = st.current.flight;
        if (!f) return;
        f.t += dt;
        const pts = f.shot.points;
        const t = Math.min(f.t, f.shot.air);
        const raw = t / 0.01;
        const i = Math.max(0, Math.min(pts.length - 1, Math.floor(raw)));
        const a = pts[i];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const f2 = Math.max(0, Math.min(1, raw - i));
        const x = a.x + (b.x - a.x) * f2;
        const y = a.y + (b.y - a.y) * f2;
        const vx = a.vx + (b.vx - a.vx) * f2;
        const vy = a.vy + (b.vy - a.vy) * f2;

        ball.position.set(PIVOT_X + x * PX_PER_M, GROUND_Y + y * PX_PER_M, 24);
        writeLine(trailLine, pts, Math.max(2, Math.min(pts.length, i + 2)));
        trailLine.visible = true;

        const speed = Math.hypot(vx, vy);
        if (speed > 0.1) {
          arrow.visible = true;
          arrow.position.copy(ball.position);
          arrow.setDirection(new T.Vector3(vx, vy, 0).normalize());
          arrow.setLength(Math.max(12, Math.min(52, speed * 1.1)), 6, 4);
        }

        if (f.t >= f.shot.air) {
          st.current.flight = null;
          st.current.last = f.shot;
          ball.visible = false;
          arrow.visible = false;
          const hit = Math.abs(f.shot.range - st.current.settings.target) <= 2;
          impact.position.set(PIVOT_X + f.shot.range * PX_PER_M, GROUND_Y, 4);
          (impact.material as import("three").MeshBasicMaterial).color.set(hit ? leaf : accent);
          impact.visible = true;
          targetMat.color.set(hit ? leaf : ink);
          setRead(publish(f.shot, f.shot, st.current.settings.target, false));
        }
      });
    })().catch((err) => console.error("[projectile sim] mount failed", err));

    return () => {
      dead = true;
      apiRef.current = null;
      stage?.dispose();
    };
  }, []);

  const vMax = maxSpeed(settings.gravity);
  const th = (settings.angle * Math.PI) / 180;
  const vx = settings.speed * Math.cos(th);
  const vy = settings.speed * Math.sin(th);
  const delta = read.delta;
  const verdict = read.flying
    ? "IN FLIGHT"
    : delta == null
      ? "AIM, THEN RELEASE"
      : Math.abs(delta) <= 2
        ? "HIT"
        : `${Math.abs(delta).toFixed(0)} m ${delta < 0 ? "SHORT" : "LONG"}`;

  function change(next: Partial<Settings>) {
    setSettings((prev) => ({ ...prev, ...next }));
  }

  return (
    <div>
      <div className="relative rounded-xl overflow-hidden" style={{ height: 320, background: "var(--bg-2)" }}>
        <div ref={hostRef} className="absolute inset-0" />
        <div
          className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] mono"
          style={{ color: "var(--muted)" }}
        >
          <span>RANGE {read.range.toFixed(0)} m</span>
          <span>APEX {read.apex.toFixed(0)} m</span>
          <span>AIR {read.air.toFixed(1)} s</span>
          <span>IMPACT {read.impact.toFixed(0)} m/s</span>
        </div>
        <div className="pointer-events-none absolute right-3 top-2.5 text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          {settings.angle}° · {settings.speed} m/s
        </div>
        <div
          className="pointer-events-none absolute left-3 bottom-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] mono"
          style={{ color: "var(--muted)" }}
        >
          <span>TARGET {settings.target} m</span>
          <span style={{ color: verdict === "HIT" ? "var(--leaf)" : undefined, fontWeight: 700 }}>{verdict}</span>
          <span>VX {vx.toFixed(1)} · VY {vy.toFixed(1)}</span>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2.5 text-[10.5px] mono" style={{ color: "var(--muted)" }}>
          drag cannon · drag target
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
        <label className="sim-control">
          <span className="sim-control-head"><span>Angle</span><output>{settings.angle}°</output></span>
          <input
            className="sim-range"
            type="range"
            min={5}
            max={85}
            step={1}
            value={settings.angle}
            disabled={read.flying}
            onChange={(e) => change({ angle: Number(e.target.value) })}
          />
        </label>
        <label className="sim-control">
          <span className="sim-control-head"><span>Launch speed</span><output>{settings.speed} m/s</output></span>
          <input
            className="sim-range"
            type="range"
            min={10}
            max={vMax}
            step={1}
            value={Math.min(settings.speed, vMax)}
            disabled={read.flying}
            onChange={(e) => change({ speed: Number(e.target.value) })}
          />
        </label>
        <label className="sim-control">
          <span className="sim-control-head"><span>Platform height</span><output>{settings.height} m</output></span>
          <input
            className="sim-range"
            type="range"
            min={0}
            max={40}
            step={1}
            value={settings.height}
            disabled={read.flying}
            onChange={(e) => change({ height: Number(e.target.value) })}
          />
        </label>
        <label className="sim-control">
          <span className="sim-control-head"><span>Target distance</span><output>{settings.target} m</output></span>
          <input
            className="sim-range"
            type="range"
            min={20}
            max={420}
            step={5}
            value={settings.target}
            disabled={read.flying}
            onChange={(e) => change({ target: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {PLANETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="chip !py-1 !px-2.5 text-[11px]"
            aria-pressed={settings.gravity === p.g}
            style={{
              cursor: "pointer",
              ...(settings.gravity === p.g ? { background: "var(--ink)", color: "var(--bg)" } : {}),
            }}
            onClick={() => change({ gravity: p.g, speed: Math.min(settings.speed, maxSpeed(p.g)) })}
          >
            {p.name} · g {p.short}
          </button>
        ))}
        <button
          type="button"
          className="chip !py-1 !px-2.5 text-[11px]"
          aria-pressed={settings.drag}
          style={{
            cursor: "pointer",
            ...(settings.drag ? { background: "var(--ink)", color: "var(--bg)" } : {}),
          }}
          onClick={() => change({ drag: !settings.drag })}
        >
          Air resistance {settings.drag ? "on" : "off"}
        </button>
        <button
          type="button"
          className="chip !py-1 !px-2.5 text-[11px]"
          style={{ cursor: "pointer" }}
          onClick={() => apiRef.current?.fire()}
          disabled={read.flying}
        >
          Launch
        </button>
        <button
          type="button"
          className="chip !py-1 !px-2.5 text-[11px]"
          style={{ cursor: "pointer" }}
          onClick={() => apiRef.current?.reset()}
        >
          Reset
        </button>
      </div>

      <p className="text-[12px] muted mt-2 leading-relaxed">
        Horizontal velocity stays {vx.toFixed(1)} m/s; gravity only changes the vertical part.
        {!settings.drag && settings.height === 0 && settings.angle !== 45 &&
          ` ${90 - settings.angle}° lands at the same range because sin 2θ = sin(2(90° − θ)).`}
        {settings.height > 0 &&
          ` A ${settings.height} m platform adds falling time, so the range grows even at the same speed.`}
        {settings.drag && " Air resistance eats horizontal speed, so the real arc falls short of the drag-free one."}
      </p>
    </div>
  );
}
