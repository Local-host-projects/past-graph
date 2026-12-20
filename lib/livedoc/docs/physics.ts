import { defineDoc, P } from "../simple";
import { scene, prim, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts, sweepPlot } from "../patterns";
import { pctPlain, trimmed } from "../fmt";

/* Shared helpers for the physics documents. */
const pf = (c: any, k: string): string => {
  const d = c.cfg.params[k];
  return d && d.fmt ? d.fmt(c.p[k]) : String(c.p[k]);
};
const fmtEnt = (c: any, id: string, val: number): string => {
  const e = c.cfg.entities[id];
  return e && e.fmt ? e.fmt(val, c) : String(val);
};
const smart = (v: number) => {
  const a = Math.abs(v);
  return a < 1 ? 3 : a < 10 ? 2 : 1;
};

/** Liang–Barsky segment clip to a rectangle (keeps ray diagrams inside their card). */
function clipSeg(
  x0: number, y0: number, x1: number, y1: number,
  xa: number, xb: number, ya: number, yb: number
): [number, number, number, number] {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  const p = [-dx, dx, -dy, dy];
  const q = [x0 - xa, xb - x0, y0 - ya, yb - y0];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) {
      if (q[i] < 0) return [x0, y0, x0, y0];
      continue;
    }
    const r = q[i] / p[i];
    if (p[i] < 0) {
      if (r > t1) return [x0, y0, x0, y0];
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return [x0, y0, x0, y0];
      if (r < t1) t1 = r;
    }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}

/* ------------------------------------------------------------------ */
/* 1. Projectile launched over level ground (kinematics)               */
/* ------------------------------------------------------------------ */
const BODY_G: Record<string, number> = { earth: 9.81, mars: 3.71, moon: 1.62 };
const BODY_NAME: Record<string, string> = { earth: "Earth", mars: "Mars", moon: "Moon" };

