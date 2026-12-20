import { defineDoc, P } from "../simple";
import { plotScene, sample, scene, prim, C, barScene } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts, sweepPlot } from "../patterns";
import { trimmed } from "../fmt";

const signed1 = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const mathSmall = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toFixed(1)}m`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(1)}k`;
  return trimmed(v, a < 10 ? 2 : 1);
};

/* ------------------------------------------------------------------ */
/* 1. The quadratic graph (quadratics)                                 */
/* ------------------------------------------------------------------ */
const quadraticExplorer = defineDoc({
  slug: "quadratic-explorer",
  title: "The shape of a quadratic",
  subject: "mathematics",
  topic: "quadratics",
  subtitle: "Coefficients, vertex and discriminant for y = ax² + bx + c",
  blurb: "Move a, b and c and watch the vertex, axis of symmetry and x-axis crossings shift.",
  about:
    "A teaching exploration of the parabola y = ax² + bx + c with a > 0, so every curve opens upward. Completing the square gives the vertex (h, k) with h = −b/(2a) and k = c − b²/(4a), and the vertical line x = h is the axis of symmetry. The discriminant D = b² − 4ac decides how many times the curve crosses y = 0: positive gives two distinct real roots, zero one repeated root, negative none. When D < 0 the stored root values are placeholders at the vertex and the page never presents them as solutions.",
  params: {
    a: P.num("Leading coefficient a", 1, 0.2, 2, 0.1, (v) => v.toFixed(1)),
    b: P.num("Coefficient b", -4, -6, 6, 0.5, signed1),
    c: P.num("Constant c", 3, -8, 8, 0.5, signed1),
  },
  model: (p) => {
    const a = Math.max(0.05, p.a);
    const b = p.b;
    const c = p.c;
    const vertexX = -b / (2 * a);
    const vertexY = c - (b * b) / (4 * a);
    const disc = b * b - 4 * a * c;
    const rootCount = disc > 1e-9 ? 2 : Math.abs(disc) <= 1e-9 ? 1 : 0;
    const sq = Math.sqrt(Math.max(0, disc));
    const rootLow = rootCount > 0 ? (-b - sq) / (2 * a) : vertexX;
    const rootHigh = rootCount > 0 ? (-b + sq) / (2 * a) : vertexX;
    return { vertexX, vertexY, disc, rootCount, rootLow, rootHigh, a: p.a, b: p.b, c: p.c };
  },
  entities: {
    vertexX: { label: "the vertex x-coordinate", fmt: (v) => trimmed(v, 2) },
    vertexY: { label: "the minimum value", fmt: (v) => trimmed(v, 2) },
    disc: { label: "the discriminant", fmt: (v) => trimmed(v, 2) },
    rootCount: { label: "real roots", fmt: (v) => (Math.round(v) === 1 ? "1 real root" : `${Math.round(v)} real roots`) },
    rootLow: { label: "the smaller root", fmt: (v) => trimmed(v, 3) },
    rootHigh: { label: "the larger root", fmt: (v) => trimmed(v, 3) },
    a: { label: "the coefficient a", fmt: (v) => v.toFixed(1), param: "a" },
    b: { label: "the coefficient b", fmt: signed1, param: "b" },
    c: { label: "the constant c", fmt: signed1, param: "c" },
  },
  moves: [
    {
      id: "now.eq",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["vertexY", "disc", "rootCount"],
      entities: ["a", "b", "c", "vertexX", "vertexY", "disc", "rootCount"],
      say: (c) =>
        `The graph of y = [[#a]]x² [[#b]]x [[#c]] opens upward. Its vertex sits at x = [[#vertexX]], y = [[#vertexY]], the discriminant is [[#disc]], and the curve crosses the x-axis at [[#rootCount]].`,
      unpack: () => [
        "The coefficients decide three features at once: a controls how narrow the parabola is, b moves the axis of symmetry, and c lifts the whole curve up or down.",
      ],
    },
    {
      id: "now.roots",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["disc", "rootLow", "rootHigh"],
      when: () => true,
      say: (c) => {
        const n = c.v("rootCount");
        if (n === 2) return `Because the discriminant is positive ([[#disc]]), there are two distinct real roots: x = [[#rootLow]] and x = [[#rootHigh]].`;
        if (n === 1) return `The discriminant is zero ([[#disc]]), so the parabola just touches the x-axis at one repeated root, x = [[#rootLow]], right below the vertex.`;
        return `The discriminant is negative ([[#disc]]), so the parabola never reaches the x-axis and there are no real roots.`;
      },
    },
    {
      id: "mech.vertex",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["vertexX", "vertexY"],
      say: (c) =>
        `Completing the square rewrites the expression as a(x − h)² + k with h = −b/(2a) = [[#vertexX]] and k = c − b²/(4a) = [[#vertexY]]. The axis of symmetry is the vertical line x = [[#vertexX]], and because a is positive the vertex is the lowest point.`,
    },
    {
      id: "mech.disc",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["disc", "vertexY"],
      say: (c) =>
        `The discriminant D = b² − 4ac = [[#disc]] is exactly the quantity under the square root in the quadratic formula. It is positive when the vertex's y-value ([[#vertexY]]) lies below the x-axis, zero when the vertex just touches it, and negative when the whole curve stays above.`,
    },
    shapMove("vertexY", (id) => (id === "a" ? "the coefficient a" : id === "b" ? "the coefficient b" : id === "c" ? "the constant c" : id)),
    {
      id: "claim.c",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["vertexY"],
      say: (c) => `Raise the constant c by 2 (up to 8) and the minimum value would ${c.claim("c-up")}.`,
    },
    {
      id: "claim.b",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["vertexX"],
      say: (c) => `Raise the coefficient b by 2 (up to 6) and the vertex's x-coordinate would ${c.claim("b-up")}.`,
    },
    {
      id: "claim.a",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["vertexY"],
      say: (c) => `Raise the coefficient a by 0.5 (up to 2) and the minimum value would ${c.claim("a-up")}.`,
    },
  ],
  claims: [
    {
      id: "c-up",
      label: "Minimum value with c raised by 2",
      mod: (p) => ({ ...p, c: Math.min(8, p.c + 2) }),
      measure: (p, s) => s.vertexY,
      fmt: (v) => trimmed(v, 2),
      why: (c) =>
        c.p.c >= 7.999
          ? "The constant c is already at its 8 maximum, so it cannot rise and the minimum value stays put."
          : "Adding 2 to c lifts every point of the graph vertically by 2, so the vertex and the minimum value rise by the same amount.",
    },
    {
      id: "b-up",
      label: "Vertex x-coordinate with b raised by 2",
      mod: (p) => ({ ...p, b: Math.min(6, p.b + 2) }),
      measure: (p, s) => s.vertexX,
      fmt: (v) => trimmed(v, 2),
      why: (c) =>
        c.p.b >= 5.999
          ? "The coefficient b is already at its 6 maximum, so the axis of symmetry cannot move further and stays put."
          : "The axis sits at h = −b/(2a). With a fixed and positive, increasing b makes −b/(2a) smaller, so the vertex slides to the left (its x-coordinate falls).",
    },
    {
      id: "a-up",
      label: "Minimum value with a raised by 0.5",
      mod: (p) => ({ ...p, a: Math.min(2, p.a + 0.5) }),
      measure: (p, s) => s.vertexY,
      fmt: (v) => trimmed(v, 2),
      why: (c, truth) => {
        if (c.p.a >= 1.999) return "The coefficient a is already at its 2 maximum, so the shape cannot narrow further and the minimum stays put.";
        if (c.p.b === 0) return "When b = 0 the vertex sits at x = 0 and its height is simply c. Changing a makes the parabola narrower but does not move the vertex, so the minimum value stays the same.";
        if (truth === "flat") return "The change in a is too small here, or the vertex is so far from zero that the shift rounds away, so the minimum barely moves.";
        return "Narrowing the parabola (larger a) pulls the curve up away from the vertex: k = c − b²/(4a) increases as a grows because b²/(4a) shrinks, so the vertex rises (unless b = 0).";
      },
    },
  ],
  scenarios: [
    {
      id: "shift-down",
      label: "Lower the whole graph",
      hint: "Reduce c by 6 (not below −8)",
      mod: (p) => ({ ...p, c: Math.max(-8, p.c - 6) }),
      predict: [
        {
          id: "sd-disc",
          q: "The constant c drops by 6 (down to −8). What happens to the discriminant?",
          entity: "disc",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "D = b² − 4ac. Lowering c by 6 changes D by +24a (with a > 0), so the discriminant rises — unless c is already at −8, in which case nothing changes.",
        },
        {
          id: "sd-vertex",
          q: "And what happens to the minimum value of the parabola?",
          entity: "vertexY",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "Lowering c shifts every point downward by 6, so the vertex's y-value drops by 6 — unless c is already at the −8 floor.",
        },
      ],
    },
    {
      id: "no-b",
      label: "Remove the x term",
      hint: "Set b = 0",
      mod: (p) => ({ ...p, b: 0 }),
      predict: [
        {
          id: "nb-vertexX",
          q: "The x-coefficient is set to 0. What happens to the vertex's x-coordinate?",
          entity: "vertexX",
          opts: levelOpts([
            { id: "falls", label: "Falls to 0 (b was positive)", test: (a, _d, b) => Math.abs(a) <= 0.01 && b > 0.01 },
            { id: "rises", label: "Rises to 0 (b was negative)", test: (a, _d, b) => Math.abs(a) <= 0.01 && b < -0.01 },
            { id: "stays", label: "Stays at 0 (b was already 0)", test: (a, _d, b) => Math.abs(a) <= 0.01 && Math.abs(b) <= 0.01 },
          ]),
          why: () => "The axis is x = −b/(2a). With b = 0 the axis moves to x = 0: if b was positive the old vertex sat left of zero (so x rises to 0); if b was negative it sat right of zero (so x falls to 0).",
        },
        {
          id: "nb-vertexY",
          q: "And what happens to the minimum value?",
          entity: "vertexY",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "With b = 0 the minimum is exactly c. Before, the minimum was c − b²/(4a), which is lower than c unless b was already 0 — so removing the x term raises the vertex (or leaves it unchanged if b = 0).",
        },
      ],
    },
    {
      id: "double-a",
      label: "Double the leading coefficient",
      hint: "a × 2 (capped at 2)",
      mod: (p) => ({ ...p, a: Math.min(2, p.a * 2) }),
      predict: [
        {
          id: "da-min",
          q: "The leading coefficient a is doubled (up to 2). What happens to the minimum value?",
          entity: "vertexY",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "k = c − b²/(4a): a larger a makes b²/(4a) smaller, so the minimum rises — unless b = 0 (vertex stays at height c) or a is already at the 2 cap.",
        },
        {
          id: "da-disc",
          q: "And what happens to the discriminant?",
          entity: "disc",
          opts: dirOpts(0.02, { up: "Rises (c was negative)", down: "Falls (c was positive)", flat: "Stays about the same" }),
          why: () => "D = b² − 4ac. Changing a by Δ changes D by −4cΔ: if c is positive the discriminant falls, if c is negative it rises, and if c = 0 or a is already at the 2 cap it stays put.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "quadform",
      title: "The quadratic formula and the discriminant",
      source: "Standard mathematics result",
      gist: "For ax² + bx + c = 0 with a ≠ 0, the discriminant is D = b² − 4ac and the roots are (−b ± √D)/(2a); D > 0 gives two real roots, D = 0 one and D < 0 none.",
      detail:
        "The formula comes from completing the square: ax² + bx + c = a[(x + b/(2a))² − (b² − 4ac)/(4a²)]. Setting the bracket to zero shows that real roots exist exactly when D = b² − 4ac is non-negative, and that the solutions are symmetric about x = −b/(2a). When D < 0 the square root is imaginary and the graph stays entirely on one side of the x-axis.",
      worked: (c) =>
        `Here a = ${c.f("a")}, b = ${c.f("b")}, c = ${c.f("c")}. D = (${trimmed(c.p.b, 1)})² − 4(${trimmed(c.p.a, 1)})(${trimmed(c.p.c, 1)}) = ${c.f("disc")}, giving ${c.f("rootCount")}. The vertex is at (${c.f("vertexX")}, ${c.f("vertexY")}).`,
      liveIds: ["disc", "rootCount", "vertexX", "vertexY"],
    }),
    noteImport({
      id: "vertexform",
      title: "Vertex form from completing the square",
      source: "Past Graph model note",
      gist: "Writing y = a(x − h)² + k exposes the vertex (h, k) and the axis of symmetry x = h; here h = −b/(2a) and k = c − b²/(4a).",
      detail:
        "Expanding a(x − h)² + k and matching coefficients to ax² + bx + c gives b = −2ah and c = ah² + k, so h = −b/(2a) and k = c − b²/(4a). Because (x − h)² is never negative, k is the minimum value whenever a > 0. The sign of k tells you at a glance whether the parabola crosses the x-axis: k < 0 crosses twice, k = 0 touches once, k > 0 never crosses (but crossing also depends on the curvature a; the discriminant handles that exactly).",
      worked: (c) =>
        `With a = ${c.f("a")}, the live vertex is at h = ${c.f("vertexX")}, k = ${c.f("vertexY")}: the axis is the vertical line x = h and the minimum value is k.`,
      liveIds: ["vertexX", "vertexY"],
    }),
  ],
  artifact: (s, c) => {
    const cx = s.vertexX;
    const half = 5;
    const pts = sample((x) => c.p.a * x * x + c.p.b * x + c.p.c, cx - half, cx + half, 60);
    const ys = pts.map((p) => p[1]).concat([0]);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pad = (y1 - y0) * 0.08 || 1;
    return plotScene({
      w: 430,
      h: 252,
      title: "The parabola around its vertex",
      x: { min: cx - half, max: cx + half },
      y: { min: y0 - pad, max: y1 + pad },
      series: [{ points: pts, color: C.zest, width: 2.6 }],
      guides: [{ axis: "x", at: cx, label: "axis of symmetry", color: C.teal }],
      markers: [{ x: s.vertexX, y: s.vertexY, color: C.ink, r: 5, label: `vertex (${trimmed(s.vertexX, 1)}, ${trimmed(s.vertexY, 1)})`, side: "t" }],
      zeroLine: true,
      xLabel: "x",
      yLabel: "y",
      xFmt: (v) => trimmed(v, 1),
      yFmt: (v) => trimmed(v, 0),
      table: tableOf(c, ["vertexX", "vertexY", "disc"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Right-triangle trigonometry (trigonometry)                       */
/* ------------------------------------------------------------------ */
const trigTriangle = defineDoc({
  slug: "trig-triangle",
  title: "Sides and ratios in a right triangle",
  subject: "mathematics",
  topic: "trigonometry",
  subtitle: "How one angle and the hypotenuse fix the legs, the sine, cosine and tangent",
  blurb: "Tilt the angle or stretch the hypotenuse and watch the opposite side, adjacent side and area respond.",
  about:
    "A teaching model of a right triangle whose hypotenuse is fixed at a given length and whose angle θ is at the base. The side opposite θ is hyp × sin θ, the side adjacent to θ is hyp × cos θ, and the remaining angle is 90° − θ. Area is ½ × opposite × adjacent and perimeter is the sum of the three sides. Sine, cosine and tangent are ratios of side lengths, so scaling the triangle leaves them unchanged. Angles are in degrees; values follow from the standard trigonometric ratios for a right triangle.",
  params: {
    theta: P.num("Angle θ", 35, 10, 80, 1, (v) => `${v.toFixed(0)}°`),
    hyp: P.num("Hypotenuse", 10, 1, 20, 0.5, (v) => `${v.toFixed(1)} m`),
  },
  model: (p) => {
    const th = (Math.max(1, Math.min(89, p.theta)) * Math.PI) / 180;
    const hyp = Math.max(0.1, p.hyp);
    const opp = hyp * Math.sin(th);
    const adj = hyp * Math.cos(th);
    return {
      opp,
      adj,
      sinT: Math.sin(th),
      cosT: Math.cos(th),
      tanT: Math.tan(th),
      area: 0.5 * opp * adj,
      perimeter: opp + adj + hyp,
      theta: p.theta,
      hyp,
    };
  },
  entities: {
    opp: { label: "the opposite side", fmt: (v) => `${trimmed(v, 2)} m` },
    adj: { label: "the adjacent side", fmt: (v) => `${trimmed(v, 2)} m` },
    sinT: { label: "sin θ", fmt: (v) => v.toFixed(3) },
    cosT: { label: "cos θ", fmt: (v) => v.toFixed(3) },
    tanT: { label: "tan θ", fmt: (v) => v.toFixed(3) },
    area: { label: "the area", fmt: (v) => `${trimmed(v, 2)} m²` },
    perimeter: { label: "the perimeter", fmt: (v) => `${trimmed(v, 2)} m` },
    theta: { label: "the angle θ", fmt: (v) => `${v.toFixed(0)}°`, param: "theta" },
    hyp: { label: "the hypotenuse", fmt: (v) => `${trimmed(v, 1)} m`, param: "hyp" },
  },
  moves: [
    {
      id: "now.sides",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["opp", "adj", "area"],
      entities: ["hyp", "theta", "opp", "adj"],
      say: (c) =>
        `In a right triangle with hypotenuse [[#hyp]] and angle θ = [[#theta]], the side opposite θ is [[#opp]] and the side next to θ is [[#adj]].`,
      unpack: () => [
        "The right angle is fixed at 90°; the two acute angles add to 90° as well. Once θ and the hypotenuse are set, the triangle is completely determined.",
      ],
    },
    {
      id: "now.size",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["area", "perimeter"],
      say: (c) => `The triangle covers [[#area]] and its perimeter is [[#perimeter]].`,
    },
    {
      id: "mech.ratios",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["sinT", "cosT", "tanT"],
      say: (c) =>
        `The ratios are definitions, not measurements: sin θ = opposite / hypotenuse = [[#sinT]], cos θ = adjacent / hypotenuse = [[#cosT]], and tan θ = opposite / adjacent = [[#tanT]].`,
    },
    {
      id: "mech.pythag",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["sinT", "cosT"],
      say: (c) =>
        `The two legs satisfy Pythagoras with the hypotenuse, opposite² + adjacent² = hypotenuse². Dividing through by hypotenuse² gives the identity sin²θ + cos²θ = 1 — here [[#sinT]]² + [[#cosT]]² = 1.`,
    },
    shapMove("area", (id) => (id === "theta" ? "the angle θ" : id === "hyp" ? "the hypotenuse" : id)),
    {
      id: "claim.angle",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["opp"],
      say: (c) => `Open the angle by 10° (up to 80°) and the opposite side would ${c.claim("angle-opp")}.`,
    },
    {
      id: "claim.hyp",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["area"],
      say: (c) => `Make the hypotenuse 2 m longer (up to 20 m) and the area would ${c.claim("hyp-area")}.`,
    },
    {
      id: "claim.cos",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["cosT"],
      say: (c) => `Open the angle by 10° (up to 80°) and cos θ would ${c.claim("angle-cos")}.`,
    },
  ],
  claims: [
    {
      id: "angle-opp",
      label: "Opposite side with θ 10° larger",
      mod: (p) => ({ ...p, theta: Math.min(80, p.theta + 10) }),
      measure: (p, s) => s.opp,
      fmt: (v) => `${trimmed(v, 2)} m`,
      why: (c) =>
        c.p.theta >= 79.5
          ? "The angle is already at the 80° limit, so it cannot open further and the opposite side stays put."
          : "Opposite = hyp × sin θ. Between 10° and 80° sine is increasing, so a larger angle raises the opposite side while the hypotenuse is unchanged.",
    },
    {
      id: "hyp-area",
      label: "Area with a hypotenuse 2 m longer",
      mod: (p) => ({ ...p, hyp: Math.min(20, p.hyp + 2) }),
      measure: (p, s) => s.area,
      fmt: (v) => `${trimmed(v, 2)} m²`,
      why: (c) =>
        c.p.hyp >= 19.999
          ? "The hypotenuse is already at its 20 m maximum, so it cannot grow and the area stays put."
          : "Area = ½ hyp² sin θ cos θ. With the angle fixed, both legs scale with the hypotenuse, so the area grows roughly with its square — unless the 20 m cap trims the increase.",
    },
    {
      id: "angle-cos",
      label: "cos θ with θ 10° larger",
      mod: (p) => ({ ...p, theta: Math.min(80, p.theta + 10) }),
      measure: (p, s) => s.cosT,
      fmt: (v) => v.toFixed(3),
      why: (c, truth) =>
        c.p.theta >= 79.5
          ? "The angle is already at the 80° limit, so cos θ stays put."
          : truth === "flat"
            ? "The angle change here is blocked by the 80° cap or is too small to show at three decimals."
            : "Cosine falls as the angle opens from 0° toward 90°: the adjacent side shrinks relative to the hypotenuse, even as the opposite side grows.",
    },
  ],
  scenarios: [
    {
      id: "double-hyp",
      label: "Double the hypotenuse",
      hint: "hyp × 2, capped at 20 m, same angle",
      mod: (p) => ({ ...p, hyp: Math.min(20, p.hyp * 2) }),
      predict: [
        {
          id: "dh-opp",
          q: "The hypotenuse is doubled (up to 20 m) with the angle unchanged. What happens to the opposite side?",
          entity: "opp",
          opts: dirOpts(0.02, { up: "Doubles (unless the cap stops it)", down: "Falls", flat: "Stays about the same" }),
          why: () => "Opposite = hyp × sin θ, and sin θ is fixed, so doubling the hypotenuse doubles the opposite side — unless the 20 m cap limits the increase or the hypotenuse is already at 20 m.",
        },
        {
          id: "dh-area",
          q: "And what happens to the area?",
          entity: "area",
          opts: dirOpts(0.02, { up: "About four times larger if hyp really doubles", down: "Falls", flat: "Stays about the same" }),
          why: () => "Both legs scale with the hypotenuse, so area = ½ hyp² sin θ cos θ scales with the square of the hypotenuse: doubling it multiplies the area by about four, unless the cap limits it.",
        },
      ],
    },
    {
      id: "angle-45",
      label: "Set the angle to 45°",
      hint: "Make the triangle isosceles (θ = 45°)",
      mod: (p) => ({ ...p, theta: 45 }),
      predict: [
        {
          id: "a45-opp",
          q: "The angle is set to 45°. What happens to the opposite side?",
          entity: "opp",
          opts: dirOpts(0.02, { up: "Rises (θ was below 45°)", down: "Falls (θ was above 45°)", flat: "Stays about the same (already 45°)" }),
          why: () => "Opposite = hyp × sin θ, and sin θ peaks at 90°. Between 10° and 45° it increases, above 45° it decreases, so moving to 45° raises the opposite side from below and lowers it from above.",
        },
        {
          id: "a45-area",
          q: "And what happens to the area?",
          entity: "area",
          opts: dirOpts(0.02, { up: "Rises (θ was below 45°)", down: "Falls (θ was above 45°)", flat: "Stays about the same (already 45°)" }),
          why: () => "Area = ½ hyp² sin θ cos θ = ¼ hyp² sin(2θ). That is largest when 2θ = 90°, i.e. θ = 45°, so moving to 45° raises the area from below and lowers it from above.",
        },
      ],
    },
    {
      id: "flatten",
      label: "Flatten the angle by 15°",
      hint: "θ − 15° (not below 10°)",
      mod: (p) => ({ ...p, theta: Math.max(10, p.theta - 15) }),
      predict: [
        {
          id: "fl-opp",
          q: "The angle drops by 15° (not below 10°). What happens to the opposite side?",
          entity: "opp",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same (already 10°)" }),
          why: () => "A smaller angle means a smaller sine, so opposite = hyp sin θ gets shorter — unless the angle is already at the 10° floor.",
        },
        {
          id: "fl-adj",
          q: "And what happens to the adjacent side?",
          entity: "adj",
          opts: dirOpts(0.02, { up: "Rises (the base gets longer)", down: "Falls", flat: "Stays about the same (already 10°)" }),
          why: () => "Cosine grows as the angle shrinks toward 0°, so adjacent = hyp cos θ lengthens as the triangle flattens — unless the angle is already at the 10° floor.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "sohcahtoa",
      title: "Sine, cosine and tangent in a right triangle",
      source: "Standard mathematics result",
      gist: "For an acute angle θ in a right triangle: sin θ = opposite/hypotenuse, cos θ = adjacent/hypotenuse, tan θ = opposite/adjacent.",
      detail:
        "The ratios depend only on θ, not on the size of the triangle, because similar right triangles have proportional sides. The opposite side is the one across from θ, the adjacent side is the other leg touching θ, and the hypotenuse is opposite the right angle. The tangent also equals sin θ / cos θ. A calculator in degree mode gives the standard values: sin 30° = 0.5, cos 60° = 0.5, tan 45° = 1.",
      worked: (c) =>
        `With hypotenuse ${c.f("hyp")} and θ = ${c.f("theta")}, opposite = ${c.f("hyp")} × sin θ = ${c.f("opp")} and adjacent = ${c.f("hyp")} × cos θ = ${c.f("adj")}. The ratios read sin θ = ${c.f("sinT")}, cos θ = ${c.f("cosT")} and tan θ = ${c.f("tanT")}.`,
      liveIds: ["opp", "adj", "sinT", "cosT", "tanT"],
    }),
    noteImport({
      id: "pythag",
      title: "Pythagoras and the identity sin²θ + cos²θ = 1",
      source: "Standard mathematics result",
      gist: "In any right triangle the two legs satisfy a² + b² = c² where c is the hypotenuse; dividing by c² gives sin²θ + cos²θ = 1.",
      detail:
        "Pythagoras relates the three side lengths of a right triangle. Writing opposite = c sin θ and adjacent = c cos θ and substituting gives c²(sin²θ + cos²θ) = c², so sin²θ + cos²θ = 1 for every angle. This model computes both legs from the hypotenuse and angle, so the identity holds to rounding in every state.",
      worked: (c) =>
        `Legs ${c.f("opp")} and ${c.f("adj")} with hypotenuse ${c.f("hyp")}: sin θ = ${c.f("sinT")} and cos θ = ${c.f("cosT")}, and sin²θ + cos²θ comes to ${trimmed(c.v("sinT") ** 2 + c.v("cosT") ** 2, 3)}.`,
      liveIds: ["opp", "adj", "hyp", "sinT", "cosT"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440, H = 250;
    const prims: any[] = [];
    prims.push(prim.rect(10, 10, 420, 226, { rx: 14, fill: C.paper, stroke: C.hair, sw: 1 }));
    const sc = Math.min(320 / Math.max(0.01, s.adj), 172 / Math.max(0.01, s.opp));
    const A = { x: 54, y: 204 };
    const Cc = { x: A.x + s.adj * sc, y: A.y };
    const B = { x: Cc.x, y: A.y - s.opp * sc };
    prims.push(prim.poly([[A.x, A.y], [Cc.x, Cc.y], [B.x, B.y]] as [number, number][], { fill: C.sand, stroke: C.ink, sw: 1.8 }));
    // right-angle marker at C
    const m = 11;
    prims.push(prim.path(`M ${(Cc.x - m).toFixed(1)} ${Cc.y} L ${(Cc.x - m).toFixed(1)} ${(Cc.y - m).toFixed(1)} L ${Cc.x} ${(Cc.y - m).toFixed(1)}`, { fill: "none", stroke: C.ink, sw: 1.4 }));
    // angle arc at A
    const R = Math.min(34, Math.max(16, s.adj * sc * 0.4));
    prims.push(prim.path(
      `M ${(A.x + R).toFixed(1)} ${A.y} A ${R.toFixed(1)} ${R.toFixed(1)} 0 0 0 ${(A.x + R * Math.cos((c.p.theta * Math.PI) / 180)).toFixed(1)} ${(A.y - R * Math.sin((c.p.theta * Math.PI) / 180)).toFixed(1)}`,
      { fill: "none", stroke: C.zest, sw: 2.2 }
    ));
    prims.push(prim.text(A.x + R + 7, A.y - 7, `θ = ${c.f("theta")}`, { size: 10.5, fill: C.zest, weight: 700 }));
    // side labels
    prims.push(prim.text((A.x + Cc.x) / 2, A.y + 17, `adjacent ${c.f("adj")}`, { size: 10, fill: C.muted, weight: 650, anchor: "middle" }));
    prims.push(prim.text(Math.min(392, Cc.x + 7), (A.y + B.y) / 2 + 4, `opp ${c.f("opp")}`, { size: 10, fill: C.ink, weight: 650, anchor: "start" }));
    const midX = (A.x + B.x) / 2, midY = (A.y + B.y) / 2;
    prims.push(prim.text(Math.max(84, midX - 22), Math.max(34, midY - 9), `hyp ${c.f("hyp")}`, { size: 10, fill: C.teal, weight: 700, anchor: "middle", halo: true }));
    prims.push(prim.line(24, 220, 416, 220, { stroke: C.hair, sw: 1 }));
    prims.push(prim.text(24, 231, `sin θ = ${c.f("sinT")} · cos θ = ${c.f("cosT")} · tan θ = ${c.f("tanT")} · area ${c.f("area")}`, { size: 9.5, fill: C.muted, weight: 600 }));
    return scene(W, H, prims, {
      title: "Right triangle from one angle and the hypotenuse",
      table: tableOf(c, ["opp", "adj", "area", "perimeter", "sinT", "cosT"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 3. Compound growth and doubling time (indices-logs)                 */
/* ------------------------------------------------------------------ */
const COMP: Record<string, { label: string; n: number; adj: string }> = {
  annual: { label: "annually", n: 1, adj: "annual" },
  quarterly: { label: "quarterly", n: 4, adj: "quarterly" },
  monthly: { label: "monthly", n: 12, adj: "monthly" },
  daily: { label: "daily", n: 365, adj: "daily" },
};
const nairaCompact = (v: number) => {
  const a = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (a >= 1e9) return `${sign}₦${(a / 1e9).toFixed(2)}b`;
  if (a >= 1e6) return `${sign}₦${(a / 1e6).toFixed(1)}m`;
  if (a >= 1e3) return `${sign}₦${(a / 1e3).toFixed(1)}k`;
  return `${sign}₦${a.toFixed(0)}`;
};

const compoundGrowth = defineDoc({
  slug: "compound-growth",
  title: "Compound growth and doubling time",
  subject: "mathematics",
  topic: "indices-logs",
  subtitle: "How a rate, a compounding schedule and time combine — and how logs give doubling time",
  blurb: "Set the principal, rate, compounding frequency and years, then watch the balance, effective rate and doubling time.",
  about:
    "A teaching model of compound interest. A principal P grows at a nominal annual rate r percent compounded n times a year for t years: A = P(1 + r/(100n))^(nt). The effective annual rate is (1 + r/(100n))^n − 1, and the doubling time follows from solving 2 = (1 + r/(100n))^(nT), i.e. T = ln 2 / [n ln(1 + r/(100n))], which is equivalent to ln 2 / ln(1 + effective rate). The model assumes the rate stays fixed, no money is added or withdrawn, and compounding is exact; inflation, tax and fees are ignored.",
  params: {
    principal: P.num("Principal", 50000, 1000, 1000000, 10000, nairaCompact),
    rate: P.num("Nominal annual rate", 10, 0.5, 30, 0.5, (v) => `${v.toFixed(1)}%`),
    comp: P.opt("Compounding", "monthly", ["annual", "quarterly", "monthly", "daily"], {
      annual: "Annually (n = 1)",
      quarterly: "Quarterly (n = 4)",
      monthly: "Monthly (n = 12)",
      daily: "Daily (n = 365)",
    }),
    years: P.num("Time", 6, 0, 30, 0.5, (v) => `${v.toFixed(1)} yr`),
  },
  model: (p) => {
    const scheme = COMP[p.comp] ?? COMP.monthly;
    const r = Math.max(0, p.rate) / 100;
    const per = r / scheme.n;
    const factor = Math.pow(1 + per, scheme.n * Math.max(0, p.years));
    const amount = Math.max(0, p.principal) * factor;
    const interest = amount - Math.max(0, p.principal);
    const effective = (Math.pow(1 + per, scheme.n) - 1) * 100;
    const doubleYears = per > 0 ? Math.LN2 / (scheme.n * Math.log(1 + per)) : 0;
    return {
      amount,
      interest,
      effective,
      doubleYears,
      periods: scheme.n * Math.max(0, p.years),
      principal: p.principal,
      rate: p.rate,
      years: p.years,
    };
  },
  entities: {
    amount: { label: "the balance", fmt: nairaCompact },
    interest: { label: "the interest earned", fmt: nairaCompact },
    effective: { label: "the effective annual rate", fmt: (v) => `${v.toFixed(2)}%` },
    doubleYears: { label: "the doubling time", fmt: (v) => `${trimmed(v, 1)} yr` },
    periods: { label: "compounding periods", fmt: (v) => trimmed(v, 0) },
    principal: { label: "the principal", fmt: nairaCompact, param: "principal" },
    rate: { label: "the nominal rate", fmt: (v) => `${v.toFixed(1)}%`, param: "rate" },
    years: { label: "the time", fmt: (v) => `${v.toFixed(1)} yr`, param: "years" },
  },
  moves: [
    {
      id: "now.growth",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["amount", "interest", "doubleYears"],
      entities: ["principal", "rate", "years", "amount", "interest"],
      say: (c) => {
        const s = COMP[c.p.comp] ?? COMP.monthly;
        return `${c.f("principal")} left at [[#rate]] a year compounded ${s.label} grows to [[#amount]] after [[#years]], earning [[#interest]] in interest.`;
      },
      unpack: () => [
        "Each compounding step multiplies the balance by (1 + r/n), so growth is multiplicative: the longer you wait, the more the interest itself starts earning interest.",
      ],
    },
    {
      id: "now.double",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["doubleYears", "effective"],
      say: (c) =>
        `At this rate and schedule the money doubles in about [[#doubleYears]], and the effective annual rate is [[#effective]] rather than the nominal [[#rate]].`,
    },
    {
      id: "mech.formula",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["years", "periods", "effective"],
      say: (c) =>
        `The balance multiplies by (1 + r/(100n)) once per period. Over [[#years]] there are [[#periods]] periods, so the whole factor is (1 + r/(100n))^[[periods]]; folding one year of that gives the effective rate [[#effective]].`,
    },
    {
      id: "mech.logs",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["doubleYears", "rate"],
      say: (c) =>
        `Doubling time comes from logarithms: solve (1 + r/(100n))^(nT) = 2 by taking logs, giving T = ln 2 / [n ln(1 + r/(100n))] = [[#doubleYears]] here. Notice [[#rate]] is the nominal rate; more frequent compounding raises the effective rate and shortens the doubling time a little.`,
    },
    shapMove("amount", (id) =>
      id === "principal" ? "the principal" : id === "rate" ? "the interest rate" : id === "comp" ? "the compounding schedule" : id === "years" ? "the time" : id
    ),
    {
      id: "claim.rate",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["amount"],
      say: (c) => `Raise the nominal rate by 5 points (up to 30%) and the balance would ${c.claim("rate-up")}.`,
    },
    {
      id: "claim.annual",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["amount"],
      say: (c) => `Switch to annual compounding at the same nominal rate and the balance would ${c.claim("annual-comp")}.`,
    },
    {
      id: "claim.years",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["amount"],
      say: (c) => `Wait 5 more years (up to 30 yr) and the balance would ${c.claim("years-up")}.`,
    },
  ],
  claims: [
    {
      id: "rate-up",
      label: "Balance with a rate 5 points higher",
      mod: (p) => ({ ...p, rate: Math.min(30, p.rate + 5) }),
      measure: (p, s) => s.amount,
      fmt: nairaCompact,
      why: (c) => {
        if (c.p.years <= 0) return "No time has passed yet, so the balance is still just the principal whatever the rate.";
        if (c.p.rate >= 29.999) return "The nominal rate is already at the 30% ceiling, so it cannot rise and the balance stays put.";
        return "A higher nominal rate raises the factor 1 + r/(100n) inside every compounding step. Over several periods the balance grows by a larger percentage; with zero years elapsed there is nothing to compound yet.";
      },
    },
    {
      id: "annual-comp",
      label: "Balance with annual compounding",
      mod: (p) => ({ ...p, comp: "annual" }),
      measure: (p, s) => s.amount,
      fmt: nairaCompact,
      why: (c, truth) => {
        if (c.p.comp === "annual") return "The account is already compounded annually, so switching changes nothing.";
        if (c.p.years <= 0) return "With zero years elapsed the balance is just the principal, so the compounding schedule cannot matter yet.";
        if (truth === "flat") return "At this small rate, short time or daily-to-monthly comparison, the change in compounding frequency makes less than a 0.4% difference to the balance, so it rounds to about the same.";
        return "Less frequent compounding earns interest on interest fewer times per year. Annual compounding gives the lowest balance of the four schedules at the same nominal rate, so the balance falls compared with quarterly, monthly or daily.";
      },
    },
    {
      id: "years-up",
      label: "Balance after 5 more years",
      mod: (p) => ({ ...p, years: Math.min(30, p.years + 5) }),
      measure: (p, s) => s.amount,
      fmt: nairaCompact,
      why: (c) =>
        c.p.years >= 29.999
          ? "The time is already at the 30-year limit, so the balance stays where it is."
          : "Every extra year multiplies the balance by another (1 + r/(100n))^n, which is more than 1 because the rate is positive. So the balance rises — the 30-year cap just trims how much time is added.",
    },
  ],
  scenarios: [
    {
      id: "double-rate",
      label: "Double the nominal rate",
      hint: "r × 2, capped at 30%, same schedule and time",
      mod: (p) => ({ ...p, rate: Math.min(30, p.rate * 2) }),
      predict: [
        {
          id: "dr-amount",
          q: "The nominal rate is doubled (up to 30%). What happens to the balance?",
          entity: "amount",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "A higher rate means a bigger factor per compounding period and so a larger balance after any positive time. It stays put only if the rate is already at 30%, the cap leaves it unchanged, or no time has passed yet.",
        },
        {
          id: "dr-double",
          q: "And what happens to the doubling time?",
          entity: "doubleYears",
          opts: dirOpts(0.02, { up: "Rises", down: "Falls", flat: "Stays about the same" }),
          why: () => "Doubling time T = ln 2 / [n ln(1 + r/(100n))]. A larger rate makes the denominator bigger, so the money takes less time to double — unless the rate is already at the 30% cap.",
        },
      ],
    },
    {
      id: "wait-double",
      label: "Wait one doubling time",
      hint: "Add the current doubling time to the clock, capped at 30 yr",
      mod: (p) => {
        const s = COMP[p.comp] ?? COMP.monthly;
        const per = Math.max(0, p.rate) / 100 / s.n;
        const dbl = per > 0 ? Math.LN2 / (s.n * Math.log(1 + per)) : 0;
        return { ...p, years: Math.min(30, p.years + dbl) };
      },
      predict: [
        {
          id: "wd-amount",
          q: "The clock advances by one doubling time (capped at 30 years). What happens to the balance?",
          entity: "amount",
          opts: dirOpts(0.02, { up: "Rises — about doubles if the cap allows", down: "Falls", flat: "Stays about the same" }),
          why: () => "By definition, one doubling time multiplies the balance by 2. If the 30-year cap cuts the wait short the balance still rises (because the rate is positive) but by less than double; if the clock is already at 30 years it stays put.",
        },
        {
          id: "wd-interest",
          q: "And what happens to the interest earned?",
          entity: "interest",
          opts: dirOpts(0.02, { up: "Rises — about doubles if the cap allows", down: "Falls", flat: "Stays about the same" }),
          why: () => "Interest is balance minus principal, so when the balance doubles the interest also doubles (and more precisely: 2A − P = 2(A − P) + P). Under the 30-year cap it rises by less; at the cap it stays put.",
        },
      ],
    },
    {
      id: "comp-monthly",
      label: "Compound monthly",
      hint: "Switch the schedule to monthly, same nominal rate",
      mod: (p) => ({ ...p, comp: "monthly" }),
      predict: [
        {
          id: "cm-amount",
          q: "The schedule changes to monthly compounding. What happens to the balance?",
          entity: "amount",
          opts: dirOpts(0.005, {
            up: "Rises — monthly compounding helps a little",
            down: "Falls — daily compounding was slightly better",
            flat: "Stays nearly the same (already monthly, no time, or tiny effect)",
          }),
          why: () => "Monthly compounding beats annual or quarterly at the same nominal rate, so the balance rises. Against daily compounding it is very slightly lower (daily compounds a bit more often), though the gap is tiny at low rates and can round to the same. With zero years, or if the account is already monthly, nothing changes.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "compound-formula",
      title: "The compound interest formula",
      source: "Standard mathematics result",
      gist: "A = P(1 + r/(100n))^(nt) for principal P, nominal annual rate r percent, n compounds per year and t years; solving for double gives T = ln 2 / [n ln(1 + r/(100n))].",
      detail:
        "At each compounding period the balance is multiplied by 1 + r/(100n). After nt periods the repeated multiplication becomes a power, giving A = P(1 + r/(100n))^(nt). The effective annual rate strips the schedule down to one year: (1 + r/(100n))^n − 1. Doubling time is the t that makes the factor 2; taking natural logarithms turns the power into a product and gives T = ln 2 / [n ln(1 + r/(100n))]. The same equations describe exponential growth generally.",
      worked: (c) => {
        const s = COMP[c.p.comp] ?? COMP.monthly;
        return `P = ${c.f("principal")}, r = ${c.f("rate")}, compounded ${s.label} for ${c.f("years")}: A = ${c.f("principal")} × (1 + ${trimmed(c.p.rate / 100 / s.n, 5)})^(${s.n} × ${trimmed(c.p.years, 1)}) = ${c.f("amount")}. Interest is ${c.f("interest")} and the doubling time is ${c.f("doubleYears")}.`;
      },
      liveIds: ["amount", "interest", "effective", "doubleYears"],
    }),
    noteImport({
      id: "rule-72",
      title: "The rule of 72 as a quick estimate",
      source: "Standard mathematics rule of thumb",
      gist: "Divide 72 by the annual percentage rate to estimate the doubling time in years; it is a handy approximation for modest rates, not an exact formula.",
      detail:
        "The exact doubling time is ln 2 / ln(1 + R) for an effective annual rate R as a decimal, about 69.3/R for small R. The rule of 72 uses 72/R, which is easier to divide mentally and stays reasonably close for rates between roughly 4% and 15%; it drifts as rates get large or very small. Here the model computes the exact logarithmic doubling time from the nominal rate and compounding schedule.",
      worked: (c) => {
        const eff = c.v("effective") / 100;
        const est = c.v("effective") > 0 ? 72 / c.v("effective") : 0;
        return `The effective annual rate is ${c.f("effective")}, so the exact doubling time is ${c.f("doubleYears")}. The rule of 72 estimates 72 / ${trimmed(c.v("effective"), 2)} ≈ ${trimmed(est, 1)} years — close for modest rates, but only an estimate.`;
      },
      liveIds: ["effective", "doubleYears"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "years",
      yEntity: "amount",
      title: "Balance against time",
      xLabel: "time (years)",
      yLabel: "balance",
      xFmt: (v) => trimmed(v, 0),
      yFmt: (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}m` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : trimmed(v, 0)),
      tableIds: ["amount", "interest", "effective", "doubleYears"],
      markerLabel: `now ${c.f("amount")}`,
    }),
});

/* ------------------------------------------------------------------ */
/* 4. Arithmetic and geometric progressions (progressions)             */
/* ------------------------------------------------------------------ */
const apgpSeries = defineDoc({
  slug: "ap-gp-series",
  title: "Arithmetic and geometric progressions",
  subject: "mathematics",
  topic: "progressions",
  subtitle: "Common difference, common ratio and the nth term and sum",
  blurb: "Switch between an AP and a GP, then move the start, step or ratio and the term count to see how terms and sums grow.",
  about:
    "A teaching model of two number patterns. An arithmetic progression (AP) adds a fixed common difference d at each step: nth term = a + (n − 1)d and sum = n/2 × [2a + (n − 1)d]. A geometric progression (GP) multiplies by a fixed common ratio r at each step: nth term = a r^(n − 1) and sum = a(r^n − 1)/(r − 1) for r ≠ 1, or a × n when r = 1. Both formulas are exact for any real terms; negative differences and ratios below 1 are allowed, and the model only uses the parameter of the active progression type.",
  params: {
    mode: P.opt("Progression", "ap", ["ap", "gp"], { ap: "Arithmetic (AP)", gp: "Geometric (GP)" }),
    a: P.num("First term", 4, 1, 20, 1, (v) => trimmed(v, 1)),
    d: P.num("Common difference d", 3, -5, 10, 0.5, (v) => trimmed(v, 1), { when: (p) => p.mode === "ap" }),
    r: P.num("Common ratio r", 1.5, 0.5, 2, 0.05, (v) => v.toFixed(2), { when: (p) => p.mode === "gp" }),
    n: P.num("Number of terms", 8, 1, 20, 1, (v) => `${Math.round(v)} terms`),
  },
  model: (p) => {
    const n = Math.max(1, p.n);
    const a = p.a;
    let term: number, sum: number;
    if (p.mode === "gp") {
      const r = p.r;
      term = a * Math.pow(r, n - 1);
      sum = Math.abs(r - 1) < 1e-9 ? a * n : (a * (Math.pow(r, n) - 1)) / (r - 1);
    } else {
      const d = p.d;
      term = a + (n - 1) * d;
      sum = (n / 2) * (2 * a + (n - 1) * d);
    }
    return { term, sum, average: sum / n, a, d: p.d, r: p.r, n };
  },
  entities: {
    term: { label: "the nth term", fmt: mathSmall },
    sum: { label: "the sum of n terms", fmt: mathSmall },
    average: { label: "the average term", fmt: mathSmall },
    a: { label: "the first term", fmt: (v) => trimmed(v, 1), param: "a" },
    d: { label: "the common difference", fmt: (v) => trimmed(v, 1), param: "d" },
    r: { label: "the common ratio", fmt: (v) => v.toFixed(2), param: "r" },
    n: { label: "the number of terms", fmt: (v) => trimmed(v, 0), param: "n" },
  },
  moves: [
    {
      id: "now.term",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["term", "sum"],
      entities: ["a", "d", "r", "n", "term", "sum"],
      when: () => true,
      say: (c) =>
        c.p.mode === "gp"
          ? `Starting at [[#a]] with common ratio [[#r]], the [[#n]]th term of the geometric progression is [[#term]] and the sum of the first [[#n]] terms is [[#sum]].`
          : `Starting at [[#a]] with common difference [[#d]], the [[#n]]th term of the arithmetic progression is [[#term]] and the sum of the first [[#n]] terms is [[#sum]].`,
      unpack: () => [
        "An AP changes by adding the same number each time; a GP changes by multiplying by the same number each time. That single difference makes one grow in a straight line and the other curve.",
      ],
    },
    {
      id: "now.avg",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      entities: ["n", "average"],
      say: (c) => `Across the [[#n]] terms the average term is [[#average]].`,
    },
    {
      id: "mech.ap",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["a", "d", "n", "term", "sum"],
      when: (c) => c.p.mode === "ap",
      say: (c) =>
        `Each step adds [[#d]] to the term before, so after [[#n]] terms the last value is [[#term]]. Pairing the first and last terms, and the second with the second-last, shows the sum is n/2 × (first + last) = [[#sum]].`,
    },
    {
      id: "mech.gp",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["a", "r", "n", "term", "sum"],
      when: (c) => c.p.mode === "gp",
      say: (c) =>
        `Each step multiplies the previous term by [[#r]], so the nth term is [[#a]] × [[#r]]^(n − 1) = [[#term]]. Adding the geometric series and subtracting r times it cancels the middle terms and leaves the sum formula, which gives [[#sum]] (or a × n when r = 1).`,
    },
    shapMove("sum", (id) =>
      id === "mode" ? "the choice of progression" : id === "a" ? "the first term" : id === "d" ? "the common difference" : id === "r" ? "the common ratio" : id === "n" ? "the term count" : id
    ),
    {
      id: "claim.d",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["sum"],
      say: (c) => `In the AP, raise the common difference by 2 (up to 10) and the sum of the first n terms would ${c.claim("d-up")}.`,
    },
    {
      id: "claim.r",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["sum"],
      say: (c) => `In the GP, raise the common ratio by 0.25 (up to 2) and the sum of the first n terms would ${c.claim("r-up")}.`,
    },
    {
      id: "claim.a",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["sum"],
      say: (c) => `Add 5 to the first term (up to 20) and the sum of the first n terms would ${c.claim("a-up")}.`,
    },
  ],
  claims: [
    {
      id: "d-up",
      label: "AP sum with d raised by 2",
      mod: (p) => ({ ...p, d: Math.min(10, p.d + 2) }),
      measure: (p, s) => s.sum,
      fmt: mathSmall,
      why: (c, truth) => {
        if (c.p.mode !== "ap") return "The progression is currently geometric, where the common difference d is not used, so changing it leaves every term and the sum unchanged.";
        if (c.p.n <= 1) return "With only one term the sum is just the first term, so the common difference cannot affect it.";
        if (c.p.d >= 9.999) return "The common difference is already at its 10 maximum, so the sum stays put.";
        if (truth === "flat") return "The change in d is too small here to move the sum by 0.4% or more.";
        return "In an AP, sum = n/2 × [2a + (n − 1)d]. With n ≥ 2 the sum increases as d increases, because more of the larger later terms enter the total; the 10 cap can trim the increase.";
      },
    },
    {
      id: "r-up",
      label: "GP sum with r raised by 0.25",
      mod: (p) => ({ ...p, r: Math.min(2, p.r + 0.25) }),
      measure: (p, s) => s.sum,
      fmt: mathSmall,
      why: (c, truth) => {
        if (c.p.mode !== "gp") return "The progression is currently arithmetic, where the common ratio r is not used, so changing it leaves the sum unchanged.";
        if (c.p.n <= 1) return "With only one term the sum is just the first term, so the ratio cannot affect it.";
        if (c.p.r >= 1.999) return "The common ratio is already at its 2 maximum, so the sum stays put.";
        if (truth === "flat") return "The ratio change is too small here to move the sum by 0.4% or more.";
        return "With positive first term, raising r raises every term after the first (a r^k for k ≥ 1), so the geometric sum rises. Below r = 1 the series is converging toward a/(1 − r); above 1 the later terms grow fast.";
      },
    },
    {
      id: "a-up",
      label: "Sum with the first term 5 larger",
      mod: (p) => ({ ...p, a: Math.min(20, p.a + 5) }),
      measure: (p, s) => s.sum,
      fmt: mathSmall,
      why: (c) =>
        c.p.a >= 19.999
          ? "The first term is already at its 20 maximum, so the sum stays put."
          : "Every term is proportional to the first term a — the difference or ratio only sets the pattern of multipliers — so adding 5 to a raises the sum (up to the 20 cap).",
    },
  ],
  scenarios: [
    {
      id: "add-five",
      label: "Add five more terms",
      hint: "n + 5, capped at 20 terms",
      mod: (p) => ({ ...p, n: Math.min(20, p.n + 5) }),
      predict: [
        {
          id: "af-term",
          q: "Five more terms are included (up to 20). What happens to the nth (last) term?",
          entity: "term",
          opts: dirOpts(0.02, {
            up: "Rises (d > 0 in the AP, or r > 1 in the GP)",
            down: "Falls (d < 0 in the AP, or r < 1 in the GP)",
            flat: "Stays about the same (d = 0, r = 1, or already 20 terms)",
          }),
          why: () => "In an AP the term changes by 5d, so its direction follows the sign of d. In a GP the term is multiplied by r^5 (or reduced relative to it), so it rises when r > 1, falls when r < 1 and stays when r = 1. With n already at 20 nothing changes.",
        },
        {
          id: "af-avg",
          q: "And what happens to the average term?",
          entity: "average",
          opts: dirOpts(0.02, {
            up: "Rises (d > 0 in the AP, or r > 1 in the GP)",
            down: "Falls (d < 0 in the AP, or r < 1 in the GP)",
            flat: "Stays about the same (d = 0, r = 1, or already 20 terms)",
          }),
          why: () => "In an AP the average is a + (n − 1)d/2, so adding terms shifts it by 5d/2: up when d > 0, down when d < 0. In a GP with r > 1 the later, larger terms pull the average up; with r < 1 the shrinking terms pull it down; with r = 1 it stays at a. If n is already at the 20-term cap nothing moves.",
        },
      ],
    },
    {
      id: "double-n",
      label: "Double the number of terms",
      hint: "n × 2, capped at 20 terms",
      mod: (p) => ({ ...p, n: Math.min(20, Math.round(p.n * 2)) }),
      predict: [
        {
          id: "dn-avg",
          q: "The number of terms is doubled (up to 20). What happens to the average term?",
          entity: "average",
          opts: dirOpts(0.02, {
            up: "Rises (d > 0 in AP, or r > 1 in GP)",
            down: "Falls (d < 0 in AP, or r < 1 in GP)",
            flat: "Stays the same (d = 0 / r = 1, or already 20 terms)",
          }),
          why: () => "In an AP the average of n terms is a + (n − 1)d/2, so it rises with n when d > 0 and falls when d < 0. In a GP with r > 1 the later, larger terms pull the average up; with r < 1 the shrinking later terms pull it down; with r = 1 it stays at a. If n is already 20 or the cap leaves n unchanged, it stays put.",
        },
        {
          id: "dn-term",
          q: "And what happens to the last term?",
          entity: "term",
          opts: dirOpts(0.02, {
            up: "Rises (d > 0 or r > 1)",
            down: "Falls (d < 0 or r < 1)",
            flat: "Stays about the same (already 20 terms, or d = 0 / r = 1)",
          }),
          why: () => "Doubling the term count moves the last term further along the pattern: in an AP it shifts by (n_new − n)d, in a GP it multiplies by r^(n_new − n). With d = 0 or r = 1 every term equals a, and at the 20-term cap nothing moves.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "ap-formulas",
      title: "Arithmetic progression: nth term and sum",
      source: "Standard mathematics result",
      gist: "For first term a and common difference d: nth term Tₙ = a + (n − 1)d and sum Sₙ = n/2 × [2a + (n − 1)d] = n/2 × (first + last).",
      detail:
        "An AP has the form a, a + d, a + 2d, …; the k-th term is a + (k − 1)d because the first term adds d zero times. To sum the first n terms, write the sum forwards and backwards and add the two lines: each of the n columns adds up to first + last = 2a + (n − 1)d, so Sₙ = n/2 × [2a + (n − 1)d]. The average of the terms is therefore the midpoint of the first and last terms, a + (n − 1)d/2.",
      worked: (c) => {
        const n = Math.max(1, c.p.n), a = c.p.a, d = c.p.d;
        const t = a + (n - 1) * d;
        const s = (n / 2) * (2 * a + (n - 1) * d);
        return `AP formula check with a = ${trimmed(a, 1)}, d = ${trimmed(d, 1)}, n = ${trimmed(n, 0)}: Tₙ = ${trimmed(a, 1)} + ${trimmed(n - 1, 0)} × ${trimmed(d, 1)} = ${mathSmall(t)}, and Sₙ = ${trimmed(n, 0)}/2 × [2(${trimmed(a, 1)}) + ${trimmed(n - 1, 0)}(${trimmed(d, 1)})] = ${mathSmall(s)}.`;
      },
      liveIds: ["term", "sum", "average"],
    }),
    noteImport({
      id: "gp-formulas",
      title: "Geometric progression: nth term and sum",
      source: "Standard mathematics result",
      gist: "For first term a and common ratio r: nth term Tₙ = a r^(n − 1) and sum Sₙ = a(r^n − 1)/(r − 1) for r ≠ 1, or a n when r = 1.",
      detail:
        "A GP has the form a, ar, ar², …; multiplying r by itself (n − 1) times gives the nth term. For the sum, let S = a + ar + … + ar^(n − 1); then rS = ar + … + ar^n. Subtracting cancels every middle term and leaves (r − 1)S = a(r^n − 1), giving the formula when r ≠ 1. When r = 1 every term equals a, so the sum is simply a × n. If |r| < 1 the infinite sum would converge to a/(1 − r); if |r| ≥ 1 it does not.",
      worked: (c) => {
        const n = Math.max(1, c.p.n), a = c.p.a, r = c.p.r;
        const t = a * Math.pow(r, n - 1);
        const s = Math.abs(r - 1) < 1e-9 ? a * n : (a * (Math.pow(r, n) - 1)) / (r - 1);
        return `GP formula check with a = ${trimmed(a, 1)}, r = ${r.toFixed(2)}, n = ${trimmed(n, 0)}: Tₙ = ${trimmed(a, 1)} × ${r.toFixed(2)}^${trimmed(n - 1, 0)} = ${mathSmall(t)}, and Sₙ = ${mathSmall(s)}.`;
      },
      liveIds: ["term", "sum", "average"],
    }),
  ],
  artifact: (s, c) => {
    const count = Math.min(6, Math.max(1, Math.round(c.p.n)));
    const items = Array.from({ length: count }, (_, i) => {
      const k = i + 1;
      const value =
        c.p.mode === "gp"
          ? c.p.a * Math.pow(c.p.r, k - 1)
          : c.p.a + (k - 1) * c.p.d;
      return { label: `T${k}`, value, display: mathSmall(value), color: k === count ? C.zest : C.teal };
    });
    return barScene({
      title: `First ${count} term${count === 1 ? "" : "s"} of the ${c.p.mode === "gp" ? "geometric" : "arithmetic"} progression`,
      items,
      fmt: mathSmall,
      table: tableOf(c, ["term", "sum", "average"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 5. Centre, spread and an outlier (statistics)                       */
/* ------------------------------------------------------------------ */
const dataSpread = defineDoc({
  slug: "data-spread",
  title: "Mean, median and the pull of an outlier",
  subject: "mathematics",
  topic: "statistics",
  subtitle: "Five readings, one outlier, and the difference between centre and spread",
  blurb: "Move the centre, the step between readings and the outlier, then watch the mean, median, range and standard deviation move.",
  about:
    "A teaching data set of five readings built from a centre c, a regular step s and an outlier amount o: c − 2s, c − s, c, c + s and c + 2s + o, with s ≥ 0 and o ≥ 0. The median is always the middle reading c, while the outlier lifts the mean to c + o/5. The range is the largest minus the smallest reading, and the standard deviation shown is the population standard deviation √(Σ(x − mean)² / 5). Variance splits into the regular part 2s² plus the outlier contribution 0.16 o². Dividing by 5 is the population convention; sample standard deviation would divide by 4, so the numbers here are slightly smaller.",
  params: {
    center: P.num("Centre reading", 60, 40, 90, 1, (v) => `${v.toFixed(0)} marks`),
    spread: P.num("Step between readings", 6, 0, 15, 0.5, (v) => `${v.toFixed(1)} marks`),
    outlier: P.num("Outlier addition", 12, 0, 40, 1, (v) => `${v.toFixed(0)} marks`),
  },
  model: (p) => {
    const c = p.center, s = Math.max(0, p.spread), o = Math.max(0, p.outlier);
    const vals = [c - 2 * s, c - s, c, c + s, c + 2 * s + o];
    const mean = vals.reduce((a, x) => a + x, 0) / 5;
    const variance = vals.reduce((a, x) => a + (x - mean) * (x - mean), 0) / 5;
    return {
      mean,
      median: c,
      range: vals[4] - vals[0],
      sd: Math.sqrt(variance),
      variance,
      low: vals[0],
      top: vals[4],
      pull: mean - c,
      center: c,
      spread: s,
      outlier: o,
    };
  },
  entities: {
    mean: { label: "the mean", fmt: (v) => `${trimmed(v, 2)} marks` },
    median: { label: "the median", fmt: (v) => `${trimmed(v, 1)} marks` },
    range: { label: "the range", fmt: (v) => `${trimmed(v, 1)} marks` },
    sd: { label: "the standard deviation", fmt: (v) => `${trimmed(v, 2)} marks` },
    variance: { label: "the variance", fmt: (v) => `${trimmed(v, 2)} marks²` },
    low: { label: "the smallest reading", fmt: (v) => `${trimmed(v, 1)}` },
    top: { label: "the largest reading", fmt: (v) => `${trimmed(v, 1)}` },
    pull: { label: "the outlier's pull on the mean", fmt: (v) => `${trimmed(v, 2)} marks` },
    center: { label: "the centre reading", fmt: (v) => `${trimmed(v, 0)} marks`, param: "center" },
    spread: { label: "the step", fmt: (v) => `${trimmed(v, 1)} marks`, param: "spread" },
    outlier: { label: "the outlier addition", fmt: (v) => `${trimmed(v, 0)} marks`, param: "outlier" },
  },
  moves: [
    {
      id: "now.five",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["mean", "median", "sd"],
      entities: ["low", "top", "mean", "median", "range", "sd"],
      say: (c) =>
        `Five readings run from [[#low]] to [[#top]], with mean [[#mean]] and median [[#median]]. The range is [[#range]] and the standard deviation is [[#sd]].`,
      unpack: () => [
        "The five readings are the centre minus twice the step, minus one step, the centre itself, plus one step, and a largest reading that also carries the outlier addition.",
      ],
    },
    {
      id: "now.outlier",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["median", "pull", "range"],
      say: (c) =>
        `The median stays at [[#median]] because it is just the middle reading, but the outlier pulls the mean [[#pull]] above it and stretches the range to [[#range]].`,
    },
    {
      id: "mech.sd",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["mean", "variance", "sd"],
      say: (c) =>
        `Standard deviation squares each reading's distance from the mean [[#mean]], averages those squares to give the variance [[#variance]], then takes the square root to return to marks: [[#sd]].`,
    },
    {
      id: "mech.shift",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["center", "spread", "range", "sd"],
      say: (c) =>
        `Changing the centre [[#center]] slides every reading by the same amount, so range ([[#range]]) and standard deviation ([[#sd]]) do not move. Changing the step [[#spread]] stretches the four regular gaps instead: spread measures rise, while the median stays put.`,
    },
    shapMove("sd", (id) => (id === "center" ? "the centre" : id === "spread" ? "the step between readings" : id === "outlier" ? "the outlier" : id)),
    {
      id: "claim.outlier",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["mean"],
      say: (c) => `Add 10 marks to the outlier (up to 40) and the mean would ${c.claim("outlier-up")}.`,
    },
    {
      id: "claim.spread",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["sd"],
      say: (c) => `Widen the step by 2 marks (up to 15) and the standard deviation would ${c.claim("spread-up")}.`,
    },
    {
      id: "claim.center",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["sd"],
      say: (c) => `Raise the centre by 10 marks (up to 90) and the standard deviation would ${c.claim("center-sd")}.`,
    },
  ],
  claims: [
    {
      id: "outlier-up",
      label: "Mean with the outlier 10 higher",
      mod: (p) => ({ ...p, outlier: Math.min(40, p.outlier + 10) }),
      measure: (p, s) => s.mean,
      fmt: (v) => `${trimmed(v, 2)} marks`,
      why: (c) =>
        c.p.outlier >= 39.999
          ? "The outlier addition is already at its 40-mark limit, so the mean stays put."
          : "The outlier changes only one of the five readings, so the total rises by 10 and the mean rises by 10/5 = 2 marks. The median is still the middle reading and does not move.",
    },
    {
      id: "spread-up",
      label: "Standard deviation with the step 2 larger",
      mod: (p) => ({ ...p, spread: Math.min(15, p.spread + 2) }),
      measure: (p, s) => s.sd,
      fmt: (v) => `${trimmed(v, 2)} marks`,
      why: (c) =>
        c.p.spread >= 14.999
          ? "The step between readings is already at its 15-mark maximum, so the readings cannot spread further and the standard deviation stays put."
          : "Variance is 2s² + 0.16o², so a larger step s widens the four regular gaps and increases the variance (and with it the standard deviation), even though the outlier amount is unchanged.",
    },
    {
      id: "center-sd",
      label: "Standard deviation with the centre 10 higher",
      mod: (p) => ({ ...p, center: Math.min(90, p.center + 10) }),
      measure: (p, s) => s.sd,
      fmt: (v) => `${trimmed(v, 2)} marks`,
      why: () => "Adding the same constant to every reading shifts the mean by that constant too, so each deviation from the mean is unchanged. Variance and standard deviation therefore stay exactly the same — the flat result is the lesson, not a limitation.",
    },
  ],
  scenarios: [
    {
      id: "remove-outlier",
      label: "Remove the outlier",
      hint: "Set the outlier addition to 0",
      mod: (p) => ({ ...p, outlier: 0 }),
      predict: [
        {
          id: "ro-mean",
          q: "The outlier addition is removed. What happens to the mean?",
          entity: "mean",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls towards the median", flat: "Stays about the same (there was no outlier)" }),
          why: () => "Mean = centre + outlier/5. Removing the outlier drops the mean by o/5, though when o is very small compared with the centre the drop can be less than 0.5% and round to the same; if o was already 0 nothing changes.",
        },
        {
          id: "ro-sd",
          q: "And what happens to the standard deviation?",
          entity: "sd",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — the readings are more tightly clustered", flat: "Stays about the same (there was no outlier)" }),
          why: () => "Variance = 2s² + 0.16o², so removing the outlier deletes the 0.16o² term and lowers the standard deviation unless o was already 0 (or the term was tiny next to 2s²).",
        },
      ],
    },
    {
      id: "double-step",
      label: "Double the step",
      hint: "spread × 2, capped at 15 marks",
      mod: (p) => ({ ...p, spread: Math.min(15, p.spread * 2) }),
      predict: [
        {
          id: "ds-sd",
          q: "The step between readings is doubled (up to 15). What happens to the standard deviation?",
          entity: "sd",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls", flat: "Stays about the same (step is 0, or already capped)" }),
          why: () => "Variance = 2s² + 0.16o² increases when s increases, so the standard deviation rises — unless s is already at 15, the 15-mark cap blocks the doubling, or s = 0 and the cap/zero step leaves the variance unchanged.",
        },
        {
          id: "ds-median",
          q: "And what happens to the median?",
          entity: "median",
          opts: dirOpts(0.001, { up: "Rises", down: "Falls", flat: "Stays exactly the same — it is still the centre reading" }),
          why: () => "The five readings stay in order with the centre reading third, whatever the step size, so the median is always the centre and never moves when only the step changes.",
        },
      ],
    },
    {
      id: "shift-all",
      label: "Add 10 marks to every reading",
      hint: "Raise the centre by 10, capped at 90",
      mod: (p) => ({ ...p, center: Math.min(90, p.center + 10) }),
      predict: [
        {
          id: "sa-mean",
          q: "The centre rises by 10 marks (up to 90), which lifts all five readings by 10. What happens to the mean?",
          entity: "mean",
          opts: dirOpts(0.01, { up: "Rises by 10", down: "Falls", flat: "Stays about the same (already at 90)" }),
          why: () => "Adding 10 to every reading adds 10 to the total and therefore 1 to each fifth, so the mean rises by 10 — unless the centre is already at the 90 ceiling.",
        },
        {
          id: "sa-sd",
          q: "And what happens to the standard deviation?",
          entity: "sd",
          opts: dirOpts(0.001, { up: "Rises", down: "Falls", flat: "Stays exactly the same — spread is unchanged" }),
          why: () => "Every reading and the mean both shift by 10, so the gaps between readings and the mean do not change at all. Standard deviation measures spread, not position, so it stays the same.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "sd-def",
      title: "Mean and standard deviation of a data set",
      source: "Standard statistics result",
      gist: "Mean = sum of values ÷ count; variance is the mean of the squared deviations from the mean; standard deviation is the square root of the variance.",
      detail:
        "For values x₁…xₙ with mean x̄, the deviation of each reading is xᵢ − x̄. Squaring removes signs and punishes large gaps more heavily, and averaging gives the variance. Taking the square root returns to the original units. This page uses the population convention (divide by 5). If the five readings were treated as a sample of a larger population, the sample standard deviation would divide the squared deviations by 4 instead, giving a slightly larger value.",
      worked: (c) =>
        `Current mean ${c.f("mean")}; squared deviations average to the variance ${c.f("variance")}, and its square root is the standard deviation ${c.f("sd")}. The range, a simpler spread measure, is ${c.f("range")}.`,
      liveIds: ["mean", "variance", "sd", "range"],
    }),
    noteImport({
      id: "outlier-effect",
      title: "Why an outlier moves the mean but not the median",
      source: "Past Graph model note",
      gist: "For these five readings the median is the centre c, the mean is c + o/5 and the variance is 2s² + 0.16o², so the outlier sways the mean and the standard deviation but leaves the median alone.",
      detail:
        "The readings are c − 2s, c − s, c, c + s and c + 2s + o. Their sum is 5c + o, so the mean is c + o/5. The middle reading when sorted is always c, since o ≥ 0 pushes the largest reading further up, so the median is c. The squared deviations split neatly: the four regular gaps contribute 2s² to the variance and the outlier adds 0.16o² with no cross term. That is why the mean and standard deviation are sensitive to extreme readings while the median is robust.",
      worked: (c) =>
        `With centre ${c.f("center")}, step ${c.f("spread")} and outlier addition ${c.f("outlier")}: median ${c.f("median")}, mean ${c.f("mean")}, so the pull is ${c.f("pull")}. Standard deviation ${c.f("sd")}, variance ${c.f("variance")}, range ${c.f("range")}.`,
      liveIds: ["mean", "median", "pull", "sd", "variance"],
    }),
  ],
  artifact: (s, c) => {
    const c0 = c.p.center, sp = Math.max(0, c.p.spread), o = Math.max(0, c.p.outlier);
    const vals = [c0 - 2 * sp, c0 - sp, c0, c0 + sp, c0 + 2 * sp + o];
    const items = vals.map((v, i) => ({
      label: i === 4 ? "Outlier" : `Reading ${i + 1}`,
      value: v,
      display: trimmed(v, 1),
      color: i === 4 ? C.zest : C.teal,
    }));
    return barScene({
      title: "Five readings (the last bar carries the outlier)",
      items,
      fmt: (v) => trimmed(v, 1),
      table: tableOf(c, ["mean", "median", "range", "sd", "variance"]),
    });
  },
});

export const mathematicsDocs = [quadraticExplorer, trigTriangle, compoundGrowth, apgpSeries, dataSpread];
