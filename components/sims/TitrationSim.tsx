"use client";

/**
 * Titration lab — hold the burette tap, watch the titre rise, catch the
 * endpoint. The flask is a real conical flask; the liquid changes colour at
 * the stoichiometric volume. The readout then does the calculation the exam
 * asks for: C_acid = C_base x V_base / V_acid.
 *
 * Direct manipulation: the tap is the control. No play button.
 */
import { useEffect, useRef, useState } from "react";
import type * as ThreeTypes from "three";
import { mountStage, makeLabel, type Stage } from "./stage";

const V_ACID = 25;          // mL of acid in the flask
const C_ACID = 0.1;         // the unknown the student is meant to find
const MAX_TITRE = 50;       // mL capacity shown by the burette

export default function TitrationSim() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState({ vol: 0, cBase: 0.1, endpoint: 25, status: "ready" });
  const [cBase, setCBase] = useState(0.1);
  const apiRef = useRef<{ setBase: (v: number) => void; reset: () => void } | null>(null);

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
      const glass = 0xd9e7e4;
      const orange = 0xe8722a;
      const leaf = 0x9fbd54;

      const st = { vol: 0, cBase: 0.1, endpoint: 25, flowing: false, drip: 0, lastShown: -1 };

      /* ---------------------------------------------------------------- bench */
      const bench = new T.Mesh(
        new T.BoxGeometry(620, 16, 54),
        new T.MeshStandardMaterial({ color: 0x2b251c, roughness: 0.92 })
      );
      bench.position.set(0, -176, -6);
      s.scene.add(bench);

      const tile = new T.Mesh(
        new T.BoxGeometry(300, 8, 70),
        new T.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.85 })
      );
      tile.position.set(60, -166, 8);
      s.scene.add(tile);

      /* --------------------------------------------------------------- burette */
      const tube = new T.Mesh(
        new T.CylinderGeometry(17, 17, 242, 28, 1, true),
        new T.MeshStandardMaterial({
          color: glass, transparent: true, opacity: 0.25, roughness: 0.1,
          metalness: 0.05, side: T.DoubleSide, depthWrite: false,
        })
      );
      tube.position.set(60, 50, 0);
      s.scene.add(tube);

      const liquidMat = new T.MeshStandardMaterial({
        color: 0xbfe3d8, transparent: true, opacity: 0.72, roughness: 0.25,
      });
      const liquid = new T.Mesh(new T.CylinderGeometry(12.5, 12.5, 200, 24), liquidMat);
      s.scene.add(liquid);

      const gradMat = new T.MeshBasicMaterial({ color: ink, transparent: true, opacity: 0.28 });
      for (let i = 0; i <= 10; i++) {
        const tick = new T.Mesh(new T.BoxGeometry(i % 5 === 0 ? 22 : 13, 1.6, 1.4), gradMat);
        tick.position.set(60 - (i % 5 === 0 ? 12 : 7), 140 - i * 20, 15);
        s.scene.add(tick);
      }

      const top = new T.Mesh(
        new T.CylinderGeometry(21, 17, 8, 28),
        new T.MeshStandardMaterial({ color: 0xf3eee2, roughness: 0.5 })
      );
      top.position.set(60, 175, 0);
      s.scene.add(top);

      /* stopcock: a wheel the hand grabs */
      const valve = new T.Group();
      const barrel = new T.Mesh(
        new T.CylinderGeometry(9, 9, 24, 18),
        new T.MeshStandardMaterial({ color: 0x7c8d78, roughness: 0.4, metalness: 0.45 })
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(60, -76, 0);
      valve.add(barrel);
      const wheel = new T.Mesh(
        new T.TorusGeometry(17, 4.2, 10, 30),
        new T.MeshStandardMaterial({ color: orange, roughness: 0.35, metalness: 0.2 })
      );
      wheel.position.set(60, -76, 14);
      valve.add(wheel);
      const spoke = new T.Mesh(
        new T.BoxGeometry(29, 3.2, 3),
        new T.MeshStandardMaterial({ color: 0xffd8bd, roughness: 0.4 })
      );
      spoke.position.set(60, -76, 14);
      valve.add(spoke);
      s.scene.add(valve);

      const nozzle = new T.Mesh(
        new T.CylinderGeometry(3.2, 2.2, 18, 12),
        new T.MeshStandardMaterial({ color: glass, transparent: true, opacity: 0.5, roughness: 0.2 })
      );
      nozzle.position.set(60, -94, 0);
      s.scene.add(nozzle);

      /* drop bead */
      const drop = new T.Mesh(
        new T.SphereGeometry(3.4, 12, 10),
        new T.MeshStandardMaterial({ color: 0xbfe3d8, roughness: 0.2 })
      );
      drop.position.set(60, -104, 2);
      s.scene.add(drop);

      /* ---------------------------------------------------------------- flask */
      const flask = new T.Mesh(
        new T.CylinderGeometry(47, 15, 92, 36, 1, true),
        new T.MeshStandardMaterial({
          color: glass, transparent: true, opacity: 0.26, roughness: 0.08,
          metalness: 0.04, side: T.DoubleSide, depthWrite: false,
        })
      );
      flask.position.set(60, -116, 0);
      s.scene.add(flask);

      const neck = new T.Mesh(
        new T.CylinderGeometry(15, 19, 34, 24, 1, true),
        new T.MeshStandardMaterial({
          color: glass, transparent: true, opacity: 0.23, roughness: 0.08,
          side: T.DoubleSide, depthWrite: false,
        })
      );
      neck.position.set(60, -53, 0);
      s.scene.add(neck);

      const rim = new T.Mesh(
        new T.TorusGeometry(16.5, 2.2, 8, 28),
        new T.MeshStandardMaterial({ color: glass, transparent: true, opacity: 0.6, roughness: 0.1 })
      );
      rim.position.set(60, -36, 0);
      s.scene.add(rim);

      const flaskLiquidMat = new T.MeshStandardMaterial({
        color: 0xd8eee8, transparent: true, opacity: 0.72, roughness: 0.32,
      });
      const flaskLiquid = new T.Mesh(new T.CylinderGeometry(38, 14, 46, 32), flaskLiquidMat);
      flaskLiquid.position.set(60, -139, 0);
      s.scene.add(flaskLiquid);

      const meniscus = new T.Mesh(
        new T.CircleGeometry(38, 32),
        new T.MeshStandardMaterial({ color: 0xeaf7f2, transparent: true, opacity: 0.55, side: T.DoubleSide })
      );
      meniscus.rotation.x = -Math.PI / 2;
      meniscus.position.set(60, -116, 0);
      s.scene.add(meniscus);

      /* --------------------------------------------------------------- labels */
      const l1 = makeLabel(T, "0.100 M acid", { size: 11, bg: "rgba(32,26,17,0.82)", color: "#f5f0e4" });
      l1.position.set(-140, 4, 28);
      s.scene.add(l1);
      const l2 = makeLabel(T, "NaOH", { size: 11, bg: "rgba(232,114,42,0.92)", color: "#201a11" });
      l2.position.set(60, 196, 28);
      s.scene.add(l2);
      const l3 = makeLabel(T, "25.0 mL", { size: 10, bg: "rgba(32,26,17,0.72)", color: "#f5f0e4" });
      l3.position.set(60, -166, 34);
      s.scene.add(l3);

      /* --------------------------------------------------------------- update */
      function endpoint() {
        return (C_ACID * V_ACID) / st.cBase;
      }

      function colourFor(vol: number) {
        const ep = st.endpoint;
        if (vol < ep - 0.18) return { hex: 0xd8eee8, op: 0.55 };
        if (vol <= ep + 0.18) return { hex: 0xf07fa8, op: 0.82 };
        return { hex: 0xc2185b, op: 0.9 };
      }

      function apply(force = false) {
        const vol = Math.min(MAX_TITRE, st.vol);
        const ep = st.endpoint;
        const h = Math.max(22, 200 - (vol / MAX_TITRE) * 168);
        liquid.scale.y = h / 200;
        liquid.position.set(60, -60 + h / 2, 0);

        const c = colourFor(vol);
        flaskLiquidMat.color.setHex(c.hex);
        flaskLiquidMat.opacity = c.op;
        (meniscus.material as ThreeTypes.MeshStandardMaterial).color.setHex(c.hex);

        drop.visible = st.flowing;
        drop.position.y = -104 - (st.drip % 1) * 7;

        const rounded = Math.round(vol * 10) / 10;
        if (!force && rounded === st.lastShown) return;
        st.lastShown = rounded;

        const status = vol < ep - 0.18 ? (vol === 0 ? "ready" : "adding") : vol <= ep + 0.18 ? "endpoint" : "overshot";
        setRead({ vol: rounded, cBase: st.cBase, endpoint: ep, status });
      }

      function reset() {
        st.vol = 0;
        st.flowing = false;
        st.lastShown = -1;
        apply(true);
      }

      function setBase(v: number) {
        st.cBase = v;
        st.endpoint = endpoint();
        reset();
      }

      apiRef.current = { setBase, reset };
      st.endpoint = endpoint();
      apply(true);

      /* --------------------------------------------------------------- pointer */
      s.onPointer((e, type) => {
        const p = s.toWorld(e);
        const onTap = Math.hypot(p.x - 60, p.y + 76) < 56;
        if (type === "down") {
          if (onTap) {
            st.flowing = true;
            s.canvas.style.cursor = "grabbing";
            if (st.vol >= MAX_TITRE) st.vol = 0;
          }
        } else if (type === "up") {
          st.flowing = false;
          s.canvas.style.cursor = "grab";
        }
      });

      s.onFrame((dt) => {
        if (!st.flowing) return;
        st.vol = Math.min(MAX_TITRE, st.vol + dt * 3.4);
        st.drip += dt * 3.2;
        wheel.rotation.z -= dt * 2.6;
        apply();
      });
    })().catch(() => {});

    return () => {
      dead = true;
      stage?.dispose();
    };
  }, []);

  useEffect(() => {
    apiRef.current?.setBase(cBase);
  }, [cBase]);

  const statusText =
    read.status === "endpoint" ? "End point — pale pink" :
    read.status === "overshot" ? "Overshot — too deep" :
    read.status === "adding" ? "Adding…" : "Ready";

  const colour =
    read.status === "endpoint" ? "var(--leaf)" :
    read.status === "overshot" ? "rgba(194,24,91,0.22)" : "var(--paper-2)";

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-2)" }}>
      <div className="relative" style={{ height: 320 }}>
        <div ref={hostRef} className="absolute inset-0" />
        <div className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap gap-3 text-[11.5px] mono" style={{ color: "var(--muted)" }}>
          <span>TITRE {read.vol.toFixed(1)} mL</span>
          <span>BASE {read.cBase.toFixed(2)} M</span>
        </div>
        <div className="pointer-events-none absolute right-3 top-2.5">
          <span className="chip !text-[10.5px] !py-1" style={{ background: colour }}>{statusText}</span>
        </div>
        <div className="pointer-events-none absolute right-3 bottom-2.5 text-[11.5px]" style={{ color: "var(--muted)" }}>
          hold the orange tap
        </div>
      </div>

      <div className="p-3.5 sm:p-4 border-t" style={{ borderColor: "var(--hairline)" }}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono text-[10.5px] tracking-[0.1em]" style={{ color: "var(--muted)" }}>BASE CONCENTRATION</span>
          {[0.05, 0.1, 0.2].map((v) => (
            <button
              key={v}
              type="button"
              className={`btn !py-1.5 !px-3 !text-[12px] ${cBase === v ? "btn-leaf" : "btn-secondary"}`}
              onClick={() => setCBase(v)}
            >
              {v.toFixed(2)} M
            </button>
          ))}
          <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] ml-auto" onClick={() => apiRef.current?.reset()}>
            Refill burette
          </button>
        </div>

        {read.status === "endpoint" || read.status === "overshot" ? (
          <div className="mt-3 rounded-xl p-3" style={{ background: "var(--paper-2)", border: "1.5px solid rgba(32,26,17,0.18)" }}>
            <p className="text-[12.5px] leading-relaxed">
              <strong>{read.status === "endpoint" ? "Endpoint caught." : "You passed the endpoint."}</strong>{" "}
              {read.status === "endpoint"
                ? `The acid was monoprotic, so moles acid = moles base. C(acid) = (${read.cBase.toFixed(2)} × ${read.vol.toFixed(1)}) ÷ 25.0 = ${((read.cBase * read.vol) / V_ACID).toFixed(3)} M.`
                : `The colour is now too deep. Refill and stop at the first permanent pale pink; the true acid concentration is ${C_ACID.toFixed(3)} M.`}
            </p>
          </div>
        ) : (
          <p className="text-[12.5px] muted mt-3 leading-relaxed">
            Phenolphthalein is colourless in acid and pink in base. Run the base in slowly — the first permanent pale pink is the endpoint.
            Change the base concentration and find how the endpoint moves.
          </p>
        )}
      </div>
    </div>
  );
}
