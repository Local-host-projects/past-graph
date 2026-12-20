import { defineDoc, P } from "../simple";
import { C, prim, scene, barScene } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts } from "../patterns";
import { num, clamp } from "../fmt";

/* Shared five-act shape: a low opening, a climb to the movable peak, then a fixed
   tension release per falling act. Every value is an authored teaching parameter. */
function arcTension(p: any, act: number) {
  const peak = clamp(Number(p.tension), 30, 100);
  const c = clamp(Number(p.climaxPos), 1, 5);
  const release = clamp(Number(p.release), 5, 60);
  if (act <= c) {
    const rise = c <= 1.001 ? 1 : (act - 1) / (c - 1);
    return 18 + (peak - 18) * clamp(rise, 0, 1);
  }
  return Math.max(0, peak - release * (act - c));
}

/* ------------------------------------------------------------------ */
/* 1. The shape of a tragedy (drama)                                   */
/* ------------------------------------------------------------------ */
const tragedyArc = defineDoc({
  slug: "tragedy-arc",
  title: "The shape of a tragedy",
  subject: "literature",
  topic: "lit-drama",
  subtitle: "A movable climax, rising tension and the pity–fear engine",
  blurb: "Slide the climax along five acts and watch tension, pity, fear and catharsis potential change.",
  about:
    "An illustrative teaching model of five-act dramatic structure. Tension climbs from a low opening to a peak at the chosen climax act, then falls by a fixed amount for each act of falling action. Pity and fear are both scaled from the peak; catharsis potential is their geometric mean, scaled by how much tension the resolution releases. The numbers are interpretive teaching parameters, not measurements of any real play, and no text or author is quoted.",
  params: {
    climaxPos: P.num("Climax position", 3, 1, 5, 0.1, (v) => `act ${v.toFixed(1)}`),
    tension: P.num("Peak tension", 80, 30, 100, 5, (v) => `${v.toFixed(0)} / 100`),
    pityW: P.num("Pity emphasis", 60, 0, 100, 5, (v) => `${v.toFixed(0)}%`),
    fearW: P.num("Fear emphasis", 55, 0, 100, 5, (v) => `${v.toFixed(0)}%`),
    release: P.num("Tension released per falling act", 25, 5, 60, 5, (v) => `${v.toFixed(0)} points`),
  },
  model: (p) => {
    const peak = clamp(p.tension, 30, 100);
    const climaxPos = clamp(p.climaxPos, 1, 5);
    const pity = peak * (p.pityW / 100) * 0.85;
    const fear = peak * (p.fearW / 100) * 0.85;
    const releaseShare = clamp(p.release / Math.max(1, peak), 0, 1);
    const catharsis = Math.sqrt(pity * fear) * (0.55 + 0.45 * releaseShare);
    return {
      tension: peak,
      pity,
      fear,
      catharsis,
      climaxPos,
      lateTension: arcTension(p, 5),
    };
  },
  entities: {
    tension: { label: "the peak tension", fmt: (v) => `${v.toFixed(0)} / 100` },
    pity: { label: "the pity charge", fmt: (v) => `${v.toFixed(0)} / 100` },
    fear: { label: "the fear charge", fmt: (v) => `${v.toFixed(0)} / 100` },
    catharsis: { label: "the catharsis potential", fmt: (v) => `${v.toFixed(0)} / 100` },
    climaxPos: { label: "the climax position", fmt: (v) => `act ${v.toFixed(1)}` },
    lateTension: { label: "the tension left at act 5", fmt: (v) => `${v.toFixed(0)} / 100` },
  },
  naive: ["tension", "pity", "fear", "catharsis", "lateTension"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["tension", "catharsis", "lateTension"],
      entities: ["tension", "pity", "fear", "catharsis", "climaxPos", "lateTension"],
      say: (c) =>
        `The arc peaks at [[#climaxPos]] with a peak tension of [[#tension]]. Pity reads [[#pity]] and fear [[#fear]], so the model's catharsis potential is [[#catharsis]]; by the final act tension has fallen to [[#lateTension]].`,
    },
    {
      id: "now.position",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      watch: ["climaxPos", "lateTension"],
      entities: ["climaxPos", "lateTension"],
      say: (c) => {
        const p = c.v("climaxPos");
        if (p <= 2.2) return `The climax arrives early, around [[#climaxPos]]. The falling action then has several acts to shed tension, leaving [[#lateTension]] at the final act; that gives the resolution room, but less momentum.`;
        if (p >= 3.8) return `The climax sits late, around [[#climaxPos]], so the rising action is long and the falling action short. Tension is still [[#lateTension]] at the final act.`;
        return `The climax sits near the middle of the five-act span at [[#climaxPos]], balancing rising and falling action. The final act still carries [[#lateTension]] of tension.`;
      },
    },
    {
      id: "now.engine",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      entities: ["pity", "fear", "catharsis"],
      say: (c) =>
        `Pity and fear are not added together. The model takes their geometric mean, then scales it by how fully the falling action releases the peak. That is why a high peak with one weak emotion still gives only a modest [[#catharsis]].`,
    },
    {
      id: "mech.rise",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["tension", "climaxPos"],
      say: () =>
        `Rising action is modelled as a climb: each act before the climax adds tension, and the peak is set by the tension slider. Moving the climax later stretches that climb over more acts rather than making any single act steeper.`,
    },
    {
      id: "mech.release",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["lateTension"],
      say: (c) =>
        `After the climax, the model subtracts a fixed release for each falling act. Final-act tension is therefore the peak minus the release times the number of acts after the climax; here it is [[#lateTension]].`,
    },
    {
      id: "mech.catharsis",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["catharsis", "pity", "fear"],
      say: (c) =>
        `Catharsis potential rises with both pity and fear. Because it is a geometric mean, lifting one emotion while the other stays low helps less than lifting both; the release setting then scales the result. Right now it stands at [[#catharsis]].`,
    },
    shapMove("catharsis", (id) => (id === "pityW" ? "pity emphasis" : id === "fearW" ? "fear emphasis" : id === "tension" ? "peak tension" : id === "release" ? "the release per act" : id === "climaxPos" ? "the climax position" : id)),
    {
      id: "claim.later",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["lateTension"],
      say: (c) => `Push the climax half an act later and the tension left at the final act would ${c.claim("later-climax")}.`,
    },
    {
      id: "claim.tension",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["catharsis"],
      say: (c) => `Raise the peak tension by ten points and catharsis potential would ${c.claim("tension-catharsis")}.`,
    },
    {
      id: "claim.release",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["lateTension"],
      say: (c) => `Release fifteen more points of tension per falling act and the final-act tension would ${c.claim("release-more")}.`,
    },
    {
      id: "claim.pity",
      section: "whatif",
      weight: 0.8,
      order: 4,
      para: 1,
      entities: ["catharsis"],
      say: (c) => `Raise pity emphasis by twenty points and catharsis potential would ${c.claim("pity-catharsis")}.`,
    },
  ],
  claims: [
    {
      id: "later-climax",
      label: "Final-act tension with a later climax",
      mod: (p) => ({ ...p, climaxPos: clamp(p.climaxPos + 0.5, 1, 5) }),
      measure: (p, s) => s.lateTension,
      fmt: (v) => `${v.toFixed(0)} / 100`,
      why: (c) =>
        c.p.climaxPos >= 4.999
          ? "The climax is already at the final act, so it cannot move later; final-act tension is the peak itself."
          : c.v("lateTension") <= 0.001
            ? "The falling action already exhausts the tension before act 5, so a later climax still leaves the final-act reading at zero."
            : "A later climax shortens the falling action, so fewer acts have released tension by act 5 and the final-act reading rises.",
    },
    {
      id: "tension-catharsis",
      label: "Catharsis potential with a higher peak",
      mod: (p) => ({ ...p, tension: clamp(p.tension + 10, 30, 100) }),
      measure: (p, s) => s.catharsis,
      fmt: (v) => `${v.toFixed(0)} / 100`,
      why: (c) =>
        c.p.tension >= 99.999
          ? "Peak tension is already at the model ceiling, so pity and fear cannot rise further."
          : "Pity and fear both scale with peak tension, and catharsis is their geometric mean, so raising the peak lifts both inputs.",
    },
    {
      id: "release-more",
      label: "Final-act tension with a larger release",
      mod: (p) => ({ ...p, release: clamp(p.release + 15, 5, 60) }),
      measure: (p, s) => s.lateTension,
      fmt: (v) => `${v.toFixed(0)} / 100`,
      why: (c) =>
        c.p.release >= 59.999
          ? "The release setting is already at its maximum; there is no more tension to shed in this model."
          : c.v("lateTension") <= 0.001
            ? "The final-act tension is already at zero, so releasing more per act cannot lower it further."
            : "A larger release means each falling act removes more tension, so less survives to the final act.",
    },
    {
      id: "pity-catharsis",
      label: "Catharsis potential with more pity",
      mod: (p) => ({ ...p, pityW: clamp(p.pityW + 20, 0, 100) }),
      measure: (p, s) => s.catharsis,
      fmt: (v) => `${v.toFixed(0)} / 100`,
      why: (c) =>
        c.p.pityW >= 99.999
          ? "Pity emphasis is already at 100%, so this change is a no-op."
          : "Pity is one of the two inputs to catharsis potential; raising it lifts the geometric mean while fear stays fixed.",
    },
  ],
  scenarios: [
    {
      id: "early-climax",
      label: "Climax in act 2",
      hint: "Move the peak to the second act",
      mod: (p) => ({ ...p, climaxPos: 2 }),
      predict: [
        {
          id: "early-late",
          q: "The climax is placed at act 2. What happens to the tension left at act 5?",
          entity: "lateTension",
          opts: dirOpts(0.02, { up: "More tension survives", down: "Less tension survives", flat: "About the same" }),
          why: (c) =>
            c.p.climaxPos > 2.001
              ? "An earlier climax gives the falling action more acts to release tension, so the final-act reading falls."
              : c.p.climaxPos < 1.999
                ? "This scenario actually moves the climax later than it is now (to act 2), so the falling action is shorter and more tension survives."
                : "The climax is already at act 2, so the final-act reading does not move.",
        },
      ],
    },
    {
      id: "late-climax",
      label: "Climax near the end",
      hint: "Move the peak to act 4.5",
      mod: (p) => ({ ...p, climaxPos: 4.5 }),
      predict: [
        {
          id: "late-late",
          q: "The climax is placed at act 4.5. What happens to the tension left at act 5?",
          entity: "lateTension",
          opts: dirOpts(0.02, { up: "More tension survives", down: "Less tension survives", flat: "About the same" }),
          why: (c) =>
            c.p.climaxPos > 4.501
              ? "This scenario moves the climax earlier than it is now, giving the falling action more room and lowering final-act tension."
              : c.p.climaxPos < 4.499
                ? "A later climax leaves only half an act of falling action, so more of the peak survives to act 5."
                : "The climax is already at act 4.5, so nothing moves.",
        },
      ],
    },
    {
      id: "pity-heavy",
      label: "Pity-heavy telling",
      hint: "Pity emphasis to 100%",
      mod: (p) => ({ ...p, pityW: 100 }),
      predict: [
        {
          id: "pity-cath",
          q: "Pity emphasis is turned all the way up. What happens to catharsis potential?",
          entity: "catharsis",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.pityW >= 99.999
              ? "Pity emphasis is already at 100%, so this scenario is a no-op."
              : "Pity is one input to the geometric mean; with fear unchanged, more pity raises catharsis potential.",
        },
        {
          id: "pity-pity",
          q: "And the pity charge itself?",
          entity: "pity",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Barely moves" }),
          why: (c) =>
            c.p.pityW >= 99.999
              ? "Pity emphasis is already at its ceiling."
              : "The pity charge is peak tension times pity emphasis, so raising the emphasis raises the charge.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "freytag",
      title: "Freytag's five-part pyramid",
      source: "Standard dramatic-structure convention (Freytag)",
      gist: "Five-act drama is often taught as exposition, rising action, climax, falling action and resolution.",
      detail:
        "Freytag's nineteenth-century analysis of five-act drama popularised the pyramid shape. It is a teaching scaffold, not a law: many plays compress acts, start in medias res, or refuse a tidy resolution. This model uses the five labels as positions on a tension curve and lets the climax slide.",
      worked: (c) =>
        `With the climax at ${c.f("climaxPos")}, the model puts peak tension at ${c.f("tension")} and leaves ${c.f("lateTension")} at act 5. Pity is ${c.f("pity")}, fear ${c.f("fear")} and catharsis potential ${c.f("catharsis")}.`,
      liveIds: ["climaxPos", "tension", "lateTension", "catharsis"],
    }),
    noteImport({
      id: "catharsis",
      title: "Pity, fear and catharsis",
      source: "Aristotle, Poetics (standard teaching account)",
      gist: "Tragedy is classically said to arouse pity and fear and to effect a catharsis of those emotions.",
      detail:
        "The exact sense of catharsis is debated: purification, purgation or clarification. This model does not settle that argument. It treats catharsis potential as the geometric mean of pity and fear, scaled by the release built into the falling action — an authored teaching heuristic, not a measurement of an audience.",
      worked: (c) =>
        `At the current settings, pity ${c.f("pity")} and fear ${c.f("fear")} combine to a catharsis potential of ${c.f("catharsis")}. The peak is ${c.f("tension")} and the final act still carries ${c.f("lateTension")}.`,
      liveIds: ["pity", "fear", "catharsis", "tension", "lateTension"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440;
    const H = 300;
    const x0 = 54;
    const x1 = 424;
    const yT = 42;
    const yB = 190;
    const px = (act: number) => x0 + ((act - 1) / 4) * (x1 - x0);
    const py = (v: number) => yB - (clamp(v, 0, 100) / 100) * (yB - yT);
    const prims: any[] = [];
    prims.push(prim.rect(x0, yT, x1 - x0, yB - yT, { rx: 8, fill: C.card, stroke: C.hair, sw: 1 }));
    [0, 25, 50, 75, 100].forEach((v) => {
      prims.push(prim.line(x0, py(v), x1, py(v), { stroke: C.hair, sw: 1, dash: "2 4" }));
      prims.push(prim.text(x0 - 6, py(v) + 3, String(v), { size: 9, fill: C.muted, anchor: "end", mono: true }));
    });
    const pts: [number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const act = 1 + (4 * i) / 80;
      pts.push([px(act), py(arcTension(c.p, act))]);
    }
    const area = `M ${x0} ${yB} ` + pts.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + ` L ${x1} ${yB} Z`;
    prims.push(prim.path(area, { fill: C.zest, opacity: 0.12, stroke: "none" }));
    prims.push(prim.path(pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" "), { fill: "none", stroke: C.zest, sw: 2.6 }));
    const cx = px(s.climaxPos);
    prims.push(prim.line(cx, yT, cx, yB, { stroke: C.ink, sw: 1.2, dash: "4 4" }));
    prims.push(prim.circle(cx, py(s.tension), 5, { fill: C.ink, stroke: C.card, sw: 1.5 }));
    prims.push(prim.text(cx, yT + 12, "climax", { size: 9.5, fill: C.ink, anchor: cx > x1 - 50 ? "end" : "middle", weight: 650 }));
    for (let a = 1; a <= 5; a++) {
      prims.push(prim.text(px(a), yB + 15, `Act ${a}`, { size: 9.5, fill: C.muted, anchor: "middle", mono: true }));
    }
    const meter = (y: number, label: string, val: number, color: string) => {
      prims.push(prim.text(16, y + 8, label, { size: 9.5, fill: C.ink, weight: 600 }));
      prims.push(prim.rect(112, y, 210, 10, { rx: 5, fill: "#f3ecdc", stroke: "none" }));
      prims.push(prim.rect(112, y, Math.max(2, (clamp(val, 0, 100) / 100) * 210), 10, { rx: 5, fill: color, stroke: C.ink, sw: 1 }));
      prims.push(prim.text(330, y + 9, `${val.toFixed(0)} / 100`, { size: 9.5, fill: C.ink, weight: 650, mono: true }));
    };
    meter(232, "pity", s.pity, C.rose);
    meter(250, "fear", s.fear, C.teal);
    meter(268, "catharsis", s.catharsis, C.leaf);
    return scene(W, H, prims, {
      title: "Tragedy arc",
      table: tableOf(c, ["tension", "pity", "fear", "catharsis", "climaxPos", "lateTension"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Counting devices (devices)                                       */
/* ------------------------------------------------------------------ */
const deviceDensity = defineDoc({
  slug: "device-density",
  title: "Counting devices in a passage",
  subject: "literature",
  topic: "lit-devices",
  subtitle: "Imagery, metaphor, repetition and symbol per hundred words",
  blurb: "Tag a passage, then see how density changes when the passage grows or the devices pile up.",
  about:
    "A teaching model of device density. It counts four tagged textual features — imagery, metaphor, repetition and symbol — and divides each count by passage length in words, then multiplies by 100. Density makes passages of different lengths comparable. This is a counting exercise, not a measure of literary quality: a dense passage can be bad and a sparse one excellent, and the categories can overlap in real criticism.",
  params: {
    words: P.num("Passage length", 160, 40, 400, 10, (v) => `${v.toFixed(0)} words`),
    lines: P.num("Lines", 16, 4, 40, 1, (v) => `${v.toFixed(0)} lines`),
    imagery: P.num("Imagery", 6, 0, 30, 1, (v) => `${v.toFixed(0)} tags`),
    metaphor: P.num("Metaphor", 3, 0, 20, 1, (v) => `${v.toFixed(0)} tags`),
    repetition: P.num("Repetition", 2, 0, 20, 1, (v) => `${v.toFixed(0)} tags`),
    symbol: P.num("Symbol", 1, 0, 10, 1, (v) => `${v.toFixed(0)} tags`),
  },
  model: (p) => {
    const words = Math.max(1, p.words);
    const counts = [p.imagery, p.metaphor, p.repetition, p.symbol];
    const totalDevices = counts.reduce((a, b) => a + b, 0);
    const per100 = (totalDevices / words) * 100;
    const imageryDensity = (p.imagery / words) * 100;
    const metaphorDensity = (p.metaphor / words) * 100;
    const repetitionDensity = (p.repetition / words) * 100;
    const symbolDensity = (p.symbol / words) * 100;
    let dominant = -1;
    let best = 0;
    counts.forEach((v, i) => {
      if (v > best) {
        best = v;
        dominant = i;
      }
    });
    const variety = counts.filter((v) => v > 0).length;
    return {
      per100,
      imageryDensity,
      metaphorDensity,
      repetitionDensity,
      symbolDensity,
      dominant,
      variety,
      totalDevices,
      words: p.words,
      lines: p.lines,
      wordsPerLine: p.words / Math.max(1, p.lines),
    };
  },
  entities: {
    per100: { label: "devices per 100 words", fmt: (v) => `${v.toFixed(1)} per 100` },
    words: { label: "the passage length", fmt: (v) => `${v.toFixed(0)} words` },
    lines: { label: "the line count", fmt: (v) => `${v.toFixed(0)} lines` },
    imageryDensity: { label: "imagery density", fmt: (v) => `${v.toFixed(1)} per 100` },
    metaphorDensity: { label: "metaphor density", fmt: (v) => `${v.toFixed(1)} per 100` },
    repetitionDensity: { label: "repetition density", fmt: (v) => `${v.toFixed(1)} per 100` },
    symbolDensity: { label: "symbol density", fmt: (v) => `${v.toFixed(1)} per 100` },
    dominant: {
      label: "the dominant device",
      fmt: (v) => (v < 0 ? "none yet" : ["imagery", "metaphor", "repetition", "symbol"][Math.round(v)] || "none yet"),
    },
    variety: { label: "the variety", fmt: (v) => `${v.toFixed(0)} of 4 device types` },
    totalDevices: { label: "the device count", fmt: num(0) },
    wordsPerLine: { label: "words per line", fmt: (v) => `${v.toFixed(1)} words` },
  },
  naive: ["per100", "imageryDensity", "metaphorDensity", "repetitionDensity", "symbolDensity", "dominant", "variety", "totalDevices"],
  moves: [
    {
      id: "now.state",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["per100", "variety"],
      entities: ["per100", "totalDevices", "variety", "dominant"],
      say: (c) =>
        `The passage carries [[#totalDevices]] counted devices across [[#words]] in [[#lines]], or [[#per100]]. The dominant type is [[#dominant]], and the passage uses [[#variety]].`,
    },
    {
      id: "now.split",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      entities: ["imageryDensity", "metaphorDensity", "repetitionDensity", "symbolDensity"],
      say: (c) =>
        `Type by type, imagery runs at [[#imageryDensity]], metaphor at [[#metaphorDensity]], repetition at [[#repetitionDensity]] and symbol at [[#symbolDensity]]. These are separate counts, not shares of a fixed total.`,
    },
    {
      id: "now.line",
      section: "now",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["wordsPerLine"],
      say: (c) =>
        `At [[#wordsPerLine]], line length affects how crowded the page looks but not the per-100-word densities. Only word count and the tag counts enter that division.`,
    },
    {
      id: "mech.normalise",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["per100"],
      say: () =>
        `Density is a ratio: total tags divided by words, then multiplied by 100. Lengthening the passage while holding the tags fixed puts the same numerator over a larger denominator, so density falls.`,
    },
    {
      id: "mech.count",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["dominant", "variety"],
      say: (c) =>
        `Adding tags raises the total immediately; adding a type that was absent also raises variety. The dominant label is just the largest of the four counts, so a tie or a new tag can change it without changing the passage's length.`,
    },
    {
      id: "mech.quality",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["per100"],
      say: (c) =>
        `Nothing here scores quality. A passage can be dense with clumsy metaphors or sparse with one perfect image. The model reports [[#per100]] as a description of counted features, not a judgement.`,
    },
    shapMove("per100", (id) => (id === "words" ? "passage length" : id === "imagery" ? "imagery tags" : id === "metaphor" ? "metaphor tags" : id === "repetition" ? "repetition tags" : id === "symbol" ? "symbol tags" : id)),
    {
      id: "claim.longer",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["per100"],
      say: (c) => `Add a hundred words without adding any devices and the density would ${c.claim("longer-passage")}.`,
    },
    {
      id: "claim.imagery",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["per100"],
      say: (c) => `Add five imagery tags and the overall density would ${c.claim("more-imagery")}.`,
    },
    {
      id: "claim.symbol",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["variety"],
      say: (c) => `Add two symbol tags and the variety count would ${c.claim("symbol-variety")}.`,
    },
  ],
  claims: [
    {
      id: "longer-passage",
      label: "Density with a longer passage",
      mod: (p) => ({ ...p, words: clamp(p.words + 100, 40, 400) }),
      measure: (p, s) => s.per100,
      fmt: (v) => `${v.toFixed(1)} per 100`,
      why: (c) =>
        c.p.words >= 399
          ? "The passage is already at the longest setting, so this addition is a no-op."
          : "The device count is unchanged while the word count rises, so the same tags are spread over more words and density falls.",
    },
    {
      id: "more-imagery",
      label: "Density with more imagery",
      mod: (p) => ({ ...p, imagery: clamp(p.imagery + 5, 0, 30) }),
      measure: (p, s) => s.per100,
      fmt: (v) => `${v.toFixed(1)} per 100`,
      why: (c) =>
        c.p.imagery >= 29
          ? "Imagery is already at the top of its count range, so this change is a no-op."
          : "Imagery tags add to the numerator while the word count stays fixed, so the overall density rises.",
    },
    {
      id: "symbol-variety",
      label: "Variety after adding symbols",
      mod: (p) => ({ ...p, symbol: clamp(p.symbol + 2, 0, 10) }),
      measure: (p, s) => s.variety,
      fmt: (v) => `${v.toFixed(0)} of 4 device types`,
      why: (c) =>
        c.p.symbol > 0
          ? "Symbols are already among the counted types, so adding more raises their count but not the number of types present."
          : "Symbols were absent, so adding them introduces a new device type and raises variety by one.",
    },
  ],
  scenarios: [
    {
      id: "sparse",
      label: "Sparse tagging",
      hint: "One image, one metaphor, no repetition or symbol",
      mod: (p) => ({ ...p, imagery: 1, metaphor: 1, repetition: 0, symbol: 0 }),
      predict: [
        {
          id: "sparse-variety",
          q: "After this sparse tagging, how many device types are present?",
          entity: "variety",
          opts: levelOpts([
            { id: "none", label: "No types", test: (after) => after < 0.5 },
            { id: "one", label: "One type", test: (after) => after >= 0.5 && after < 1.5 },
            { id: "two", label: "Two types", test: (after) => after >= 1.5 && after < 2.5 },
            { id: "three", label: "Three types", test: (after) => after >= 2.5 && after < 3.5 },
            { id: "four", label: "All four types", test: (after) => after >= 3.5 },
          ]),
          why: () => "Imagery and metaphor are each counted once; repetition and symbol are set to zero. Only two of the four types remain present.",
        },
        {
          id: "sparse-density",
          q: "And the overall density?",
          entity: "per100",
          opts: levelOpts([
            { id: "low", label: "Below 1 per 100", test: (after) => after < 1 },
            { id: "mid", label: "1–3 per 100", test: (after) => after >= 1 && after < 3 },
            { id: "high", label: "3–6 per 100", test: (after) => after >= 3 && after < 6 },
            { id: "very", label: "Above 6 per 100", test: (after) => after >= 6 },
          ]),
          why: (c) => `Two tags divided by the current passage length and multiplied by 100 gives ${c.f("per100")}. A shorter passage pushes the same two tags to a higher density.`,
        },
      ],
    },
    {
      id: "dense",
      label: "Dense tagging",
      hint: "Twenty images, twelve metaphors, ten repetitions, six symbols",
      mod: (p) => ({ ...p, imagery: 20, metaphor: 12, repetition: 10, symbol: 6 }),
      predict: [
        {
          id: "dense-dominant",
          q: "Which device type dominates this densely tagged passage?",
          entity: "dominant",
          opts: levelOpts([
            { id: "imagery", label: "Imagery", test: (after) => Math.round(after) === 0 },
            { id: "metaphor", label: "Metaphor", test: (after) => Math.round(after) === 1 },
            { id: "repetition", label: "Repetition", test: (after) => Math.round(after) === 2 },
            { id: "symbol", label: "Symbol", test: (after) => Math.round(after) === 3 },
            { id: "none", label: "No clear dominant type", test: (after) => after < 0 },
          ]),
          why: () => "Imagery has the largest count at twenty, ahead of metaphor at twelve, repetition at ten and symbol at six. The dominant label simply follows the largest count.",
        },
        {
          id: "dense-density",
          q: "What is the overall density?",
          entity: "per100",
          opts: levelOpts([
            { id: "low", label: "Below 20 per 100", test: (after) => after < 20 },
            { id: "mid", label: "20–40 per 100", test: (after) => after >= 20 && after < 40 },
            { id: "high", label: "40–60 per 100", test: (after) => after >= 40 && after < 60 },
            { id: "very", label: "Above 60 per 100", test: (after) => after >= 60 },
          ]),
          why: (c) => `The counts total ${c.f("totalDevices")}; divided by ${c.f("words")} and multiplied by 100, that gives ${c.f("per100")}.`,
        },
      ],
    },
    {
      id: "long",
      label: "Stretch the passage",
      hint: "Set passage length to 400 words",
      mod: (p) => ({ ...p, words: 400 }),
      predict: [
        {
          id: "long-density",
          q: "The passage is stretched to 400 words with the same tags. What happens to density?",
          entity: "per100",
          opts: dirOpts(0.02, { up: "Density rises", down: "Density falls", flat: "Density barely moves" }),
          why: (c) =>
            c.p.words >= 399
              ? "The passage is already at 400 words, so this scenario is a no-op."
              : "The numerator is unchanged and the denominator grows, so devices per 100 words falls (or stays at zero if no devices are counted).",
        },
        {
          id: "long-line",
          q: "And words per line, if the line count stays put?",
          entity: "wordsPerLine",
          opts: dirOpts(0.02, { up: "More words per line", down: "Fewer words per line", flat: "About the same" }),
          why: (c) =>
            c.p.words >= 399
              ? "The passage is already at 400 words, so line density does not change."
              : "Words rise while the number of lines is fixed, so each line carries more words.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "density",
      title: "Why divide by passage length?",
      source: "Standard textual-analysis method",
      gist: "Raw counts favour long passages; a rate per 100 words makes different lengths comparable.",
      detail:
        "The model computes total tags ÷ words × 100, and does the same separately for each device type. This is normalisation, not weighting: every tag counts once in its own category, even if a critic would call one image stronger than another.",
      worked: (c) =>
        `The passage has ${c.f("totalDevices")} tags over ${c.f("words")}, giving ${c.f("per100")}. Imagery alone is ${c.f("imageryDensity")} and metaphor ${c.f("metaphorDensity")}.`,
      liveIds: ["totalDevices", "per100", "imageryDensity", "metaphorDensity"],
    }),
    noteImport({
      id: "counting",
      title: "What a device count can and cannot show",
      source: "Past Graph model note",
      gist: "Counting textual features is descriptive; it does not measure literary quality or authorial intention.",
      detail:
        "Categories overlap in practice: a metaphor can also be imagery, and repetition can be structural or sonic. The model avoids double counting by assigning each tag to one of four types. Different definitions would produce different counts, so treat the numbers as a transparent tally under stated rules.",
      worked: (c) =>
        `Under these rules the dominant type is ${c.f("dominant")} and ${c.f("variety")} are present. The overall rate is ${c.f("per100")}, with ${c.f("totalDevices")} tags in ${c.f("words")}.`,
      liveIds: ["dominant", "variety", "per100", "totalDevices"],
    }),
  ],
  artifact: (s, c) =>
    barScene({
      title: "Devices per 100 words",
      items: [
        { label: "imagery", value: s.imageryDensity, color: C.leaf },
        { label: "metaphor", value: s.metaphorDensity, color: C.zest },
        { label: "repetition", value: s.repetitionDensity, color: C.sky },
        { label: "symbol", value: s.symbolDensity, color: C.rose },
      ],
      fmt: (v) => v.toFixed(1),
      table: tableOf(c, ["per100", "dominant", "variety", "totalDevices"]),
    }),
});

export const literatureDocs = [tragedyArc, deviceDensity];