const projectileLaunch = defineDoc({
  slug: "projectile-launch",
  title: "Projectile launch",
  subject: "physics",
  topic: "kinematics",
  subtitle: "How speed, angle and gravity shape the arc of a thrown ball",
  blurb: "Change the launch speed, angle or world and watch range, peak height and flight time move together.",
  about:
    "A teaching model of ideal projectile motion over level ground with no air resistance: gravity is the only force, so horizontal speed is constant while vertical speed falls steadily at g. The range R = v² sin(2θ)/g, peak height H = v² sin²θ/(2g) and flight time T = 2v sinθ/g follow from setting the vertical velocity to zero at the apex. Earth g = 9.81 m/s², Mars 3.71 m/s² and Moon 1.62 m/s² are standard surface values; drag, spin and the curvature of a real launch height are ignored.",
  params: {
    speed: P.num("Launch speed", 25, 10, 60, 0.5, (v) => `${v.toFixed(1)} m/s`),
    angle: P.num("Launch angle", 45, 5, 85, 1, (v) => `${v.toFixed(0)}°`),
    body: P.opt("Gravity", "earth", ["earth", "mars", "moon"], {
      earth: "Earth (g = 9.81 m/s²)",
      mars: "Mars (g = 3.71 m/s²)",
      moon: "Moon (g = 1.62 m/s²)",
    }),
  },
  model: (p) => {
    const g = BODY_G[p.body] ?? 9.81;
    const th = (p.angle * Math.PI) / 180;
    const v = Math.max(0, p.speed);
    const vx = v * Math.cos(th);
    const vy = v * Math.sin(th);
    // Apex condition: vertical velocity vy - g*t = 0 gives tApex = vy / g.
    const tApex = vy / g;
    const height = 0.5 * g * tApex * tApex;
    const time = 2 * tApex;
    const range = vx * time; // = v^2 sin(2θ) / g
    return { g, range, height, time, tApex };
  },
  entities: {
    range: { label: "the range", fmt: (v) => `${trimmed(v, 1)} m` },
    height: { label: "the maximum height", fmt: (v) => `${trimmed(v, v < 10 ? 2 : 1)} m` },
    time: { label: "the flight time", fmt: (v) => `${trimmed(v, v < 10 ? 2 : 1)} s` },
    tApex: { label: "the time to the apex", fmt: (v) => `${trimmed(v, v < 10 ? 2 : 1)} s` },
    g: { label: "the gravitational acceleration", fmt: (v) => `${trimmed(v, 2)} m/s²` },
  },
  moves: [
    {
      id: "now.flight",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["range", "height", "time"],
      entities: ["range", "height", "time"],
      say: (c) =>
        `Launched at ${pf(c, "speed")} and ${pf(c, "angle")} on ${BODY_NAME[c.p.body] ?? c.p.body}, the projectile lands after [[#time]] at [[#range]], peaking at [[#height]] above the ground.`,
      unpack: () => [
        "Range, peak height and flight time are three views of the same arc. Horizontal speed stays constant while vertical speed drops steadily at g, so the time in the air sets how far the projectile travels.",
      ],
    },
    {
      id: "now.apex",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["tApex", "height"],
      say: (c) =>
        `The vertical velocity started at v sin θ and falls by [[#g]] every second, reaching zero at the top after [[#tApex]]. That apex condition — vertical velocity zero, horizontal velocity unchanged — gives the peak height [[#height]], and symmetry brings the projectile back down in the same time again.`,
    },
    {
      id: "mech.formula",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["range", "height", "time"],
      say: (c) =>
        `Apex time t = v sin θ / g feeds every formula: height is ½ g t² = v² sin²θ / (2g) ([[#height]]), total time is 2t = 2v sin θ / g ([[#time]]), and range is horizontal speed v cos θ times total time, v² sin(2θ) / g ([[#range]]). Speed enters squared, so it matters twice as sharply as either angle or gravity.`,
    },
    {
      id: "mech.gravity",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["range", "height", "time", "g"],
      say: (c) => {
        const body = BODY_NAME[c.p.body] ?? c.p.body;
        if (c.p.body === "earth") return `On Earth the gravitational acceleration is [[#g]], pulling the arc down quickly. With the same launch on Mars or the Moon, g is smaller, so the projectile hangs in the air longer and goes higher and further.`;
        return `On ${body} gravity is only [[#g]], so the same launch hangs in the air longer: range and height both grow roughly in proportion to 1/g compared with the same throw on Earth.`;
      },
    },
    shapMove("range", (id) =>
      id === "speed" ? "the launch speed" : id === "angle" ? "the launch angle" : id === "body" ? "the choice of world (gravity)" : id
    ),
    {
      id: "claim.angle",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["range"],
      say: (c) => `Raise the launch angle by 5° (up to the 85° limit) and the range would ${c.claim("angle-up")}.`,
    },
    {
      id: "claim.speed",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["range"],
      say: (c) => `Add 5 m/s to the launch speed (up to 60 m/s) and the range would ${c.claim("speed-up")}.`,
    },
    {
      id: "claim.moon",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["range"],
      say: (c) => `Move the same launch to the Moon and the range would ${c.claim("moon-range")}.`,
    },
  ],
  claims: [
    {
      id: "angle-up",
      label: "Range with the angle 5° higher",
      mod: (p) => ({ ...p, angle: Math.min(85, p.angle + 5) }),
      measure: (p, s) => s.range,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.angle >= 84.5
          ? "The launch angle is already at the 85° limit, so the slider cannot raise it further and the range stays put."
          : "Range depends on sin(2θ), which peaks at 45°. Below 45° a larger angle adds range; above 45° it takes range away; right around 45° the two angles give nearly the same range. Gravity and speed are unchanged.",
    },
    {
      id: "speed-up",
      label: "Range with 5 m/s more launch speed",
      mod: (p) => ({ ...p, speed: Math.min(60, p.speed + 5) }),
      measure: (p, s) => s.range,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.speed >= 59.5
          ? "The launch speed is already at the 60 m/s limit, so the slider cannot add more and the range stays put."
          : c.p.speed > 55
            ? "Range is proportional to speed squared, so more speed always adds range — here the 60 m/s cap trims the gain."
            : "Range is proportional to speed squared (R = v² sin 2θ / g), so a higher launch speed stretches the range by more than the same percentage.",
    },
    {
      id: "moon-range",
      label: "Range of the same launch on the Moon",
      mod: (p) => ({ ...p, body: "moon" }),
      measure: (p, s) => s.range,
      fmt: (v) => `${trimmed(v, 1)} m`,
      why: (c) =>
        c.p.body === "moon"
          ? "The launch is already on the Moon, so switching worlds changes nothing."
          : "Range is inversely proportional to gravity (R = v² sin 2θ / g). Lunar gravity is about one sixth of Earth's, so the same launch carries much further.",
    },
  ],
  scenarios: [
    {
      id: "double-speed",
      label: "Double the speed",
      hint: "Launch at twice the speed (capped at 60 m/s), same angle and world",
      mod: (p) => ({ ...p, speed: Math.min(60, p.speed * 2) }),
      predict: [
        {
          id: "ds-range",
          q: "The launch speed is doubled (up to the 60 m/s cap). What happens to the range?",
          entity: "range",
          opts: dirOpts(0.02, { up: "Rises — about four times if speed really doubles", down: "Falls", flat: "Stays about the same" }),
          why: (c) => {
            const s = c.cfg.params.speed;
            const capped = c.p.speed * 2 > (s.max ?? 60);
            return capped
              ? "Range scales with speed squared. Doubling is capped at 60 m/s here, so the range still rises but by less than four times (and not at all if already at the cap)."
              : "Range is proportional to speed squared (R = v² sin(2θ)/g). Doubling v multiplies the range by four while angle and gravity stay fixed.";
          },
        },
        {
          id: "ds-height",
          q: "And what happens to the maximum height?",
          entity: "height",
          opts: dirOpts(0.02, { up: "Rises — about four times if speed really doubles", down: "Falls", flat: "Stays about the same" }),
          why: () => "Peak height H = v² sin²θ/(2g) is also proportional to speed squared, so doubling speed quadruples height unless the 60 m/s cap limits the increase.",
        },
      ],
    },
    {
      id: "switch-moon",
      label: "Switch to the Moon",
      hint: "Same speed and angle, gravity 1.62 m/s²",
      mod: (p) => ({ ...p, body: "moon" }),
      predict: [
        {
          id: "sm-range",
          q: "The launch moves from Earth to the Moon with the same speed and angle. What happens to the range?",
          entity: "range",
          opts: dirOpts(0.02, { up: "Rises (weaker gravity)", down: "Falls", flat: "Stays about the same" }),
          why: () => "Range is inversely proportional to g. Lunar gravity (1.62 m/s²) is far weaker than Earth's (9.81 m/s²), so the projectile stays aloft much longer; if the launch is already set to the Moon, nothing changes.",
        },
        {
          id: "sm-height",
          q: "And what happens to the maximum height?",
          entity: "height",
          opts: dirOpts(0.02, { up: "Rises (weaker gravity)", down: "Falls", flat: "Stays about the same" }),
          why: () => "Peak height H = v² sin²θ/(2g) also scales as 1/g, so weaker gravity lets the same launch climb higher. Already on the Moon, it stays put.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "apex",
      title: "Projectile range from the apex condition",
      source: "Standard physics result",
      gist: "Ignoring air resistance, a projectile launched at speed v and angle θ over level ground has range v² sin(2θ)/g, peak height v² sin²θ/(2g) and flight time 2v sinθ/g.",
      detail:
        "Horizontal and vertical motions are independent: horizontal velocity v cos θ never changes, while vertical velocity starts at v sin θ and falls at g. At the apex the vertical velocity is zero, so t = v sin θ/g; the height there is ½ g t². By symmetry the total flight is 2t, so range = (v cos θ)(2t) = v² sin(2θ)/g. The range peaks at 45°, and complementary angles such as 30° and 60° give equal ranges.",
      worked: (c) =>
        `With ${pf(c, "speed")} at ${pf(c, "angle")} and gravity ${c.f("g")}: the vertical velocity reaches zero after ${c.f("tApex")} at ${c.f("height")}; doubling that time gives ${c.f("time")} in the air and a range of ${c.f("range")}.`,
      liveIds: ["tApex", "height", "time", "range"],
    }),
    noteImport({
      id: "worlds",
      title: "Gravity on the Earth, Mars and the Moon",
      source: "Standard physics result",
      gist: "Surface gravitational acceleration is about 9.81 m/s² on Earth, 3.71 m/s² on Mars and 1.62 m/s² on the Moon.",
      detail:
        "These are standard surface values of g. For a fixed launch speed and angle, range, peak height and flight time all scale as 1/g, because the only thing gravity changes is how quickly vertical velocity is drained. Air resistance is neglected everywhere in this model; on a real Earth launch it would shorten the range and make the trajectory asymmetric.",
      worked: (c) => {
        const moon = c.what({ ...c.p, body: "moon" });
        return `On ${BODY_NAME[c.p.body] ?? c.p.body} gravity is ${c.f("g")}: ${pf(c, "speed")} at ${pf(c, "angle")} gives a peak of ${c.f("height")} and a range of ${c.f("range")} in ${c.f("time")}. On the Moon the same launch would reach ${fmtEnt(c, "range", moon.range)} (${trimmed(moon.range / Math.max(1e-9, c.v("range")), 2)} times as far).`;
      },
      liveIds: ["g", "range", "height", "time"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440, H = 266;
    const prims: any[] = [];
    const x0 = 46, x1 = 420, yG = 188, yT = 52;
    const R = Math.max(1e-6, s.range), Hm = Math.max(1e-6, s.height);
    const sc = Math.min((x1 - x0) / R, (yG - yT) / Hm);
    prims.push(prim.rect(10, 10, 420, 202, { rx: 14, fill: C.paper, stroke: C.hair, sw: 1 }));
    prims.push(prim.text(24, 32, `${BODY_NAME[c.p.body] ?? c.p.body} · g = ${c.f("g")} · launch ${pf(c, "speed")}`, { size: 10.5, fill: C.muted, weight: 700 }));
    prims.push(prim.line(x0 - 8, yG, x1, yG, { stroke: C.ink, sw: 1.6 }));
    const pts: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      pts.push([x0 + u * R * sc, yG - 4 * u * (1 - u) * Hm * sc]);
    }
    const d = pts.map((q, i) => `${i ? "L" : "M"} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
    prims.push(prim.path(d, { fill: "none", stroke: C.zest, sw: 2.6 }));
    const ax = x0 + (R * sc) / 2, ay = yG - Hm * sc;
    prims.push(prim.line(ax, ay, ax, yG, { stroke: C.muted, sw: 1, dash: "3 4" }));
    prims.push(prim.circle(ax, ay, 4.5, { fill: C.card, stroke: C.ink, sw: 1.8 }));
    prims.push(prim.text(Math.min(x1 - 46, Math.max(x0 + 46, ax)), Math.max(48, ay - 9), `apex ${c.f("height")}`, { size: 10, fill: C.ink, weight: 650, anchor: "middle", halo: true }));
    prims.push(prim.circle(x0, yG, 5, { fill: C.zest, stroke: C.ink, sw: 1.6 }));
    prims.push(prim.text(x0 + 8, yG - 9, pf(c, "angle"), { size: 10, fill: C.ink, weight: 700, halo: true }));
    prims.push(prim.circle(x0 + R * sc, yG, 4, { fill: C.ink }));
    prims.push(prim.text(x1, yG + 17, `range ${c.f("range")}`, { size: 10.5, fill: C.ink, weight: 650, anchor: "end" }));
    prims.push(prim.text(x0, yG + 17, `flight time ${c.f("time")}`, { size: 10.5, fill: C.muted, weight: 600 }));
    return scene(W, H, prims, {
      title: "Projectile trajectory (axes share one scale)",
      table: tableOf(c, ["range", "height", "time", "tApex", "g"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. A battery with internal resistance (electricity)                 */
/* ------------------------------------------------------------------ */
const ohmsLawCircuit = defineDoc({
  slug: "ohms-law-circuit",
  title: "A battery driving a resistor",
  subject: "physics",
  topic: "electricity",
  subtitle: "EMF, internal resistance and load: where the volts and watts go",
  blurb: "Change the load or the battery's internal resistance and watch the current, terminal voltage and efficiency respond.",
  about:
    "A teaching model of a real cell treated as an ideal EMF E in series with a fixed internal resistance r, driving a single external resistor R. The same current I = E/(R + r) flows through both, so the terminal voltage is V = E − Ir = IR, the external power is I²R and the cell wastes I²r as heat; efficiency is R/(R + r). Heating that would change r, and any chemical droop of the EMF, are ignored.",
  params: {
    emf: P.num("Battery EMF", 12, 3, 24, 0.5, (v) => `${v.toFixed(1)} V`),
    r: P.num("Internal resistance", 1, 0.1, 5, 0.1, (v) => `${v.toFixed(1)} Ω`),
    R: P.num("External resistance", 5, 0.1, 20, 0.1, (v) => `${v.toFixed(1)} Ω`),
  },
  model: (p) => {
    const E = p.emf;
    const r = Math.max(0.01, p.r);
    const R = Math.max(0.01, p.R);
    const current = E / (R + r);
    const terminal = E - current * r;
    return {
      current,
      terminal,
      power: current * current * R,
      wasted: current * current * r,
      efficiency: (100 * R) / (R + r),
    };
  },
  entities: {
    current: { label: "the current", fmt: (v) => `${trimmed(v, 2)} A` },
    terminal: { label: "the terminal voltage", fmt: (v) => `${trimmed(v, 2)} V` },
    power: { label: "the external power", fmt: (v) => `${trimmed(v, 1)} W` },
    wasted: { label: "the power wasted inside", fmt: (v) => `${trimmed(v, 1)} W` },
    efficiency: { label: "the efficiency", fmt: pctPlain(1) },
  },
  moves: [
    {
      id: "now.circuit",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["current", "terminal", "power"],
      entities: ["current", "terminal", "power"],
      say: (c) =>
        `A ${pf(c, "emf")} battery with internal resistance ${pf(c, "r")} drives ${pf(c, "R")} of external resistance. The current is [[#current]], the terminal voltage that actually reaches the outside is [[#terminal]], and the external resistor dissipates [[#power]].`,
      unpack: () => [
        "Real cells are not ideal voltage sources. The chemical EMF is shared between the external circuit and the cell's own internal resistance, which sits in series with the load and carries the same current.",
      ],
    },
    {
      id: "now.eff",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["efficiency", "wasted"],
      say: (c) => {
        const eff = c.v("efficiency");
        const tail =
          eff >= 75
            ? "so most of the battery's energy reaches the external circuit"
            : eff >= 40
              ? "so a noticeable slice is lost as heat inside the battery"
              : "so the battery wastes more power inside itself than it delivers outside";
        return `Efficiency is [[#efficiency]] — the share of the total power that reaches the external resistance — with [[#wasted]] dissipated as heat inside the cell, ${tail}.`;
      },
    },
    {
      id: "mech.series",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["current", "terminal"],
      say: (c) =>
        `The internal resistance r is in series with the external resistance R, so one current I = E/(R + r) flows through both: [[#current]] here. Each ohm steals a little EMF, so the terminal voltage [[#terminal]] is always less than the full EMF, and the gap widens as the current grows.`,
    },
    {
      id: "mech.power",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["power", "wasted", "efficiency"],
      say: (c) =>
        `Power is I²R in the load ([[#power]]) and I²r inside the cell ([[#wasted]]). Because the same current passes through both, the ratio of useful to wasted power is just R to r, giving efficiency R/(R + r) = [[#efficiency]]. Shorting the load (R near zero) leaves the current limited only by r and turns the cell into a heater.`,
    },
    shapMove("current", (id) =>
      id === "emf" ? "the battery EMF" : id === "r" ? "the internal resistance" : id === "R" ? "the external resistance" : id
    ),
    {
      id: "claim.Rup",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["current"],
      say: (c) => `Add 1 Ω of external resistance (up to the 20 Ω limit) and the current would ${c.claim("R-up")}.`,
    },
    {
      id: "claim.short",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["current"],
      say: (c) => `Short the battery by dropping the external resistance to 0.1 Ω and the current would ${c.claim("short-current")}.`,
    },
    {
      id: "claim.terminal",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["terminal"],
      say: (c) => `Double the external resistance (up to 20 Ω) and the terminal voltage would ${c.claim("R-double")}.`,
    },
  ],
  claims: [
    {
      id: "R-up",
      label: "Current with 1 Ω more external resistance",
      mod: (p) => ({ ...p, R: Math.min(20, p.R + 1) }),
      measure: (p, s) => s.current,
      fmt: (v) => `${trimmed(v, 2)} A`,
      why: (c) =>
        c.p.R >= 19.5
          ? "The external resistance is already at (or within 0.5 Ω of) its 20 Ω limit, so the increase is capped and the current barely moves or stays put."
          : "I = E/(R + r): a larger external resistance makes the denominator larger, so the current falls. The EMF and internal resistance are unchanged.",
    },
    {
      id: "short-current",
      label: "Current with the external resistance at 0.1 Ω",
      mod: (p) => ({ ...p, R: 0.1 }),
      measure: (p, s) => s.current,
      fmt: (v) => `${trimmed(v, 2)} A`,
      why: (c) =>
        c.p.R <= 0.1
          ? "The external resistance is already at its 0.1 Ω minimum (the short-circuit state), so nothing changes."
          : "Shorting means making R almost zero: the only thing left to limit the current is the internal resistance r, so I approaches E/r — the short-circuit current, much larger than before.",
    },
    {
      id: "R-double",
      label: "Terminal voltage with double the external resistance",
      mod: (p) => ({ ...p, R: Math.min(20, p.R * 2) }),
      measure: (p, s) => s.terminal,
      fmt: (v) => `${trimmed(v, 2)} V`,
      why: (c) =>
        c.p.R >= 20
          ? "The external resistance is already at the 20 Ω maximum, so doubling is capped and nothing changes."
          : "Terminal voltage is V = E − Ir = E R/(R + r). As R rises, the current falls, so less voltage is lost across the internal resistance and V rises toward the EMF (the 20 Ω cap may trim the gain).",
    },
  ],
  scenarios: [
    {
      id: "short",
      label: "Short the battery",
      hint: "Drop the external resistance to 0.1 Ω",
      mod: (p) => ({ ...p, R: 0.1 }),
      predict: [
        {
          id: "short-current-q",
          q: "The external resistance is cut to 0.1 Ω. What happens to the current?",
          entity: "current",
          opts: dirOpts(0.02, { up: "Surges upward", down: "Falls", flat: "Stays about the same" }),
          why: () => "With R almost zero the current is limited only by the internal resistance r, so I approaches E/r, the short-circuit current. It is much larger than before unless R was already 0.1 Ω. In a real cell this heats the cell rapidly and may damage it.",
        },
        {
          id: "short-terminal-q",
          q: "And what happens to the terminal voltage?",
          entity: "terminal",
          opts: dirOpts(0.02, { up: "Rises", down: "Drops toward zero", flat: "Stays about the same" }),
          why: () => "Terminal voltage is V = E − Ir. A large short-circuit current makes the internal drop Ir swallow almost all of the EMF, so the voltage across the external resistor collapses. If R was already 0.1 Ω, nothing changes.",
        },
      ],
    },
    {
      id: "double-R",
      label: "Double the external resistance",
      hint: "R × 2, capped at 20 Ω",
      mod: (p) => ({ ...p, R: Math.min(20, p.R * 2) }),
      predict: [
        {
          id: "dr-current-q",
          q: "The external resistance is doubled (up to 20 Ω). What happens to the current?",
          entity: "current",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "I = E/(R + r): doubling R enlarges the denominator, so the current falls — by less than half when r is a large part of the total. If R is already at the 20 Ω cap, nothing changes.",
        },
        {
          id: "dr-terminal-q",
          q: "And what happens to the terminal voltage?",
          entity: "terminal",
          opts: dirOpts(0.02, { up: "Rises toward the EMF", down: "Falls", flat: "Stays about the same" }),
          why: () => "A smaller current means a smaller volts-lost term Ir, so V = E − Ir rises toward the EMF (or stays put if R was already at the cap).",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "ohms",
      title: "Ohm's law and series resistance",
      source: "Standard physics result",
      gist: "A cell of EMF E and internal resistance r in series with an external resistance R drives a current I = E/(R + r).",
      detail:
        "The terminal voltage is V = E − Ir = IR. The external resistor dissipates P = I²R = IV, while the cell itself heats at I²r; the efficiency is P/(EI) = R/(R + r) = V/E. Treating a real cell as an ideal EMF plus a fixed series resistance is the standard first model of a battery.",
      worked: (c) =>
        `With E = ${pf(c, "emf")}, r = ${pf(c, "r")} and R = ${pf(c, "R")}: I = E/(R + r) = ${c.f("current")}; terminal voltage V = E − Ir = ${c.f("terminal")}; external power I²R = ${c.f("power")} with ${c.f("wasted")} lost inside the cell, an efficiency of ${c.f("efficiency")}.`,
      liveIds: ["current", "terminal", "power", "efficiency"],
    }),
    noteImport({
      id: "shorting",
      title: "Short circuits and internal resistance",
      source: "Past Graph model note",
      gist: "The model treats the battery as an ideal EMF in series with a fixed internal resistance, so the current stays finite even when the load is tiny.",
      detail:
        "The external resistance is limited to 0.1–20 Ω. At the low end the current approaches E/r — the short-circuit value — and the terminal voltage approaches zero because almost all of the EMF is dropped across r. Real cells heat up and can be damaged under short circuit, and their EMF sags as they discharge; neither effect is modelled here.",
      worked: (c) => {
        const shorted = c.what({ ...c.p, R: 0.1 });
        return `Shorting this cell (R = 0.1 Ω instead of ${pf(c, "R")}) would change the current from ${c.f("current")} to ${fmtEnt(c, "current", shorted.current)}, and the terminal voltage from ${c.f("terminal")} to ${fmtEnt(c, "terminal", shorted.terminal)}.`;
      },
      liveIds: ["current", "terminal", "power"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "R",
      yEntity: "current",
      title: "Current against external resistance",
      xLabel: "external resistance R (Ω)",
      yLabel: "current (A)",
      xFmt: (v) => trimmed(v, 1),
      yFmt: (v) => trimmed(v, 2),
      tableIds: ["current", "terminal", "power", "efficiency"],
      markerLabel: `now ${c.f("current")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 3. A thin converging lens (light-optics)                            */
/* ------------------------------------------------------------------ */
const LENS_INF = 9999;
const fmtLensV = (v: number) =>
  Math.abs(v) > 9000 ? "at infinity" : `${v < 0 ? "−" : ""}${trimmed(Math.abs(v), 1)} cm`;
const fmtMag = (v: number) => `${trimmed(v, v >= 100 ? 0 : v >= 10 ? 1 : 2)}×`;
const fmtImgCm = (v: number) => `${trimmed(v, v >= 100 ? 0 : v >= 1 ? 1 : 2)} cm`;
const imgOpts = () =>
  levelOpts([
    { id: "infinity", label: "No finite image — the refracted rays leave parallel", test: (a) => Math.abs(a) > 9000 },
    {
      id: "virtual",
      label: "Ends up virtual (negative image distance) on the object's side",
      test: (a, _d, b) => Math.abs(a) <= 9000 && a < 0 && (b >= 0 || Math.abs((Math.abs(a) - Math.abs(b)) / Math.max(Math.abs(b), 1e-9)) > 0.02),
    },
    { id: "realFar", label: "Ends up real and further from the lens", test: (a, d) => a > 0 && a <= 9000 && d > 0.02 },
    { id: "realNear", label: "Ends up real and closer to the lens", test: (a, d) => a > 0 && a <= 9000 && d < -0.02 },
    {
      id: "same",
      label: "Stays about the same",
      test: (a, d, b) =>
        Math.abs(a) <= 9000 &&
        (a < 0
          ? b < 0 && Math.abs((Math.abs(a) - Math.abs(b)) / Math.max(Math.abs(b), 1e-9)) <= 0.02
          : !(d > 0.02) && !(d < -0.02)),
    },
  ]);

const lensImage = defineDoc({
  slug: "lens-image",
  title: "Images from a thin lens",
  subject: "physics",
  topic: "light-optics",
  subtitle: "Where a converging lens puts the image, and whether it is real or virtual",
  blurb: "Slide the object, focal length and object height and watch the image distance, magnification and ray diagram change.",
  about:
    "A teaching model of a thin converging lens using the real-is-positive convention: 1/f = 1/v + 1/u, with object distance u > 0, focal length f > 0 and image distance v > 0 for a real image on the far side, v < 0 for a virtual image on the object's side. Rearranged, v = u f / (u − f), magnification magnitude m = |v|/u and image height m·h. Near u = f the image distance grows without bound; the model stops at a finite stand-in (|v| = 9,999 cm) and labels it 'at infinity'. Thin-lens ray tracing is geometrical optics: diffraction, lens thickness and aberrations are ignored.",
  params: {
    u: P.num("Object distance", 30, 10, 100, 1, (v) => `${v.toFixed(0)} cm`),
    f: P.num("Focal length", 20, 5, 50, 1, (v) => `${v.toFixed(0)} cm`),
    h: P.num("Object height", 4, 1, 10, 0.5, (v) => `${v.toFixed(1)} cm`),
  },
  model: (p) => {
    const u = Math.max(0.1, p.u);
    const f = Math.max(0.1, p.f);
    const h = Math.max(0.01, p.h);
    const d = u - f;
    const atInf = Math.abs(d) < 0.05;
    const v = atInf ? (d >= 0 ? LENS_INF : -LENS_INF) : (u * f) / d;
    const m = atInf ? LENS_INF / u : Math.abs(v) / u;
    const imageHeight = m * h;
    const imageType = atInf ? "infinity" : v > 0 ? "real" : "virtual";
    return { v, m, imageHeight, imageType, upright: v < 0 ? 1 : 0, atInf: atInf ? 1 : 0 };
  },
  entities: {
    v: { label: "the image distance", fmt: fmtLensV },
    m: { label: "the magnification", fmt: fmtMag },
    imageHeight: { label: "the image height", fmt: fmtImgCm },
  },
  moves: [
    {
      id: "now.image",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["v", "m", "imageHeight"],
      entities: ["v", "m", "imageHeight"],
      say: (c) => {
        const head = `An object ${pf(c, "h")} tall sits ${pf(c, "u")} from a lens of focal length ${pf(c, "f")}.`;
        if (c.s.imageType === "infinity")
          return `${head} The object is at the focal point, so the refracted rays leave parallel and no finite image forms: [[#v]]. The magnification readout ([[#m]]) is only the model's finite stand-in for an image that has run off to infinity.`;
        if (c.s.imageType === "real")
          return `${head} The rays converge on the far side at [[#v]], forming a real, inverted image [[#imageHeight]] tall (magnification [[#m]]).`;
        return `${head} The rays spread apart after the lens, so they only appear to meet on the object's side at [[#v]], giving a virtual, upright image [[#imageHeight]] tall (magnification [[#m]]).`;
      },
      unpack: () => [
        "A converging lens bends parallel rays toward its far focal point. Where the refracted rays actually cross gives a real image; if they only appear to cross when traced backwards, the image is virtual.",
      ],
    },
    {
      id: "now.sign",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["v", "m"],
      say: (c) => {
        const vNow = c.v("v");
        if (c.s.imageType === "infinity")
          return `The lens equation 1/f = 1/v + 1/u is written real-is-positive. With u equal to f the term 1/u cancels 1/f, leaving 1/v = 0 — the algebraic signal that v is infinite and no real or virtual image exists.`;
        const kind = vNow > 0 ? "positive" : "negative";
        return `Under the real-is-positive convention the image distance is ${kind} ([[#v]]): ${vNow > 0 ? "real images form on the far side of the lens, where the rays really cross, and they are inverted" : "a virtual image forms on the same side as the object, upright and enlarged"}. Size magnification is m = |v|/u = [[#m]], and the image is [[#imageHeight]] tall.`;
      },
    },
    {
      id: "mech.equation",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["v"],
      say: (c) =>
        `Starting from 1/f = 1/v + 1/u and subtracting gives 1/v = (u − f)/(u f), so v = u f/(u − f). The numerator is fixed by the object and lens, while the denominator u − f changes sign at the focal point: positive v means the rays converge on the far side (real image), negative v means they diverge and only appear to meet on the object's side (virtual image). Here v comes out as [[#v]].`,
    },
    {
      id: "mech.magnify",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["m", "imageHeight"],
      say: (c) =>
        `Magnification is the ratio of image distance to object distance, m = |v|/u = f/|u − f| — [[#m]] here. Real images are inverted because the rays cross at the lens, while virtual images stay upright. Image height is just m times the object height, [[#imageHeight]], so with only a converging lens a virtual image is always larger than the object and a real image is larger exactly when the object sits closer than twice the focal length.`,
    },
    shapMove("m", (id) =>
      id === "u" ? "the object distance" : id === "f" ? "the focal length" : id === "h" ? "the object height" : id
    ),
    {
      id: "claim.closer",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["m"],
      say: (c) => `Move the object 5 cm closer to the lens (down to the 10 cm minimum) and the magnification would ${c.claim("closer-in")}.`,
    },
    {
      id: "claim.focal",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["m"],
      say: (c) => `Double the focal length (up to 50 cm) and the magnification would ${c.claim("focal-double")}.`,
    },
    {
      id: "claim.height",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["imageHeight"],
      say: (c) => `Double the object height (up to 10 cm) and the image height would ${c.claim("height-double")}.`,
    },
  ],
  claims: [
    {
      id: "closer-in",
      label: "Magnification with the object 5 cm closer",
      mod: (p) => ({ ...p, u: Math.max(10, p.u - 5) }),
      measure: (p, s) => s.m,
      fmt: fmtMag,
      why: (c) => {
        const u = c.p.u, f = c.p.f, u2 = Math.max(10, u - 5);
        if (u2 === u) return "The object is already at the 10 cm minimum, so it cannot move any closer and the magnification stays put.";
        if (u > f && u2 > f) return "Outside the focal point the image is real and m = f/(u − f): moving 5 cm closer shrinks the denominator, so the real inverted image grows.";
        if (u > f && Math.abs(u2 - f) < 0.05) return "Moving 5 cm closer lands the object on the focal point, where the refracted rays leave parallel and no finite image forms.";
        if (u > f) return "The object crosses inside the focal point: the image flips from real and inverted to virtual and upright on the same side of the lens, with m = f/(f − u′). Its size compared with before depends on how far inside the focus it lands.";
        if (Math.abs(u - f) < 0.05) return "Leaving the focal point restores a finite image; on the inside it is virtual, upright and enlarged (m = f/(f − u′)), while on the outside it is real and inverted.";
        return "Inside the focal point m = f/(f − u): moving closer to the lens makes the denominator larger, so the upright virtual image shrinks.";
      },
    },
    {
      id: "focal-double",
      label: "Magnification with double the focal length",
      mod: (p) => ({ ...p, f: Math.min(50, p.f * 2) }),
      measure: (p, s) => s.m,
      fmt: fmtMag,
      why: (c) => {
        const f = c.p.f, u = c.p.u;
        if (f >= 50) return "The focal length is already at the 50 cm maximum, so it cannot be doubled and nothing changes.";
        const f2 = Math.min(50, f * 2);
        if (f2 < u) return "Doubling the focal length leaves the new focal point short of the object (f′ < u), so the image stays real and m = f/(u − f) rises as f grows toward u.";
        if (Math.abs(f2 - u) < 0.05) return "Doubling the focal length lands it exactly on the object distance, so the image distance runs off to infinity and no finite image forms.";
        return "Doubling the focal length pushes the focal point past the object (f′ > u): the image switches from real and inverted to virtual, upright and enlarged on the same side. Whether it ends up bigger than before depends on how far outside the old focus the object sat.";
      },
    },
    {
      id: "height-double",
      label: "Image height with double the object height",
      mod: (p) => ({ ...p, h: Math.min(10, p.h * 2) }),
      measure: (p, s) => s.imageHeight,
      fmt: fmtImgCm,
      why: (c) =>
        c.p.h >= 10
          ? "The object is already at its 10 cm maximum, so doubling it is not possible and the image height stays put."
          : c.p.h > 5
            ? "Image height = magnification × object height, and magnification depends only on u and f. The doubled object is capped at 10 cm, so the image grows by less than a factor of two."
            : "Image height = magnification × object height. Magnification is unchanged, so doubling the object doubles the image height (even when the image is the clamped 'at infinity' readout).",
    },
  ],
  scenarios: [
    {
      id: "inside-focus",
      label: "Move the object inside the focal point",
      hint: "Set the object distance to about 0.7 f (at least 10 cm)",
      mod: (p) => ({ ...p, u: Math.min(100, Math.max(10, Math.round(p.f * 0.7))) }),
      predict: [
        {
          id: "if-v",
          q: "The object is moved inside the focal point. What happens to the image distance (real is positive)?",
          entity: "v",
          opts: imgOpts(),
          why: () =>
            "For u > f the formula v = u f/(u − f) gives a positive (real) image distance. Once u drops below f the denominator turns negative, so v becomes negative: the refracted rays diverge and only appear to meet on the object's side (a virtual image). If the 10 cm minimum object distance leaves the object on or outside the focal point (when f is 10 cm or less), no virtual image is possible — at exactly f = 10 cm the rays leave parallel and no finite image forms.",
        },
        {
          id: "if-m",
          q: "And what happens to the magnification?",
          entity: "m",
          opts: dirOpts(0.02, { up: "Increases", down: "Decreases", flat: "Stays about the same" }),
          why: () =>
            "Magnification is m = f/|u − f|. Inside the focal point the image is virtual, upright and enlarged, and m grows as the object approaches the focal point from inside. If the scenario carries the object toward the lens (away from the focus), m decreases instead; if f is 10 cm or less the object stays on or outside the focal point and the outcome differs again.",
        },
      ],
    },
    {
      id: "double-focal",
      label: "Double the focal length",
      hint: "A longer focal length, f × 2 (capped at 50 cm)",
      mod: (p) => ({ ...p, f: Math.min(50, p.f * 2) }),
      predict: [
        {
          id: "df-v",
          q: "The focal length is doubled (up to 50 cm). What happens to the image distance?",
          entity: "v",
          opts: imgOpts(),
          why: () =>
            "v = u f/(u − f). While the new focal point stays short of the object (f′ < u), the real image moves further away and grows. Once f′ passes u the denominator changes sign and the image becomes virtual (v < 0) on the object's side; at f′ = u no finite image forms. If f was already 50 cm, nothing changes.",
        },
        {
          id: "df-m",
          q: "And what happens to the magnification?",
          entity: "m",
          opts: dirOpts(0.02, { up: "Increases", down: "Decreases", flat: "Stays about the same" }),
          why: () =>
            "m = f/|u − f|. When the doubled focal length still lies short of the object, the real image is magnified more. If doubling carries the focal point past the object, the image becomes virtual and upright, and whether it is larger or smaller than before depends on the gap between the old focal point and the object. At the 50 cm cap nothing moves.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "lenseq",
      title: "The thin-lens equation",
      source: "Standard physics result",
      gist: "For a thin lens, 1/f = 1/v + 1/u, with real-is-positive sign rules; magnification magnitude is |v|/u.",
      detail:
        "In the real-is-positive convention u > 0 for a real object, f > 0 for a converging lens and v > 0 when the image is real (on the far side, where rays actually converge). Solving for v gives v = u f/(u − f). A negative v is a virtual image on the same side as the object. The signed linear magnification is −v/u: negative means inverted, positive means upright. The result follows from similar triangles among the ray parallel to the axis, the ray through the centre and the focal points.",
      worked: (c) => {
        const head =
          c.s.imageType === "infinity"
            ? `1/f − 1/u = 0 here because u = f, so 1/v = 0 and v is at infinity.`
            : `1/v = 1/f − 1/u = 1/${trimmed(c.p.f, 1)} − 1/${trimmed(c.p.u, 1)} = ${trimmed(1 / c.p.f - 1 / c.p.u, 4)} cm⁻¹, so v = ${c.f("v")} (${c.s.imageType}).`;
        return `${head} The magnification magnitude is |v|/u = ${c.f("m")}, making an image ${c.f("imageHeight")} tall from a ${pf(c, "h")} object.`;
      },
      liveIds: ["v", "m", "imageHeight"],
    }),
    noteImport({
      id: "raysigns",
      title: "Real, virtual and the sign of v",
      source: "Past Graph model note",
      gist: "This model reports v > 0 for real images on the far side and v < 0 for virtual images on the object's side; near u = f it reports 'at infinity'.",
      detail:
        "Inside the focal point (u < f) the refracted rays diverge, so no real image forms; tracing them backwards locates an upright, magnified virtual image on the same side as the object, with a negative image distance. Outside the focal point (u > f) the rays converge to an inverted real image. Because v = u f/(u − f) blows up as u approaches f, the model clamps |v| at 9,999 cm and labels the image 'at infinity' whenever |u − f| < 0.05 cm; the matching magnification and image height values are finite stand-ins, not physical sizes.",
      worked: (c) =>
        `Right now u = ${pf(c, "u")} and f = ${pf(c, "f")}, giving v = ${c.f("v")} (${c.s.imageType}), magnification ${c.f("m")} and image height ${c.f("imageHeight")}. ${c.s.atInf ? "The object sits on the focal point, so treat the image as at infinity." : c.s.imageType === "real" ? "Positive v: rays cross beyond the lens, so the image is real and inverted." : "Negative v: rays only appear to cross on the object's side, so the image is virtual and upright."}`,
      liveIds: ["v", "m", "imageHeight"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440, H = 212;
    const prims: any[] = [];
    const axis = 120, lx = 214;
    const bx0 = 30, bx1 = 424, by0 = 28, by1 = 196;
    const clipLine = (x0: number, y0: number, x1: number, y1: number, extra: any) => {
      const q = clipSeg(x0, y0, x1, y1, bx0, bx1, by0, by1);
      prims.push(prim.line(q[0], q[1], q[2], q[3], extra));
    };
    prims.push(prim.rect(10, 8, 420, 196, { rx: 14, fill: C.paper, stroke: C.hair, sw: 1 }));
    prims.push(prim.text(22, 25, `u = ${pf(c, "u")} · h = ${pf(c, "h")}`, { size: 10, fill: C.muted, weight: 700 }));
    prims.push(prim.line(bx0, axis, bx1, axis, { stroke: C.muted, sw: 1.1 }));
    prims.push(prim.line(lx, axis - 64, lx, axis + 64, { stroke: C.ink, sw: 2.4 }));
    prims.push(prim.path(`M ${lx - 6} ${axis - 56} L ${lx} ${axis - 64} L ${lx + 6} ${axis - 56}`, { fill: "none", stroke: C.ink, sw: 2.4 }));
    prims.push(prim.path(`M ${lx - 6} ${axis + 56} L ${lx} ${axis + 64} L ${lx + 6} ${axis + 56}`, { fill: "none", stroke: C.ink, sw: 2.4 }));
    prims.push(prim.text(lx, axis - 72, `lens f = ${pf(c, "f")}`, { size: 10, fill: C.ink, weight: 650, anchor: "middle", halo: true }));
    if (s.atInf) {
      // Object on the focal point: two rays leave the lens parallel, so no image forms.
      const sx = 140 / Math.max(c.p.u, 1e-6);
      const xO = lx - 140;
      const yO = axis - 38;
      const xF2 = lx + c.p.f * sx;
      prims.push(prim.line(xO, axis, xO, yO, { stroke: C.ink, sw: 2.8 }));
      prims.push(prim.path(`M ${xO - 4.5} ${yO + 8} L ${xO} ${yO} L ${xO + 4.5} ${yO + 8} Z`, { fill: C.ink }));
      prims.push(prim.text(xO, yO - 7, "object at F", { size: 10, fill: C.ink, weight: 650, anchor: "middle", halo: true }));
      if (xF2 > bx0 + 4 && xF2 < bx1 - 4) {
        prims.push(prim.circle(xF2, axis, 3.2, { fill: C.ink }));
        prims.push(prim.text(xF2, axis + 15, "F′", { size: 10, fill: C.muted, anchor: "middle", weight: 650 }));
      }
      prims.push(prim.line(xO, yO, lx, yO, { stroke: C.zest, sw: 2 }));
      const sl = (axis - yO) / Math.max(1e-6, xF2 - lx);
      clipLine(lx, yO, bx1 + 60, yO + sl * (bx1 + 60 - lx), { stroke: C.zest, sw: 2 });
      clipLine(xO, yO, bx1 + 60, yO + sl * (bx1 + 60 - xO), { stroke: C.teal, sw: 2 });
      prims.push(prim.text(bx1 - 2, 25, "rays leave parallel → image at infinity", { size: 10, fill: C.ink, weight: 700, anchor: "end" }));
    } else {
      const u = Math.max(1e-6, c.p.u), f = Math.max(1e-6, c.p.f), h = Math.max(1e-6, c.p.h);
      const v = s.v;
      const M = -v / u;
      const ih = Math.abs(M) * h;
      const vAbs = Math.abs(v);
      const leftMax = lx - 40, rightMax = bx1 - lx - 10;
      const sx = v > 0 ? Math.min(leftMax / u, rightMax / vAbs) : leftMax / Math.max(u, vAbs);
      const sy = 44 / Math.max(h, ih);
      const xO = lx - u * sx;
      const xI = v > 0 ? lx + vAbs * sx : lx - vAbs * sx;
      const yTip = axis - h * sy;
      const yImg = axis - M * h * sy;
      const xF1 = lx - f * sx;
      const xF2 = lx + f * sx;
      const fps: [number, string][] = [[xF1, "F"], [xF2, "F′"]];
      for (const fp of fps) {
        if (fp[0] > bx0 + 5 && fp[0] < bx1 - 5) {
          prims.push(prim.circle(fp[0], axis, 3.2, { fill: C.ink }));
          prims.push(prim.text(fp[0], axis + 15, fp[1], { size: 10, fill: C.muted, anchor: "middle", weight: 650 }));
        }
      }
      // ray 1: parallel to the axis, then through the far focus
      clipLine(xO, yTip, lx, yTip, { stroke: C.zest, sw: 2 });
      const sl1 = (axis - yTip) / Math.max(1e-6, xF2 - lx);
      clipLine(lx, yTip, bx1 + 60, yTip + sl1 * (bx1 + 60 - lx), { stroke: C.zest, sw: 2 });
      // ray 2: straight through the lens centre
      const sl2 = (axis - yTip) / Math.max(1e-6, lx - xO);
      clipLine(xO, yTip, bx1 + 60, yTip + sl2 * (bx1 + 60 - xO), { stroke: C.teal, sw: 2 });
      // ray 3: through the near focus, leaving the lens parallel at the image height
      clipLine(xO, yTip, lx, yImg, { stroke: C.sky, sw: 2 });
      clipLine(lx, yImg, bx1 + 60, yImg, { stroke: C.sky, sw: 2 });
      if (v < 0) {
        prims.push(prim.line(lx, yTip, xI, yImg, { stroke: C.zest, sw: 1.5, dash: "4 4" }));
        prims.push(prim.line(xO, yTip, xI, yImg, { stroke: C.teal, sw: 1.5, dash: "4 4" }));
        prims.push(prim.line(lx, yImg, xI, yImg, { stroke: C.sky, sw: 1.5, dash: "4 4" }));
      }
      // object arrow
      prims.push(prim.line(xO, axis, xO, yTip, { stroke: C.ink, sw: 2.8 }));
      prims.push(prim.path(`M ${xO - 4.5} ${yTip + 8} L ${xO} ${yTip} L ${xO + 4.5} ${yTip + 8} Z`, { fill: C.ink }));
      prims.push(prim.text(xO, yTip - 7, "object", { size: 10, fill: C.ink, weight: 650, anchor: "middle", halo: true }));
      // image arrow
      const imgCol = v < 0 ? C.teal : C.rose;
      prims.push(prim.line(xI, axis, xI, yImg, { stroke: imgCol, sw: 2.8, dash: v < 0 ? "4 3" : undefined }));
      const dy = yImg < axis ? 1 : -1;
      prims.push(prim.path(`M ${xI - 4.5} ${yImg + dy * 8} L ${xI} ${yImg} L ${xI + 4.5} ${yImg + dy * 8} Z`, { fill: imgCol }));
      const labX = Math.min(368, Math.max(62, xI));
      prims.push(prim.text(labX, yImg < axis ? yImg - 7 : yImg + 16, v < 0 ? "virtual image" : "real image", { size: 10, fill: imgCol, weight: 700, anchor: "middle", halo: true }));
    }
    return scene(W, H, prims, { title: "Ray diagram for a thin lens", table: tableOf(c, ["v", "m", "imageHeight"]) });
  },
});

/* ------------------------------------------------------------------ */
/* 4. Waves on a stretched string (waves-sound)                        */
/* ------------------------------------------------------------------ */
const waveSpeed = defineDoc({
  slug: "wave-speed",
  title: "Waves on a stretched string",
  subject: "physics",
  topic: "waves-sound",
  subtitle: "How tension, mass per metre and frequency set wave speed, wavelength and period",
  blurb: "Tighten the string, make it heavier or speed up the oscillator and watch the crests bunch up or spread out.",
  about:
    "A teaching model of a transverse wave on an ideal, perfectly flexible string. Wave speed v = √(T/μ) depends only on tension T (newtons) and linear density μ (kilograms per metre); the oscillator's frequency f sets the wavelength λ = v/f and period 1/f. Energy losses, string stiffness and reflections at the ends are ignored.",
  params: {
    T: P.num("Tension", 100, 10, 400, 5, (v) => `${v.toFixed(0)} N`),
    mu: P.num("Linear density", 4, 1, 20, 0.5, (v) => `${v.toFixed(1)} g/m`),
    f: P.num("Frequency", 100, 20, 500, 5, (v) => `${v.toFixed(0)} Hz`),
  },
  model: (p) => {
    const muKg = Math.max(1e-6, p.mu / 1000);
    const speed = Math.sqrt(Math.max(0, p.T) / muKg);
    const freq = Math.max(1e-6, p.f);
    return { speed, wavelength: speed / freq, period: 1 / freq };
  },
  entities: {
    speed: { label: "the wave speed", fmt: (v) => `${trimmed(v, 1)} m/s` },
    wavelength: { label: "the wavelength", fmt: (v) => `${trimmed(v, smart(v))} m` },
    period: { label: "the period", fmt: (v) => `${trimmed(v, 4)} s` },
  },
  moves: [
    {
      id: "now.wave",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["speed", "wavelength", "period"],
      entities: ["speed", "wavelength", "period"],
      say: (c) =>
        `A ${pf(c, "f")} vibration on a string with ${pf(c, "T")} tension and ${pf(c, "mu")} linear density sends waves along it at [[#speed]]. Each cycle lasts [[#period]], so the crests are spaced [[#wavelength]] apart.`,
      unpack: () => [
        "Two different things are going on. The string itself decides how fast a disturbance can travel (from tension and mass per metre). The oscillator only decides how often crests are launched, which sets how far apart they end up.",
      ],
    },
    {
      id: "now.link",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["speed", "wavelength", "period"],
      say: (c) =>
        `The three numbers are locked together by the wave equation v = f λ: in one period of [[#period]] a crest travels exactly one wavelength, [[#wavelength]], which works out to [[#speed]]. Changing the oscillator changes the wavelength, not the speed.`,
    },
    {
      id: "mech.string",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["speed"],
      say: (c) =>
        `On a string, tension T supplies the restoring pull and linear density μ supplies the inertia, giving v = √(T/μ): [[#speed]] here. Doubling the tension multiplies the speed by √2; doubling the mass per metre divides it by √2. The frequency of the oscillator appears nowhere in that formula.`,
    },
    {
      id: "mech.waveeq",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["wavelength", "period"],
      say: (c) =>
        `Once the wave travels at [[#speed]], the oscillator forces crests to be produced f times a second, so they must fit into λ = v/f metres: [[#wavelength]] each. Turning the frequency up crowds the crests closer together, while a tighter or lighter string raises v and stretches them out.`,
    },
    shapMove("wavelength", (id) =>
      id === "T" ? "the tension" : id === "mu" ? "the linear density" : id === "f" ? "the oscillator frequency" : id
    ),
    {
      id: "claim.wavelength",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["wavelength"],
      say: (c) => `Raise the frequency by 50 Hz (up to 500 Hz) and the wavelength would ${c.claim("wavelength-freq")}.`,
    },
    {
      id: "claim.tension",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["speed"],
      say: (c) => `Double the tension (up to 400 N) and the wave speed would ${c.claim("speed-tension")}.`,
    },
    {
      id: "claim.density",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["speed"],
      say: (c) => `Add 2 g/m of linear density (up to 20 g/m) and the wave speed would ${c.claim("speed-density")}.`,
    },
  ],
  claims: [
    {
      id: "wavelength-freq",
      label: "Wavelength with the frequency 50 Hz higher",
      mod: (p) => ({ ...p, f: Math.min(500, p.f + 50) }),
      measure: (p, s) => s.wavelength,
      fmt: (v) => `${trimmed(v, smart(v))} m`,
      why: (c) =>
        c.p.f >= 500
          ? "The oscillator is already at the 500 Hz limit, so the frequency cannot rise and the wavelength stays put."
          : c.p.f > 450
            ? "The wave speed is fixed by the string, so a higher frequency always shortens λ = v/f — but the 500 Hz cap trims the rise to less than 50 Hz."
            : "The wave speed is set by the string (v = √(T/μ)), not by the oscillator. Raising f at fixed v shortens λ = v/f, so crests are squeezed closer together.",
    },
    {
      id: "speed-tension",
      label: "Wave speed with double the tension",
      mod: (p) => ({ ...p, T: Math.min(400, p.T * 2) }),
      measure: (p, s) => s.speed,
      fmt: (v) => `${trimmed(v, 1)} m/s`,
      why: (c) =>
        c.p.T >= 400
          ? "The tension is already at the 400 N limit, so doubling is capped and the speed stays put."
          : c.p.T > 200
            ? "v = √(T/μ): the 400 N cap lets the tension rise by less than a factor of two, so the speed rises by less than √2."
            : "v = √(T/μ): doubling the tension multiplies the wave speed by √2 (about 1.41) while the linear density is unchanged. Frequency does not enter this formula.",
    },
    {
      id: "speed-density",
      label: "Wave speed with 2 g/m more linear density",
      mod: (p) => ({ ...p, mu: Math.min(20, p.mu + 2) }),
      measure: (p, s) => s.speed,
      fmt: (v) => `${trimmed(v, 1)} m/s`,
      why: (c) =>
        c.p.mu >= 20
          ? "The linear density is already at the 20 g/m limit, so it cannot rise and the speed stays put."
          : c.p.mu > 18
            ? "v = √(T/μ): a heavier string carries waves more slowly, but the 20 g/m cap trims the increase in density."
            : "v = √(T/μ): more mass per metre means more inertia for the tension to accelerate, so the wave slows down.",
    },
  ],
  scenarios: [
    {
      id: "double-tension",
      label: "Double the tension",
      hint: "T × 2, capped at 400 N",
      mod: (p) => ({ ...p, T: Math.min(400, p.T * 2) }),
      predict: [
        {
          id: "dt-speed",
          q: "The tension is doubled (up to 400 N). What happens to the wave speed?",
          entity: "speed",
          opts: dirOpts(0.02, { up: "Rises — about ×1.41 if tension really doubles", down: "Falls", flat: "Stays about the same" }),
          why: () => "v = √(T/μ): doubling T multiplies v by √2 when μ is unchanged. Above 200 N the 400 N cap limits the increase, and at 400 N nothing changes.",
        },
        {
          id: "dt-wavelength",
          q: "And what happens to the wavelength produced by the same oscillator?",
          entity: "wavelength",
          opts: dirOpts(0.02, { up: "Rises — about ×1.41 if tension really doubles", down: "Falls", flat: "Stays about the same" }),
          why: () => "λ = v/f, and the oscillator frequency f is unchanged, so the wavelength follows the wave speed: it rises with √T unless the tension cap stops it.",
        },
      ],
    },
    {
      id: "double-frequency",
      label: "Double the frequency",
      hint: "f × 2, capped at 500 Hz",
      mod: (p) => ({ ...p, f: Math.min(500, p.f * 2) }),
      predict: [
        {
          id: "df-wavelength",
          q: "The oscillator frequency is doubled (up to 500 Hz). What happens to the wavelength?",
          entity: "wavelength",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls — about half if f really doubles", flat: "Stays about the same" }),
          why: () => "λ = v/f. The oscillator changes f, not the string's speed, so doubling f halves the wavelength; if the 500 Hz cap limits the frequency increase (or f is already at the cap), the drop is smaller or zero.",
        },
        {
          id: "df-speed",
          q: "And what happens to the wave speed?",
          entity: "speed",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays exactly the same" }),
          why: () => "Wave speed on a string depends only on tension and linear density (v = √(T/μ)). The oscillator's frequency sets the wavelength, not the speed.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "waveeq",
      title: "The wave equation v = f λ",
      source: "Standard physics result",
      gist: "For any wave, speed = frequency × wavelength; the period is the reciprocal of frequency.",
      detail:
        "A wave carries one wavelength in one period, so v = λ/T = f λ. Frequency is set by the source and stays the same when a wave enters a new medium, while speed and wavelength change together to keep f fixed. Period T = 1/f is the time for one complete oscillation.",
      worked: (c) =>
        `At ${pf(c, "f")} the period is ${c.f("period")}, so the frequency is 1/T = ${trimmed(1 / Math.max(1e-9, c.v("period")), 1)} Hz. With a wave speed of ${c.f("speed")}, λ = v/f = ${c.f("wavelength")} — and multiplying that wavelength by the frequency gives back ${c.f("speed")}.`,
      liveIds: ["speed", "wavelength", "period"],
    }),
    noteImport({
      id: "string-speed",
      title: "Speed of a wave on a stretched string",
      source: "Standard physics result",
      gist: "v = √(T/μ), with tension T in newtons and linear density μ in kilograms per metre.",
      detail:
        "Tension supplies the restoring force and linear density μ (mass per unit length) supplies the inertia, so v = √(T/μ). This model quotes density in g/m, so it converts first: μ(kg/m) = μ(g/m)/1000. Frequency does not appear in the formula — the oscillator controls wavelength, not speed.",
      worked: (c) =>
        `Current string: T = ${pf(c, "T")}, μ = ${pf(c, "mu")} = ${(c.p.mu / 1000).toFixed(4)} kg/m. Then v = √(T/μ) = √(${trimmed(c.p.T, 0)} / ${(c.p.mu / 1000).toFixed(4)}) = ${c.f("speed")}, and at ${pf(c, "f")} the wavelength is ${c.f("wavelength")}.`,
      liveIds: ["speed", "wavelength", "period"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "f",
      yEntity: "wavelength",
      title: "Wavelength against oscillator frequency",
      xLabel: "frequency f (Hz)",
      yLabel: "wavelength λ (m)",
      xFmt: (v) => trimmed(v, 0),
      yFmt: (v) => trimmed(v, smart(v)),
      tableIds: ["wavelength", "speed", "period"],
      markerLabel: `now ${c.f("wavelength")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 5. Half-life and radioactive decay (modern physics)                 */
/* ------------------------------------------------------------------ */
const ISO: Record<string, { name: string; half: number; molar: number }> = {
  c14: { name: "Carbon-14", half: 5730, molar: 14 },
  cs137: { name: "Caesium-137", half: 30.1, molar: 137 },
  pu239: { name: "Plutonium-239", half: 24100, molar: 239 },
};
const AVOGADRO = 6.022e23;
function activityFmt(v: number) {
  if (!Number.isFinite(v) || v <= 0) return "0 Bq";
  if (v >= 1e12) return `${(v / 1e12).toFixed(2)} TBq`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)} GBq`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)} MBq`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(2)} kBq`;
  return `${v.toFixed(1)} Bq`;
}

const halfLifeDecay = defineDoc({
  slug: "half-life-decay",
  title: "Half-life and radioactive decay",
  subject: "physics",
  topic: "modern-physics",
  subtitle: "How an isotope's half-life ties elapsed time to the mass and activity that remain",
  blurb: "Pick an isotope, set the clock and the sample mass, and watch the surviving fraction and activity fall.",
  about:
    "A teaching model of first-order radioactive decay. Every isotope has a fixed half-life t½: the time for half of its nuclei to decay. After an elapsed time t the surviving number of nuclei — and therefore the mass and the activity — is multiplied by (1/2)^(t/t½). Activity A = λN counts nuclear decays per second, with λ = ln2 / t½ and N found from the sample mass, molar mass and Avogadro's number. The half-lives used are standard values: carbon-14 5,730 years, caesium-137 30.1 years and plutonium-239 24,100 years. A real sample also contains stable isotopes of the same element; the model tracks only the radioactive atoms named.",
  params: {
    iso: P.opt("Isotope", "c14", ["c14", "cs137", "pu239"], {
      c14: "Carbon-14 (half-life 5,730 yr)",
      cs137: "Caesium-137 (half-life 30.1 yr)",
      pu239: "Plutonium-239 (half-life 24,100 yr)",
    }),
    mass: P.num("Starting mass", 16, 2, 80, 1, (v) => `${v.toFixed(0)} g`),
    time: P.num("Elapsed time", 5730, 0, 30000, 100, (v) => `${trimmed(v, 0)} yr`),
  },
  model: (p) => {
    const iso = ISO[p.iso] ?? ISO.c14;
    const elapsed = Math.max(0, p.time);
    const halfLives = elapsed / iso.half;
    const decayed = Math.pow(0.5, halfLives);
    const mass = Math.max(0, p.mass);
    const remaining = mass * decayed;
    const fraction = 100 * decayed;
    const seconds = iso.half * 365.25 * 24 * 3600;
    const lambda = Math.LN2 / seconds;
    const atoms0 = (mass / iso.molar) * AVOGADRO;
    const startActivity = lambda * atoms0;
    const activity = startActivity * decayed;
    return {
      remaining,
      fraction,
      halfLives,
      activity,
      startActivity,
      halfLife: iso.half,
      elapsed,
      mass,
    };
  },
  entities: {
    remaining: { label: "the remaining mass", fmt: (v) => `${trimmed(v, v < 1 ? 3 : 2)} g` },
    fraction: { label: "the share left", fmt: (v) => `${v.toFixed(2)}%` },
    halfLives: { label: "half-lives elapsed", fmt: (v) => `${trimmed(v, 2)} half-lives` },
    activity: { label: "the activity", fmt: activityFmt },
    startActivity: { label: "the starting activity", fmt: activityFmt },
    halfLife: { label: "the half-life", fmt: (v) => `${trimmed(v, 1)} yr` },
    elapsed: { label: "the elapsed time", fmt: (v) => `${trimmed(v, 1)} yr`, param: "time" },
    mass: { label: "the starting mass", fmt: (v) => `${trimmed(v, 1)} g`, param: "mass" },
  },
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["remaining", "fraction", "activity"],
      entities: ["mass", "halfLife", "elapsed", "halfLives", "remaining", "fraction", "activity"],
      say: (c) => {
        const iso = ISO[c.p.iso] ?? ISO.c14;
        return `${iso.name} has a half-life of [[#halfLife]]. Starting with [[#mass]] and letting [[#elapsed]] pass means [[#halfLives]] have gone by, so [[#remaining]] is left — [[#fraction]] of the starting atoms — and the activity has dropped to [[#activity]].`;
      },
      unpack: () => [
        "Every half-life removes half of whatever is still there, not half of the original sample. That is why the decay curve keeps flattening without ever reaching zero in finite time — although at this scale it can round to nothing.",
      ],
    },
    {
      id: "now.rate",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["fraction", "activity", "halfLife"],
      say: (c) =>
        `The decay rate is proportional to the number of nuclei still present, so it does not depend on temperature, pressure or chemical compound. The activity right now is [[#activity]] — the count of nuclear decays every second in a sample where [[#fraction]] of the atoms remain.`,
    },
    {
      id: "mech.law",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["elapsed", "halfLife", "halfLives", "mass", "remaining"],
      say: (c) =>
        `The surviving fraction is (1/2)^(t / t½). With t = [[#elapsed]] and t½ = [[#halfLife]], the exponent is [[#halfLives]], and applying that fraction to the starting [[#mass]] leaves [[#remaining]]. Each extra half-life multiplies the survivors by another 1/2.`,
    },
    {
      id: "mech.activity",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["startActivity", "activity", "halfLife"],
      say: (c) => {
        const iso = ISO[c.p.iso] ?? ISO.c14;
        return `Activity is A = λN: the decay constant λ = ln2 / t½ converts each remaining nucleus into a probability per second of decaying. For ${iso.name} the starting activity is [[#startActivity]], and because N falls by the same factor as the mass, the activity halves every [[#halfLife]] — now [[#activity]]. Compare isotopes at the same mass: a short half-life and a low molar mass both raise the specific activity.`;
      },
    },
    shapMove("remaining", (id) =>
      id === "iso" ? "the isotope choice" : id === "mass" ? "the starting mass" : id === "time" ? "the elapsed time" : id
    ),
    {
      id: "claim.nexthalf",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["remaining"],
      say: (c) => `Let one more half-life pass (up to the 30,000-year clock) and the remaining mass would ${c.claim("next-half")}.`,
    },
    {
      id: "claim.iso",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["startActivity"],
      say: (c) => `Switch the same starting mass to caesium-137 and its starting activity would ${c.claim("switch-iso")}.`,
    },
    {
      id: "claim.massup",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["remaining"],
      say: (c) => `Add 10 g to the starting sample (up to 80 g) and the mass still present after [[#elapsed]] would ${c.claim("mass-up")}.`,
    },
  ],
  claims: [
    {
      id: "next-half",
      label: "Remaining mass one half-life later",
      mod: (p) => ({ ...p, time: Math.min(30000, p.time + (ISO[p.iso] ?? ISO.c14).half) }),
      measure: (p, s) => s.remaining,
      fmt: (v) => `${trimmed(v, v < 1 ? 3 : 2)} g`,
      why: (c) => {
        if (c.p.time >= 29999.5) return "The clock is already at the 30,000-year limit, so the scenario cannot add another half-life and the remaining mass stays put.";
        if (c.v("fraction") < 0.05) return "This sample has already been through many half-lives, so almost none of it is left: halving a tiny amount again is negligible on this display scale.";
        return "By definition, one half-life is the time for half of the nuclei still present to decay. Whatever mass remains is multiplied by 1/2, so it falls to about half its current value.";
      },
    },
    {
      id: "switch-iso",
      label: "Starting activity of caesium-137 instead",
      mod: (p) => ({ ...p, iso: "cs137" }),
      measure: (p, s) => s.startActivity,
      fmt: activityFmt,
      why: (c) => {
        if (c.p.iso === "cs137") return "The isotope is already caesium-137, so switching to it changes nothing.";
        return "Specific activity scales as 1/(half-life × molar mass). Caesium-137 has a half-life of only 30.1 years compared with thousands of years for carbon-14 or plutonium-239, so the same mass of atoms decays far more often each second.";
      },
    },
    {
      id: "mass-up",
      label: "Remaining mass with 10 g more at the start",
      mod: (p) => ({ ...p, mass: Math.min(80, p.mass + 10) }),
      measure: (p, s) => s.remaining,
      fmt: (v) => `${trimmed(v, v < 1 ? 3 : 2)} g`,
      why: (c) => {
        if (c.p.mass >= 79.5) return "The starting mass is already at the 80 g limit, so it cannot rise and the remaining mass stays put.";
        if (c.v("fraction") < 0.05) return "So little of the sample survives this elapsed time that adding 10 g at the start barely changes a value already rounding towards zero.";
        return "Decay multiplies the starting mass by the same surviving fraction whatever that mass is. More nuclei at the start therefore leave proportionally more still present at every later time.";
      },
    },
  ],
  scenarios: [
    {
      id: "one-half-life",
      label: "One half-life passes",
      hint: "Advance the clock by one half-life of this isotope (capped at 30,000 yr)",
      mod: (p) => ({ ...p, time: Math.min(30000, p.time + (ISO[p.iso] ?? ISO.c14).half) }),
      predict: [
        {
          id: "hl-remaining",
          q: "One half-life passes for this sample. What happens to the mass of the radioisotope still present?",
          entity: "remaining",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls to about half (or is already near zero)", flat: "Stays about the same" }),
          why: (c) =>
            c.p.time >= 29999.5
              ? "The clock is already at the 30,000-year limit, so no time is added and the remaining mass stays where it is."
              : "One half-life is exactly the time for half of the nuclei still present to decay. The remaining mass is multiplied by 1/2 unless the 30,000-year cap or an almost-empty sample flattens the change.",
        },
        {
          id: "hl-activity",
          q: "And what happens to the sample's activity?",
          entity: "activity",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls to about half (or is already near zero)", flat: "Stays about the same" }),
          why: () => "Activity is proportional to the number of radioactive nuclei left (A = λN). Halving the nuclei halves the decays per second; if the clock is capped or nothing measurable remains, it stays put.",
        },
      ],
    },
    {
      id: "five-thousand-years",
      label: "Advance 5,000 years",
      hint: "Add 5,000 years to the clock (capped at 30,000 yr)",
      mod: (p) => ({ ...p, time: Math.min(30000, p.time + 5000) }),
      predict: [
        {
          id: "fy-remaining",
          q: "The sample waits 5,000 years longer. What happens to the remaining mass?",
          entity: "remaining",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "More elapsed time means a larger exponent t/t½ and a smaller surviving fraction. It stays put only if the clock is already at the 30,000-year cap, or if a short-lived isotope has already decayed to zero on this scale.",
        },
        {
          id: "fy-halfLives",
          q: "And what happens to the number of half-lives elapsed?",
          entity: "halfLives",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays the same" }),
          why: () => "Half-lives elapsed is elapsed time divided by the fixed half-life, so 5,000 extra years always adds 5,000/t½ — unless the 30,000-year cap stops the clock advancing.",
        },
      ],
    },
    {
      id: "double-sample",
      label: "Double the sample",
      hint: "Start with twice the mass (capped at 80 g), same isotope and time",
      mod: (p) => ({ ...p, mass: Math.min(80, p.mass * 2) }),
      predict: [
        {
          id: "ds-activity",
          q: "The starting mass is doubled (up to 80 g). What happens to the activity at the start (time zero)?",
          entity: "startActivity",
          opts: dirOpts(0.02, { up: "Rises — about doubles if not capped", down: "Falls", flat: "Stays about the same" }),
          why: () => "Twice the mass means twice as many atoms (same isotope, same molar mass), so λN is twice as large — unless the 80 g cap limits the increase or the sample is already at 80 g.",
        },
        {
          id: "ds-halfLife",
          q: "Does the half-life of the isotope change when you double the sample?",
          entity: "halfLife",
          opts: dirOpts(0.001, { up: "Rises", down: "Falls", flat: "Stays exactly the same — it is a property of the isotope" }),
          why: () => "Half-life depends only on the nuclear species, never on how much of it you have. Adding a second identical sample simply doubles both the nuclei and the decays per second.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "decaylaw",
      title: "The radioactive decay law",
      source: "Standard physics result",
      gist: "After time t a radioisotope has N = N₀ (1/2)^(t/t½) nuclei left; mass follows the same fraction, and activity A = λN with λ = ln2/t½.",
      detail:
        "Each nucleus has a constant probability per second of decaying, set by the decay constant λ. That gives an exponential decay N = N₀ e^(−λt), and because e^(−λt) = (1/2)^(t/t½) when λ = ln2/t½, the half-life is the natural timescale. Activity −dN/dt = λN is measured in becquerels (one decay per second), so a sample's activity halves every half-life too.",
      worked: (c) =>
        `For ${(ISO[c.p.iso] ?? ISO.c14).name} after ${pf(c, "time")}, [[elapsed]] is ${c.f("halfLives")}. The surviving fraction is (1/2)^${trimmed(c.v("halfLives"), 2)} = ${c.f("fraction")}, so ${pf(c, "mass")} of starting mass leaves ${c.f("remaining")}. The starting activity is ${c.f("startActivity")} and it has fallen to ${c.f("activity")}.`,
      liveIds: ["halfLives", "remaining", "fraction", "activity"],
    }),
    noteImport({
      id: "radiocarbon",
      title: "Carbon-14 and radiocarbon dating",
      source: "Standard physics result",
      gist: "Carbon-14 is a naturally produced radioisotope of carbon with a half-life of 5,730 years; the fraction left in a once-living sample records how long ago it stopped exchanging carbon.",
      detail:
        "Cosmic rays produce carbon-14 in the upper atmosphere. Living things take in carbon as they eat or photosynthesise, so their carbon-14 share stays roughly constant until they die; afterwards the carbon-14 decays without being replaced. Because the half-life is 5,730 years, about 50% remains after 5,730 years, 25% after 11,460 years, and so on — after roughly 50,000 years (about nine half-lives) the fraction left (around 0.2%) is very hard to measure. Contamination and changing atmospheric production must be corrected for, so the model is a teaching illustration, not a dating calculator.",
      worked: (c) =>
        `Carbon-14's half-life is ${(5730).toLocaleString("en-US")} years. With the model set to ${(ISO[c.p.iso] ?? ISO.c14).name}, the current sample has ${c.f("remaining")} left after ${pf(c, "time")} (${c.f("fraction")} of its starting mass). For a fresh sample at time zero, 5,730 years would leave exactly half the original carbon-14.`,
      liveIds: ["remaining", "fraction", "halfLife"],
    }),
  ],
  artifact: (s, c) => {
    const iso = ISO[c.p.iso] ?? ISO.c14;
    return sweepPlot({
      c,
      xParam: "time",
      yEntity: "remaining",
      title: "Remaining mass against elapsed time",
      xLabel: "elapsed time (years)",
      yLabel: "remaining mass (g)",
      xFmt: (v) => trimmed(v, 0),
      yFmt: (v) => trimmed(v, 2),
      yMin: 0,
      tableIds: ["remaining", "fraction", "halfLives", "activity", "halfLife"],
      markerLabel: `now ${c.f("remaining")}`,
      guides: iso.half <= 30000 ? [{ axis: "x", at: iso.half, label: "one half-life", color: C.teal }] : undefined,
    });
  },
});

/* ------------------------------------------------------------------ */
/* 6. Work and energy on an inclined plane (work-energy)               */
/* ------------------------------------------------------------------ */
const inclinedPlane = defineDoc({
  slug: "inclined-plane",
  title: "Pulling a block up a ramp",
  subject: "physics",
  topic: "work-energy",
  subtitle: "Useful height gain, friction losses and why a ramp trades force for distance",
  blurb: "Change the load, the slope, the roughness and the length, then watch the pull, the energy split and the efficiency.",
  about:
    "A teaching model of a block dragged up a straight incline at constant speed. The pulling force runs parallel to the slope and balances two opposing forces: the component of weight down the slope (mg sin θ) and kinetic friction (μmg cos θ) along the rough surface. The pull does work Fd; part of it stores gravitational potential energy mgh = mgd sin θ and the rest is dissipated by friction, so efficiency is the useful share. The block is treated as a point mass; rolling, air resistance, the difference between static and kinetic friction, and any acceleration are ignored.",
  params: {
    mass: P.num("Block mass", 10, 1, 50, 1, (v) => `${v.toFixed(0)} kg`),
    angle: P.num("Slope angle", 20, 5, 60, 1, (v) => `${v.toFixed(0)}°`),
    mu: P.num("Friction coefficient", 0.25, 0, 0.8, 0.05, (v) => v.toFixed(2)),
    distance: P.num("Distance up the slope", 5, 1, 20, 0.5, (v) => `${v.toFixed(1)} m`),
  },
  model: (p) => {
    const g = 9.81;
    const th = (Math.max(0, p.angle) * Math.PI) / 180;
    const m = Math.max(0.1, p.mass);
    const d = Math.max(0, p.distance);
    const mu = Math.max(0, p.mu);
    const weight = m * g;
    const normal = weight * Math.cos(th);
    const friction = mu * normal;
    const slopeWeight = weight * Math.sin(th);
    const pull = slopeWeight + friction;
    const height = d * Math.sin(th);
    const pe = slopeWeight * d;
    const wf = friction * d;
    const work = pull * d;
    const efficiency = work > 1e-12 ? (pe / work) * 100 : 0;
    return {
      pe,
      wf,
      work,
      pull,
      weight,
      friction,
      normal,
      height,
      efficiency,
      mass: m,
      angle: p.angle,
      mu,
      distance: d,
    };
  },
  entities: {
    pe: { label: "the potential energy gained", fmt: (v) => `${trimmed(v, 1)} J` },
    wf: { label: "the work against friction", fmt: (v) => `${trimmed(v, 1)} J` },
    work: { label: "the total work by the pull", fmt: (v) => `${trimmed(v, 1)} J` },
    pull: { label: "the pulling force", fmt: (v) => `${trimmed(v, 1)} N` },
    weight: { label: "the block's weight", fmt: (v) => `${trimmed(v, 1)} N` },
    friction: { label: "the friction force", fmt: (v) => `${trimmed(v, 1)} N` },
    normal: { label: "the normal force", fmt: (v) => `${trimmed(v, 1)} N` },
    height: { label: "the height gained", fmt: (v) => `${trimmed(v, 2)} m` },
    efficiency: { label: "the efficiency", fmt: pctPlain(1) },
    mass: { label: "the block mass", fmt: (v) => `${trimmed(v, 0)} kg`, param: "mass" },
    angle: { label: "the slope angle", fmt: (v) => `${trimmed(v, 0)}°`, param: "angle" },
    mu: { label: "the friction coefficient", fmt: (v) => trimmed(v, 2), param: "mu" },
    distance: { label: "the distance up the slope", fmt: (v) => `${trimmed(v, 1)} m`, param: "distance" },
  },
  moves: [
    {
      id: "now.lift",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["pe", "work", "pull"],
      entities: ["mass", "distance", "angle", "mu", "height", "pe", "friction", "pull", "work"],
      say: (c) =>
        `Dragging [[#mass]] up [[#distance]] of a [[#angle]] slope with friction coefficient [[#mu]] raises the block by [[#height]] and stores [[#pe]] of potential energy. Friction adds [[#friction]] along the slope to the weight component, so the pull must supply [[#pull]] and the total work is [[#work]].`,
    },
    {
      id: "now.split",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["work", "pe", "wf", "efficiency"],
      say: (c) =>
        `Of that [[#work]] of work, [[#pe]] becomes potential energy and [[#wf]] is lost to friction, leaving the ramp [[#efficiency]] efficient. The energy that heats the surfaces is not destroyed — it just leaves the block's store of mechanical energy.`,
    },
    {
      id: "mech.forces",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["weight", "normal", "friction", "pull"],
      say: (c) =>
        `Resolve the weight along and across the slope: the normal force is [[#normal]], so kinetic friction is μ times that, [[#friction]]. Gravity pulls down the slope with the rest of the weight's component; together those two opposing forces set the steady pull [[#pull]]. Steepening the slope increases the gravity component and decreases the normal force.`,
    },
    {
      id: "mech.tradeoff",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["pull", "weight", "distance", "height", "wf"],
      say: (c) =>
        `A ramp lets a modest pull lift a heavy load: here [[#pull]] is less than the block's [[#weight]] weight, but the force acts over the full [[#distance]] of slope rather than the [[#height]] rise. That extra distance is the price of the smaller force, and friction turns [[#wf]] of the work into heat instead of height.`,
    },
    shapMove("efficiency", (id) =>
      id === "mass" ? "the block mass" : id === "angle" ? "the slope angle" : id === "mu" ? "friction" : id === "distance" ? "the slope length" : id
    ),
    {
      id: "claim.angle",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["pe"],
      say: (c) => `Raise the slope angle by 10° (up to 60°) and the potential energy gained over [[#distance]] would ${c.claim("angle-pe")}.`,
    },
    {
      id: "claim.mu",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["efficiency"],
      say: (c) => `Double the friction coefficient (up to 0.8) and the ramp's efficiency would ${c.claim("mu-eff")}.`,
    },
    {
      id: "claim.mass",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["work"],
      say: (c) => `Add 5 kg to the load (up to 50 kg) and the total work needed would ${c.claim("mass-work")}.`,
    },
  ],
  claims: [
    {
      id: "angle-pe",
      label: "Potential energy with a 10° steeper slope",
      mod: (p) => ({ ...p, angle: Math.min(60, p.angle + 10) }),
      measure: (p, s) => s.pe,
      fmt: (v) => `${trimmed(v, 1)} J`,
      why: (c) =>
        c.p.angle >= 59.5
          ? "The slope is already at the 60° limit, so the angle cannot rise and the potential energy stays put."
          : "Over the same distance along the slope, the height gained is d sin θ, which increases with θ. The stored energy mgd sin θ therefore rises, even though the normal force and friction fall.",
    },
    {
      id: "mu-eff",
      label: "Efficiency with double the friction coefficient",
      mod: (p) => ({ ...p, mu: Math.min(0.8, p.mu * 2) }),
      measure: (p, s) => s.efficiency,
      fmt: pctPlain(1),
      why: (c) =>
        c.p.mu <= 1e-9
          ? "The slope is frictionless at the moment (μ = 0), so doubling zero leaves it frictionless and 100% efficient."
          : c.p.mu >= 0.8
            ? "Friction is already at the 0.8 limit, so the coefficient cannot rise and the efficiency stays put."
            : "Efficiency = mgd sin θ / (mgd sin θ + μmgd cos θ) = 1 / (1 + μ/tan θ). Raising μ increases the wasted share, so the useful percentage falls.",
    },
    {
      id: "mass-work",
      label: "Total work with 5 kg more mass",
      mod: (p) => ({ ...p, mass: Math.min(50, p.mass + 5) }),
      measure: (p, s) => s.work,
      fmt: (v) => `${trimmed(v, 1)} J`,
      why: (c) =>
        c.p.mass >= 49.5
          ? "The load is already at the 50 kg limit, so adding mass is impossible and the total work stays put."
          : "Both the gravity component and friction are proportional to mass, so the pull and the work Fd rise in proportion to the load — the slope length and efficiency are unchanged.",
    },
  ],
  scenarios: [
    {
      id: "steeper",
      label: "Make the ramp steeper",
      hint: "Angle +15°, capped at 60°",
      mod: (p) => ({ ...p, angle: Math.min(60, p.angle + 15) }),
      predict: [
        {
          id: "st-pe",
          q: "The same slope length is tilted 15° steeper (up to 60°). What happens to the potential energy gained?",
          entity: "pe",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "Height gained is d sin θ, so a steeper angle lifts the block higher over the same distance up the slope and stores more mgd sin θ — unless the angle is already at the 60° cap or the 15° change is blocked there.",
        },
        {
          id: "st-eff",
          q: "And what happens to the efficiency of the ramp?",
          entity: "efficiency",
          opts: dirOpts(0.02, { up: "Rises — friction becomes a smaller share", down: "Falls", flat: "Stays about the same" }),
          why: (c) =>
            c.p.mu <= 1e-9
              ? "With no friction the ramp is already 100% efficient, so changing the angle cannot raise efficiency further."
              : "Efficiency = 1/(1 + μ/tan θ) rises as θ increases, because the normal force — and with it friction — shrinks relative to the gravity component. It stays put only if the angle is already at 60° or μ = 0.",
        },
      ],
    },
    {
      id: "smooth",
      label: "Wax the slope",
      hint: "Cut the friction coefficient by 0.15 (not below 0)",
      mod: (p) => ({ ...p, mu: Math.max(0, p.mu - 0.15) }),
      predict: [
        {
          id: "sm-pull",
          q: "Friction drops by 0.15. What happens to the pull needed at constant speed?",
          entity: "pull",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — less friction to overcome", flat: "Stays the same (already frictionless or cap)" }),
          why: () => "The pull is mg sin θ + μmg cos θ. Lowering μ removes friction from that sum while the weight component is untouched, so the pull falls — unless μ is already zero, in which case nothing changes.",
        },
        {
          id: "sm-eff",
          q: "And what happens to the efficiency?",
          entity: "efficiency",
          opts: dirOpts(0.01, { up: "Rises — less energy wasted as heat", down: "Falls", flat: "Stays about the same (already frictionless or at μ = 0)" }),
          why: () => "A smaller friction force means less of the total work disappears as heat, so a larger share of it becomes potential energy. If friction is already zero the ramp is 100% efficient and stays there.",
        },
      ],
    },
    {
      id: "double-load",
      label: "Double the load",
      hint: "Mass × 2, capped at 50 kg",
      mod: (p) => ({ ...p, mass: Math.min(50, p.mass * 2) }),
      predict: [
        {
          id: "dl-work",
          q: "The block's mass is doubled (up to 50 kg). What happens to the total work needed?",
          entity: "work",
          opts: dirOpts(0.02, { up: "Rises — about doubles if not capped", down: "Falls", flat: "Stays about the same" }),
          why: () => "Both mg sin θ and μmg cos θ are proportional to mass, so the pull and the work Fd rise in proportion — unless the 50 kg cap limits the increase or the mass is already at 50 kg.",
        },
        {
          id: "dl-eff",
          q: "And what happens to the efficiency of the ramp?",
          entity: "efficiency",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays exactly the same — mass cancels out" }),
          why: () => "Efficiency = mgd sin θ / [mgd(sin θ + μ cos θ)]. The mass appears in both the useful energy and the total work and cancels, so it depends only on θ and μ.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "incline-work",
      title: "Work, height and friction on an incline",
      source: "Standard physics result",
      gist: "For a block pulled up a slope of length d at angle θ: height gain h = d sin θ, useful energy mgh = mgd sin θ, friction force μmg cos θ and friction work μmgd cos θ.",
      detail:
        "At constant speed the pulling force parallel to the slope balances the two opposing forces: the component of weight down the slope, mg sin θ, and kinetic friction, μN = μmg cos θ. The work done by the pull is Fd, which splits into the gain in gravitational potential energy (mgd sin θ) and the heat generated by friction (μmgd cos θ). Efficiency is the useful share, mgd sin θ / Fd.",
      worked: (c) =>
        `Current ramp: ${pf(c, "mass")}, angle ${pf(c, "angle")}, μ = ${pf(c, "mu")}, slope ${pf(c, "distance")}. The height gain is ${c.f("height")} and the stored energy is ${c.f("pe")}. Friction takes ${c.f("wf")}, the pull is ${c.f("pull")} and the total work is ${c.f("work")}: efficiency ${c.f("efficiency")}.`,
      liveIds: ["pe", "wf", "work", "pull", "efficiency"],
    }),
    noteImport({
      id: "ramp-tradeoff",
      title: "Why ramps trade force for distance",
      source: "Standard physics result",
      gist: "A frictionless ramp needs a smaller force than a vertical lift, but over a proportionally longer distance, so the work mgh is the same; friction adds μmg cos θ × d of waste.",
      detail:
        "Lifting a block straight up by height h needs a force mg over distance h. Pulling it up a frictionless slope at angle θ needs only mg sin θ, but over distance d = h / sin θ: multiplying them gives the same mgh. Real slopes add friction μmg cos θ along the slope. That is why steep, smooth ramps are efficient and gentle, rough ones waste energy — efficiency depends on the angle and μ, not on the mass.",
      worked: (c) =>
        `Here the pull is ${c.f("pull")} compared with a vertical lift of ${c.f("weight")}. Over ${pf(c, "distance")} of slope the block rises only ${c.f("height")}; the ideal energy needed is still ${c.f("pe")} and the extra ${c.f("wf")} pays for friction, giving ${c.f("efficiency")} efficiency.`,
      liveIds: ["pull", "weight", "height", "pe", "wf", "efficiency"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440, H = 276;
    const prims: any[] = [];
    prims.push(prim.rect(10, 10, 420, 240, { rx: 14, fill: C.paper, stroke: C.hair, sw: 1 }));
    const th = (c.p.angle * Math.PI) / 180;
    const A = { x: 40, y: 188 };
    const L = 190;
    const B = { x: A.x + L * Math.cos(th), y: A.y - L * Math.sin(th) };
    prims.push(prim.poly([[A.x, A.y], [B.x, B.y], [B.x, A.y]] as [number, number][], { fill: C.sand, stroke: C.ink, sw: 1.6 }));
    prims.push(prim.line(A.x, A.y, A.x + 222, A.y, { stroke: C.ink, sw: 1.4 }));
    const R = 38;
    prims.push(prim.path(
      `M ${(A.x + R).toFixed(1)} ${A.y} A ${R} ${R} 0 0 0 ${(A.x + R * Math.cos(th)).toFixed(1)} ${(A.y - R * Math.sin(th)).toFixed(1)}`,
      { fill: "none", stroke: C.zest, sw: 2 }
    ));
    prims.push(prim.text(A.x + R + 6, A.y - 6, `θ = ${c.f("angle")}`, { size: 10.5, fill: C.zest, weight: 700 }));
    const u = 0.58;
    const bx = A.x + u * (B.x - A.x);
    const by = A.y + u * (B.y - A.y);
    const cx = bx - Math.sin(th) * 11;
    const cy = by - Math.cos(th) * 11;
    prims.push(prim.circle(cx, cy, 9, { fill: C.zest, stroke: C.ink, sw: 1.8 }));
    const lx = Math.min(A.x + 180, Math.max(A.x + 26, cx - Math.sin(th) * 28));
    const ly = Math.min(A.y - 14, Math.max(34, cy - Math.cos(th) * 28));
    prims.push(prim.text(lx, ly, `d = ${c.f("distance")}`, { size: 10, fill: C.ink, weight: 650, anchor: "middle", halo: true }));
    const px0 = 258, pw = 152;
    prims.push(prim.text(px0, 38, "Where the work goes", { size: 10.5, fill: C.muted, weight: 700 }));
    const total = Math.max(1e-9, s.work);
    const peW = Math.max(0, Math.min(pw, (s.pe / total) * pw));
    prims.push(prim.rect(px0, 48, pw, 22, { rx: 6, fill: "#f3ecdc", stroke: C.hair, sw: 1 }));
    if (peW > 0.5) prims.push(prim.rect(px0, 48, peW, 22, { rx: 6, fill: C.leaf, stroke: C.ink, sw: 1.1 }));
    if (pw - peW > 0.5) prims.push(prim.rect(px0 + peW, 48, pw - peW, 22, { rx: 6, fill: C.zest, stroke: C.ink, sw: 1.1 }));
    prims.push(prim.circle(px0 + 5, 86, 4, { fill: C.leaf, stroke: C.ink, sw: 1 }));
    prims.push(prim.text(px0 + 14, 90, `Height gain (PE) ${c.f("pe")}`, { size: 9.8, fill: C.ink, weight: 600 }));
    prims.push(prim.circle(px0 + 5, 106, 4, { fill: C.zest, stroke: C.ink, sw: 1 }));
    prims.push(prim.text(px0 + 14, 110, `Friction loss ${c.f("wf")}`, { size: 9.8, fill: C.ink, weight: 600 }));
    prims.push(prim.text(px0, 136, `Total work ${c.f("work")}`, { size: 10.5, fill: C.ink, weight: 700 }));
    prims.push(prim.text(px0, 154, `Efficiency ${c.f("efficiency")}`, { size: 10.5, fill: C.ink, weight: 700 }));
    prims.push(prim.text(px0, 172, `Pull ${c.f("pull")} vs weight ${c.f("weight")}`, { size: 9.5, fill: C.muted, weight: 600 }));
    prims.push(prim.line(24, 204, 416, 204, { stroke: C.hair, sw: 1 }));
    prims.push(prim.text(24, 222, `m = ${c.f("mass")} · μ = ${c.f("mu")} · slope ${c.f("distance")} · height ${c.f("height")}`, { size: 9.8, fill: C.muted, weight: 600 }));
    prims.push(prim.text(24, 239, `Friction force ${c.f("friction")} · normal force ${c.f("normal")}`, { size: 9.8, fill: C.muted, weight: 600 }));
    return scene(W, H, prims, {
      title: "Block pulled up an incline",
      table: tableOf(c, ["pe", "wf", "work", "pull", "efficiency", "normal", "height"]),
    });
  },
});

export const physicsDocs = [
  projectileLaunch,
  ohmsLawCircuit,
  lensImage,
  waveSpeed,
  halfLifeDecay,
  inclinedPlane,
];
