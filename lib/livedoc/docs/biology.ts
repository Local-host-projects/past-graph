import { defineDoc, P } from "../simple";
import { plotScene, sample, scene, prim, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts } from "../patterns";
import { pct, num } from "../fmt";

function fixedPct(d: number) {
  return (v: number) => `${v.toFixed(d)}%`;
}

/* ------------------------------------------------------------------ */
/* 1. A cell in water (cell structure)                                 */
/* ------------------------------------------------------------------ */
const cellInWater = defineDoc({
  slug: "cell-in-water",
  title: "A cell in water",
  subject: "biology",
  topic: "cell-structure",
  subtitle: "Why a plant cell stands firm in a weak bath while an animal cell can burst",
  blurb: "Push salt, sugar and pump activity around and watch the cell gain or lose water.",
  about:
    "Osmosis makes water cross a selectively permeable membrane toward the side with more dissolved particles. This teaching model compares the osmolarity of the bath with the inside of the cell, then works out the direction water is pushed and how the volume changes. A plant cell has a wall that pushes back (turgor); an animal cell does not.",
  params: {
    salt: P.num("Salt outside", 0.5, 0, 3.5, 0.1, (v) => `${v.toFixed(1)}% NaCl`, { label: "Salt outside" }),
    sugar: P.num("Sugar outside", 60, 0, 800, 10, (v) => `${Math.round(v)} mM`),
    pump: P.num("Sodium pump", 0.6, 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`),
    wall: P.opt("Cell type", "plant", ["plant", "animal"], { plant: "Plant cell", animal: "Animal cell" }),
  },
  model: (p) => {
    const outside = p.salt * 342 + p.sugar;
    const inside = 300 + p.pump * 60;
    const drive = inside - outside;
    let volume: number, turgor: number;
    if (p.wall === "animal") {
      volume = Math.min(1.6, Math.max(0.55, 1 + drive / 500));
      turgor = 0;
    } else {
      volume = 1 + Math.max(-0.45, Math.min(0.12, drive / 450));
      turgor = Math.max(0, Math.min(1, drive / 260));
    }
    return { outside, inside, drive, volume, turgor };
  },
  entities: {
    outside: { label: "the bath outside", fmt: (v) => `${Math.round(v)} mOsm` },
    inside: { label: "the cell inside", fmt: (v) => `${Math.round(v)} mOsm` },
    drive: { label: "the water pressure", fmt: (v) => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v))} mOsm` },
    volume: { label: "the cell volume", fmt: pct(0), parse: (s) => parseFloat(String(s)) / 100 },
    turgor: { label: "turgor support", fmt: pct(0) },
  },
  naive: ["outside", "inside", "volume", "turgor"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["outside", "inside", "volume"],
      entities: ["outside", "inside", "drive", "volume"],
      say: (c) => {
        const d = c.v("drive");
        const dir = d > 15 ? "into the cell" : d < -15 ? "out of the cell" : "only weakly either way";
        return `The bath outside carries [[#outside]] of dissolved particles while the cell inside holds [[#inside]]. That leaves [[#drive]] of water pressure (positive pushes inward), so water is being pulled ${dir}; the cell now sits at [[#volume]] of its starting volume.`;
      },
      unpack: (c) => [
        "Water does not care which side has more salt or sugar by name; it moves toward whichever side has more dissolved particles in total. Add up both sides, compare them, and the direction follows.",
      ],
    },
    {
      id: "now.plant",
      section: "now",
      group: "wallstate",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["volume", "turgor"],
      when: (c) => c.p.wall === "plant",
      variants: [
        {
          lens: "plain",
          say: (c) => {
            const d = c.v("drive");
            if (d < -30) return `The cell is losing water faster than it can hold on: at [[#volume]] the membrane pulls away from the wall (plasmolysis), and turgor support is down to [[#turgor]].`;
            if (d <= 30) return `Water pressure is close to balanced, so the cell is flaccid: [[#volume]] of its starting volume with turgor support at [[#turgor]].`;
            return `Water presses inward, so the cell takes in water to [[#volume]] of its starting volume and the wall pushes back with [[#turgor]] turgor support. That is what keeps a plant upright.`;
          },
        },
        {
          lens: "turgor",
          fit: () => 1.4,
          say: (c) => {
            const d = c.v("drive");
            return d > 30
              ? `Turgor is the wall's answer to osmosis. Because the inside is more concentrated ([[#drive]] of inward drive), water enters until the wall stretches to [[#volume]] and pushes back with [[#turgor]] support.`
              : d < -30
                ? `Turgor collapses when the bath wins. With [[#drive]] driving water out, the protoplast shrinks to [[#volume]] of its starting volume and the wall no longer stretches, so turgor support reads [[#turgor]].`
                : `Turgor only exists when the wall is stretched. Here the water pressure is nearly balanced ([[#drive]]), so the wall is barely loaded and turgor support is [[#turgor]] at [[#volume]] volume.`;
          },
        },
      ],
      unpack: (c) => [
        "A plant cell wall is strong but not rigid like a bottle: it stretches a little, then pushes back. That push-back is turgor pressure. When water leaves, the membrane peels away from the wall and the cell goes flaccid or plasmolysed.",
      ],
    },
    {
      id: "now.animal",
      section: "now",
      group: "wallstate",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["volume", "turgor"],
      when: (c) => c.p.wall === "animal",
      say: (c) => {
        const v = c.v("volume");
        if (v >= 1.35) return `An animal cell has no wall to push back. With water pressure of [[#drive]] it has swollen to [[#volume]] of its starting volume, and the membrane will burst (lysis) beyond roughly 135%.`;
        if (v <= 0.75) return `With water pressure of [[#drive]] driving water out, the animal cell has shrivelled to [[#volume]] of its starting volume and its membrane is crinkled (crenation).`;
        return `With no wall, the animal cell simply follows the water: it sits at [[#volume]] of its starting volume and has zero turgor support, so nothing stops it swelling further if the bath gets weaker.`;
      },
      unpack: () => [
        "An animal cell is just a membrane bag. Water entering stretches the membrane until it tears (lysis); water leaving collapses it (crenation). The model caps the display at 160%, but in reality there is no safe upper limit.",
      ],
    },
    {
      id: "now.pump",
      section: "now",
      weight: 0.8,
      order: 3,
      para: 1,
      entities: ["inside"],
      say: (c) =>
        c.p.pump > 0.05
          ? `The sodium pump is working at ${Math.round(c.p.pump * 100)}%, holding [[#inside]] of particles inside the cell instead of the 300 mOsm that the cell's own solutes would give.`
          : `The sodium pump is switched off, so the inside of the cell rests at [[#inside]] from its own solutes alone.`,
    },
    {
      id: "mech.water",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["drive", "outside", "inside"],
      say: (c) => {
        const d = c.v("drive");
        const side = d > 15 ? "inside" : d < -15 ? "in the bath" : "neither side clearly";
        return `Water always crosses toward the higher osmolarity. Here the higher total is ${side}, so the net movement of water goes with the sign of [[#drive]], not with the size of the cell.`;
      },
    },
    {
      id: "mech.salt",
      section: "drivers",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["outside"],
      say: (c) => {
        const saltPart = c.p.salt * 342;
        const sugarPart = c.p.sugar;
        if (saltPart < 1 && sugarPart < 1) return `No solute is loading the bath at the moment, so the outside osmolarity is close to zero ([[#outside]]) and water floods in from outside.`;
        return saltPart > sugarPart
          ? `Salt is doing most of the pulling on the bath side: every 1% of NaCl behaves like 342 mOsm, so the bath totals [[#outside]] even with modest salt.`
          : `Sugar is doing most of the pulling on the bath side here: at [[#outside]], the mM of sugar outweigh what the salt contributes.`;
      },
    },
    {
      id: "mech.wall",
      section: "drivers",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["volume", "turgor"],
      when: (c) => true,
      say: (c) =>
        c.p.wall === "plant"
          ? `The wall changes the outcome, not the direction. Water still enters whenever the inside is more concentrated, but the wall caps swelling near [[#volume]] and converts the push into turgor support ([[#turgor]]) instead of endless stretching.`
          : `Without a wall there is no push-back: volume can grow straight to [[#volume]] whenever the bath is weaker than the cell, and shrink further whenever it is stronger.`,
    },
    shapMove("volume", (id) => (id === "salt" ? "salt outside" : id === "sugar" ? "sugar outside" : id === "pump" ? "the sodium pump" : id === "wall" ? "the cell wall" : id)),
    {
      id: "claim.salt",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["volume"],
      say: (c) => `Add half a percent more salt to the bath and the cell volume would ${c.claim("salt-volume")}.`,
    },
    {
      id: "claim.sugar",
      section: "whatif",
      weight: 0.85,
      order: 2,
      para: 0,
      entities: ["volume"],
      say: (c) => `Raise the sugar outside by 200 mM and the cell volume would ${c.claim("sugar-volume")}.`,
    },
    {
      id: "claim.pump",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 0,
      entities: ["volume"],
      say: (c) => `Turn the sodium pump up by a quarter and the cell volume would ${c.claim("pump-volume")}.`,
    },
    {
      id: "claim.wall",
      section: "whatif",
      weight: 0.8,
      order: 4,
      para: 1,
      entities: ["volume"],
      when: (c) => c.p.wall === "plant",
      say: (c) => `Strip away the wall and the cell would take up more water: its volume would ${c.claim("wall-animal")}, reaching a value the wall forbids.`,
    },
  ],
  claims: [
    {
      id: "salt-volume",
      label: "Cell volume with extra salt",
      mod: (p) => ({ ...p, salt: Math.min(3.5, p.salt + 0.5) }),
      measure: (p, s) => s.volume,
      fmt: pct(0),
      why: (c) => (c.v("drive") < 0 ? "The bath is already saltier than the cell, so extra salt pulls even more water out." : "More salt raises the outside osmolarity, pulls water out of the cell and lowers its volume."),
    },
    {
      id: "sugar-volume",
      label: "Cell volume with more sugar",
      mod: (p) => ({ ...p, sugar: Math.min(800, p.sugar + 200) }),
      measure: (p, s) => s.volume,
      fmt: pct(0),
      why: (c) => (c.p.wall === "plant" ? "Sugar adds to outside osmolarity; water leaves until the wall stops mattering, so the cell loses volume and turgor." : "More sugar outside pulls water out through the membrane, shrinking the cell."),
    },
    {
      id: "pump-volume",
      label: "Cell volume with a stronger pump",
      mod: (p) => ({ ...p, pump: Math.min(1, p.pump + 0.25) }),
      measure: (p, s) => s.volume,
      fmt: pct(0),
      why: (c) => (c.p.pump >= 0.999 ? "The pump is already at full power, so this change moves nothing." : "More pump activity holds more solute inside, which draws water in and raises volume (up to the wall's limit)."),
    },
    {
      id: "wall-animal",
      label: "Cell volume without a wall",
      mod: (p) => ({ ...p, wall: "animal" }),
      measure: (p, s) => s.volume,
      fmt: pct(0),
      why: () => "A plant wall limits swelling; without it, the same inward water pressure stretches the membrane much further.",
    },
  ],
  scenarios: [
    {
      id: "distilled",
      label: "Distilled water",
      hint: "Wash all the solute out of the bath",
      mod: (p) => ({ ...p, salt: 0, sugar: 0 }),
      predict: [
        {
          id: "d-vol",
          q: "The bath becomes pure water. What happens to this cell's volume?",
          entity: "volume",
          opts: dirOpts(0.01, { up: "Swells, then the wall limits it", down: "Shrinks", flat: "Stays about the same" }),
          why: (c) =>
            c.p.wall === "plant"
              ? `Pure water has the lowest possible osmolarity (0 vs inside at [[#inside]]). Water enters and the wall limits the stretch, pushing turgor to [[#turgor]].`
              : `Pure water pulls water in hard (inside [[#inside]], outside 0). With no wall the animal cell swells to [[#volume]] and is at risk of lysis.`,
        },
      ],
    },
    {
      id: "seawater",
      label: "Sea water",
      hint: "Raise salt outside to 3.5%",
      mod: (p) => ({ ...p, salt: 3.5 }),
      predict: [
        {
          id: "sea-vol",
          q: "A plant cell is placed in sea water. What happens to its volume?",
          entity: "volume",
          opts: dirOpts(0.01, { up: "Swells", down: "Shrinks and may plasmolyse", flat: "Stays about the same" }),
          why: () => "Sea water is far saltier than the cell interior, so osmosis pulls water out. The wall cannot push back outward against a shrinking cell, so volume falls and the membrane can peel away (plasmolysis).",
        },
      ],
    },
    {
      id: "pump-off",
      label: "Stop the pump",
      hint: "Set sodium pump activity to 0%",
      mod: (p) => ({ ...p, pump: 0 }),
      predict: [
        {
          id: "po-in",
          q: "The sodium pump is switched off. What happens to the osmolarity inside the cell?",
          entity: "inside",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays the same" }),
          why: () => "The pump was adding solute inside; with it off the inside falls back to 300 mOsm from the cell's own solutes.",
        },
        {
          id: "po-vol",
          q: "And what happens to the cell's volume?",
          entity: "volume",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays the same" }),
          why: (c) => `Inside osmolarity drops to [[#inside]], so there is less pull for water to enter; volume settles at [[#volume]].`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "osmosis",
      title: "Osmosis and water potential",
      source: "Past Graph model note",
      gist: "Water crosses a selectively permeable membrane toward the side with more dissolved particles.",
      detail:
        "This model adds up osmolarity on each side: outside = 342 mOsm per 1% salt + 1 mOsm per mM sugar; inside = 300 mOsm + up to 60 mOsm from the pump. Water drive = inside − outside. Positive values mean water is pulled into the cell.",
      worked: (c) =>
        `Worked with the current sliders: outside is ${c.f("outside")} and inside is ${c.f("inside")}. Subtracting gives ${c.f("drive")} of water pressure, which puts the cell at ${c.f("volume")} volume.`,
      liveIds: ["outside", "inside", "drive", "volume"],
    }),
    noteImport({
      id: "turgor",
      title: "Turgor and the plant cell wall",
      source: "Past Graph model note",
      gist: "A plant cell wall stretches a little and then pushes back; that push is turgor pressure.",
      detail:
        "In the model a plant cell's volume is capped at a 12% increase over its start, and turgor support rises with positive water drive up to 100%. An animal cell has zero wall and can swell to 160% before lysis is flagged.",
      worked: (c) =>
        `Current reading: wall type is ${c.p.wall === "plant" ? "plant" : "animal"}, volume is ${c.f("volume")} and turgor support is ${c.f("turgor")}. ${c.p.wall === "plant" ? "With a wall, extra water becomes pressure rather than endless swelling." : "With no wall, all of the inward drive becomes swelling."}`,
      liveIds: ["volume", "turgor"],
    }),
  ],
  artifact: (s, c) => {
    // Bespoke cell diagram: bath, cell, particles, flow arrows, volume scale.
    const W = 420;
    const H = 250;
    const prims: any[] = [];
    // bath card
    prims.push(prim.rect(12, 14, 396, 196, { rx: 18, fill: C.paper, stroke: C.hair, sw: 1 }));
    prims.push(prim.text(24, 34, "bath outside", { size: 10, fill: C.muted, weight: 700 }));
    prims.push(prim.text(396, 34, `${Math.round(s.outside)} mOsm`, { size: 11, fill: C.ink, weight: 700, anchor: "end", mono: true }));
    // cell geometry
    const cx = 208;
    const cy = 114;
    const scale = Math.pow(Math.max(0.55, Math.min(1.6, s.volume)), 0.6);
    if (c.p.wall === "plant") {
      const w = 156 * scale;
      const h = 116 * scale;
      prims.push(prim.rect(cx - w / 2, cy - h / 2, w, h, { rx: 26, fill: C.leaf, opacity: 0.42, stroke: C.ink, sw: 4 }));
      prims.push(prim.rect(cx - w / 2 + 8, cy - h / 2 + 8, w - 16, h - 16, { rx: 20, fill: C.card, stroke: C.zest, sw: 2, opacity: 0.96 }));
      // vacuole hint
      prims.push(prim.circle(cx - 6, cy, Math.min(34 * scale, w / 2 - 16), { fill: C.sky, opacity: 0.12, stroke: C.sky, sw: 1.2 }));
      prims.push(prim.circle(cx + w / 2 - 34, cy - h / 2 + 32, 10, { fill: C.zest, opacity: 0.5, stroke: C.ink, sw: 1.2 }));
    } else {
      const r = 62 * scale;
      prims.push(prim.circle(cx, cy, r, { fill: C.card, stroke: C.zest, sw: 3 }));
      prims.push(prim.circle(cx, cy, r * 0.68, { fill: C.sky, opacity: 0.12, stroke: C.sky, sw: 1.2 }));
      prims.push(prim.circle(cx + r * 0.25, cy - r * 0.3, r * 0.2, { fill: C.zest, opacity: 0.5, stroke: C.ink, sw: 1.2 }));
    }
    // particles: deterministic clusters from osmolarity (visual hint only)
    const seedDots = (count: number, x0: number, y0: number, x1: number, y1: number, skip?: (x: number, y: number) => boolean) => {
      const cols = [C.ink, C.teal, C.rose];
      for (let i = 0; i < count; i++) {
        const a = i * 2.399963;
        const fx = (Math.sin(a * 1.7 + i) + 1) / 2;
        const fy = (Math.cos(a * 2.3 + i * 1.1) + 1) / 2;
        const x = x0 + fx * (x1 - x0);
        const y = y0 + fy * (y1 - y0);
        if (skip && skip(x, y)) continue;
        prims.push(prim.circle(x, y, 1.8, { fill: cols[i % 3], opacity: 0.55 }));
      }
    };
    const outsideN = Math.max(2, Math.min(46, Math.round(s.outside / 24)));
    const insideN = Math.max(4, Math.min(26, Math.round(s.inside / 24)));
    seedDots(outsideN, 20, 46, 400, 196);
    seedDots(insideN, cx - 38, cy - 32, cx + 38, cy + 32);
    // water arrows
    const d = s.drive;
    const dir = d >= 0 ? 1 : -1;
    const mag = Math.max(1, Math.min(4, Math.round(Math.abs(d) / 45) + (Math.abs(d) > 8 ? 1 : 0)));
    for (let i = 0; i < mag; i++) {
      const y = cy - 24 + i * 14;
      const xa = dir > 0 ? 98 + i * 6 : 318 - i * 6;
      const xb = dir > 0 ? 142 + i * 6 : 274 - i * 6;
      prims.push(prim.line(xa, y, xb, y, { stroke: C.sky, sw: 2.4, dash: "5 4" }));
      prims.push(prim.path(`M ${xb} ${y} l ${dir > 0 ? -7 : 7} -4 v 8 z`, { fill: C.sky }));
    }
    // labels
    prims.push(prim.text(24, 232, `inside ${Math.round(s.inside)} mOsm`, { size: 11, fill: C.ink, weight: 700 }));
    prims.push(prim.text(208, 232, `volume ${Math.round(s.volume * 100)}%`, { size: 11, fill: C.ink, weight: 700, anchor: "middle", mono: true }));
    prims.push(prim.text(396, 232, `turgor ${Math.round(s.turgor * 100)}% · ${c.p.wall}`, { size: 11, fill: C.ink, weight: 700, anchor: "end" }));
    return scene(W, H, prims, { title: "Cell in a bath", table: tableOf(c, ["outside", "inside", "drive", "volume", "turgor"]) });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Enzyme activity (cellular processes)                             */
/* ------------------------------------------------------------------ */
const enzymeActivity = defineDoc({
  slug: "enzyme-activity",
  title: "How fast an enzyme works",
  subject: "biology",
  topic: "cellular-processes",
  subtitle: "Temperature, pH and substrate concentration against one model enzyme",
  blurb: "Find the optimum, then watch heat and acid bend the rate curve.",
  about:
    "A teaching model of a single enzyme with an optimum near 40°C and pH 7.2. Below the optimum, warmer molecules collide more often; far above it, the enzyme loses its shape. pH changes the active site, and substrate saturation follows a simple Michaelis–Menten curve (Km = 25 model units).",
  params: {
    temp: P.num("Temperature", 37, 0, 90, 1, (v) => `${v.toFixed(0)}°C`),
    ph: P.num("pH", 7, 0, 14, 0.1, (v) => v.toFixed(1)),
    conc: P.num("Substrate concentration", 50, 0, 100, 5, (v) => `${v.toFixed(0)} units`),
  },
  model: (p) => {
    const arr = p.temp <= 40 ? Math.exp(-Math.pow((p.temp - 40) / 15, 2)) : Math.exp(-Math.pow((p.temp - 40) / 8, 2));
    const ph = Math.exp(-Math.pow((p.ph - 7.2) / 1.7, 2));
    const sub = p.conc / (25 + p.conc);
    const active = Math.max(0, Math.min(100, 100 - Math.max(0, p.temp - 40) * 2.5));
    return {
      rate: 100 * arr * ph * sub,
      active,
      tempFit: 100 * arr,
      phFit: 100 * ph,
      subFit: 100 * sub,
    };
  },
  entities: {
    rate: { label: "the reaction rate", fmt: fixedPct(0) },
    active: { label: "the active enzyme", fmt: fixedPct(0) },
    tempFit: { label: "the temperature fit", fmt: fixedPct(0) },
    phFit: { label: "the pH fit", fmt: fixedPct(0) },
    subFit: { label: "the substrate fit", fmt: fixedPct(0) },
  },
  naive: ["rate", "active", "tempFit", "phFit", "subFit"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["rate"],
      entities: ["rate", "active", "tempFit", "phFit", "subFit"],
      say: (c) =>
        `The enzyme is running at [[#rate]] of its theoretical maximum. Of that, shape still gives a temperature fit of [[#tempFit]], the pH fit is [[#phFit]] and substrate saturation is [[#subFit]]; [[#active]] of the enzyme remains folded.`,
    },
    {
      id: "now.limit",
      section: "now",
      weight: 1.2,
      order: 2,
      para: 0,
      entities: ["rate"],
      say: (c) => {
        const fits: [string, number, string][] = [
          ["tempFit", c.v("tempFit"), "temperature"],
          ["phFit", c.v("phFit"), "pH"],
          ["subFit", c.v("subFit"), "substrate supply"],
        ];
        fits.sort((a, b) => a[1] - b[1]);
        const lim = fits[0];
        const val = lim[1];
        if (val > 92) return `All three factors are near their ceiling, so the enzyme is close to working as fast as this model allows.`;
        if (val < 35) return `[[${lim[0]}|${c.cfg.entities[lim[0]].label}]] is the bottleneck: at [[#${lim[0]}]] it takes the biggest bite out of the rate. Change ${lim[2]} first and the rest will look different.`;
        return `The tightest constraint right now is [[${lim[0]}|${c.cfg.entities[lim[0]].label}]] at [[#${lim[0]}]]. The other factors are giving more room, so they are not what is holding the rate back.`;
      },
    },
    {
      id: "now.temp",
      section: "now",
      weight: 1.05,
      order: 3,
      para: 1,
      entities: ["tempFit", "active"],
      say: (c) => {
        if (c.p.temp > 52) return `The temperature reading is well past the model optimum of 40°C. Heat is breaking the enzyme's folds: only [[#active]] of it is still active, and the temperature fit has collapsed to [[#tempFit]].`;
        if (c.p.temp < 24) return `At this temperature molecules move sluggishly, so collisions between enzyme and substrate are rare. The temperature fit is only [[#tempFit]], even though [[#active]] of the enzyme is still folded.`;
        if (c.p.temp > 44) return `Just past the optimum, the rate falls quickly because denaturation has begun: [[#active]] of the enzyme is still active and the temperature fit is [[#tempFit]].`;
        return `The temperature is in the productive zone near the model optimum. Molecules collide often enough to keep the temperature fit at [[#tempFit]], with [[#active]] of the enzyme still folded.`;
      },
    },
    {
      id: "mech.collision",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["tempFit", "active"],
      say: (c) =>
        `Up to about 40°C, extra heat gives molecules more kinetic energy, so successful collisions become more frequent. Past that point the same heat shakes the active site out of shape (denaturation); that irreversible loss of shape is why the rate drops so steeply.`,
    },
    {
      id: "mech.ph",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["phFit"],
      say: (c) =>
        c.v("phFit") > 75
          ? `Around the model optimum of pH 7.2 the charged groups in the active site keep their correct shape, so the pH fit is [[#phFit]].`
          : `Away from pH 7.2, extra hydrogen or hydroxide ions change the charges that hold the active site in shape. The pH fit falls to [[#phFit]], slowing the reaction without necessarily unfolding the whole enzyme.`,
    },
    {
      id: "mech.substrate",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["subFit"],
      say: (c) =>
        c.p.conc >= 80
          ? `Substrate is plentiful: the substrate fit has levelled off at [[#subFit]]. Almost every active site is busy, so adding more substrate can only help a little.`
          : c.p.conc <= 15
            ? `Substrate is scarce: the substrate fit is only [[#subFit]]. Most active sites are waiting empty, so adding substrate speeds things up almost in proportion.`
            : `Substrate saturation sits at [[#subFit]]. Each increase in concentration finds fewer empty active sites, so the gain per extra unit gets smaller.`,
    },
    shapMove("rate", (id) => (id === "temp" ? "temperature" : id === "ph" ? "pH" : id === "conc" ? "substrate concentration" : id)),
    {
      id: "claim.temp",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["rate"],
      say: (c) => `Raise the temperature by 10°C and the reaction rate would ${c.claim("temp-up")}.`,
    },
    {
      id: "claim.ph",
      section: "whatif",
      weight: 0.85,
      order: 2,
      para: 0,
      entities: ["rate"],
      say: (c) => `Move the pH by 1.5 units toward the alkaline side and the rate would ${c.claim("ph-up")}.`,
    },
    {
      id: "claim.sub",
      section: "whatif",
      weight: 0.8,
      order: 3,
      para: 0,
      entities: ["rate"],
      say: (c) => `Add another 25 units of substrate and the rate would ${c.claim("sub-up")}.`,
    },
    {
      id: "claim.boil",
      section: "whatif",
      weight: 0.85,
      order: 4,
      para: 1,
      entities: ["active"],
      say: (c) => `Hold the enzyme at 90°C and the share still active would ${c.claim("boil")}.`,
    },
  ],
  claims: [
    {
      id: "temp-up",
      label: "Reaction rate 10°C hotter",
      mod: (p) => ({ ...p, temp: Math.min(90, p.temp + 10) }),
      measure: (p, s) => s.rate,
      fmt: fixedPct(0),
      why: (c) => (c.p.temp >= 80 ? "The temperature is already at the top of the range." : c.p.temp >= 40 ? "Above the optimum, heating causes denaturation faster than it speeds collisions, so the rate falls." : "Below the optimum, heating increases collisions between enzyme and substrate, so the rate rises — until the optimum is crossed."),
    },
    {
      id: "ph-up",
      label: "Reaction rate at higher pH",
      mod: (p) => ({ ...p, ph: Math.min(14, p.ph + 1.5) }),
      measure: (p, s) => s.rate,
      fmt: fixedPct(0),
      why: (c) => (c.p.ph >= 7.2 ? "The pH is already at or above the model optimum of 7.2, so pushing it higher distorts the active site and lowers the rate." : "The pH is below the optimum, so moving toward 7.2 improves the fit of the active site and raises the rate."),
    },
    {
      id: "sub-up",
      label: "Reaction rate with more substrate",
      mod: (p) => ({ ...p, conc: Math.min(100, p.conc + 25) }),
      measure: (p, s) => s.rate,
      fmt: fixedPct(0),
      why: (c) => (c.p.conc >= 99 ? "Substrate is already at the top of the model range." : c.p.conc >= 60 ? "Active sites are already mostly occupied, so extra substrate produces a small rise in rate." : "More substrate finds more empty active sites, so the rate rises noticeably."),
    },
    {
      id: "boil",
      label: "Active enzyme at 90°C",
      mod: (p) => ({ ...p, temp: 90 }),
      measure: (p, s) => s.active,
      fmt: fixedPct(0),
      words: { up: "increase", down: "collapse", flat: "hold steady" },
      why: () => "At 90°C the model's enzyme is fully denatured: heat has destroyed the shape of the active site, so none of it remains active.",
    },
  ],
  scenarios: [
    {
      id: "heat",
      label: "Heat to 60°C",
      hint: "Push the enzyme far past its optimum",
      mod: (p) => ({ ...p, temp: 60 }),
      predict: [
        {
          id: "heat-rate",
          q: "The enzyme is heated to 60°C. What happens to the reaction rate?",
          entity: "rate",
          opts: dirOpts(0.02, { up: "Rises, because molecules move faster", down: "Falls, because the enzyme denatures", flat: "Stays about the same" }),
          why: () => "Way above the optimum, the extra heat breaks the weak bonds holding the enzyme's shape. Denaturation removes working enzyme faster than extra collisions can help.",
        },
        {
          id: "heat-active",
          q: "And how much enzyme is still folded at 60°C?",
          entity: "active",
          opts: dirOpts(0.05, { up: "More than before", down: "Less than before", flat: "About the same" }),
          why: () => "Heat unfolds the enzyme. In the model the folded share falls steadily above 40°C.",
        },
      ],
    },
    {
      id: "acid",
      label: "Acid bath (pH 3)",
      hint: "Drop the pH to 3",
      mod: (p) => ({ ...p, ph: 3 }),
      predict: [
        {
          id: "acid-fit",
          q: "The pH drops to 3. What happens to the pH fit of the enzyme?",
          entity: "phFit",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays the same" }),
          why: () => "pH 3 is far from the model optimum of 7.2, so the active site's charges are wrong and the pH fit collapses.",
        },
      ],
    },
    {
      id: "double",
      label: "Double the substrate",
      hint: "Raise substrate concentration to 100 units",
      mod: (p) => ({ ...p, conc: 100 }),
      predict: [
        {
          id: "double-rate",
          q: "Substrate is doubled. What happens to the reaction rate?",
          entity: "rate",
          opts: dirOpts(0.02, { up: "Rises a little", down: "Falls", flat: "Stays exactly the same" }),
          why: (c) => `Near saturation the curve flattens: substrate fit moves to [[#subFit]], so the rate rises less than in proportion to the extra substrate.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "optimum",
      title: "Optimum temperature and denaturation",
      source: "Past Graph model note",
      gist: "Enzyme activity peaks at an optimum temperature, then falls sharply as the enzyme denatures.",
      detail:
        "This model uses an optimum of 40°C: below it, rate rises with temperature (Gaussian width 15°C); above it, the fall is steeper (width 8°C). Folded enzyme (%) is 100 up to 40°C, then drops 2.5 points for every extra degree.",
      worked: (c) =>
        `At the chosen temperature the temperature fit is ${c.f("tempFit")} and ${c.f("active")} of the enzyme is still folded. ${c.p.temp > 40 ? "Because the temperature is above 40°C, heat denaturation is eating into the rate." : "Because the temperature is at or below 40°C, warming further speeds the reaction up."}`,
      liveIds: ["tempFit", "active", "rate"],
    }),
    noteImport({
      id: "saturation",
      title: "Substrate saturation",
      source: "Past Graph model note",
      gist: "At low substrate concentration rate rises almost linearly; at high concentration active sites are saturated.",
      detail:
        "The substrate fit is c/(Km + c) with Km = 25 model units, so at 25 units it is 50%, at 50 units 67% and at 100 units 80%. The full rate multiplies the temperature fit, pH fit and substrate fit.",
      worked: (c) =>
        `With substrate at ${c.p.conc} units the substrate fit is ${c.f("subFit")}; the remaining gap is set by [[#tempFit]] and [[#phFit]].`,
      liveIds: ["subFit", "phFit", "rate"],
    }),
  ],
  artifact: (s, c) => {
    const pts = sample((x) => 100 * (x <= 40 ? Math.exp(-Math.pow((x - 40) / 15, 2)) : Math.exp(-Math.pow((x - 40) / 8, 2))) * (c.v("phFit") / 100) * (c.v("subFit") / 100), 0, 90, 90);
    return plotScene({
      title: "Rate against temperature at the current pH and substrate",
      x: { min: 0, max: 90 },
      y: { min: 0, max: 100 },
      xLabel: "temperature (°C)",
      yLabel: "rate (% of max)",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => v.toFixed(0),
      series: [{ points: pts, color: C.zest, width: 2.6 }],
      markers: [{ x: c.p.temp, y: s.rate, color: C.ink, r: 5, label: `now ${c.f("rate")}`, side: "t" }],
      guides: [{ axis: "x", at: 40, label: "optimum 40°C", color: C.muted }],
      handles: [{ x: c.p.temp, y: s.rate, param: "temp", label: "Temperature", min: 0, max: 90, step: 1, fmt: (v) => `${v.toFixed(0)}°C` }],
      table: tableOf(c, ["rate", "active", "tempFit", "phFit", "subFit"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 3. Population growth (ecology)                                      */
/* ------------------------------------------------------------------ */
const populationGrowth = defineDoc({
  slug: "population-growth",
  title: "A population meeting its ceiling",
  subject: "biology",
  topic: "ecology",
  subtitle: "Logistic growth: why the fastest growth happens at half the carrying capacity",
  blurb: "Set births, carrying capacity and time, then watch growth slow as crowding bites.",
  about:
    "A logistic growth model. A population grows at rate r per head when small, but each individual's growth is scaled by the remaining room (1 − N/K). The yearly growth rate rN(1 − N/K) is largest exactly at N = K/2, so the steepest climb comes before the ceiling.",
  params: {
    n0: P.num("Starting population", 60, 10, 1000, 10, num(0)),
    r: P.num("Intrinsic growth rate", 0.45, 0.05, 0.9, 0.01, (v) => `${v.toFixed(2)} per year`),
    k: P.num("Carrying capacity", 1200, 200, 4000, 50, num(0)),
    t: P.num("Years run", 8, 0, 25, 1, (v) => `${v.toFixed(0)} yr`),
  },
  model: (p) => {
    const expo = ((p.k - p.n0) / p.n0) * Math.exp(-p.r * p.t);
    const population = p.k / (1 + expo);
    const growthRate = p.r * population * (1 - population / p.k);
    return {
      population,
      growthRate,
      perCapita: p.r * (1 - population / p.k),
      fill: population / p.k,
      maxGrowth: (p.r * p.k) / 4,
    };
  },
  entities: {
    population: { label: "the population", fmt: (v) => `${Math.round(v).toLocaleString("en-US")} individuals` },
    growthRate: { label: "the yearly growth", fmt: (v) => `${Math.round(v).toLocaleString("en-US")} per year` },
    perCapita: { label: "growth per head", fmt: (v) => `${(v * 100).toFixed(1)}% a year` },
    fill: { label: "how full the habitat is", fmt: pct(1) },
    maxGrowth: { label: "the fastest possible growth", fmt: (v) => `${Math.round(v).toLocaleString("en-US")} a year` },
  },
  naive: ["population", "growthRate", "fill", "maxGrowth"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["population", "growthRate"],
      entities: ["population", "growthRate", "perCapita", "fill"],
      say: (c) => {
        const g = c.v("growthRate");
        const phase = Math.abs(g) < Math.max(1, c.v("population") * 0.002) ? "has essentially stopped growing" : g > 0 ? "is still adding individuals" : "is losing individuals";
        return `After the chosen number of years the population stands at [[#population]] and ${phase} at [[#growthRate]]. Each individual has [[#perCapita]] of growth left on average, and the habitat is [[#fill]] full.`;
      },
    },
    {
      id: "now.phase",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["fill", "population"],
      say: (c) => {
        const f = c.v("fill");
        if (f < 0.22) return `The population is only [[#fill]] of carrying capacity, so it is still in the slow early phase where there is plenty of room.`;
        if (f < 0.78) return `At [[#fill]] of carrying capacity the population is in its steep phase. Room remains, so growth per head is still high enough to add individuals quickly.`;
        return `The habitat is [[#fill]] full. Growth has slowed because the remaining room is small, and the curve is flattening toward the ceiling.`;
      },
    },
    {
      id: "now.ceiling",
      section: "now",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["maxGrowth", "growthRate"],
      say: (c) =>
        c.v("maxGrowth") > 0
          ? `The fastest this population could ever grow is [[#maxGrowth]], reached when it is half-filling the habitat. Right now it is managing [[#growthRate]], so it is ${c.v("growthRate") > c.v("maxGrowth") * 0.95 ? "close to its peak rate" : "below its peak rate"}.`
          : `There is no growth at this carrying capacity, so the peak growth rate is zero too.`,
    },
    {
      id: "mech.logistic",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["perCapita", "fill"],
      say: (c) =>
        `Each head is held back by crowding. The model writes per-head growth as r × (1 − N/K): when the habitat is [[#fill]] full, only the remaining fraction of r is available, giving [[#perCapita]] a year.`,
    },
    {
      id: "mech.peak",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["maxGrowth"],
      say: () =>
        `Multiplying rN(1 − N/K) gives a parabola in N. It peaks at N = K/2, where half the habitat is still empty and the population is still large enough to add many individuals. Near zero or near K, the growth rate falls back to zero.`,
    },
    {
      id: "mech.time",
      section: "drivers",
      weight: 0.75,
      order: 3,
      para: 1,
      entities: ["population"],
      say: (c) =>
        `The curve is an S-shape: slow at first while numbers are small, steepest around half of carrying capacity, then flat as it approaches the ceiling. Here it has reached [[#population]].`,
    },
    shapMove("population", (id) => (id === "n0" ? "the starting population" : id === "r" ? "the growth rate" : id === "k" ? "carrying capacity" : id === "t" ? "the years run" : id)),
    {
      id: "claim.r",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["population"],
      say: (c) => `If reproduction got faster (r up by 0.1), the population at this time would ${c.claim("r-up")}.`,
    },
    {
      id: "claim.k",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["population"],
      say: (c) => `If the habitat could hold a quarter fewer individuals, the population would ${c.claim("k-down")}.`,
    },
    {
      id: "claim.growth",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["growthRate"],
      say: (c) => `Five years later, the yearly growth rate would ${c.claim("t-later")}.`,
    },
  ],
  claims: [
    {
      id: "r-up",
      label: "Population with faster growth",
      mod: (p) => ({ ...p, r: Math.min(0.9, p.r + 0.1) }),
      measure: (p, s) => s.population,
      fmt: (v) => `${Math.round(v).toLocaleString("en-US")} individuals`,
      why: (c) => (c.p.r >= 0.899 ? "The growth rate is already at the top of the model range." : "A larger intrinsic rate raises the logistic curve for every positive time, so the population is higher at the chosen year."),
    },
    {
      id: "k-down",
      label: "Population with less habitat",
      mod: (p) => ({ ...p, k: Math.max(200, p.k * 0.75) }),
      measure: (p, s) => s.population,
      fmt: (v) => `${Math.round(v).toLocaleString("en-US")} individuals`,
      why: () => "A lower carrying capacity lowers the ceiling the logistic curve approaches, so the population at any positive time is smaller.",
    },
    {
      id: "t-later",
      label: "Yearly growth five years later",
      mod: (p) => ({ ...p, t: Math.min(25, p.t + 5) }),
      measure: (p, s) => s.growthRate,
      fmt: (v) => `${Math.round(v).toLocaleString("en-US")} per year`,
      why: (c) => {
        const f = c.v("fill");
        if (c.p.t >= 24) return "The model's clock is already at the end of its 25-year range.";
        if (f < 0.5) return "While the population is still below half of carrying capacity, five more years of growth push it into the steeper zone, so yearly growth rises.";
        return "Past half of carrying capacity, crowding reduces the per-head rate faster than extra numbers add to it, so yearly growth falls.";
      },
    },
  ],
  scenarios: [
    {
      id: "habitat",
      label: "Habitat halved",
      hint: "Cut carrying capacity K in half",
      mod: (p) => ({ ...p, k: Math.max(200, p.k * 0.5) }),
      predict: [
        {
          id: "hab-pop",
          q: "Disease removes half the habitat's resources. What happens to the population at the chosen time?",
          entity: "population",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "The ceiling drops with the carrying capacity. With less room at every population size, the logistic curve settles lower.",
        },
        {
          id: "hab-fill",
          q: "And how full is the smaller habitat?",
          entity: "fill",
          opts: dirOpts(0.02, { up: "Filling a larger share", down: "Filling a smaller share", flat: "About the same share" }),
          why: () => "The population shrinks too, but the carrying capacity shrinks more, so the population ends up closer to (or above) its new ceiling.",
        },
      ],
    },
    {
      id: "faster",
      label: "Faster breeding",
      hint: "Raise r by 0.15 per year",
      mod: (p) => ({ ...p, r: Math.min(0.9, p.r + 0.15) }),
      predict: [
        {
          id: "fast-pop",
          q: "Breeding speeds up. What happens to the population after the chosen years?",
          entity: "population",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: () => "A higher intrinsic rate means the population climbs sooner and reaches higher numbers before crowding slows it.",
        },
      ],
    },
    {
      id: "later",
      label: "Ten years on",
      hint: "Advance the clock by a decade",
      mod: (p) => ({ ...p, t: Math.min(25, p.t + 10) }),
      predict: [
        {
          id: "later-pop",
          q: "Ten more years pass. What happens to the population?",
          entity: "population",
          opts: dirOpts(0.01, { up: "Grows further", down: "Falls", flat: "About the same" }),
          why: (c) => (c.v("fill") > 0.95 ? "It is already close to the carrying capacity, so a decade adds almost nothing." : "There is still room below carrying capacity, so the population keeps growing, though more slowly as it fills."),
        },
        {
          id: "later-growth",
          q: "And the yearly growth (individuals added per year)?",
          entity: "growthRate",
          opts: dirOpts(0.02, { up: "Higher than now", down: "Lower than now", flat: "About the same" }),
          why: (c) => (c.v("fill") < 0.5 ? "If the population is still below half full, moving toward half full raises the yearly growth rate." : "Past half full, the yearly growth rate is on its way down toward zero."),
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "logistic",
      title: "The logistic equation",
      source: "Past Graph model note",
      gist: "Logistic growth starts fast and slows as a population approaches its carrying capacity K.",
      detail:
        "N(t) = K / (1 + ((K − N₀)/N₀) e^(−rt)). Yearly growth is the derivative rN(1 − N/K), and per-head growth is r(1 − N/K). The curve is an S: slow, then steep around K/2, then flat.",
      worked: (c) => `With N₀ = ${c.p.n0}, r = ${c.p.r} and K = ${c.p.k}, after ${c.p.t} years N = ${c.f("population")} and the habitat is ${c.f("fill")} full.`,
      liveIds: ["population", "growthRate", "fill"],
    }),
    noteImport({
      id: "carrying",
      title: "Carrying capacity and limiting factors",
      source: "Past Graph model note",
      gist: "Carrying capacity is the population a habitat can sustain given food, space, water and waste.",
      detail:
        "In the model K is the ceiling. Growth rate in numbers is rN(1 − N/K); it reaches a maximum of rK/4 at N = K/2. Real populations can overshoot K and oscillate; this smooth version assumes immediate crowding feedback.",
      worked: (c) => `The fastest yearly growth this model allows is ${c.f("maxGrowth")}. At the current setting the population is adding ${c.f("growthRate")} a year.`,
      liveIds: ["maxGrowth", "growthRate", "fill"],
    }),
  ],
  artifact: (s, c) => {
    const k = c.p.k;
    const pts = sample((x) => k / (1 + ((k - c.p.n0) / c.p.n0) * Math.exp(-c.p.r * x)), 0, 25, 100);
    return plotScene({
      title: "Logistic growth curve",
      x: { min: 0, max: 25 },
      y: { min: 0, max: Math.max(k * 1.12, s.population * 1.05) },
      xLabel: "years",
      yLabel: "population",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(0)),
      series: [{ points: pts, color: C.teal, width: 2.6 }],
      guides: [{ axis: "y", at: k, label: "carrying capacity K", color: C.muted }],
      markers: [{ x: c.p.t, y: s.population, color: C.ink, r: 5, label: `${Math.round(s.population)} now`, side: "t" }],
      handles: [{ x: c.p.t, y: s.population, param: "t", label: "Years run", min: 0, max: 25, step: 1, fmt: (v) => `${v.toFixed(0)} yr` }],
      table: tableOf(c, ["population", "growthRate", "perCapita", "fill", "maxGrowth"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 4. Allele frequencies under selection (evolution)                   */
/* ------------------------------------------------------------------ */
const hardyWeinberg = defineDoc({
  slug: "hardy-weinberg",
  title: "Selection against a recessive allele",
  subject: "biology",
  topic: "evolution",
  subtitle: "Why a harmful recessive allele can hide for generations",
  blurb: "Turn selection up or off and watch allele and genotype frequencies shift.",
  about:
    "A one-locus population-genetics model. In each generation genotypes appear in Hardy–Weinberg proportions (p², 2pq, q²). Recessive homozygotes aa then survive with probability 1 − s while AA and Aa survive equally, giving q′ = q(1 − sq) / (1 − sq²). With s = 0 the frequencies do not move.",
  params: {
    p0: P.num("Starting frequency of A", 0.5, 0.02, 0.98, 0.01, (v) => `${(v * 100).toFixed(0)}%`),
    s: P.num("Selection against aa", 0, 0, 1, 0.02, (v) => `${(v * 100).toFixed(0)}%`),
    gens: P.num("Generations", 12, 0, 60, 1, (v) => `${v.toFixed(0)} gen`),
  },
  model: (p) => {
    let q = 1 - p.p0;
    for (let i = 0; i < Math.round(p.gens); i++) {
      const denom = 1 - p.s * q * q;
      q = denom > 1e-12 ? (q * (1 - p.s * q)) / denom : 0;
    }
    const pp = 1 - q;
    return {
      q,
      p: pp,
      carriers: 2 * pp * q,
      affected: q * q,
      shift: (pp - p.p0) * 100,
    };
  },
  entities: {
    q: { label: "the recessive allele frequency", fmt: pct(1) },
    p: { label: "the dominant allele frequency", fmt: pct(1) },
    carriers: { label: "the carrier share", fmt: pct(1) },
    affected: { label: "the recessive phenotype share", fmt: pct(1) },
    shift: { label: "the change in A", fmt: (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} points` },
  },
  naive: ["p", "q", "carriers", "affected"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["q", "affected"],
      entities: ["p", "q", "carriers", "affected"],
      say: (c) =>
        `At the chosen generation, allele A is at [[#p]] and allele a at [[#q]]. The recessive homozygotes aa make up [[#affected]] of the population, while carriers (Aa) make up [[#carriers]].`,
    },
    {
      id: "now.selection",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["shift", "p"],
      say: (c) => {
        if (c.p.s <= 0.001) return `Selection is switched off, so allele frequencies do not move at all: [[#p]] stays where it started. This is the Hardy–Weinberg null model in action.`;
        return c.v("shift") > 0.02
          ? `Because aa individuals leave fewer offspring, the a allele is being removed each generation. A has moved [[#shift]] from where it started.`
          : c.p.gens < 1
            ? `No generations have passed yet, so the starting frequencies are unchanged ([[#shift]]).`
            : `Selection is acting against aa, but at this reading A has moved only [[#shift]] — when a is common, response is faster than when it is rare.`;
      },
    },
    {
      id: "now.hiding",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["carriers", "affected"],
      say: (c) =>
        `Most copies of a recessive allele can sit unseen in heterozygotes: carriers are [[#carriers]] of the population while affected homozygotes are [[#affected]]. Selection only sees the affected individuals, so it cannot remove the hidden copies directly.`,
    },
    {
      id: "mech.hw",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["p", "q"],
      say: () =>
        `With random mating, genotype frequencies follow the allele frequencies: AA = p², Aa = 2pq and aa = q². That bookkeeping alone keeps allele frequencies constant from one generation to the next when no selection, migration or drift acts.`,
    },
    {
      id: "mech.response",
      section: "drivers",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["q", "affected"],
      say: (c) => {
        const q = c.v("q");
        if (c.p.s <= 0.001) return `There is nothing to respond to while selection is zero: [[#q]] for a stays put generation after generation.`;
        if (q > 0.6) return `When the recessive allele is common, many aa individuals appear ([[#affected]]), so selection removes a large share each generation and A climbs quickly at first.`;
        if (q > 0.15) return `At intermediate frequency ([[#q]]) selection still removes aa individuals each generation, but the response per generation is smaller than at the start.`;
        return `When a is rare ([[#q]]), almost all of its copies are in carriers rather than aa homozygotes ([[#affected]]). Selection barely touches carriers, so further change becomes very slow — even though the allele is harmful.`;
      },
    },
    shapMove("q", (id) => (id === "p0" ? "the starting frequency" : id === "s" ? "selection against aa" : id === "gens" ? "the generations run" : id)),
    {
      id: "claim.sel",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["p"],
      say: (c) => `If selection against aa got stronger by 0.3, the frequency of A would ${c.claim("select-up")}.`,
    },
    {
      id: "claim.time",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["p"],
      say: (c) => `Ten generations later, allele A would ${c.claim("time-up")}.`,
    },
    {
      id: "claim.off",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["p"],
      say: (c) => `If selection stopped completely, allele A would ${c.claim("off-p")} (the change comes from removing selection, not from a new mutation).`,
    },
  ],
  claims: [
    {
      id: "select-up",
      label: "Allele A frequency with stronger selection",
      mod: (p) => ({ ...p, s: Math.min(1, p.s + 0.3) }),
      measure: (p, s) => s.p,
      fmt: pct(1),
      why: (c) => (c.p.s >= 0.999 ? "Selection is already at 100% against aa." : c.p.gens < 1 ? "With zero generations, no selection has had time to act." : "Stronger selection against recessive homozygotes removes more a alleles each generation, so A ends higher."),
    },
    {
      id: "time-up",
      label: "Allele A frequency ten generations later",
      mod: (p) => ({ ...p, gens: Math.min(60, p.gens + 10) }),
      measure: (p, s) => s.p,
      fmt: pct(1),
      why: (c) => (c.p.s <= 0.001 ? "With selection off, Hardy–Weinberg proportions keep the allele frequency exactly constant, so ten more generations change nothing." : c.p.gens >= 59 ? "The generation counter is already at the model's maximum of 60." : "While selection removes recessive homozygotes, each extra generation nudges A upward — quickly at first, then more slowly as a becomes rare."),
    },
    {
      id: "off-p",
      label: "Allele A frequency with selection removed",
      mod: (p) => ({ ...p, s: 0 }),
      measure: (p, s) => s.p,
      fmt: pct(1),
      why: (c) => (c.p.s <= 0.001 ? "Selection is already off, so nothing changes." : c.p.gens < 1 ? "No generations have passed, so p is still at its starting value." : "Selection was pushing A up across these generations. Without it, the starting frequencies would have stayed put, so A is lower than it is now."),
    },
  ],
  scenarios: [
    {
      id: "strong",
      label: "Strong selection",
      hint: "Set selection against aa to 60%",
      mod: (p) => ({ ...p, s: 0.6 }),
      predict: [
        {
          id: "strong-q",
          q: "Selection against aa becomes strong. What happens to the recessive allele frequency at this generation count?",
          entity: "q",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "More aa individuals die before reproducing, removing a alleles from the gene pool, so q falls (unless no generations have run).",
        },
        {
          id: "strong-a",
          q: "And the recessive phenotype share (aa)?",
          entity: "affected",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "The share of aa falls both because q falls and because q is squared in q².",
        },
      ],
    },
    {
      id: "noselect",
      label: "Selection off",
      hint: "Set selection against aa to 0%",
      mod: (p) => ({ ...p, s: 0 }),
      predict: [
        {
          id: "noselect-p",
          q: "Selection is removed. What happens to allele frequencies over these generations?",
          entity: "p",
          opts: dirOpts(0.002, { up: "A rises", down: "A falls", flat: "No change at all" }),
          why: () => "With no selection (and no drift in this model), Hardy–Weinberg proportions reproduce the same allele frequencies every generation.",
        },
      ],
    },
    {
      id: "rare",
      label: "Start A rare",
      hint: "Start with A at 10% instead of the current setting",
      mod: (p) => ({ ...p, p0: 0.1 }),
      predict: [
        {
          id: "rare-a",
          q: "Starting from a low frequency of A, what happens to the recessive allele frequency at this generation count?",
          entity: "q",
          opts: dirOpts(0.005, { up: "Higher than now", down: "Lower than now", flat: "About the same" }),
          why: () => "Starting with A at 10% means a starts at 90%, so q is higher than before selection has had much time to erode it.",
        },
        {
          id: "rare-dom",
          q: "And the recessive phenotype share?",
          entity: "affected",
          opts: dirOpts(0.01, { up: "Higher than now", down: "Lower than now", flat: "About the same" }),
          why: () => "Recessive homozygotes are q², so a higher q raises the affected share sharply.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "hw",
      title: "Hardy–Weinberg proportions",
      source: "Standard population-genetics result",
      gist: "With random mating and no evolutionary forces, p² + 2pq + q² = 1 and allele frequencies stay constant.",
      detail:
        "p is the frequency of A and q = 1 − p is the frequency of a. Genotypes AA, Aa and aa appear at p², 2pq and q². If nothing changes fitness, each generation simply reshuffles the same allele copies, so p and q do not move.",
      worked: (c) => `At this reading p = ${c.f("p")} and q = ${c.f("q")}, giving carriers 2pq = ${c.f("carriers")} and recessive homozygotes q² = ${c.f("affected")}.`,
      liveIds: ["p", "q", "carriers", "affected"],
    }),
    noteImport({
      id: "selection",
      title: "Selection against a recessive phenotype",
      source: "Past Graph model note",
      gist: "Selection can only remove the a alleles that appear in aa individuals; copies hidden in carriers escape.",
      detail:
        "If aa individuals have fitness 1 − s while AA and Aa have fitness 1, mean fitness is 1 − s q² and next-generation q is q(1 − s q)/(1 − s q²). This is directional selection, not mutation or drift; the model has no random chance.",
      worked: (c) =>
        `Selection is ${(c.p.s * 100).toFixed(0)}% against aa. Over ${Math.round(c.p.gens)} generations it has moved A by ${c.f("shift")}. ${c.p.s > 0.01 && c.v("q") < 0.2 ? "Because a is now rare and mostly hidden in carriers, each further generation makes only a tiny difference." : "Each generation removes some a alleles from affected homozygotes."}`,
      liveIds: ["q", "affected", "shift"],
    }),
  ],
  artifact: (s, c) => {
    let q = 1 - c.p.p0;
    const pts: [number, number][] = [[0, 1 - q]];
    for (let i = 1; i <= 60; i++) {
      const denom = 1 - c.p.s * q * q;
      q = denom > 1e-12 ? (q * (1 - c.p.s * q)) / denom : 0;
      pts.push([i, 1 - q]);
    }
    return plotScene({
      title: "Frequency of allele A over generations",
      x: { min: 0, max: 60 },
      y: { min: 0, max: 1 },
      xLabel: "generations",
      yLabel: "frequency of A",
      xFmt: (v) => v.toFixed(0),
      yFmt: (v) => `${Math.round(v * 100)}%`,
      series: [{ points: pts, color: C.teal, width: 2.6 }],
      markers: [{ x: c.p.gens, y: s.p, color: C.ink, r: 5, label: `now ${c.f("p")}`, side: "t" }],
      handles: [{ x: c.p.gens, y: s.p, param: "gens", label: "Generations", min: 0, max: 60, step: 1, fmt: (v) => `${v.toFixed(0)} gen` }],
      table: tableOf(c, ["p", "q", "carriers", "affected", "shift"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 5. Monohybrid crosses (genetics)                                    */
/* ------------------------------------------------------------------ */
const CROSSES = ["AA", "Aa", "aa"];
const gA = (par: string) => (par === "AA" ? ["A", "A"] : par === "Aa" ? ["A", "a"] : ["a", "a"]);
function crossState(p1: string, p2: string) {
  const cells: string[] = [];
  for (const a of gA(p1)) for (const b of gA(p2)) cells.push(a + b === "AA" || a + b === "aa" ? a + b : "Aa");
  const n = cells.length || 1;
  const AA = cells.filter((x) => x === "AA").length / n;
  const Aa = cells.filter((x) => x === "Aa").length / n;
  const aa = cells.filter((x) => x === "aa").length / n;
  return { cells, AA, Aa, aa, dom: AA + Aa, rec: aa, carrier: Aa, alleleA: AA + Aa / 2 };
}

const punnettCross = defineDoc({
  slug: "punnett-cross",
  title: "A Punnett square, live",
  subject: "biology",
  topic: "genetics",
  subtitle: "Choose two parents and watch the gametes sort into genotype ratios",
  blurb: "Three single-gene crosses, one click apart — see where the 3:1 ratio comes from.",
  about:
    "Mendel's first law in a Punnett square. Each parent has two copies of one gene and passes one copy at random. The square lists all four equally likely fertilisations. AA and Aa show the dominant phenotype; only aa shows the recessive one.",
  params: {
    p1: P.opt("Parent 1", "Aa", CROSSES),
    p2: P.opt("Parent 2", "Aa", CROSSES),
  },
  model: (p) => crossState(p.p1, p.p2),
  entities: {
    dom: { label: "the dominant phenotype share", fmt: pct(0) },
    rec: { label: "the recessive phenotype share", fmt: pct(0) },
    carrier: { label: "the carrier share", fmt: pct(0) },
    AA: { label: "the AA share", fmt: pct(0) },
    alleleA: { label: "the frequency of allele A", fmt: pct(0) },
  },
  naive: ["dom", "rec", "carrier", "AA"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["dom"],
      entities: ["dom", "rec", "carrier", "AA", "alleleA"],
      say: (c) =>
        `Crossing ${c.p.p1} with ${c.p.p2}, the dominant phenotype appears in [[#dom]] of the four equally likely offspring, and the recessive phenotype in [[#rec]]. Carriers (Aa) make up [[#carrier]], AA homozygotes [[#AA]], and allele A has frequency [[#alleleA]] among the offspring.`,
    },
    {
      id: "now.read",
      section: "now",
      weight: 1.0,
      order: 2,
      para: 1,
      entities: ["dom", "rec"],
      say: (c) => {
        const r = c.v("rec");
        if (r <= 0.001) return `Every fertilisation gives at least one A, so no recessive offspring appear at all here (recessive share [[#rec]]). The recessive allele can still be carried silently by heterozygotes.`;
        if (r >= 0.999) return `Neither parent contributes an A, so every offspring is aa: the recessive phenotype is [[#rec]] and the dominant one never appears.`;
        if (Math.abs(r - 0.5) < 0.01) return `This is a 1:1 split: recessive offspring are [[#rec]] and dominant offspring [[#dom]]. A test cross against aa exposes the heterozygous parent's hidden allele.`;
        return `The recessive share is [[#rec]] and the dominant share [[#dom]], giving the classic ${Math.round(c.v("dom") / Math.max(0.001, r))}:1 ratio when both parents are heterozygous.`;
      },
    },
    {
      id: "mech.gametes",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["dom", "alleleA"],
      say: (c) => {
        const g1 = gA(c.p.p1);
        const g2 = gA(c.p.p2);
        return `Parent 1 (${c.p.p1}) puts ${g1[0]} and ${g1[1]} into its gametes; parent 2 (${c.p.p2}) puts ${g2[0]} and ${g2[1]}. Fertilisation pairs each gamete from one parent with each from the other, giving four equally likely boxes and an offspring A frequency of [[#alleleA]].`;
      },
    },
    {
      id: "mech.hidden",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["carrier", "rec"],
      say: (c) =>
        `Heterozygotes (Aa) look dominant but carry a recessive allele: [[#carrier]] of offspring here are carriers hidden behind the dominant phenotype. Only aa shows the recessive trait, which is why the recessive share ([[#rec]]) is smaller than the carrier share whenever A is present.`,
    },
    shapMove("dom", (id) => (id === "p1" ? "parent 1's genotype" : id === "p2" ? "parent 2's genotype" : id), 0.9),
    {
      id: "claim.p1",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["dom"],
      say: (c) => `If parent 1's genotype were changed to Aa, the dominant phenotype share would ${c.claim("p1-het")}.`,
    },
    {
      id: "claim.p2",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["rec"],
      say: (c) => `If parent 2's genotype were changed to AA, the recessive phenotype share would ${c.claim("p2-AA")}.`,
    },
    {
      id: "claim.both",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["carrier"],
      say: (c) => `If both parents were heterozygous (Aa × Aa), the carrier share would ${c.claim("both-het")}.`,
    },
  ],
  claims: [
    {
      id: "p1-het",
      label: "Dominant share if parent 1 is Aa",
      mod: (p) => ({ ...p, p1: "Aa" }),
      measure: (p, s) => s.dom,
      fmt: pct(0),
      why: (c) => (c.p.p1 === "Aa" ? "Parent 1 is already Aa, so nothing moves." : "Aa contributes both A and a. Whether the dominant share rises or falls depends on what parent 1 was before, but the square can be read directly."),
    },
    {
      id: "p2-AA",
      label: "Recessive share if parent 2 is AA",
      mod: (p) => ({ ...p, p2: "AA" }),
      measure: (p, s) => s.rec,
      fmt: pct(0),
      why: (c) => (c.p.p2 === "AA" ? "Parent 2 is already AA." : "AA can only pass A, so every offspring receives a dominant allele from parent 2 and the recessive phenotype disappears."),
    },
    {
      id: "both-het",
      label: "Carrier share for Aa × Aa",
      mod: (p) => ({ ...p, p1: "Aa", p2: "Aa" }),
      measure: (p, s) => s.carrier,
      fmt: pct(0),
      why: (c) => (c.p.p1 === "Aa" && c.p.p2 === "Aa" ? "Both parents are already heterozygous, so nothing moves." : "Aa × Aa puts two Aa boxes into the four-box square, so half of all offspring are carriers."),
    },
  ],
  scenarios: [
    {
      id: "testcross",
      label: "Test cross",
      hint: "Parent 1 becomes Aa, parent 2 becomes aa",
      mod: (p) => ({ ...p, p1: "Aa", p2: "aa" }),
      predict: [
        {
          id: "tc-rec",
          q: "A test cross (Aa × aa) is performed. What happens to the recessive phenotype share?",
          entity: "rec",
          opts: dirOpts(0.02, { up: "Rises to about half", down: "Falls", flat: "Stays about the same" }),
          why: () => "aa always passes a, while Aa passes a half the time. Half the offspring are aa, so the recessive share is 50% unless it was already higher.",
        },
        {
          id: "tc-dom",
          q: "And the dominant phenotype share?",
          entity: "dom",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls to about half", flat: "Stays the same" }),
          why: () => "With half the offspring aa, the other half are Aa. The dominant share matches the recessive share at 50%.",
        },
      ],
    },
    {
      id: "pure",
      label: "Pure-breeding dominant",
      hint: "Both parents become AA",
      mod: (p) => ({ ...p, p1: "AA", p2: "AA" }),
      predict: [
        {
          id: "pure-rec",
          q: "Both parents are AA. What happens to the recessive phenotype share?",
          entity: "rec",
          opts: levelOpts([
            { id: "zero", label: "Falls to zero", test: (after) => after < 0.01 },
            { id: "half", label: "Becomes half", test: (after) => Math.abs(after - 0.5) < 0.06 },
            { id: "all", label: "Becomes all", test: (after) => after > 0.95 },
            { id: "same", label: "Stays about the same", test: (after, d) => Math.abs(d) <= 0.02 && after >= 0.01 },
          ]),
          why: () => "AA only makes A gametes, so every box in the square is AA. No aa offspring can be produced.",
        },
        {
          id: "pure-dom",
          q: "And the dominant phenotype share?",
          entity: "dom",
          opts: levelOpts([
            { id: "all", label: "Rises to 100%", test: (after) => after > 0.99 },
            { id: "three", label: "Stays around 75%", test: (after) => Math.abs(after - 0.75) < 0.03 },
            { id: "half", label: "Stays around 50%", test: (after) => Math.abs(after - 0.5) < 0.03 },
            { id: "same", label: "Falls", test: (after, d) => d < -0.02 },
          ]),
          why: () => "Every offspring carries at least one A, so the dominant phenotype is universal.",
        },
      ],
    },
    {
      id: "back",
      label: "Both heterozygous",
      hint: "Aa × Aa",
      mod: (p) => ({ ...p, p1: "Aa", p2: "Aa" }),
      predict: [
        {
          id: "back-rec",
          q: "Aa × Aa. What share of offspring show the recessive phenotype?",
          entity: "rec",
          opts: levelOpts([
            { id: "quarter", label: "About one in four", test: (after) => Math.abs(after - 0.25) < 0.03 },
            { id: "half", label: "About half", test: (after) => Math.abs(after - 0.5) < 0.05 },
            { id: "none", label: "None", test: (after) => after < 0.01 },
            { id: "three", label: "About three in four", test: (after) => after > 0.7 },
          ]),
          why: () => "Only the aa box shows the recessive trait, one of four equally likely boxes. That gives the familiar 3:1 dominant-to-recessive ratio.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "mendel",
      title: "Mendel's law of segregation",
      source: "Standard genetics result",
      gist: "An organism carries two alleles for a gene and passes only one of them to each gamete, at random.",
      detail:
        "A monohybrid cross between two heterozygotes (Aa × Aa) gives AA : Aa : aa in the ratio 1 : 2 : 1, which collapses to a 3 : 1 phenotype ratio because AA and Aa look the same under complete dominance.",
      worked: (c) => `Here the cross is ${c.p.p1} × ${c.p.p2}: AA ${c.f("AA")}, carriers ${c.f("carrier")}, recessive phenotype ${c.f("rec")}.`,
      liveIds: ["dom", "rec", "carrier", "alleleA"],
    }),
    noteImport({
      id: "punnett",
      title: "Reading a Punnett square",
      source: "Past Graph model note",
      gist: "Write one parent's gametes across the top and the other's down the side; fill each box with the pair that meets.",
      detail:
        "Every box has probability 1/4 because each parent gives either allele with probability 1/2. Counting boxes gives genotype ratios directly. The square shows expected proportions, not the exact result of a small real family.",
      worked: (c) => `${c.p.p1} makes [${gA(c.p.p1).join(", ")}] gametes and ${c.p.p2} makes [${gA(c.p.p2).join(", ")}]; the four boxes read ${c.s.cells.join(", ")}.`,
      liveIds: ["dom", "rec", "carrier"],
    }),
  ],
  artifact: (s, c) => {
    const W = 420;
    const H = 264;
    const prims: any[] = [];
    const g1 = gA(c.p.p1);
    const g2 = gA(c.p.p2);
    const x0 = 116;
    const y0 = 58;
    const cellW = 78;
    const cellH = 52;
    const col = (geno: string) => (geno === "AA" ? C.leaf : geno === "Aa" ? "#f6e39a" : C.zestSoft);
    prims.push(prim.text(W / 2, 24, `${c.p.p1} × ${c.p.p2}`, { size: 16, anchor: "middle", weight: 700 }));
    // corner parents
    prims.push(prim.text(x0 - 26, y0 - 26, "eggs →", { size: 10, fill: C.muted, anchor: "middle", weight: 600 }));
    prims.push(prim.text(36, y0 + cellH + 16, "sperm ↓", { size: 10, fill: C.muted, weight: 600 }));
    // header gametes
    for (let j = 0; j < 2; j++) {
      prims.push(prim.rect(x0 + j * cellW, y0, cellW, 30, { rx: 10, fill: C.card, stroke: C.ink, sw: 1.2 }));
      prims.push(prim.text(x0 + j * cellW + cellW / 2, y0 + 20, g1[j], { size: 13, anchor: "middle", weight: 700, mono: true }));
    }
    for (let i = 0; i < 2; i++) {
      prims.push(prim.rect(x0 - 38, y0 + 30 + 8 + i * cellH, 34, cellH - 8, { rx: 10, fill: C.card, stroke: C.ink, sw: 1.2 }));
      prims.push(prim.text(x0 - 21, y0 + 30 + 8 + i * cellH + (cellH - 8) / 2 + 5, g2[i], { size: 13, anchor: "middle", weight: 700, mono: true }));
    }
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const geno = s.cells[i * 2 + j] || "Aa";
        const x = x0 + j * (cellW + 4);
        const y = y0 + 38 + i * (cellH + 4);
        prims.push(prim.rect(x, y, cellW, cellH, { rx: 12, fill: col(geno), stroke: C.ink, sw: 1.6 }));
        prims.push(prim.text(x + cellW / 2, y + cellH / 2 + 6, geno, { size: 18, anchor: "middle", weight: 750, mono: true }));
      }
    }
    // tally legend right
    const lx = 316;
    prims.push(prim.text(lx, 78, "phenotypes", { size: 10, fill: C.muted, weight: 700 }));
    const rows: [string, string, string][] = [
      ["dominant", c.f("dom"), C.leaf],
      ["recessive", c.f("rec"), C.zestSoft],
      ["carriers", c.f("carrier"), "#f6e39a"],
    ];
    rows.forEach((r, i) => {
      prims.push(prim.rect(lx, 90 + i * 30, 14, 14, { rx: 4, fill: r[2], stroke: C.ink, sw: 1.1 }));
      prims.push(prim.text(lx + 20, 101 + i * 30, r[0], { size: 10.5, weight: 600 }));
      prims.push(prim.text(lx + 20, 113 + i * 30 - 0, "", { size: 1 }));
      prims.push(prim.text(lx + 86, 101 + i * 30, r[1], { size: 10.5, weight: 700, mono: true }));
    });
    prims.push(prim.text(lx, 196, `allele A: ${c.f("alleleA")}`, { size: 10.5, fill: C.ink, weight: 650, mono: true }));
    prims.push(prim.text(lx, 216, "each box = 25%", { size: 10, fill: C.muted }));
    return scene(W, H, prims, { title: "Punnett square", table: tableOf(c, ["dom", "rec", "carrier", "AA", "alleleA"]) });
  },
});

export const biologyDocs = [cellInWater, enzymeActivity, populationGrowth, hardyWeinberg, punnettCross];
