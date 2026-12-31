import type { Step, StepMove } from "./types";

/**
 * Step-move engine.
 *
 * A step is a TRANSITION, not a page. Every tile therefore has to be a
 * candidate move from the state the student is standing in. The old engine
 * offered meta choices ("jump to step 3", "force the answer"); those are gone.
 *
 * Authored moves live on the step (`step.wrong`). When the archive has no
 * authored pair, this module derives two concrete alternatives from the
 * step's own working: swap the inverse operation, invert the ratio, drop the
 * square, use Celsius without converting, add parallel resistors, reverse the
 * arrow, and so on. Every wrong move is intended to be a mistake a real
 * student could make, and every one carries the exact reason it fails.
 */

export type StepChoice = {
  key: string;
  title: string;
  content: string;
  correct: boolean;
  why: string;
};

const META =
  /\b(skip|jump|force the|guess|assume the answer|move on|step \d|later step|next step|not yet earned)\b/i;

const OP_NAME: Record<string, string> = {
  "+": "adding",
  "-": "subtracting",
  "−": "subtracting",
  "×": "multiplying",
  "*": "multiplying",
  "÷": "dividing",
  "/": "dividing",
};

const SUP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};

function sup(n: number) {
  return String(n).split("").map((c) => SUP[c] ?? c).join("");
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "";
  const abs = Math.abs(n);
  if (abs >= 1e6 || (abs > 0 && abs < 0.001)) {
    const [mant, exp] = n.toExponential(2).split("e");
    return `${Number(mant)} × 10${sup(Number(exp))}`;
  }
  return String(Number(n.toPrecision(4)));
}

function short(s: string, n: number) {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  /* Prefer a real clause boundary: a formula cut mid-way is worse than a
     shorter but complete statement. */
  let at = -1;
  for (const b of ["; ", ", ", " → ", " so ", " because ", " then ", " giving "]) {
    at = Math.max(at, cut.lastIndexOf(b));
  }
  if (at >= n * 0.55) return `${cut.slice(0, at).trimEnd()}…`;
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > n * 0.7 ? space : n).trimEnd()}…`;
}

/* ------------------------------------------------------------------ */
/* A very small arithmetic evaluator: no eval, no dependency.          */
/* ------------------------------------------------------------------ */

function evalMath(raw: string): number | null {
  let s = raw
    .replace(/[−–]/g, "-")
    .replace(/[×xX]/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "**2")
    .replace(/³/g, "**3")
    .replace(/√/g, "sqrt")
    .replace(/π/g, String(Math.PI))
    .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)")
    .replace(/\b(sin|cos|tan)\s*(\d+(?:\.\d+)?)\s*°/g, (_m, f, d) =>
      `Math.${f}(${Number(d) * Math.PI / 180})`
    )
    .replace(/Math\.(sin|cos|tan)\(/g, (_m, f) => `__${f}(`)
    .replace(/\s+/g, "")
    .replace(/,/g, "");
  /* strip units that cling to the final number */
  s = s.replace(/(\d)(kg|mg|g|mol|dm|cm|mm|km|m|ms|s|K|A|V|W|J|N|Pa|Hz|C|F|T|Ω|ohm)\b/g, "$1");

  let i = 0;
  const peek = () => s[i];
  const eat = (c: string) => {
    if (s[i] === c) {
      i++;
      return true;
    }
    return false;
  };
  function number(): number | null {
    if (s.startsWith("__sin(", i) || s.startsWith("__cos(", i) || s.startsWith("__tan(", i)) {
      const fn = s.slice(i + 2, i + 5);
      i += 6;
      const v = expr();
      eat(")");
      if (v == null) return null;
      return fn === "sin" ? Math.sin(v) : fn === "cos" ? Math.cos(v) : Math.tan(v);
    }
    if (s.startsWith("sqrt(", i)) {
      i += 5;
      const v = expr();
      eat(")");
      return v == null ? null : Math.sqrt(v);
    }
    const at = i;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    if (i === at) return null;
    const n = Number(s.slice(at, i));
    return Number.isFinite(n) ? n : null;
  }
  function factor(): number | null {
    if (eat("(")) {
      const v = expr();
      eat(")");
      return v;
    }
    if (eat("-")) {
      const v = factor();
      return v == null ? null : -v;
    }
    if (eat("+")) return factor();
    return number();
  }
  function power(): number | null {
    let v = factor();
    if (v == null) return null;
    if (s.startsWith("**", i)) {
      i += 2;
      const e = power();
      if (e == null) return null;
      v = Math.pow(v, e);
    }
    return v;
  }
  function term(): number | null {
    let v = power();
    if (v == null) return null;
    while (peek() === "*" || peek() === "/") {
      const op = s[i++];
      const r = power();
      if (r == null) return null;
      v = op === "*" ? v * r : r === 0 ? NaN : v / r;
    }
    return v;
  }
  function expr(): number | null {
    let v = term();
    if (v == null) return null;
    while (peek() === "+" || peek() === "-") {
      const op = s[i++];
      const r = term();
      if (r == null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  const v = expr();
  return i === s.length && Number.isFinite(v) ? v : null;
}

/* ------------------------------------------------------------------ */
/* Reading the working that a step carries.                            */
/* ------------------------------------------------------------------ */

type Calc = {
  lhs: string;
  expr: string;
  result: string;
  unit: string;
};

function isArithmetic(s: string) {
  const t = s.trim();
  if (!t || t.length > 90) return false;
  if (/[=→]/.test(t)) return false;
  if (!/[0-9]/.test(t)) return false;
  const ops = t.match(/[+\-−×÷*/^²³√]/g) ?? [];
  if (!ops.length) return false;
  /* a phrase with an em dash or a long word is prose, not working */
  if (/[a-z]{4,}/i.test(t.replace(/\b(?:sin|cos|tan|log|ln|sqrt|mol|dm|cm|mm|kg|ohm|half|life)\b/gi, ""))) {
    return false;
  }
  return true;
}

function splitUnit(result: string): { value: string; unit: string } {
  const m = result.trim().match(/^([±]?[\d.]+(?:\s*×\s*10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹-]+)?)\s*(.*)$/);
  if (!m) return { value: result.trim(), unit: "" };
  return { value: m[1].trim(), unit: m[2].trim() };
}

function findCalc(content: string): Calc | null {
  const statements = content
    .split(/\s*;\s*|\n|,\s{2,}|\s+→\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (let k = statements.length - 1; k >= 0; k--) {
    const st = statements[k];
    const eq = st.split(/\s*=\s*/);
    if (eq.length < 2) continue;
    /* last segment is working with no evaluated result */
    if (isArithmetic(eq[eq.length - 1])) {
      const expr = eq[eq.length - 1].trim();
      const lhsIdx = eq.length - 2 >= 0 && !isArithmetic(eq[eq.length - 2]) ? eq.length - 2 : 0;
      const lhs = eq[lhsIdx].trim();
      if (lhs && !/[=→]/.test(lhs)) return { lhs, expr, result: "", unit: "" };
    }
    /* last adjacent pair is working -> evaluated value */
    for (let j = eq.length - 2; j >= 0; j--) {
      if (isArithmetic(eq[j]) && !isArithmetic(eq[j + 1])) {
        const { value, unit } = splitUnit(eq[j + 1]);
        if (!value || /[=→]/.test(value)) continue;
        const lhs = eq[0].trim();
        return { lhs: lhs || "result", expr: eq[j].trim(), result: value, unit };
      }
    }
  }
  return null;
}

function contentWith(calc: Calc, expr: string, value: number | null): string {
  const right = value == null ? "" : ` = ${fmt(value)}${calc.unit ? ` ${calc.unit}` : ""}`;
  return `${calc.lhs} = ${expr}${right}`;
}

/* Last top-level operator, ignoring parentheses and unary signs. */
function lastTopOp(expr: string): { at: number; op: string } | null {
  let depth = 0;
  let found: { at: number; op: string } | null = null;
  for (let i = expr.length - 1; i >= 0; i--) {
    const c = expr[i];
    if (c === ")" || c === "]" || c === "}") depth++;
    else if (c === "(" || c === "[" || c === "{") depth--;
    else if (depth === 0 && "+-−×÷*/".includes(c)) {
      const before = expr.slice(0, i).trimEnd();
      if ((c === "+" || c === "-" || c === "−") && (!before || /[+\-−×÷*/^(]$/.test(before))) continue;
      found = { at: i, op: c };
      break;
    }
  }
  return found;
}

function swapOp(op: string) {
  if (op === "+") return "−";
  if (op === "-" || op === "−") return "+";
  if (op === "×" || op === "*") return "÷";
  return "×";
}

function invertFraction(expr: string): string | null {
  const top = lastTopOp(expr);
  if (!top) return null;
  if (top.op !== "/" && top.op !== "÷" && top.op !== "×" && top.op !== "*") return null;
  if (top.op === "/" || top.op === "÷") {
    const a = expr.slice(0, top.at).trim();
    const b = expr.slice(top.at + 1).trim();
    if (!a || !b) return null;
    return `(${b}) / (${a})`;
  }
  /* a product with a simple fraction factor: 2.0 × 360/300 -> 2.0 × 300/360 */
  const m = expr.slice(top.at + 1).trim().match(/^\(?([^/()]+)\)?\s*\/\s*\(?([^/()]+)\)?$/);
  if (!m) return null;
  return `${expr.slice(0, top.at).trim()} ${top.op} (${m[2].trim()}) / (${m[1].trim()})`;
}

/* ------------------------------------------------------------------ */
/* Concrete misconception packs.                                       */
/* ------------------------------------------------------------------ */

function keywordMoves(step: Step): StepMove[] {
  const hay = `${step.title} ${step.content} ${step.note ?? ""}`.toLowerCase();
  const out: StepMove[] = [];

  if (/half[- ]?life|radioactive|halv/.test(hay)) {
    const chain = step.content.match(/(\d+(?:\.\d+)?)\s*g?\s*→\s*(\d+(?:\.\d+)?)\s*g?/);
    if (chain) {
      const start = Number(chain[1]);
      const n = (step.content.match(/→/g) ?? []).length || 1;
      out.push({
        title: "Divide by the number of intervals",
        content: `${start} g ÷ ${n} = ${fmt(start / n)} g left`,
        why: `Each half-life halves the sample, so ${n} intervals divide by 2${sup(n)}, not by ${n}.`,
      });
    } else if (/\d+\s*\/\s*\d+/.test(step.content)) {
      out.push({
        title: "Multiply by the half-life instead",
        content: step.content.replace(/\/\s*(\d+(?:\.\d+)?)/, "× $1"),
        why: "The elapsed time is divided by the half-life to count the halvings; multiplying counts the wrong thing.",
      });
    }

    const spans = step.content.match(
      /(\d+(?:\.\d+)?)\s*(days?|years?|hours?|minutes?|s)\s*[÷/]\s*(\d+(?:\.\d+)?)\s*(days?|years?|hours?|minutes?|s)\s*=\s*(\d+(?:\.\d+)?)\s*halvings?/i
    );
    if (spans) {
      const n = Number(spans[5]);
      const elapsed = Number(spans[1]);
      const halfLife = Number(spans[3]);
      out.push({
        title: "Multiply the time by the half-life",
        content: `${spans[1]} ${spans[2]} × ${spans[3]} ${spans[4]} = ${fmt(elapsed * halfLife)} halvings`,
        why: `The elapsed time is divided by the half-life to count how many halvings fit. Multiplying treats the half-life as a rate and gives the wrong number of intervals.`,
      });
      out.push({
        title: `Count ${n + 1} halvings`,
        content: step.content.replace(spans[0], spans[0].replace(/=\s*\d+/, `= ${n + 1}`)),
        why: `Dividing ${spans[1]} ${spans[2]} by ${spans[3]} ${spans[4]} gives ${n} complete halvings, not ${n + 1}. The sample only halves once per half-life.`,
      });
    }
  }

  if (/rate multiplies|rate doubles|temperature coefficient/i.test(hay)) {
    const chain = step.content.match(/(\d+)\s*×\s*(\d+)\s*×\s*(\d+)\s*=\s*(\d+)/);
    if (chain && chain[1] === chain[2] && chain[2] === chain[3]) {
      const f = Number(chain[1]);
      out.push({
        title: "Use two intervals",
        content: step.content.replace(chain[0], `${f} × ${f} = ${fmt(f * f)}`),
        why: `There are three 10 K intervals, so the factor is applied three times. Using two factors drops one doubling and understates the rate.`,
      });
      out.push({
        title: "Use a factor of 3",
        content: step.content.replace(chain[0], `3 × 3 × 3 = 27`),
        why: `The rate doubles for every 10 K interval, so the factor is 2 each time, not 3. Using 3 overstates each step of the change.`,
      });
    }
  }

  if (/kelvin|°c|celsius|273/.test(hay) && /(27|87|temperature|charles|gas)/.test(hay)) {
    const nums = step.content.match(/(\d+(?:\.\d+)?)\s*\+\s*273/g);
    if (nums) {
      out.push({
        title: "Use the Celsius values directly",
        content: step.content.replace(/\s*\+\s*273/g, ""),
        why: "Gas-law ratios need absolute temperature. Celsius values do not start at zero, so the ratio is wrong.",
      });
    }
  }

  if (/parallel/.test(hay) && /(ohm|resistor|resistance)/.test(hay)) {
    const pair = step.content.match(/(\d+(?:\.\d+)?)\s*(?:ohm|Ω)?[^0-9]*?(\d+(?:\.\d+)?)\s*(?:ohm|Ω)?/);
    if (pair) {
      const sum = Number(pair[1]) + Number(pair[2]);
      out.push({
        title: "Add the parallel resistances",
        content: `R = ${pair[1]} + ${pair[2]} = ${fmt(sum)} Ω`,
        why: "Parallel branches share the voltage and add their currents, so the equivalent resistance is smaller than either branch — not their sum.",
      });
    }
  }

  if (/internal resistance|terminal voltage/.test(hay) && /\+\s*r|R\s*\+\s*r/.test(step.content)) {
    out.push({
      title: "Leave out the internal resistance",
      content: step.content.replace(/\s*\+\s*r/g, "").replace(/\s*\+\s*0\.5/g, ""),
      why: "The cell's internal resistance is inside the same loop; omitting it makes the current too large and the terminal voltage too high.",
    });
  }

  if (/log/.test(hay) && /log/.test(step.content) && /\+/.test(step.content)) {
    /* Rewrite the rule itself, not the first "log … + log …" anywhere in the
       sentence. The old global match ran past the actual working and turned
       "since log a + log b = log(ab)" into an unbalanced bracket. */
    const productRule = step.content.match(/log\s*\(\s*([A-Za-z])([A-Za-z])\s*\)/);
    if (productRule) {
      out.push({
        title: "Add the arguments",
        content: step.content.replace(
          productRule[0],
          `log(${productRule[1]} + ${productRule[2]})`
        ),
        why: "log a + log b = log(ab), not log(a + b). Adding the arguments changes the product into a sum.",
      });
    }
  }

  if (/gamete|allele|heterozyg|homozyg/.test(hay) && /Tt|T and t|B and b/.test(step.content)) {
    out.push({
      title: "Keep both alleles in each gamete",
      content: step.content.replace(/T and t/g, "Tt").replace(/T × T/g, "Tt × Tt"),
      why: "Homologous alleles separate at meiosis I; a gamete carries one allele per gene, not the pair.",
    });
  }

  if (/photosynth|chlorophyll|light stage/.test(hay) && /oxygen|o₂|o2/.test(step.content.toLowerCase())) {
    out.push({
      title: "Take the oxygen from CO₂",
      content: step.content.replace(/water|H₂O/gi, "CO₂").replace(/oxygen.*$/i, "oxygen comes from splitting CO₂"),
      why: "The oxygen released in photosynthesis comes from the photolysis of water, not from carbon dioxide.",
    });
  }

  if (/osmosis|water potential|thistle|plasmolys/.test(hay)) {
    out.push({
      title: "Move water up the potential gradient",
      content: step.content.replace(/enters|rises|into/gi, "leaves").replace(/down/gi, "up"),
      why: "Water moves from higher (less negative) to lower water potential; reversing the gradient reverses the observation.",
    });
    if (/hydrostatic/i.test(step.content) && /osmotic/i.test(step.content)) {
      out.push({
        title: "Swap the osmotic and hydrostatic pulls",
        content: step.content.replace(/hydrostatic/gi, "\u0000").replace(/osmotic/gi, "hydrostatic").replace("\u0000", "osmotic"),
        why: "The water column's weight pushes back (hydrostatic) while the solution pulls water in (osmotic). Swapping the two balances the wrong pressures.",
      });
    }
  }

  if (/selectively permeable|semi-?permeable/i.test(step.content)) {
    out.push({
      title: "Make the membrane freely permeable",
      content: step.content.replace(/selectively\s+permeable|semi-?permeable/gi, "freely permeable"),
      why: "A selectively permeable membrane lets water through but holds back the solute. Making it freely permeable lets the sugar escape and removes the concentration difference.",
    });
    out.push({
      title: "Make the membrane impermeable",
      content: step.content.replace(/selectively\s+permeable|semi-?permeable/gi, "impermeable"),
      why: "An impermeable membrane would stop water as well as solute. The experiment depends on water crossing while the sugar stays behind.",
    });
  }

  if (/enzyme|active site|denatur/.test(hay)) {
    out.push({
      title: "Let the enzyme refold on cooling",
      content: step.content.replace(/irreversible/gi, "reversible").replace(/distorted/gi, "temporarily bent"),
      why: "Denaturation destroys the active site's shape; cooling does not rebuild it, so the rate does not recover.",
    });
    if (/working efficiently|work efficiently/.test(step.content)) {
      out.push({
        title: "Denature the enzymes at moderate heat",
        content: step.content.replace(/working efficiently|work efficiently/gi, "denaturing"),
        why: "Moderate warmth raises kinetic energy without breaking the active site. Denaturation belongs to the high-temperature end, not the optimum.",
      });
    }
  }

  if (/thoracic cavity|chest cavity/.test(hay) && /depth and in width/i.test(step.content)) {
    out.push({
      title: "Grow only in depth",
      content: step.content.replace(/in depth and in width/i, "only in depth"),
      why: "Inspiration expands the chest in both depth and width. Keeping one dimension leaves the lung volume smaller than the rib movement allows.",
    });
    out.push({
      title: "Grow only in width",
      content: step.content.replace(/in depth and in width/i, "only in width"),
      why: "The diaphragm flattens downward and the ribs lift outward at the same time. One dimension alone does not account for the volume change.",
    });
  }

  if (/red blood cell|red cell|animal cell/.test(hay) && /ruptur|burst|lyse/.test(step.content)) {
    out.push({
      title: "Let a wall resist the swelling",
      content: step.content.replace(/lacks a cellulose wall/i, "has a cellulose wall").replace(/ruptures|bursts/i, "stays intact"),
      why: "An animal cell has no cellulose wall. Giving it one borrows the plant-cell result and removes the lysis the question asks about.",
    });
    out.push({
      title: "Shrink the cell instead",
      content: step.content.replace(/swelling/i, "shrinking").replace(/ruptures|bursts/i, "collapses"),
      why: "Water entering by osmosis swells the cell. Losing water would shrink it, which is the opposite of the stated direction.",
    });
  }

  if (/anopheles/i.test(hay)) {
    if (/female/i.test(step.content)) {
      out.push({
        title: "Use the male mosquito",
        content: step.content.replace(/female/gi, "male"),
        why: "Only the female Anopheles bites and takes blood; the male feeds on plant nectar and does not transmit Plasmodium.",
      });
    }
    out.push({
      title: "Use the Culex mosquito",
      content: step.content.replace(/Anopheles/gi, "Culex"),
      why: "Culex is a different genus and does not carry malaria. The vector in the cycle is Anopheles.",
    });
  }

  if (/bacteria and fungi|decomposer/i.test(hay) && /digest|organic matter/i.test(step.content)) {
    out.push({
      title: "Make the decomposers photosynthesise",
      content: step.content.replace(
        /digest(?:s|ed)? (?:their )?organic matter/gi,
        "build their organic matter by photosynthesis"
      ),
      why: "Decomposers break down dead organic matter; they do not use light to make their own food. Photosynthesis belongs to producers.",
    });
    out.push({
      title: "Treat the decomposers as producers",
      content: step.content.replace(/bacteria and fungi/gi, "Green plants"),
      why: "Green plants make their own food. Bacteria and fungi release carbon by breaking down dead matter, so they sit on the decomposer path.",
    });
  }

  if (/alpha|beta|gamma|decay/.test(hay) && /(mass|atomic|nucleon|proton)/.test(hay)) {
    out.push({
      title: "Swap the mass and atomic changes",
      content: step.content.replace(/(\d+)\s*[-−]\s*4/g, "$1 − 2").replace(/(\d+)\s*[-−]\s*2/g, "$1 − 4"),
      why: "Alpha removes 4 nucleons and 2 protons; swapping those numbers gives the wrong daughter.",
    });
  }

  if (/series/.test(hay) && /(current|resistance|ohm)/.test(hay) && !/parallel/.test(hay)) {
    out.push({
      title: "Treat the series chain as parallel",
      content: step.content.replace(/\+\s*(\d+(?:\.\d+)?)/, "× $1 / ($1 + 0)"),
      why: "In series the same current passes through both resistors and the resistances add; the parallel formula would shrink the total.",
    });
  }

  const boyle = step.content.match(/P[₁1]V[₁1]\s*=\s*P[₂2]V[₂2]/i);
  if (boyle) {
    out.push({
      title: "Add pressure and volume",
      content: step.content.replace(boyle[0], "P₁ + V₁ = P₂ + V₂"),
      why: "Boyle's law keeps the product of pressure and volume constant. Adding the two quantities changes the relationship and the units.",
    });
    out.push({
      title: "Use Charles's law instead",
      content: step.content.replace(boyle[0], "V₁ / T₁ = V₂ / T₂"),
      why: "The question holds temperature constant, so pressure and volume trade off. Charles's law applies only when pressure is constant.",
    });
  }

  const charles = step.content.match(/V[₁1]\s*\/\s*T[₁1]\s*=\s*V[₂2]\s*\/\s*T[₂2]/i);
  if (charles) {
    out.push({
      title: "Invert the temperature ratio",
      content: step.content.replace(charles[0], "T₁ / V₁ = T₂ / V₂"),
      why: "Charles's law fixes volume divided by absolute temperature. Inverting the ratio changes which quantity is held proportional to which.",
    });
    out.push({
      title: "Use Boyle's law instead",
      content: step.content.replace(charles[0], "P₁V₁ = P₂V₂"),
      why: "The pressure is held constant here, so volume follows absolute temperature. Boyle's law only applies when the temperature is fixed.",
    });
  }

  const pressureLaw = step.content.match(/P[₁1]\s*\/\s*T[₁1]\s*=\s*P[₂2]\s*\/\s*T[₂2]/i);
  if (pressureLaw) {
    out.push({
      title: "Invert the pressure ratio",
      content: step.content.replace(pressureLaw[0], "T₁ / P₁ = T₂ / P₂"),
      why: "The pressure law keeps pressure divided by absolute temperature constant. Inverting it turns the relationship upside down.",
    });
    out.push({
      title: "Use Boyle's law instead",
      content: step.content.replace(pressureLaw[0], "P₁V₁ = P₂V₂"),
      why: "The volume is held constant here, so pressure follows absolute temperature. Boyle's law needs a constant temperature, not a constant volume.",
    });
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Topic-native misconception packs.                                   */
/*                                                                     */
/* The archive mostly carries the correct working, not authored wrong  */
/* moves. These pairs give every topic its own plausible confusions so */
/* the wrong tiles are not one generic arithmetic grammar.             */
/* ------------------------------------------------------------------ */

export type StepContext = { subject?: string; topic?: string };

type TrapPair = [string, string];

const TOPIC_TRAPS: Record<string, TrapPair[]> = {
  "cell-structure": [
    ["plant cell", "animal cell"],
    ["cell wall", "cell membrane"],
    ["nucleus", "nucleolus"],
    ["chloroplast", "mitochondrion"],
    ["vacuole", "vesicle"],
  ],
  "cellular-processes": [
    ["photosynthesis", "respiration"],
    ["light-dependent stage", "light-independent stage"],
    ["oxygen", "carbon dioxide"],
    ["aerobic", "anaerobic"],
    ["osmosis", "diffusion"],
  ],
  ecology: [
    ["producer", "consumer"],
    ["biotic", "abiotic"],
    ["food chain", "food web"],
    ["predator", "prey"],
    ["population", "community"],
  ],
  "excretion-nerve": [
    ["excretion", "egestion"],
    ["nephron", "neuron"],
    ["axon", "dendrite"],
    ["sensory neurone", "motor neurone"],
    ["urea", "urine"],
  ],
  genetics: [
    ["genotype", "phenotype"],
    ["dominant", "recessive"],
    ["haploid", "diploid"],
    ["mitosis", "meiosis"],
    ["DNA", "RNA"],
  ],
  reproduction: [
    ["pollination", "fertilisation"],
    ["sperm", "egg"],
    ["ovulation", "menstruation"],
    ["testis", "ovary"],
    ["zygote", "embryo"],
  ],
  systems: [
    ["artery", "vein"],
    ["inhalation", "exhalation"],
    ["systole", "diastole"],
    ["digestion", "absorption"],
    ["plasma", "serum"],
  ],
  "acids-bases": [
    ["acid", "base"],
    ["strong acid", "weak acid"],
    ["pH", "pOH"],
    ["indicator", "buffer"],
    ["end point", "equivalence point"],
  ],
  "atomic-structure": [
    ["atomic number", "mass number"],
    ["cation", "anion"],
    ["isotope", "isobar"],
    ["orbit", "orbital"],
    ["proton", "electron"],
  ],
  "metals-nonmetals": [
    ["metal", "non-metal"],
    ["ionic bond", "covalent bond"],
    ["oxidation", "reduction"],
    ["electrode", "electrolyte"],
  ],
  organic: [
    ["alkane", "alkene"],
    ["addition", "substitution"],
    ["saturated", "unsaturated"],
    ["homologous series", "isomer"],
    ["aldehyde", "ketone"],
  ],
  "rates-equilibrium": [
    ["rate", "yield"],
    ["forward reaction", "reverse reaction"],
    ["catalyst", "temperature"],
    ["exothermic", "endothermic"],
    ["dynamic equilibrium", "complete reaction"],
  ],
  "redox-electrochem": [
    ["oxidation", "reduction"],
    ["anode", "cathode"],
    ["galvanic cell", "electrolytic cell"],
    ["oxidising agent", "reducing agent"],
    ["electrode", "electrolyte"],
  ],
  stoichiometry: [
    ["limiting reactant", "excess reactant"],
    ["mole ratio", "mass ratio"],
    ["molar mass", "relative atomic mass"],
    ["empirical formula", "molecular formula"],
    ["actual yield", "theoretical yield"],
  ],
  dynamics: [
    ["mass", "weight"],
    ["action", "reaction"],
    ["momentum", "impulse"],
    ["friction", "tension"],
    ["elastic collision", "inelastic collision"],
  ],
  electricity: [
    ["series", "parallel"],
    ["charge", "current"],
    ["e.m.f.", "terminal p.d."],
    ["resistance", "resistivity"],
    ["capacitor", "resistor"],
  ],
  "fluids-heat": [
    ["Boyle's law", "Charles's law"],
    ["specific heat capacity", "latent heat"],
    ["conduction", "convection"],
    ["pressure", "density"],
    ["boiling", "evaporation"],
  ],
  kinematics: [
    ["distance", "displacement"],
    ["speed", "velocity"],
    ["initial velocity", "final velocity"],
    ["projectile", "free fall"],
    ["acceleration", "deceleration"],
  ],
  "light-optics": [
    ["real image", "virtual image"],
    ["convex", "concave"],
    ["reflection", "refraction"],
    ["angle of incidence", "angle of refraction"],
    ["focal length", "image distance"],
  ],
  magnetism: [
    ["north pole", "south pole"],
    ["motor", "generator"],
    ["left-hand rule", "right-hand rule"],
    ["magnetic field", "electric field"],
  ],
  measurement: [
    ["precision", "accuracy"],
    ["scalar", "vector"],
    ["systematic error", "random error"],
    ["mass", "weight"],
    ["dimension", "unit"],
  ],
  "modern-physics": [
    ["alpha particle", "beta particle"],
    ["fission", "fusion"],
    ["half-life", "decay constant"],
    ["mass number", "atomic number"],
    ["photoelectric effect", "thermionic emission"],
  ],
  "waves-sound": [
    ["frequency", "wavelength"],
    ["transverse wave", "longitudinal wave"],
    ["amplitude", "displacement"],
    ["pitch", "loudness"],
    ["node", "antinode"],
  ],
  "work-energy": [
    ["work", "power"],
    ["kinetic energy", "potential energy"],
    ["efficiency", "mechanical advantage"],
    ["energy", "force"],
    ["conservation", "dissipation"],
  ],
  calculus: [
    ["differentiation", "integration"],
    ["maximum", "minimum"],
    ["gradient", "area"],
    ["stationary point", "point of inflection"],
    ["dy/dx", "∫ y dx"],
  ],
  geometry: [
    ["radius", "diameter"],
    ["area", "perimeter"],
    ["sine", "cosine"],
    ["complementary", "supplementary"],
    ["similar", "congruent"],
  ],
  "indices-logs": [
    ["index", "logarithm"],
    ["multiplication", "addition"],
    ["power", "root"],
    ["base", "exponent"],
    ["common log", "natural log"],
  ],
  progressions: [
    ["arithmetic progression", "geometric progression"],
    ["common difference", "common ratio"],
    ["nth term", "sum of terms"],
    ["finite series", "infinite series"],
  ],
  quadratics: [
    ["root", "coefficient"],
    ["sum of roots", "product of roots"],
    ["discriminant", "determinant"],
    ["real roots", "equal roots"],
  ],
  statistics: [
    ["mean", "median"],
    ["permutation", "combination"],
    ["frequency", "cumulative frequency"],
    ["range", "interquartile range"],
    ["sample", "population"],
  ],
  trigonometry: [
    ["sine", "cosine"],
    ["degrees", "radians"],
    ["angle of elevation", "angle of depression"],
    ["adjacent", "opposite"],
    ["amplitude", "period"],
  ],
  countries: [
    ["developed country", "developing country"],
    ["balance of trade", "balance of payments"],
    ["GDP", "GNP"],
    ["tariff", "quota"],
    ["devaluation", "revaluation"],
  ],
  "macro-growth": [
    ["nominal GDP", "real GDP"],
    ["inflation", "deflation"],
    ["economic growth", "economic development"],
    ["recession", "depression"],
    ["saving", "investment"],
  ],
  policy: [
    ["fiscal policy", "monetary policy"],
    ["direct tax", "indirect tax"],
    ["expansionary", "contractionary"],
    ["budget surplus", "budget deficit"],
    ["tax", "subsidy"],
  ],
};

/* A second pass of concept-level confusions. Kept separate from the first
   pack so the topic list stays readable, and merged before use. */
const EXTRA_TRAPS: Record<string, TrapPair[]> = {
  "cell-structure": [
    ["prokaryote", "eukaryote"],
    ["diffusion", "active transport"],
    ["organelle", "organ system"],
  ],
  "cellular-processes": [
    ["chlorophyll", "thylakoid membrane"],
    ["electrons", "protons"],
    ["water", "carbon dioxide"],
    ["H₂O", "CO₂"],
    ["absorb", "release"],
    ["reduced", "oxidised"],
    ["NADP", "NADPH"],
  ],
  ecology: [
    ["herbivore", "carnivore"],
    ["habitat", "niche"],
    ["decomposer", "producer"],
    ["competition", "predation"],
  ],
  "excretion-nerve": [
    ["glomerulus", "tubule"],
    ["impulse", "hormone"],
    ["excretion", "secretion"],
    ["reabsorption", "filtration"],
  ],
  genetics: [
    ["homozygous", "heterozygous"],
    ["allele", "gene"],
    ["F1 generation", "F2 generation"],
    ["self-cross", "test cross"],
  ],
  reproduction: [
    ["placenta", "amnion"],
    ["gestation", "menstruation"],
    ["ovum", "sperm"],
    ["implantation", "fertilisation"],
  ],
  systems: [
    ["pulmonary", "systemic"],
    ["systolic", "diastolic"],
    ["absorption", "assimilation"],
    ["capillary", "artery"],
  ],
  "acids-bases": [
    ["mole", "equivalent"],
    ["titration", "neutralisation"],
    ["hydrogen ion concentration", "hydroxide ion concentration"],
    ["strong base", "weak base"],
    ["litmus", "phenolphthalein"],
  ],
  "atomic-structure": [
    ["shell", "subshell"],
    ["group", "period"],
    ["atomic radius", "ionic radius"],
    ["orbital", "orbit"],
  ],
  "metals-nonmetals": [
    ["electrovalent", "covalent"],
    ["ore", "mineral"],
    ["alloy", "amalgam"],
    ["reduction", "oxidation"],
  ],
  organic: [
    ["alkyne", "alkene"],
    ["esterification", "saponification"],
    ["monomer", "polymer"],
    ["cracking", "reforming"],
    ["primary alcohol", "secondary alcohol"],
  ],
  "rates-equilibrium": [
    ["activation energy", "enthalpy change"],
    ["Le Chatelier's principle", "rate law"],
    ["homogeneous", "heterogeneous"],
    ["catalyst", "inhibitor"],
  ],
  "redox-electrochem": [
    ["faraday", "coulomb"],
    ["oxidation number", "valency"],
    ["oxidising agent", "reducing agent"],
    ["electrolyte", "electrode"],
  ],
  stoichiometry: [
    ["mole", "molecule"],
    ["concentration", "amount"],
    ["STP", "RTP"],
    ["percentage yield", "percentage purity"],
    ["molar volume", "molar mass"],
  ],
  dynamics: [
    ["static friction", "kinetic friction"],
    ["momentum", "inertia"],
    ["impulse", "force"],
    ["resultant", "component"],
  ],
  electricity: [
    ["ammeter", "voltmeter"],
    ["live wire", "neutral wire"],
    ["fuse", "circuit breaker"],
    ["kWh", "joule"],
    ["internal resistance", "external resistance"],
  ],
  "fluids-heat": [
    ["heat capacity", "specific heat capacity"],
    ["melting", "boiling"],
    ["real expansion", "apparent expansion"],
    ["vapour pressure", "atmospheric pressure"],
  ],
  kinematics: [
    ["uniform velocity", "uniform acceleration"],
    ["range", "maximum height"],
    ["horizontal component", "vertical component"],
    ["displacement", "distance"],
  ],
  "light-optics": [
    ["converging lens", "diverging lens"],
    ["magnification", "power"],
    ["critical angle", "refractive index"],
    ["principal focus", "optical centre"],
  ],
  magnetism: [
    ["solenoid", "electromagnet"],
    ["induced current", "magnetic flux"],
    ["A.C.", "D.C."],
    ["magnetic pole", "magnetic field"],
  ],
  measurement: [
    ["vernier caliper", "micrometer screw gauge"],
    ["zero error", "parallax error"],
    ["fundamental unit", "derived unit"],
    ["precision", "accuracy"],
  ],
  "modern-physics": [
    ["proton", "neutron"],
    ["isotope", "isobar"],
    ["photoelectron", "electron"],
    ["binding energy", "mass defect"],
    ["atomic number", "mass number"],
  ],
  "waves-sound": [
    ["stationary wave", "progressive wave"],
    ["fundamental", "overtone"],
    ["echo", "reverberation"],
    ["compression", "rarefaction"],
  ],
  "work-energy": [
    ["conservative force", "non-conservative force"],
    ["power", "efficiency"],
    ["joule", "watt"],
    ["kinetic energy", "momentum"],
  ],
  calculus: [
    ["derivative", "integral"],
    ["turning point", "point of inflection"],
    ["definite integral", "indefinite integral"],
    ["product rule", "quotient rule"],
    ["disc method", "shell method"],
  ],
  geometry: [
    ["chord", "tangent"],
    ["inscribed angle", "central angle"],
    ["circumference", "arc"],
    ["pyramid", "prism"],
    ["Pythagoras", "trigonometry"],
    ["sector", "segment"],
  ],
  "indices-logs": [
    ["exponential", "logarithmic"],
    ["product law", "quotient law"],
    ["characteristic", "mantissa"],
    ["common logarithm", "natural logarithm"],
  ],
  progressions: [
    ["term", "series"],
    ["arithmetic mean", "geometric mean"],
    ["convergent", "divergent"],
    ["common difference", "common ratio"],
  ],
  quadratics: [
    ["discriminant", "coefficient"],
    ["completing the square", "factorisation"],
    ["axis of symmetry", "vertex"],
    ["equal roots", "real roots"],
  ],
  statistics: [
    ["mode", "median"],
    ["variance", "standard deviation"],
    ["independent events", "mutually exclusive events"],
    ["histogram", "bar chart"],
    ["quartile", "percentile"],
  ],
  trigonometry: [
    ["sine rule", "cosine rule"],
    ["period", "frequency"],
    ["unit circle", "right triangle"],
    ["angle of elevation", "angle of depression"],
    ["bearing", "azimuth"],
  ],
  countries: [
    ["export", "import"],
    ["visible trade", "invisible trade"],
    ["trade deficit", "trade surplus"],
  ],
  "macro-growth": [
    ["consumption", "investment"],
    ["multiplier", "accelerator"],
    ["reflation", "inflation"],
    ["GDP", "GNP"],
  ],
  policy: [
    ["progressive tax", "regressive tax"],
    ["open market operation", "reserve requirement"],
    ["budget", "budgetary policy"],
    ["fiscal policy", "monetary policy"],
  ],
};

for (const [topic, pairs] of Object.entries(EXTRA_TRAPS)) {
  TOPIC_TRAPS[topic] = [...(TOPIC_TRAPS[topic] ?? []), ...pairs];
}

/* Third pass, aimed at the topics where the audit still produced placeholder
   tiles. These are still concept-level swaps, not labels: each pair names two
   things a student genuinely confuses inside that topic. */
const FALLBACK_TRAPS: Record<string, TrapPair[]> = {
  genetics: [
    ["gamete", "zygote"],
    ["allele", "gene"],
    ["dominant", "recessive"],
    ["homozygous", "heterozygous"],
    ["phenotype", "genotype"],
    ["F1", "F2"],
    ["mitosis", "meiosis"],
    ["diploid", "haploid"],
    ["chromosome", "chromatid"],
    ["father", "mother"],
    ["sperm", "egg"],
    ["pollen", "ovule"],
    ["carrier", "affected"],
    ["autosome", "sex chromosome"],
    ["test cross", "back cross"],
    ["monohybrid", "dihybrid"],
    ["self-cross", "cross-pollination"],
    ["pure-breeding", "hybrid"],
    ["sex-linked", "autosomal"],
    ["X chromosome", "Y chromosome"],
  ],
  systems: [
    ["atrium", "ventricle"],
    ["systole", "diastole"],
    ["inhalation", "exhalation"],
    ["oxygenated", "deoxygenated"],
    ["pulmonary", "systemic"],
    ["xylem", "phloem"],
    ["transpiration", "translocation"],
    ["filtration", "reabsorption"],
    ["absorption", "assimilation"],
    ["ingestion", "egestion"],
    ["small intestine", "large intestine"],
    ["stomach", "oesophagus"],
    ["trachea", "bronchus"],
    ["bronchus", "bronchiole"],
    ["alveolus", "capillary"],
    ["urea", "urine"],
    ["ammonia", "nitrite"],
    ["nitrite", "nitrate"],
    ["nephron", "neuron"],
    ["sensory neurone", "motor neurone"],
    ["left ventricle", "right ventricle"],
    ["left atrium", "right atrium"],
  ],
  ecology: [
    ["producer", "consumer"],
    ["primary consumer", "secondary consumer"],
    ["herbivore", "carnivore"],
    ["predator", "prey"],
    ["food chain", "food web"],
    ["habitat", "niche"],
    ["population", "community"],
    ["biotic", "abiotic"],
    ["decomposer", "producer"],
    ["competition", "predation"],
    ["primary succession", "secondary succession"],
    ["pioneer", "climax"],
    ["energy pyramid", "biomass pyramid"],
    ["autotroph", "heterotroph"],
    ["mutualism", "parasitism"],
    ["commensalism", "parasitism"],
    ["quadrat", "transect"],
    ["mark-recapture", "quadrat sampling"],
  ],
  "cellular-processes": [
    ["photosynthesis", "respiration"],
    ["light-dependent stage", "light-independent stage"],
    ["aerobic", "anaerobic"],
    ["glycolysis", "Krebs cycle"],
    ["osmosis", "diffusion"],
    ["diffusion", "active transport"],
    ["chloroplast", "mitochondrion"],
    ["chlorophyll", "haemoglobin"],
    ["oxygen", "carbon dioxide"],
    ["water", "carbon dioxide"],
    ["glucose", "starch"],
    ["starch", "glycogen"],
    ["enzyme", "substrate"],
    ["active site", "allosteric site"],
    ["denaturation", "inhibition"],
    ["turgid", "flaccid"],
    ["plasmolysis", "haemolysis"],
    ["NADP", "NADPH"],
    ["ATP", "ADP"],
  ],
  stoichiometry: [
    ["mole", "molecule"],
    ["molar mass", "relative atomic mass"],
    ["empirical formula", "molecular formula"],
    ["limiting reactant", "excess reactant"],
    ["actual yield", "theoretical yield"],
    ["concentration", "amount"],
    ["mass", "moles"],
    ["molar volume", "molar mass"],
    ["STP", "RTP"],
    ["anode", "cathode"],
    ["electrode", "electrolyte"],
    ["faraday", "coulomb"],
    ["percentage yield", "percentage purity"],
    ["anion", "cation"],
    ["reactant", "product"],
    ["coefficient", "subscript"],
  ],
  statistics: [
    ["mean", "median"],
    ["mode", "median"],
    ["mean", "mode"],
    ["variance", "standard deviation"],
    ["permutation", "combination"],
    ["independent", "mutually exclusive"],
    ["frequency", "cumulative frequency"],
    ["range", "interquartile range"],
    ["sample", "population"],
    ["quartile", "percentile"],
    ["histogram", "bar chart"],
    ["ogive", "histogram"],
    ["probability", "odds"],
    ["favourable", "total"],
    ["with replacement", "without replacement"],
  ],
  organic: [
    ["alkane", "alkene"],
    ["alkene", "alkyne"],
    ["addition", "substitution"],
    ["saturated", "unsaturated"],
    ["homologous series", "isomer"],
    ["aldehyde", "ketone"],
    ["carboxylic acid", "alcohol"],
    ["ester", "ether"],
    ["esterification", "saponification"],
    ["monomer", "polymer"],
    ["cracking", "reforming"],
    ["primary alcohol", "secondary alcohol"],
    ["functional group", "homologous series"],
    ["combustion", "oxidation"],
    ["hydrated", "anhydrous"],
  ],
  "modern-physics": [
    ["alpha particle", "beta particle"],
    ["fission", "fusion"],
    ["half-life", "decay constant"],
    ["mass number", "atomic number"],
    ["photoelectric effect", "thermionic emission"],
    ["proton", "neutron"],
    ["isotope", "isobar"],
    ["photoelectron", "electron"],
    ["binding energy", "mass defect"],
    ["alpha decay", "beta decay"],
    ["gamma", "beta"],
    ["parent nuclide", "daughter nuclide"],
    ["remaining", "decayed"],
  ],
  "waves-sound": [
    ["frequency", "wavelength"],
    ["transverse", "longitudinal"],
    ["amplitude", "displacement"],
    ["pitch", "loudness"],
    ["node", "antinode"],
    ["stationary wave", "progressive wave"],
    ["fundamental", "overtone"],
    ["echo", "reverberation"],
    ["compression", "rarefaction"],
    ["period", "frequency"],
    ["crest", "trough"],
  ],
  "fluids-heat": [
    ["Boyle's law", "Charles's law"],
    ["specific heat capacity", "latent heat"],
    ["conduction", "convection"],
    ["pressure", "density"],
    ["boiling", "evaporation"],
    ["heat capacity", "specific heat capacity"],
    ["melting", "boiling"],
    ["real expansion", "apparent expansion"],
    ["vapour pressure", "atmospheric pressure"],
    ["temperature", "heat"],
    ["internal energy", "heat"],
  ],
  "rates-equilibrium": [
    ["rate", "yield"],
    ["forward reaction", "reverse reaction"],
    ["catalyst", "temperature"],
    ["exothermic", "endothermic"],
    ["dynamic equilibrium", "complete reaction"],
    ["activation energy", "enthalpy change"],
    ["catalyst", "inhibitor"],
    ["concentration", "pressure"],
    ["homogeneous", "heterogeneous"],
  ],
  "redox-electrochem": [
    ["oxidation", "reduction"],
    ["anode", "cathode"],
    ["galvanic cell", "electrolytic cell"],
    ["oxidising agent", "reducing agent"],
    ["electrode", "electrolyte"],
    ["oxidation number", "valency"],
    ["anion", "cation"],
    ["gain", "loss"],
  ],
  countries: [
    ["export", "import"],
    ["visible trade", "invisible trade"],
    ["trade deficit", "trade surplus"],
    ["developed country", "developing country"],
    ["balance of trade", "balance of payments"],
    ["GDP", "GNP"],
    ["tariff", "quota"],
    ["devaluation", "revaluation"],
    ["direct tax", "indirect tax"],
  ],
};

for (const [topic, pairs] of Object.entries(FALLBACK_TRAPS)) {
  TOPIC_TRAPS[topic] = [...(TOPIC_TRAPS[topic] ?? []), ...pairs];
}

/* A small final pass for experiment vocabulary that only appears inside a
   sentence (bile and lipase, cohesion and adhesion, the absorber rack). */
const FINAL_TRAPS: Record<string, TrapPair[]> = {
  genetics: [
    ["tall", "short"],
    ["round", "wrinkled"],
    ["yellow", "green"],
    ["pink", "red"],
  ],
  systems: [
    ["bile", "lipase"],
    ["emulsification", "hydrolysis"],
    ["cohesion", "adhesion"],
    ["expands", "contracts"],
    ["upward", "downward"],
    ["humid", "dry"],
    ["windy", "still"],
    ["oxygen", "carbon dioxide"],
  ],
  organic: [
    ["NaOH", "HCl"],
    ["sodium hydroxide", "hydrochloric acid"],
    ["ethanoic acid", "ethanal"],
    ["pentane", "butane"],
    ["ethanol", "ethanal"],
    ["sodium ethanoate", "sodium ethoxide"],
  ],
  "modern-physics": [
    ["paper", "aluminium"],
    ["aluminium", "lead"],
    ["alpha", "gamma"],
    ["beta", "gamma"],
  ],
  "waves-sound": [
    ["air", "water"],
    ["crest", "trough"],
  ],
  "fluids-heat": [
    ["water", "mercury"],
    ["brass", "iron"],
    ["copper", "aluminium"],
  ],
};

for (const [topic, pairs] of Object.entries(FINAL_TRAPS)) {
  TOPIC_TRAPS[topic] = [...(TOPIC_TRAPS[topic] ?? []), ...pairs];
}

const RELATION_PAIRS: TrapPair[] = [
  ["real", "virtual"],
  ["inverted", "upright"],
  ["increases", "decreases"],
  ["increase", "decrease"],
  ["higher", "lower"],
  ["high", "low"],
  ["rises", "falls"],
  ["gains", "loses"],
  ["positive", "negative"],
  ["north", "south"],
  ["clockwise", "anticlockwise"],
  ["series", "parallel"],
  ["exothermic", "endothermic"],
  ["oxidation", "reduction"],
  ["anode", "cathode"],
  ["aerobic", "anaerobic"],
  ["producer", "consumer"],
  ["predator", "prey"],
  ["artery", "vein"],
  ["inhalation", "exhalation"],
  ["systole", "diastole"],
  ["sperm", "egg"],
  ["pollination", "fertilisation"],
  ["genotype", "phenotype"],
  ["distance", "displacement"],
  ["speed", "velocity"],
  ["work", "power"],
  ["fission", "fusion"],
  ["alpha", "beta"],
  ["frequency", "wavelength"],
  ["transverse", "longitudinal"],
  ["precision", "accuracy"],
  ["scalar", "vector"],
  ["mean", "median"],
  ["permutation", "combination"],
  ["sine", "cosine"],
  ["radius", "diameter"],
  ["area", "perimeter"],
  ["arithmetic", "geometric"],
  ["nominal", "real"],
  ["fiscal", "monetary"],
  ["direct", "indirect"],
  ["expansionary", "contractionary"],
  ["developed", "developing"],
  ["tariff", "quota"],
  ["devaluation", "revaluation"],
  ["product", "reactant"],
  ["next", "previous"],
  ["before", "after"],
  ["input", "output"],
  ["larger", "smaller"],
  ["faster", "slower"],
  ["longer", "shorter"],
  ["hotter", "colder"],
  ["warmer", "cooler"],
  ["denser", "lighter"],
  ["steeper", "shallower"],
  ["stronger", "weaker"],
  ["brighter", "dimmer"],
  ["doubles", "halves"],
  ["expands", "contracts"],
  ["absorbs", "releases"],
  ["more", "less"],
  ["most", "least"],
  ["far", "near"],
  ["front", "behind"],
  ["same side", "opposite side"],
  ["magnified", "diminished"],
  ["erect", "inverted"],
  ["above", "below"],
  ["inside", "outside"],
  ["drier", "wetter"],
  ["narrow", "wide"],
  ["directly", "indirectly"],
  ["first", "last"],
  ["volume", "pressure"],
  ["ceases", "continues"],
];

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* "term" → "series" is fine; "terms" → "seriess" is not. Targets that are
   already plural (series, species) must not collect another s. */
function inflect(to: string, suffix: string) {
  if (!suffix) return to;
  if (/s$/i.test(to)) return to;
  if (/(?:ch|sh|x|z)$/i.test(to)) return `${to}es`;
  return `${to}${suffix}`;
}

function humanTopic(ctx: StepContext) {
  const raw = ctx.topic ?? ctx.subject ?? "this topic";
  return raw.replace(/-/g, " ");
}

function topicMoves(step: Step, ctx: StepContext): StepMove[] {
  const pairs = TOPIC_TRAPS[ctx.topic ?? ""] ?? [];
  const out: StepMove[] = [];
  const text = `${step.title} ${step.content}`;
  for (const [a, b] of pairs) {
    for (const [from, to] of [[a, b], [b, a]] as TrapPair[]) {
      const re = new RegExp(`\\b${escapeRe(from)}(s|es)?\\b`, "i");
      const hit = text.match(re);
      if (!hit) continue;
      const replaced = step.content.replace(
        new RegExp(`\\b${escapeRe(from)}(s|es)?\\b`, "gi"),
        (m) => {
          const target = inflect(to, m.slice(from.length));
          return /^[A-Z]/.test(m) ? `${target[0].toUpperCase()}${target.slice(1)}` : target;
        }
      );
      if (replaced === step.content) continue;
      out.push({
        title: `Treat ${from} as ${to}`,
        content: replaced,
        why: `${from} and ${to} are different quantities in ${humanTopic(ctx)}. Substituting one for the other moves the construction to a different state.`,
      });
      break;
    }
  }
  return out;
}

function relationMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  for (const [a, b] of RELATION_PAIRS) {
    for (const [from, to] of [[a, b], [b, a]] as TrapPair[]) {
      const re = new RegExp(`\\b${escapeRe(from)}(s|es)?\\b`, "i");
      if (!re.test(step.content)) continue;
      const replaced = step.content.replace(
        new RegExp(`\\b${escapeRe(from)}(s|es)?\\b`, "gi"),
        (m) => {
          const target = inflect(to, m.slice(from.length));
          return /^[A-Z]/.test(m) ? `${target[0].toUpperCase()}${target.slice(1)}` : target;
        }
      );
      if (replaced === step.content) continue;
      out.push({
        title: `Swap ${from} for ${to}`,
        content: replaced,
        why: `${from} and ${to} are not interchangeable here; the swap reverses the direction or sense of the step.`,
      });
      break;
    }
  }
  return out;
}

const BIO_PAIRS: TrapPair[] = [
  ["fibrinogen", "fibrin"],
  ["prothrombin", "thrombin"],
  ["urea", "ammonia"],
  ["left ventricle", "right ventricle"],
  ["right atrium", "left atrium"],
  ["pulmonary", "systemic"],
  ["oxygenated", "deoxygenated"],
  ["filtration", "reabsorption"],
  ["nitrate", "nitrite"],
  ["ammonification", "nitrification"],
  ["nitrification", "denitrification"],
  ["producer", "decomposer"],
  ["primary consumer", "secondary consumer"],
  ["mitosis", "meiosis"],
  ["homozygous", "heterozygous"],
  ["carrier", "affected"],
  ["autosome", "sex chromosome"],
  ["test cross", "back cross"],
  ["turgid", "flaccid"],
  ["plasmolysis", "haemolysis"],
  ["aerobic", "anaerobic"],
  ["glycolysis", "Krebs cycle"],
  ["sperm", "egg"],
  ["ovulation", "menstruation"],
  ["pollination", "fertilisation"],
  ["bile", "lipase"],
  ["pepsin", "trypsin"],
  ["xylem", "phloem"],
  ["transpiration", "translocation"],
  ["habitat", "niche"],
  ["food chain", "food web"],
  ["nitrogen cycle", "carbon cycle"],
  ["primary succession", "secondary succession"],
  ["sporozoites", "merozoites"],
  ["sporozoites", "gametocytes"],
  ["gametocytes", "merozoites"],
];

function wrongRatio(parts: number[]): string | null {
  if (parts.length === 2) {
    if (parts[0] === parts[1]) return "3 : 1";
    if (parts[0] === 3 && parts[1] === 1) return "1 : 1";
    return `${parts[1]} : ${parts[0]}`;
  }
  if (parts.length >= 3) {
    if (parts.every((n) => n === parts[0])) return "1 : 2 : 1";
    return parts.map(() => 1).join(" : ");
  }
  return null;
}

/**
 * Biology steps are mostly prose transitions: gametes combine, a route runs
 * from one organ to another, a count halves. The generic arithmetic moves do
 * not see those relationships, so this pack turns the step's own quantities
 * and named structures into plausible next states.
 */
function bioMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const out: StepMove[] = [];
  const content = step.content;
  const hay = `${step.title} ${content}`.toLowerCase();

  const pctMatch = content.match(/\b(25|50|75|100)\s*%/);
  if (pctMatch) {
    const n = Number(pctMatch[1]);
    const wrong = n === 50 ? 25 : 50;
    out.push({
      title: `Use ${wrong}% instead of ${n}%`,
      content: content.replace(`${pctMatch[1]}%`, `${wrong}%`),
      why: `The probability is per child, not a guarantee. ${wrong}% uses a different share of the same cross.`,
    });
  }

  const pcts = [...content.matchAll(/\b(\d+(?:\.\d+)?)\s*%/g)];
  if (pcts.length >= 2) {
    const a = Number(pcts[0][1]);
    const b = Number(pcts[1][1]);
    if (Math.round((a + b) * 100) / 100 === 100) {
      const wrongA = a === 25 && b === 75 ? 75 : 25;
      const wrongB = 100 - wrongA;
      let seen = 0;
      const content2 = content.replace(/\b\d+(?:\.\d+)?\s*%/g, (m) => {
        seen++;
        if (seen === 1) return `${wrongA}%`;
        if (seen === 2) return `${wrongB}%`;
        return m;
      });
      if (content2 !== content) {
        out.push({
          title: `Split them ${wrongA}% and ${wrongB}%`,
          content: content2,
          why: `The two classes together cover every equally likely outcome. ${wrongA}% and ${wrongB}% keep the total at 100% but give the classes the wrong shares.`,
        });
      }
    }
  }

  const chromMatch = content.match(/\b(\d+)\s*chromosomes?\b/i);
  if (chromMatch) {
    const n = Number(chromMatch[1]);
    const halving = /gamete|haploid|meiosis/.test(hay);
    const wrong = halving ? n * 2 : n % 2 === 0 ? n / 2 : n * 2;
    out.push({
      title: `Carry ${wrong} chromosomes`,
      content: content.replace(chromMatch[0], chromMatch[0].replace(String(n), String(wrong))),
      why: "Mitosis keeps the chromosome number; meiosis halves it. The wrong count changes the ploidy of the daughter cells.",
    });
  }

  let swaps = 0;
  for (const [a, b] of BIO_PAIRS) {
    if (swaps >= 2) break;
    const re = new RegExp(`\\b${escapeRe(a)}(s|es)?\\b`, "i");
    if (!re.test(content)) continue;
    const replaced = content.replace(
      new RegExp(`\\b${escapeRe(a)}(s|es)?\\b`, "gi"),
      (m) => {
        const target = inflect(b, m.slice(a.length));
        return /^[A-Z]/.test(m) ? `${target[0].toUpperCase()}${target.slice(1)}` : target;
      }
    );
    if (replaced === content) continue;
    out.push({
      title: `Swap ${a} for ${b}`,
      content: replaced,
      why: `${a} and ${b} play different roles in this process; exchanging them changes the outcome.`,
    });
    swaps++;
  }

  if (/respiration/i.test(content) && /carbon (?:dioxide|back)/i.test(content)) {
    out.push({
      title: "Keep the carbon in the microbes",
      content: content.replace(
        /releases? the carbon back as carbon dioxide/i,
        "keeps the carbon locked in the microbial cells"
      ),
      why: "Respiration breaks down organic matter and returns carbon to the air as carbon dioxide. Locking it in the microbes stops the cycle at the decomposer.",
    });
    const photo = content
      .replace(/respiration/i, (m) => (m[0] === "R" ? "Photosynthesis" : "photosynthesis"))
      .replace(
        /releases? the carbon back as carbon dioxide/i,
        "takes carbon dioxide from the air and builds it into sugar"
      );
    out.push({
      title: "Let the decomposers photosynthesise",
      content: photo,
      why: "Bacteria and fungi break down dead matter; they do not use light to make food. Photosynthesis belongs to the producers, not the decomposers.",
    });
  }

  if (/air bubble/i.test(content) && /capillary|graduated/i.test(content)) {
    out.push({
      title: "Read the bubble's position once",
      content: content.replace(
        /its movement along the graduated capillary is timed/i,
        "its position along the graduated capillary is read once"
      ),
      why: "A potometer measures how far the bubble travels over time. A single position reading gives no rate, so the water uptake cannot be calculated.",
    });
    out.push({
      title: "Time the reservoir instead",
      content: content.replace(
        /its movement along the graduated capillary is timed/i,
        "the reservoir is timed instead"
      ),
      why: "The bubble is the marker that moves as the shoot draws water. Timing the reservoir measures the wrong part of the apparatus.",
    });
  }

  if (/all three conditions/i.test(content)) {
    out.push({
      title: "Let each condition act alone",
      content: content.replace(
        /all three conditions act together/i,
        "Each condition acts on its own"
      ),
      why: "Germination needs water, warmth and oxygen together. Treating them as alternatives lets a seed germinate while one requirement is still missing.",
    });
  }

  if (/measles/i.test(content) && /not hereditary/i.test(content)) {
    out.push({
      title: "Treat measles as hereditary",
      content: content.replace(
        /measles is not hereditary at all/i,
        "measles is hereditary too"
      ),
      why: "Measles is caused by a virus and spreads between people; it is not passed through the genes like sickle cell or albinism.",
    });
  }

  if (/only glycolysis is shared/i.test(content)) {
    out.push({
      title: "Treat the whole pathway as shared",
      content: content.replace(
        /only glycolysis is shared by both routes/i,
        "Glycolysis and the later stages are shared by both routes"
      ),
      why: "Only glycolysis is common to aerobic and anaerobic routes. The later stages diverge, so treating them as shared erases the difference.",
    });
    out.push({
      title: "Treat fermentation as shared",
      content: content.replace(
        /only glycolysis is shared by both routes/i,
        "Glycolysis and fermentation are shared by both routes"
      ),
      why: "Fermentation is the anaerobic route, not a shared stage. Aerobic cells send pyruvate to the mitochondria instead.",
    });
  }

  return out;
}

const HETERO_GENOTYPES = ["Tt", "Rr", "Yy", "Bb", "Dd", "Aa", "Pp", "Ss", "Ww", "Gg", "Cc", "Ff", "Hh"];

function ratioMoves(step: Step): StepMove[] {
  const text = step.content;
  const out: StepMove[] = [];

  const word = text.match(
    /\b(\d+)\s+([A-Za-z][A-Za-z-]*)\s*:\s*(\d+)\s+([A-Za-z][A-Za-z-]*)\b/
  );
  if (word) {
    const a = Number(word[1]);
    const b = Number(word[3]);
    const first = wrongRatio([a, b]);
    if (!first) return [];
    const secondParts = first.split(/\s*:\s*/).map(Number).reverse();
    const options = [first, secondParts.join(" : ")].filter(
      (r, i, all) => r !== `${a} : ${b}` && all.indexOf(r) === i
    );
    for (const option of options) {
      const [wA, wB] = option.split(/\s*:\s*/);
      const content = text.replace(word[0], `${wA} ${word[2]} : ${wB} ${word[4]}`);
      if (content === text) continue;
      out.push({
        title: `Use the ratio ${option}`,
        content,
        why: `The classes stand in a fixed ratio. ${option} gives one class a share the cross cannot produce.`,
      });
    }
    return out;
  }

  const plain = text.match(/\b\d+(?:\s*:\s*\d+){1,3}\b/);
  if (!plain) return [];
  const parts = plain[0].split(/\s*:\s*/).map(Number);
  const first = wrongRatio(parts);
  if (!first) return out;
  const second = first
    .split(/\s*:\s*/)
    .map(Number)
    .reverse()
    .join(" : ");
  for (const option of [first, second]) {
    if (option === plain[0]) continue;
    const content = text.replace(plain[0], option);
    if (content === text) continue;
    out.push({
      title: `Use the ratio ${option}`,
      content,
      why: `The ratio is set by the number of equally likely outcomes. ${option} changes the share of each class without changing the working.`,
    });
    if (out.length >= 2) break;
  }
  return out;
}

function geneticsMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology" || ctx.topic !== "genetics") return [];
  const hay = `${step.title} ${step.content}`.toLowerCase();
  if (!/genotype|allele|cross|offspring|gamete|parent|blood|abo|rhesus|dominant|recessive|homozyg|heterozyg|father|mother|daughter|son|child|pregnan|carrier|sex-linked|chromatid|chromosome|mitosis|meiosis|spindle|i\^?[ab]|i\s+i/.test(hay)) {
    return [];
  }

  const out: StepMove[] = [];
  const content = step.content;

  const hetero = HETERO_GENOTYPES.find((g) => new RegExp(`\\b${g}\\b`).test(content));
  if (hetero) {
    const dominant = `${hetero[0]}${hetero[0]}`;
    const recessive = `${hetero[1]}${hetero[1]}`;
    out.push({
      title: `Treat ${hetero} as ${dominant}`,
      content: content.replace(new RegExp(`\\b${hetero}\\b`), dominant),
      why: `A heterozygous genotype carries one dominant and one recessive allele. Writing ${dominant} removes the recessive allele, so the gametes and offspring change.`,
    });
    out.push({
      title: `Treat ${hetero} as ${recessive}`,
      content: content.replace(new RegExp(`\\b${hetero}\\b`), recessive),
      why: `A heterozygous genotype is not pure-breeding. Writing ${recessive} makes the recessive allele the only one carried, which changes the cross.`,
    });
  }

  const homo = content.match(/\b(TT|RR|YY|BB|DD|AA|PP|SS|WW|GG|CC|FF|HH)\b/);
  if (homo) {
    const mixed = `${homo[1][0]}${homo[1][1].toLowerCase()}`;
    out.push({
      title: `Treat ${homo[1]} as ${mixed}`,
      content: content.replace(new RegExp(`\\b${homo[1]}\\b`), mixed),
      why: `A homozygous parent carries two identical alleles. Making it ${mixed} adds the recessive allele, so it can now pass on a different gamete.`,
    });
  }

  const lowerHomo = content.match(/\b(tt|rr|yy|bb|dd|aa|pp|ss|ww|gg|cc|ff|hh)\b/);
  if (lowerHomo) {
    const mixed = `${lowerHomo[1][0].toUpperCase()}${lowerHomo[1][1]}`;
    out.push({
      title: `Treat ${lowerHomo[1]} as ${mixed}`,
      content: content.replace(new RegExp(`\\b${lowerHomo[1]}\\b`), mixed),
      why: `A ${lowerHomo[1]} parent is homozygous recessive. Writing ${mixed} adds a dominant allele, so the offspring are no longer guaranteed to show the recessive trait.`,
    });
  }

  if (/blood|abo|group/.test(hay)) {
    const bloodGenotype = content.match(/\b(AB|AO|BO|AA|BB|OO)\b/);
    if (bloodGenotype) {
      const map: Record<string, string> = {
        AB: "AO",
        AO: "AA",
        BO: "BB",
        AA: "AO",
        BB: "BO",
        OO: "AO",
      };
      const wrong = map[bloodGenotype[1]];
      if (wrong) {
        out.push({
          title: `Treat ${bloodGenotype[1]} as ${wrong}`,
          content: content.replace(new RegExp(`\\b${bloodGenotype[1]}\\b`), wrong),
          why: `The ABO genotype decides which antigens the red cell can carry. ${wrong} is a different genotype, so it produces different gametes and a different set of children.`,
        });
      }
    }
  }

  const sexLink = content.match(
    /\b(passes?|gives?|contributes?)\s+(?:his|her)\s+(X[^\s,;]*|Y)\s+to\s+every\s+(daughter|son)\b/i
  );
  if (sexLink) {
    const chromosome = sexLink[2];
    const child = sexLink[3].toLowerCase();
    const otherChild = child === "daughter" ? "son" : "daughter";
    out.push({
      title: `Send ${short(chromosome, 10)} to the ${otherChild}s`,
      content: content.replace(sexLink[0], sexLink[0].replace(new RegExp(`\\b${child}\\b`, "i"), otherChild)),
      why: `A father gives his X to every daughter and his Y to every son. Sending ${chromosome} to the ${otherChild}s changes which children can inherit the allele.`,
    });
    const otherChromosome = /^X/i.test(chromosome) ? "Y" : "X";
    out.push({
      title: `Send ${otherChromosome} instead of ${short(chromosome, 8)}`,
      content: content.replace(sexLink[0], sexLink[0].replace(chromosome, otherChromosome)),
      why: `The chromosome decides the child's sex and which allele travels with it. Swapping ${chromosome} for ${otherChromosome} sends a different genetic message to the same children.`,
    });
  }

  const onlyO = content.match(/\bgives? only o\b/i);
  if (onlyO) {
    out.push({
      title: "Let the O parent pass A or B",
      content: content.replace(onlyO[0], "gives A or B"),
      why: "An O parent carries two O alleles, so every gamete is O. Passing A or B would require the parent to carry those alleles.",
    });
  }

  const abShares = content.match(/\bgives A and B in equal shares\b/i);
  if (abShares) {
    out.push({
      title: "Let the AB parent pass only A",
      content: content.replace(abShares[0], "gives only A"),
      why: "An AB parent carries both A and B, so half the gametes carry A and half carry B. Passing only A hides the B allele and removes half the possible children.",
    });
  }

  if (/chromatids?/i.test(content) && /\bpoles?\b/i.test(content)) {
    out.push({
      title: "Send both chromatids to one pole",
      content: content.replace(
        /one chromatid of each pair to each pole/i,
        "both chromatids of each pair to one pole"
      ),
      why: "Meiosis II separates sister chromatids so each daughter gets one. Sending both to the same pole leaves the other daughter short of a chromosome.",
    });
    out.push({
      title: "Keep the sister chromatids together",
      content: content.replace(
        /spindle fibres draw one chromatid of each pair to each pole of the cell/i,
        "spindle fibres draw each chromosome, still joined at its centromere, to one pole of the cell"
      ),
      why: "The centromere must divide before the chromatids can separate. Keeping them joined sends a whole duplicated chromosome to one side.",
    });
  }

  const cross = content.match(/\b(I\^?A\s*i)\s*[x×]\s*(I\^?B\s*i)\b/i);
  if (cross) {
    out.push({
      title: `Cross ${cross[1]} with another ${cross[1]}`,
      content: content
        .replace(cross[0], `${cross[1]} x ${cross[1]}`)
        .replace(
          /can give .*$/i,
          "can give IA IA (A), IA i (A) and i i (O)."
        ),
      why: `An AB child needs a B allele from the second parent. Using ${cross[1]} on both sides removes every B gamete, so only A and O children can appear.`,
    });
    out.push({
      title: `Cross ${cross[2]} with another ${cross[2]}`,
      content: content
        .replace(cross[0], `${cross[2]} x ${cross[2]}`)
        .replace(
          /can give .*$/i,
          "can give IB IB (B), IB i (B) and i i (O)."
        ),
      why: `The A parent supplies the A allele in this cross. Replacing it with ${cross[2]} removes A, so only B and O children can appear.`,
    });
  }

  const noB = content.match(/\bno parent carries I(?:\s+superscript)?\s*B\b/i);
  if (noB) {
    out.push({
      title: "Let one parent carry I^B",
      content: content
        .replace(noB[0], "one parent carries I superscript B")
        .replace(/\bno child can be B or AB\b/i, "a child can be B or AB"),
      why: "A B or AB child needs at least one I^B allele. If neither parent carries B, neither group can appear in the children.",
    });
    out.push({
      title: "Let both parents carry I^B",
      content: content
        .replace(noB[0], "both parents carry I superscript B")
        .replace(/\bno child can be B or AB\b/i, "the children can be B or AB"),
      why: "Two B-carrying parents can pass B to every child, which widens the outcome beyond the A and O groups the working allows.",
    });
  }

  if (/IA\s*IB/.test(content) && /AB child/i.test(hay)) {
    out.push({
      title: "Treat the AB child as A",
      content: content
        .replace(/AB child/g, "A child")
        .replace(/\bIA\s*IB\b/, "IA i")
        .replace(/\s+IB\s+from\s+the\s+other/i, " i from the other"),
      why: "An AB child carries both IA and IB. Taking it as A drops IB, so the second parent no longer has to supply a B allele.",
    });
    out.push({
      title: "Let one parent give both alleles",
      content: content.replace(
        /from one parent and IB from the other/i,
        "and IB from one parent"
      ),
      why: "A child receives one allele from each parent. Taking both alleles from one parent leaves the other parent's contribution unaccounted for.",
    });
  }

  const groupPairs = [
    ...content.matchAll(/group\s+(AB|A|B|O)\s*\(\s*([^)]+?)\s*\)/gi),
  ];
  if (groupPairs.length >= 2) {
    const first = groupPairs[0];
    const second = groupPairs[1];
    if (first[1].toUpperCase() !== second[1].toUpperCase()) {
      const swapped = content
        .replace(
          new RegExp(`(group\\s+)${first[1]}(\\s*\\()`, "gi"),
          "$1\u0000$2"
        )
        .replace(
          new RegExp(`(group\\s+)${second[1]}(\\s*\\()`, "gi"),
          `$1${first[1]}$2`
        )
        .replace(/\u0000/g, second[1]);
      out.push({
        title: `Swap the ${first[1]} and ${second[1]} groups`,
        content: swapped,
        why: `The genotype inside the bracket fixes the blood group: ${first[2]} gives ${first[1]} and ${second[2]} gives ${second[1]}. Swapping the labels assigns the wrong group to a genotype.`,
      });
    }
  }

  return out;
}

function phenotypeMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology" || ctx.topic !== "genetics") return [];
  const content = step.content;
  const mappings = [...content.matchAll(
    /\b(I\^?A\s*I\^?B|IA\s*IB|I\^?A\s*i|IA\s*i|I\^?B\s*i|IB\s*i|i\s*i)\s+(?:shows? as|gives?|is|=|as)\s+(AB|A|B|O)\b/gi
  )];
  if (mappings.length < 2) return [];
  const first = mappings[0];
  const second = mappings[1];
  if (first[2].toUpperCase() === second[2].toUpperCase()) return [];
  const swapped = content
    .replace(
      new RegExp(
        `(\\b${escapeRe(first[1]).replace(/ /g, "\\s+")}\\s+(?:shows? as|gives?|is|=|as)\\s+)${first[2]}\\b`,
        "i"
      ),
      `$1${second[2]}`
    )
    .replace(
      new RegExp(
        `(\\b${escapeRe(second[1]).replace(/ /g, "\\s+")}\\s+(?:shows? as|gives?|is|=|as)\\s+)${second[2]}\\b`,
        "i"
      ),
      `$1${first[2]}`
    );
  if (swapped === content) return [];
  const out: StepMove[] = [
    {
      title: `Swap the ${first[2]} and ${second[2]} phenotypes`,
      content: swapped,
      why: `The genotype-to-phenotype mapping is fixed: ${first[1]} gives ${first[2]} and ${second[1]} gives ${second[2]}. Swapping the labels assigns the wrong blood group to a genotype.`,
    },
  ];
  const clauses = content.split(/,\s*/);
  if (clauses.length >= 4) {
    const dropped = clauses.slice(0, -1).join(", ");
    out.push({
      title: "Leave the last group out",
      content: dropped,
      why: "Every genotype in the grid maps to a blood group. Dropping the last mapping removes one possible child from the answer.",
    });
  }
  return out;
}

function formulaMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  const content = step.content;

  const hasSin = /\bsin\b/i.test(content);
  const hasCos = /\bcos\b/i.test(content);
  if (hasSin && !hasCos) {
    out.push({
      title: "Resolve with cosine",
      content: content.replace(/\bsin\b/gi, "cos"),
      why: "The component along this axis is set by the sine of the angle; using cosine picks the other component.",
    });
  } else if (hasCos && !hasSin) {
    out.push({
      title: "Resolve with sine",
      content: content.replace(/\bcos\b/gi, "sin"),
      why: "The component along this axis is set by the cosine of the angle; using sine picks the other component.",
    });
  }

  if (/²/.test(content)) {
    out.push({
      title: "Drop the square",
      content: content.replace(/²/g, ""),
      why: "The quantity is squared in this relation. Removing the square changes both the size and the units.",
    });
  }

  if (/½|0\.5/.test(content)) {
    out.push({
      title: "Drop the ½",
      content: content.replace(/½\s*[×*]?\s*/g, "").replace(/0\.5\s*[×*]?\s*/g, ""),
      why: "The ½ comes from the area of a triangle or from an average. Removing it doubles the result while leaving the formula looking familiar.",
    });
  }

  const squareSwap = content.match(/([A-Za-z])([A-Za-z])²/);
  if (squareSwap) {
    out.push({
      title: "Square the other quantity",
      content: content.replace(squareSwap[0], `${squareSwap[1]}²${squareSwap[2]}`),
      why: "Only one factor in this relation is squared. Moving the square to the other factor changes the units and the way the result scales.",
    });
  }

  const symbol = content.match(/([A-Za-zλμΩθπ][A-Za-z0-9_₀-₉⁰-⁹]{0,11})\s*=\s*([^=;,]+)/);
  if (symbol) {
    const lhs = symbol[1].trim();
    const rhs = symbol[2].trim();
    const top = lastTopOp(rhs);
    if (top) {
      const wrongOp = swapOp(top.op);
      const changed = `${rhs.slice(0, top.at)}${wrongOp}${rhs.slice(top.at + 1)}`.trim();
      if (changed !== rhs) {
        out.push({
          title: `Use ${OP_NAME[wrongOp]} in the formula`,
          content: `${lhs} = ${changed}`,
          why: `The formula links ${lhs} to ${rhs} by ${OP_NAME[top.op]}; replacing that with ${OP_NAME[wrongOp]} changes the relationship, not just the value.`,
        });
      }
    }
    const inverted = invertFraction(rhs);
    if (inverted) {
      out.push({
        title: "Invert the formula's ratio",
        content: `${lhs} = ${inverted}`,
        why: `The ratio is fixed by the relationship. Inverting ${rhs} swaps the quantities above and below the line.`,
      });
    }
    if (!top) {
      const product = rhs.match(
        /^([A-Za-zλμΩ][A-Za-z0-9_₀-₉⁰-⁹]*)[\s·*]+([A-Za-zλμΩ][A-Za-z0-9_₀-₉⁰-⁹]*)$/
      );
      if (product) {
        out.push({
          title: `Divide by ${short(product[2], 18)}`,
          content: `${lhs} = ${product[1]} / ${product[2]}`,
          why: `The relationship multiplies ${product[1]} and ${product[2]}. Dividing one by the other changes the units and the size, so the formula no longer holds.`,
        });
        const subject = hash(`${step.content}|${product[1]}`) % 2 === 0 ? product[1] : product[2];
        const other = subject === product[1] ? product[2] : product[1];
        out.push({
          title: `Make ${short(subject, 12)} the subject by multiplying`,
          content: `${subject} = ${lhs} ${other}`,
          why: `To leave ${subject} alone, both sides must be divided by ${other}. Multiplying instead keeps ${other} on the same side and gives the wrong size.`,
        });
      } else if (/^[A-Z]{2}$/.test(rhs)) {
        out.push({
          title: `Divide ${rhs[0]} by ${rhs[1]}`,
          content: `${lhs} = ${rhs[0]} / ${rhs[1]}`,
          why: `The two factors multiply in the relationship. Dividing them gives a different quantity with different units.`,
        });
      }
    }
  }
  return out;
}

const UNIT_MOVES: [RegExp, string, string, string][] = [
  [/\bcm³\b/, "dm³", "1000", "1 dm³ is 1000 cm³, so the same number in dm³ is a thousand times larger."],
  [/\bdm³\b/, "cm³", "1000", "1 dm³ is 1000 cm³; the same number in cm³ is a thousand times smaller."],
  [/\bcm\b/, "m", "100", "100 cm make 1 m, so the same number in metres is a hundred times larger."],
  [/\bmm\b/, "cm", "10", "10 mm make 1 cm, so the same number in centimetres is ten times larger."],
  [/\bkm\b/, "m", "1000", "1 km is 1000 m, so the same number in metres is a thousand times smaller."],
  [/\bkg\b/, "g", "1000", "1 kg is 1000 g, so the same number in grams is a thousand times smaller."],
  [/\bg\b/, "kg", "1000", "1000 g make 1 kg, so the same number in kilograms is a thousand times larger."],
  [/\bmg\b/, "g", "1000", "1000 mg make 1 g, so the same number in grams is a thousand times larger."],
  [/\bkJ\b/, "J", "1000", "1 kJ is 1000 J, so the same number in joules is a thousand times smaller."],
  [/\bJ\b/, "kJ", "1000", "1000 J make 1 kJ, so the same number in kilojoules is a thousand times larger."],
  [/\bmin(?:ute)?s?\b/, "s", "60", "1 minute is 60 seconds, so the same number in seconds is sixty times smaller."],
  [/\bmA\b/, "A", "1000", "1000 mA make 1 A, so the same number in amperes is a thousand times larger."],
  [/\bnm\b/, "m", "1e9", "1 m is 10⁹ nm, so the same number in metres is far larger."],
];

function unitMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  for (const [unitRe, wrong, , why] of UNIT_MOVES) {
    const m = step.content.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${unitRe.source}`, "i"));
    if (!m) continue;
    const unitText = m[0].replace(m[1], "").trim();
    out.push({
      title: `Read ${m[1]} ${unitText} as ${wrong}`,
      content: step.content.replace(m[0], `${m[1]} ${wrong}`),
      why,
    });
    break;
  }
  return out;
}

function sequenceMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  const arrowParts = step.content.split(/\s*→\s*/).map((s) => s.trim()).filter(Boolean);
  if (arrowParts.length >= 3) {
    const middle = arrowParts[Math.floor(arrowParts.length / 2)];
    out.push({
      title: "Miss out the middle stage",
      content: `${arrowParts[0]} → ${arrowParts[arrowParts.length - 1]}`,
      why: `“${short(middle, 44)}” is a required link in the chain; omitting it removes the state the next stage depends on.`,
    });
  }
  if (arrowParts.length >= 2) {
    out.push({
      title: "Run the chain backwards",
      content: [...arrowParts].reverse().join(" → "),
      why: "Each stage turns the previous state into the next one. Reversing the chain asks the earlier stage to consume a state that has not been produced yet.",
    });
  }

  const thenParts = step.content.split(/\s*,?\s*\bthen\b\s*/i).map((s) => s.trim()).filter(Boolean);
  if (thenParts.length >= 2) {
    out.push({
      title: "Reverse the order",
      content: [...thenParts].reverse().join(" → "),
      why: "Each stage supplies the state the next one consumes; running them backwards reverses cause and effect.",
    });
  }

  const toParts = step.content.split(/\s+to\s+/i).map((s) => s.trim()).filter(Boolean);
  if (toParts.length >= 3 && toParts.length <= 7 && toParts.every((p) => p.length <= 24)) {
    const middle = Math.floor(toParts.length / 2);
    const skipped = toParts.filter((_, i) => i !== middle);
    out.push({
      title: `Miss out ${short(toParts[middle], 24)}`,
      content: skipped.join(" to "),
      why: `Each link is one stage of the chain. Going from ${short(toParts[middle - 1], 22)} straight to ${short(toParts[middle + 1], 22)} omits the state the next stage is built from.`,
    });

    const numeric = toParts.map((p) => Number(p.replace(/,/g, "")));
    const descending = numeric.every(
      (n, i) => Number.isFinite(n) && (i === 0 || n < numeric[i - 1])
    );
    if (descending) {
      const last = numeric[numeric.length - 1];
      out.push({
        title: "Halve once more",
        content: [...toParts, fmt(last / 2)].join(" to "),
        why: `Each interval halves the previous count. Adding a value that is not half of ${fmt(last)} invents an interval the elapsed time does not contain.`,
      });
      out.push({
        title: `Stop before ${short(toParts[toParts.length - 1], 16)}`,
        content: toParts.slice(0, -1).join(" to "),
        why: `The step has already counted every interval. Stopping early leaves the sample at ${short(toParts[toParts.length - 2], 16)} when the last halving still has to happen.`,
      });
    }
  }

  const words: TrapPair[] = [
    ["first", "last"],
    ["before", "after"],
    ["input", "output"],
    ["absorbed", "released"],
  ];
  for (const [a, b] of words) {
    const re = new RegExp(`\\b${a}\\b`, "i");
    if (!re.test(step.content)) continue;
    out.push({
      title: `Put ${b} where ${a} belongs`,
      content: step.content.replace(new RegExp(`\\b${a}\\b`, "gi"), b),
      why: `The order is part of the mechanism: ${a} and ${b} sit at opposite ends of the process.`,
    });
    break;
  }
  return out;
}

function discourseMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  const text = step.content;

  for (const marker of ["because", "therefore", "hence"]) {
    const parts = text.split(new RegExp(`\\s*\\b${marker}\\b\\s*`, "i"));
    if (parts.length === 2 && parts[0].length > 10 && parts[1].length > 10) {
      out.push({
        title: "Reverse cause and effect",
        content: `${parts[1]} ${marker} ${parts[0]}`,
        why: `The step runs from ${short(parts[0], 44)} to ${short(parts[1], 44)}; putting the consequence first reverses the mechanism.`,
      });
      break;
    }
  }

  const solution = text.match(/^(.{8,90}?)\s*,?\s*\bso\b\s+(.{8,90})$/i);
  /* A domain rejection already names the surviving root; turning that into
     "assume the answer" is not a wrong transition, it is the same conclusion
     with a weaker justification. Leave the domain-specific moves to explain
     which root fails and why. */
  const validatesDomain = /\bundefined\b|\bonly\b[^.]{0,40}\bvalid\b|\breject(?:ed|s)?\b|\bextraneous\b/i.test(text);
  if (solution && !validatesDomain) {
    const tidy = (value: string) =>
      value
        .trim()
        .replace(/\s*\.\.\.$/, " and so on")
        .replace(/[.;,]$/, "");
    const premise = tidy(solution[1]);
    const result = tidy(solution[2]);
    out.push({
      title: "Start from the answer",
      content: `Assume ${result}. The premise would be: ${premise}.`,
      why: "The working produces the result; assuming it at the start reverses the calculation and proves nothing.",
    });
  }

  const andParts = text.split(/\s+and\s+/i);
  if (andParts.length === 2 && andParts[0].length > 14 && andParts[1].length > 12) {
    out.push({
      title: "Take only the first action",
      content: andParts[0].replace(/[,\s]+$/, ""),
      why: `“${short(andParts[1], 48)}” belongs to the same step; stopping after the first action leaves the state half-built.`,
    });
  }

  const semi = text.split(/\s*;\s*|\s*,\s*where\s+/i);
  if (semi.length >= 2 && semi[0].length > 12) {
    out.push({
      title: "Drop the qualifier",
      content: semi[0].replace(/[,\s]+$/, ""),
      why: `The qualifier “${short(semi[1], 44)}” changes the state; without it the result is only partly specified.`,
    });
  }

  const def = text.match(/^(.{4,70}?)\s+(is|are|means|refers to)\s+(.{4,90})$/i);
  if (def) {
    const left = def[1].trim();
    const right = def[3].trim().replace(/[.;,]+$/, "");
    const clean =
      !/[.;:,→]/.test(left) &&
      !/[.;:,→]/.test(right) &&
      !/\b(?:and|not|or)\b/i.test(left) &&
      !/\b(?:and|not|or)\b/i.test(right) &&
      right.split(/\s+/).length > 1 &&
      !/^(?:just|only|exactly|now|also|still|even)\b/i.test(right);
    if (clean) {
      out.push({
        title: "Reverse the relation",
        content: `${right} → ${left}`,
        why: `The step runs from ${short(left, 40)} to ${short(right, 40)}. Reversing the arrow makes the result do the work that produced it.`,
      });
    }
  }

  return out;
}

function numberMoves(step: Step): StepMove[] {
  const simple = step.content.match(
    /^\s*((?:[A-Za-z][\w₀-₉⁰-⁹]*\s*=\s*)?)(-?\d+(?:\.\d+)?)\s*([+\-−×÷*/])\s*(-?\d+(?:\.\d+)?)\s*=/
  );
  if (!simple) return [];
  /* Named assignments are handled by formulaMoves, which keeps the formula's
     units and notation. Running numberMoves on them produced a second
     "use adding instead" tile for the same operation. */
  if (simple[1]) return [];
  const a = Number(simple[2]);
  const b = Number(simple[4]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return [];
  const used = simple[3];
  const usedName = OP_NAME[used] ?? "";

  const options = [
    { op: "+", value: a + b },
    { op: "−", value: a - b },
    { op: "×", value: a * b },
    { op: "÷", value: b === 0 ? NaN : a / b },
  ].filter(
    (o) =>
      OP_NAME[o.op] !== usedName &&
      Number.isFinite(o.value) &&
      o.value !== a &&
      o.value !== b
  );
  if (!options.length) return [];
  const chosen = options[hash(`${step.content}|${step.title}`) % options.length];
  return [
    {
      title: `Use ${OP_NAME[chosen.op]} where the step uses ${OP_NAME[used]}`,
      content: `${simple[1]}${a} ${chosen.op} ${b} = ${fmt(chosen.value)}`,
      why: `The step combines the same quantities by ${OP_NAME[used]}; ${OP_NAME[chosen.op]} changes the relationship between them.`,
    },
  ];
}

function lastResortMoves(step: Step, prev: Step | undefined, stem: string): StepMove[] {
  const out: StepMove[] = [];
  if (prev) {
    out.push({
      title: `Stop at “${short(prev.title, 32)}”`,
      content: short(prev.content, 150),
      why: `That is the state before this step. Stopping there leaves the construction without “${step.title}”, so this step's result never appears.`,
    });
  }
  if (stem) {
    out.push({
      title: "Return to the opening state",
      content: short(stem, 150),
      why: `The opening state carries the raw data, not the result of “${step.title}”; using it as the next state restarts the construction.`,
    });
  }
  if (!out.length) {
    out.push({
      title: `Leave “${short(step.title, 32)}” undone`,
      content: short(prev?.content ?? step.content, 150),
      why: "No transformation is applied, so the quantity this step is meant to produce never exists.",
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Text fallbacks.                                                     */
/* ------------------------------------------------------------------ */

const SWAP_PAIRS: [string, string][] = [
  ["oxygen", "carbon dioxide"],
  ["left", "right"],
  ["mass number", "atomic number"],
  ["producer", "consumer"],
  ["artery", "vein"],
  ["oxidation", "reduction"],
  ["anode", "cathode"],
  ["alpha", "beta"],
  ["north", "south"],
  ["east", "west"],
  ["absorb", "release"],
  ["increases", "decreases"],
  ["increase", "decrease"],
  ["higher", "lower"],
  ["positive", "negative"],
  ["series", "parallel"],
  ["dominant", "recessive"],
  ["haploid", "diploid"],
  ["transcription", "translation"],
  ["into", "out of"],
  ["before", "after"],
  ["gains", "loses"],
  ["gain", "lose"],
];

const OPPOSITE_VERBS: [RegExp, string][] = [
  [/\babsorbs?\b/i, "releases"],
  [/\breleases?\b/i, "absorbs"],
  [/\benters?\b/i, "leaves"],
  [/\bleaves?\b/i, "enters"],
  [/\brises?\b/i, "falls"],
  [/\bfalls?\b/i, "rises"],
  [/\bincreases?\b/i, "decreases"],
  [/\bdecreases?\b/i, "increases"],
  [/\bcontracts?\b/i, "relaxes"],
  [/\brelaxes?\b/i, "contracts"],
  [/\bkeeps?\b/i, "stops"],
  [/\bstops?\b/i, "keeps"],
  [/\bopens?\b/i, "closes"],
  [/\bcloses?\b/i, "opens"],
  [/\bfilters?\b/i, "reabsorbs"],
  [/\breabsorbs?\b/i, "filters"],
  [/\breduces?\b/i, "increases"],
];

function swapCase(a: string, b: string) {
  return /^[A-Z]/.test(a) ? b[0].toUpperCase() + b.slice(1) : b;
}

function reverseText(text: string): string | null {
  const arrows = text.split(/\s*→\s*/);
  if (arrows.length === 2) return `${arrows[1]} → ${arrows[0]}`;
  if (arrows.length > 2) return [...arrows].reverse().join(" → ");
  for (const [a, b] of SWAP_PAIRS) {
    const re = new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) {
      return text.replace(new RegExp(`\\b(${a}|${b})\\b`, "gi"), (m) =>
        m.toLowerCase() === a ? swapCase(m, b) : swapCase(m, a)
      );
    }
  }
  for (const [re, replacement] of OPPOSITE_VERBS) {
    const hit = text.match(re);
    if (!hit) continue;
    if (/^leaves?$/i.test(hit[0]) && /fallen\s+leaves?|leaves\s+and\s+carcasses/i.test(text)) {
      continue;
    }
    return text.replace(re, replacement);
  }
  return null;
}

function textMoves(step: Step, prev?: Step): StepMove[] {
  const out: StepMove[] = [];
  const reversed = reverseText(step.content);
  if (reversed && reversed !== step.content) {
    out.push({
      title: "Reverse the direction",
      content: reversed,
      why: `The step establishes the forward direction of “${short(step.title, 34)}”. Reversing it turns the result into its opposite.`,
    });
  }

  const nums = step.content.match(/\d+(?:\.\d+)?/g);
  const equalSigns = (step.content.match(/=/g) ?? []).length;
  if (
    nums &&
    nums.length >= 2 &&
    equalSigns <= 2 &&
    !/\b(only|valid|reject|undefined)\b/i.test(step.content)
  ) {
    const a = nums[0];
    const b = nums[1];
    out.push({
      title: "Swap the two quantities",
      content: step.content.replace(a, "\u0000").replace(b, a).replace("\u0000", b),
      why: `The two numbers play different roles in “${short(step.title, 34)}”; exchanging them is not the same operation.`,
    });
  }

  return out;
}

/* ------------------------------------------------------------------ */
/* Assembly.                                                           */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Structural moves for prose steps.                                   */
/*                                                                     */
/* Many archived steps are prose transitions with no arithmetic and no */
/* exact trap-pair token: "the four zygote types are ...", "the control*/
/* leaf turns ... while the soda-lime leaf stays ...", "each parent    */
/* makes two kinds of gamete". These helpers read the structure of the */
/* sentence so the wrong tiles stay about the same objects.            */
/* ------------------------------------------------------------------ */

const COUNT_VALUES: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight"];

function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function looksLikeListItem(item: string): boolean {
  const t = item.trim().replace(/^[-–—]\s*/, "");
  if (!t || t.length > 38) return false;
  if (/[.;:!?]$/.test(t)) return false;
  if (/[()[\]{}]/.test(t)) return false;
  if (/\b(is|are|was|were|has|have|had|forms?|gives?|turns?|stays?|contains?|produces?|makes?|shows?|passes?|moves?|enters?|leaves?|breaks?|splits?|combines?|crosses?|receives?|carries?|releases?|absorbs?|requires?|needs?|uses?)\b/i.test(t)) {
    return false;
  }
  if (/[0-9A-Z₀-₉⁰-⁹⁺⁻]/.test(t)) return true;
  return wordCount(t) <= 2;
}

type ListSpan = { parts: string[]; start: number; end: number; separator: string };

function splitEnumerable(span: string): ListSpan | null {
  let body = span;
  let offset = 0;

  const colon = span.match(/^([^:]{0,54}):\s*(.+)$/);
  const label = span.match(
    /^(.{0,74}?\b(?:are|is|gives?|yields?|produces?|includes?|contains?)\s+)(.+)$/i
  );
  if (colon) {
    offset = colon[0].length - colon[2].length;
    body = colon[2];
  } else if (label) {
    offset = label[1].length;
    body = label[2];
  }

  const parts = body
    .split(/,\s*|\s+(?:and|or)\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 3 || parts.length > 8) return null;
  if (!parts.every(looksLikeListItem)) return null;
  /* A list of plain adjective phrases is usually prose. Require at least one
     member that carries a symbol, number or capital letter. */
  if (!parts.some((p) => /[0-9A-Z₀-₉⁰-⁹⁺⁻]/.test(p))) return null;

  const first = body.indexOf(parts[0]);
  const last = body.lastIndexOf(parts[parts.length - 1]);
  if (first < 0 || last < 0) return null;
  const beforeLast = body.slice(0, last).trimEnd();
  const separator = /\s+(and|or)$/i.exec(beforeLast)?.[1] ?? "and";
  return {
    parts,
    start: offset + first,
    end: offset + last + parts[parts.length - 1].length,
    separator,
  };
}

function joinList(parts: string[], separator = "and") {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} ${separator} ${parts[parts.length - 1]}`;
}

function listMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  const text = step.content;
  const clauses = text.matchAll(/[^.;:!?]+/g);

  for (const clause of clauses) {
    const parsed = splitEnumerable(clause[0]);
    if (!parsed) continue;
    const { parts, start, end, separator } = parsed;
    const at = clause.index ?? 0;
    const from = at + start;
    const to = at + end;

    const dropAt = 1 + (hash(`${step.title}|${clause[0]}`) % Math.max(1, parts.length - 2));
    const dropped = parts.filter((_, i) => i !== dropAt);
    out.push({
      title: `Drop ${short(parts[dropAt], 28)}`,
      content: `${text.slice(0, from)}${joinList(dropped, separator)}${text.slice(to)}`,
      why: `Every member of the set belongs to “${short(step.title, 34)}”. Removing ${short(parts[dropAt], 26)} loses one possible outcome, so the count or pairing is incomplete.`,
    });

    const swapAt = hash(`${step.content}|${parts[0]}|swap`) % Math.max(1, parts.length - 1);
    const swapped = [...parts];
    [swapped[swapAt], swapped[swapAt + 1]] = [swapped[swapAt + 1], swapped[swapAt]];
    out.push({
      title: `Swap ${short(parts[swapAt], 18)} and ${short(parts[swapAt + 1], 18)}`,
      content: `${text.slice(0, from)}${joinList(swapped, separator)}${text.slice(to)}`,
      why: `The two entries stand for different cases. Exchanging them assigns one case's result to the other, so the outcome no longer follows from the working.`,
    });
    break;
  }

  return out;
}

function countMoves(step: Step): StepMove[] {
  const out: StepMove[] = [];
  const count = step.content.match(
    /\b(one|two|three|four|five|six)\s+(?:possible\s+|different\s+|[A-Z]{2,4}\s+)?(kinds?|types?|classes?|groups?|conditions?|stages?|steps?|alleles?|gametes?|zygotes?|phenotypes?|genotypes?|outcomes?|ways?)\b/i
  );
  if (count) {
    const n = COUNT_VALUES[count[1].toLowerCase()];
    const wrong = n <= 1 ? 2 : n === 2 ? 4 : n === 3 ? 2 : n === 4 ? 2 : n === 5 ? 4 : 6;
    const wrongWord = COUNT_WORDS[wrong] ?? String(wrong);
    const phrase = `${wrongWord} ${count[2].toLowerCase()}`;
    let content = step.content.replace(count[0], phrase);
    /* "All two conditions" is not English. Keep the quantifier sensible when
       the count itself has changed. */
    content = content
      .replace(/\bAll\s+two\b/gi, "Both")
      .replace(/\bAll\s+(three|four|five|six)\b/gi, (_m, word: string) =>
        `${word[0].toUpperCase()}${word.slice(1)}`
      );
    out.push({
      title: `Expect ${wrongWord} ${count[2].toLowerCase()} instead of ${count[1].toLowerCase()}`,
      content,
      why: `The number of ${count[2].toLowerCase()} is fixed by the cross or by the working. Changing the count drops a class, duplicates one, or splits a class that cannot be split.`,
    });
  }

  const anyOf = step.content.match(/\b(any|all|each) of the (two|three|four|five)\b/i);
  if (anyOf) {
    const n = COUNT_VALUES[anyOf[2].toLowerCase()];
    for (const wrong of [n - 1, n - 2]) {
      if (wrong < 1) continue;
      const word = COUNT_WORDS[wrong] ?? String(wrong);
      out.push({
        title: `Cut the set to ${word}`,
        content: step.content.replace(anyOf[0], `${anyOf[1]} of the ${word}`),
        why: `The working produced all ${n} equally likely cases. Removing ${n - wrong} of them drops children that the cross can still produce.`,
      });
    }
  }

  const share = step.content.match(/\b(one-tenth|one-fifth|one-quarter|one-half|a quarter|a third|half)\b/i);
  if (share && /\b(energy|efficien|passes?|transfer|yield|absorb|light|heat)\b/i.test(step.content)) {
    const term = share[1].toLowerCase();
    const wrongs =
      term === "one-tenth"
        ? ["one-half", "all"]
        : term === "one-fifth"
          ? ["one-half", "all"]
          : term === "half"
            ? ["all", "one-quarter"]
            : ["one-half", "all"];
    for (const wrong of wrongs) {
      if (wrong === term) continue;
      out.push({
        title: `Pass on ${wrong} instead of ${term}`,
        content: step.content.replace(share[0], wrong),
        why: "The share transferred at each level is a fixed fraction of what arrives. Enlarging it invents energy that the system does not pass on.",
      });
    }
  }

  return out;
}

function complementMoves(step: Step, prev: Step | undefined): StepMove[] {
  const out: StepMove[] = [];
  const hay = `${step.title} ${step.content}`.toLowerCase();
  const probability =
    /probab|chance|random|favourab|outcome|drawn|dice|balls|cards|sample space/.test(hay);
  const percentage =
    /probab|chance|offspring|class|energy|efficien|yield|passes|transfer|absorb|percentage/.test(hay);

  if (probability) {
    const fraction = step.content.match(/\b(\d+)\s*\/\s*(\d+)\b/);
    if (fraction) {
      const a = Number(fraction[1]);
      const b = Number(fraction[2]);
      if (Number.isFinite(a) && Number.isFinite(b) && b > 0 && a > 0 && a < b) {
        const other = b - a;
        out.push({
          title: `Count the ${other} other outcomes`,
          content: step.content.replace(fraction[0], `${other}/${b}`),
          why: `The complement is ${other}/${b}, not ${a}/${b}. Using the complement counts the cases the question did not ask for.`,
        });
      }
    }

    const fav = step.content.match(/\b(favourab\w*)\s*(?:outcomes?\s*)?(?:=|:)\s*(\d+)/i);
    if (fav && prev) {
      const numbers = (prev.content.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter(Number.isFinite);
      const total = numbers.length ? Math.max(...numbers) : 0;
      const n = Number(fav[2]);
      if (total > n && n > 0) {
        out.push({
          title: `Count the ${total - n} other outcomes as favourable`,
          content: step.content.replace(new RegExp(`\\b${n}\\b`), String(total - n)),
          why: `Only ${n} outcomes satisfy the event; the other ${total - n} do not. Counting them as favourable raises the numerator without changing the sample space.`,
        });
      }
    }
  }

  if (percentage) {
    const pct = step.content.match(/\b(\d+(?:\.\d+)?)\s*%/);
    if (pct) {
      const n = Number(pct[1]);
      if (Number.isFinite(n) && n > 0 && n < 100) {
        const other = Math.round((100 - n) * 100) / 100;
        out.push({
          title: `Use ${fmt(other)}% instead of ${pct[1]}%`,
          content: step.content.replace(pct[0], `${fmt(other)}%`),
          why: `The percentage belongs to the named class. ${fmt(other)}% is the complement, so it describes the other class, not this one.`,
        });
      }
    }
  }

  return out;
}

const OUTCOME_LINK =
  /^(.{2,52}?)\s+(turns?|stays?|is|are|was|were|remains?|becomes?|shows?|gives?)\s+(.{2,70})$/i;

function outcomeMoves(step: Step): StepMove[] {
  if (/[=+×÷]/.test(step.content)) return [];
  const pair = step.content.match(/^(.{4,130}?)\s+(while|whereas|but)\s+(.{4,130})$/i);
  if (!pair) return [];
  const left = pair[1].trim();
  const right = pair[3].trim();
  const l = left.match(OUTCOME_LINK);
  const r = right.match(OUTCOME_LINK);
  if (!l || !r) return [];
  const content = `${l[1].trim()} ${l[2]} ${r[3].trim()} ${pair[2]} ${r[1].trim()} ${r[2]} ${l[3].trim()}`;
  const out: StepMove[] = [
    {
      title: /control|test|leaf|sample|treated/i.test(step.content)
        ? "Swap the test and control outcomes"
        : "Swap the two outcomes",
      content,
      why: "The two outcomes belong to opposite sides of the comparison. Exchanging them assigns the treatment's result to the control, so the stated conclusion no longer follows.",
    },
  ];
  if (/control|test|leaf|sample|treated/i.test(step.content)) {
    out.push({
      title: `Give both sides the ${short(l[3], 18)} result`,
      content: `${l[1]} ${l[2]} ${l[3].replace(/[.;]$/, "")}, and ${r[1]} ${r[2]} ${l[3]}`,
      why: "The control is there to show what happens without the treatment. Copying one outcome onto both sides removes the comparison the experiment depends on.",
    });
  }
  return out;
}

const ACTOR_PAIRS: TrapPair[] = [
  ["father", "mother"],
  ["male", "female"],
  ["sperm", "egg"],
  ["pollen", "ovule"],
  ["test", "control"],
  ["treated", "untreated"],
];

function actorMoves(step: Step): StepMove[] {
  for (const [a, b] of ACTOR_PAIRS) {
    if (!new RegExp(`\\b${escapeRe(a)}\\b`, "i").test(step.content)) continue;
    const content = step.content.replace(
      new RegExp(`\\b(${escapeRe(a)}|${escapeRe(b)})\\b`, "gi"),
      (m) => (m.toLowerCase() === a ? swapCase(m, b) : swapCase(m, a))
    );
    if (content === step.content) continue;
    return [
      {
        title: `Swap ${a} and ${b}`,
        content,
        why: `${a} and ${b} are not interchangeable: they sit on different sides of the process. Exchanging them changes which contribution or treatment the sentence describes.`,
      },
    ];
  }
  return [];
}

function structureMoves(step: Step, prev: Step | undefined): StepMove[] {
  return [
    ...listMoves(step),
    ...countMoves(step),
    ...complementMoves(step, prev),
    ...outcomeMoves(step),
    ...actorMoves(step),
  ];
}

function samplingMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const hay = `${step.title} ${step.content}`.toLowerCase();
  if (!/quadrat|density|per\s+\d|per\s+m|orchard|recapture|lincoln|mark-recapture|estimate/.test(hay)) {
    return [];
  }

  const out: StepMove[] = [];
  const content = step.content;

  const scale = content.match(
    /(\d+(?:\.\d+)?)\s+per\s+(?:1\s*)?([a-zA-Z]+\^?[0-9²]*)\s*[×x*]\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+\^?[0-9²]*)\s*=\s*(\d+(?:\.\d+)?)/i
  );
  if (scale) {
    const a = Number(scale[1]);
    const area = Number(scale[3]);
    if (area > 0) {
      out.push({
        title: `Divide by the ${scale[4]} instead of multiplying`,
        content: content.replace(
          scale[0],
          `${scale[1]} per ${scale[2]} ÷ ${scale[3]} ${scale[4]} = ${fmt(a / area)}`
        ),
        why: `Density is multiplied by the sampled area to scale up. Dividing by ${scale[3]} ${scale[4]} shrinks the estimate instead of scaling it.`,
      });
      out.push({
        title: `Scale to one ${scale[2]} only`,
        content: content.replace(scale[0], `${scale[1]} per ${scale[2]} × 1 ${scale[4]} = ${scale[1]}`),
        why: `The count is per ${scale[2]}; the whole orchard is ${scale[3]} ${scale[4]}. Using one unit stops the scale-up and reports only the density.`,
      });
    }
  }

  const estimate = content.match(/\b(?:about|approximately|estimated to hold|estimate[^.]{0,20}?)\s+(\d+(?:\.\d+)?)/i);
  if (estimate) {
    const n = Number(estimate[1]);
    if (n >= 10) {
      const wrong = n / 10;
      out.push({
        title: `Read ${fmt(wrong)} instead of ${fmt(n)}`,
        content: content.replace(estimate[0], estimate[0].replace(estimate[1], fmt(wrong))),
        why: "A tenfold slip in the scale changes the estimate by an order of magnitude. The sample density and the area both have to be carried through.",
      });
    }
  }

  if (/lincoln|recapture|mark-recapture/.test(hay)) {
    const divide = content.match(/÷\s*\(?\s*([^)]*marked[^)]*)\)?/i);
    if (divide) {
      out.push({
        title: "Multiply by the recaptured marked count",
        content: content.replace(divide[0], divide[0].replace("÷", "×")),
        why: "The Lincoln index divides by the number of marked animals caught again. Multiplying inflates the estimate instead of correcting for the recapture.",
      });
    }
    if (/second sample|recapture/.test(hay) && !/lincoln/i.test(hay)) {
      out.push({
        title: "Count the first sample again",
        content: content.replace(
          /how many[^.;]*mark[^.;]*/i,
          "how many animals were marked in the first sample"
        ),
        why: "The recapture must count marked animals in the second sample. Reusing the first sample's count measures the release, not the recapture.",
      });
    }
  }

  return out;
}

const ORGAN_ROUTES: string[][] = [
  ["kidney", "ureter", "bladder", "urethra"],
  ["mouth", "oesophagus", "stomach", "small intestine", "large intestine", "rectum", "anus"],
  ["trachea", "bronchus", "bronchiole", "alveolus"],
  ["heart", "artery", "capillary", "vein"],
  ["root", "stem", "leaf"],
];

function routeMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  for (const route of ORGAN_ROUTES) {
    for (let i = 0; i < route.length; i++) {
      const organ = route[i];
      const re = new RegExp(`\\b(to|into|from|through|down)\\s+(?:the\\s+)?${organ}s?\\b`, "i");
      if (!re.test(step.content)) continue;
      const wrong = route[i + 1] ?? route[i - 1];
      if (!wrong) continue;
      const replaced = step.content.replace(re, (m, prep: string) => {
        const article = /\bthe\b/i.test(m) ? "the " : "";
        return `${prep} ${article}${wrong}`;
      });
      if (replaced === step.content) continue;
      return [
        {
          title: `Send it to the ${wrong}`,
          content: replaced,
          why: `The route reaches the ${organ} before the ${wrong}. Moving the destination one stage forward passes over the organ that normally receives it.`,
        },
      ];
    }
  }
  return [];
}

function electrochemMoves(step: Step, ctx: StepContext): StepMove[] {
  if (!/redox-electrochem|stoichiometry/.test(ctx.topic ?? "")) return [];
  const out: StepMove[] = [];
  const content = step.content;

  const half = content.match(
    /([A-Z][a-z]?)[⁰¹²³⁴⁵⁶⁷⁸⁹0-9]*[⁺-]?\s*\+\s*(\d*)\s*e⁻\s*→\s*[A-Z][a-z]?/
  );
  if (half) {
    const n = Number(half[2] || 1);
    const wrong = n === 1 ? 2 : n - 1 || 1;
    const token = n === 1 ? "e⁻" : `${n}e⁻`;
    const replacement = wrong === 1 ? "e⁻" : `${wrong}e⁻`;
    out.push({
      title: `Use ${wrong} electron${wrong === 1 ? "" : "s"} per ${half[1]}`,
      content: content.replace(half[0], half[0].replace(token, replacement)),
      why: `The ion's charge fixes the electron count: ${half[1]} needs ${n} electron${n === 1 ? "" : "s"}. Using ${wrong} changes the mole ratio and the mass deposited.`,
    });
  }

  if (/\bfaraday|faradays|\bF\b/.test(content) && /\bmol|mole/.test(content)) {
    const faraday = content.match(/(\d+(?:\.\d+)?)\s*F\b/);
    if (faraday) {
      out.push({
        title: "Read faradays as coulombs",
        content: content.replace(faraday[0], `${faraday[1]} C`),
        why: "One faraday is 96,500 C, not 1 C. Keeping the number and changing the unit changes the charge by five orders of magnitude.",
      });
    }
  }

  const faradayMoles = content.match(
    /(\d+(?:\.\d+)?)\s*F\s*=\s*(\d+(?:\.\d+)?)\s*mol\s+of\s+electrons/i
  );
  if (faradayMoles) {
    const f = Number(faradayMoles[1]);
    const mol = Number(faradayMoles[2]);
    if (Math.abs(f - mol) < 1e-9) {
      out.push({
        title: `Use ${fmt(f * 2)} mol of electrons`,
        content: content.replace(faradayMoles[2], fmt(f * 2)),
        why: "One faraday is one mole of electrons, whatever the ion's charge. Doubling it confuses the electron count with the charge on the metal ion.",
      });
      out.push({
        title: `Use ${fmt(f / 2)} mol of electrons`,
        content: content.replace(faradayMoles[2], fmt(f / 2)),
        why: "The faraday already counts electrons. Halving the mole count would under-supply the cathode by a factor of two.",
      });
    }
  }

  const silver = content.match(
    /n\(([A-Z][a-z]?)\)\s*=\s*n\(e⁻\)\s*=\s*([\d.]+)\s*mol/
  );
  if (silver) {
    const metal = silver[1];
    const value = Number(silver[2]);
    out.push({
      title: `Use two electrons per ${metal}`,
      content: content.replace(
        new RegExp(`n\\(${escapeRe(metal)}\\)\\s*=\\s*n\\(e⁻\\)\\s*=\\s*[\\d.]+\\s*mol`),
        `n(${metal}) = 2 n(e⁻) = ${fmt(value * 2)} mol`
      ),
      why: `${metal} ions carry a single positive charge, so one electron deposits one atom. Doubling the electron count doubles the metal and the mass.`,
    });
    out.push({
      title: `Use half an electron per ${metal}`,
      content: content.replace(
        new RegExp(`n\\(${escapeRe(metal)}\\)\\s*=\\s*n\\(e⁻\\)\\s*=\\s*[\\d.]+\\s*mol`),
        `n(${metal}) = ½ n(e⁻) = ${fmt(value / 2)} mol`
      ),
      why: `One ${metal} ion needs one electron. Halving the ratio leaves half the metal unaccounted for.`,
    });
  }

  return out;
}

const SCRIPT_DIGITS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

function scriptNumber(raw: string) {
  const text = raw.split("").map((c) => SCRIPT_DIGITS[c] ?? c).join("");
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function choose(n: number, r: number) {
  if (r < 0 || r > n) return null;
  let value = 1;
  for (let i = 1; i <= r; i++) value = (value * (n - r + i)) / i;
  return Math.round(value);
}

function permute(n: number, r: number) {
  if (r < 0 || r > n) return null;
  let value = 1;
  for (let i = 0; i < r; i++) value *= n - i;
  return value;
}

function combinatoricsMoves(step: Step): StepMove[] {
  const match = step.content.match(/([0-9⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*C\s*([0-9₀-₉⁰-⁹]+)/);
  if (!match) return [];
  const n = scriptNumber(match[1]);
  const r = scriptNumber(match[2]);
  if (n == null || r == null || n < 2 || r < 0 || r > n) return [];
  const out: StepMove[] = [];
  const value = choose(n, r);
  const tokenRe = new RegExp(
    `${escapeRe(match[0])}\\s*=\\s*[0-9]+`
  );
  const wrongR = r === 1 ? (n >= 2 ? 2 : null) : r - 1;
  if (wrongR != null && wrongR >= 0 && wrongR <= n) {
    const wrongValue = choose(n, wrongR);
    if (wrongValue != null && wrongValue !== value) {
      const wrongRToken = /[₀-₉]/.test(match[2]) ? subNumber(wrongR) : String(wrongR);
      out.push({
        title: `Choose ${wrongR} instead of ${r}`,
        content: step.content.replace(
          tokenRe,
          `${match[1]}C${wrongRToken} = ${wrongValue}`
        ),
        why: `The committee needs exactly ${r} from that group. Choosing ${wrongR} changes the number of combinations from ${value} to ${wrongValue}.`,
      });
    }
  }
  const otherPool = n + 1;
  const otherValue = choose(otherPool, r);
  if (otherValue != null && otherValue !== value) {
    const poolToken = /[⁰-⁹]/.test(match[1]) ? sup(otherPool) : String(otherPool);
    const rToken = /[₀-₉]/.test(match[2]) ? subNumber(r) : String(r);
    out.push({
      title: `Take the ${r} from a pool of ${otherPool}`,
      content: step.content.replace(tokenRe, `${poolToken}C${rToken} = ${otherValue}`),
      why: `The group has ${n} members, not ${otherPool}. Borrowing one more candidate changes the number of combinations from ${value} to ${otherValue}.`,
    });
  }
  const permValue = permute(n, r);
  if (permValue != null && permValue !== value) {
    const permutation = `${match[1]}P${match[2]}`;
    out.push({
      title: "Use permutations instead of combinations",
      content: step.content.replace(tokenRe, `${permutation} = ${permValue}`),
      why: "A committee is unordered: choosing A then B is the same committee as B then A. Permutations count those orders separately and overcount.",
    });
  }
  return out;
}

function cleanMove(move: StepMove, step: Step): StepMove | null {
  const title = move.title?.trim();
  const content = move.content?.trim();
  const why = move.why?.trim();
  if (!title || !content || !why) return null;
  if (META.test(title)) return null;
  if (title === step.title || content === step.content) return null;
  return { title, content, why };
}

/* ------------------------------------------------------------------ */
/* Claim and conclusion moves.                                         */
/*                                                                     */
/* The final step of an archived question usually restates a result.   */
/* The arithmetic has already happened in the previous step, so the    */
/* operator families find nothing to change. These helpers attack the  */
/* claim itself: scale slip, reversed comparison, wrong share, or the  */
/* value the step explicitly warns against.                            */
/* ------------------------------------------------------------------ */

const CONCLUSION_WORDS =
  /conclusion|conclude|check|state|interpret|verify|sense|ratio|outcome|clinical|note|plausible|about|approximately|expected|must|weighs?|leaves?|gives?|corresponds?|evaluate|result|final|therefore|charge|time|compute|calculate|find|apply|formula|sum|solve|position|name|deficit|surplus|balance|total/i;

const UNIT_RE =
  /^\s*((?:m\/s²|m\/s|cm³|dm³|mol\/dm³|kg\/m³|°C|%|Hz|Pa|Ω|W|J|N|V|A|F|C|K|g|kg|mg|cm|mm|km|m|s|min|h|mol|dm|mL|L|atoms?|molecules?|children|offspring|people|students|bn|tn|million|billion|trillion)(?![A-Za-z]))/;

type ResultNumber = { raw: string; value: number; unit: string; at: number };

function pickResultNumber(text: string): ResultNumber | null {
  const re = /\d+(?:\.\d+)?/g;
  const all: ResultNumber[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const raw = match[0];
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    if (/^(19|20)\d{2}$/.test(raw)) continue;
    const before = text[match.index - 1] ?? "";
    const afterChar = text[match.index + raw.length] ?? "";
    const suffix = text.slice(match.index + raw.length);
    const attached =
      /[\w.₀-₉⁰-⁹/]/.test(afterChar) && !/^(?:bn|tn|m|k)\b/i.test(suffix);
    if (/[\w.₀-₉⁰-⁹/]/.test(before) || attached) continue;
    const after = text.slice(match.index + raw.length).match(UNIT_RE);
    all.push({ raw, value, unit: after?.[1]?.trim() ?? "", at: match.index });
  }
  if (!all.length) return null;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i].unit) return all[i];
  }
  return all[all.length - 1];
}

function resultMoves(step: Step, prev: Step | undefined): StepMove[] {
  const text = step.content;
  if (text.length > 190 || /\?/.test(text)) return [];
  if (/\d+\s*(?:[A-Za-z][A-Za-z-]*\s*)?:\s*\d+/.test(text)) return [];
  if (/\bso\s+[A-Za-z]\s*=|^\s*[A-Za-z]\s*[+\-−]\s*\d+\s*=\s*0/.test(text)) return [];
  if (!CONCLUSION_WORDS.test(`${step.title} ${text}`)) return [];
  const pick = pickResultNumber(text);
  if (!pick || pick.value <= 0) return [];

  const out: StepMove[] = [];
  const replace = (value: number) =>
    `${text.slice(0, pick.at)}${fmt(value)}${text.slice(pick.at + pick.raw.length)}`;
  const unitText = pick.unit ? ` ${pick.unit}` : "";

  if (pick.unit === "%") {
    const wrong =
      pick.value === 100
        ? 50
        : pick.value === 50
          ? 75
          : Math.min(99, Math.round((pick.value + 10) * 10) / 10);
    if (wrong !== pick.value) {
      out.push({
        title: `Use ${fmt(wrong)}% instead`,
        content: replace(wrong),
        why: `The percentage is set by the ratio in the working, not by adding a fixed amount. ${fmt(wrong)}% gives the classes the wrong share of the total.`,
      });
    }
    return out;
  }

  const tenfold = pick.value * 10;
  if (tenfold !== pick.value && String(tenfold).length <= 8) {
    out.push({
      title: "Shift the decimal point",
      content: replace(tenfold),
      why: `The working fixes the result at ${pick.raw}${unitText}. A tenfold slip moves the decimal point one place and leaves every other part of the sentence looking right.`,
    });
  }

  const halved = Math.round((pick.value / 2) * 1e6) / 1e6;
  if (halved > 0 && halved !== pick.value && String(halved) !== pick.raw) {
    out.push({
      title: pick.value >= 100 ? "Halve the result" : "Double the result",
      content: replace(pick.value >= 100 ? halved : pick.value * 2),
      why: `The step's arithmetic fixes the size. Changing the last scale factor by two gives a result that still looks plausible but no longer follows from ${prev ? `“${short(prev.title, 32)}”` : "the working"}.`,
    });
  }

  return out;
}

function claimMoves(step: Step): StepMove[] {
  const text = step.content;
  const out: StepMove[] = [];

  const contrast = text.match(/^(.{8,120}?),\s+not\s+(?:the\s+)?(.{3,80})$/i);
  if (contrast) {
    const left = contrast[1].trim().replace(/[.;,]+$/, "");
    const right = contrast[2].trim().replace(/[.;,]+$/, "");
    out.push({
      title: "Drop the contrast",
      content: `${left}.`,
      why: `The step also excludes ${short(right, 44)}. Dropping that contrast makes the positive statement look like the whole account.`,
    });
  }

  const every = text.match(
    /\bevery\s+(child|daughter|son|offspring|baby)\s+(is|has|carries|gets|inherits)\b/i
  );
  if (every) {
    const plural =
      every[1].toLowerCase() === "child"
        ? "children"
        : every[1].toLowerCase() === "baby"
          ? "babies"
          : `${every[1].toLowerCase()}s`;
    const verb = every[2].toLowerCase() === "is" ? "are" : every[2].toLowerCase();
    out.push({
      title: `Only half the ${plural}`,
      content: text.replace(every[0], `Half the ${plural} ${verb}`),
      why: `The gametes fix the outcome for every ${every[1]}. Halving the claim invents a second class that the cross cannot produce.`,
    });
  }

  const negations: [RegExp, string, string][] = [
    [
      /\bcan never\b/i,
      "can",
      "The step rules the outcome out. Dropping the negative makes an impossible result look available.",
    ],
    [
      /\bhas returned\b/i,
      "has not returned",
      "The nucleus has still changed even when a number appears to come back. Denying the return hides that change.",
    ],
    [
      /\bcannot\s+be\b/i,
      "can be",
      "The step excludes this class for a reason. Removing the negative puts the excluded group back into the answer.",
    ],
  ];
  for (const [re, replacement, why] of negations) {
    if (!re.test(text)) continue;
    out.push({
      title: `Undo “${short(re.source.replace(/\\b/g, ""), 30)}”`,
      content: text.replace(re, replacement),
      why,
    });
  }

  const negatives = (text.match(/\bno\s+(?:parent|child|offspring)\b/gi) ?? []).length;
  if (negatives >= 2) {
    const content = text
      .replace(/\bno\s+parent\b/gi, "each parent")
      .replace(/\bno\s+child\b/gi, "every child")
      .replace(/\bno\s+offspring\b/gi, "every offspring");
    out.push({
      title: "Ignore the exclusion",
      content,
      why: "The step uses two exclusions to rule a group out. Removing both negatives makes the impossible group look possible again.",
    });
  }

  return out;
}

function fractionMoves(step: Step): StepMove[] {
  if (/half[- ]li(?:fe|ves)/i.test(step.content)) return [];
  const rules: { re: RegExp; to: string; why: string }[] = [
    {
      re: /\bone half(?=\s+of\b)/i,
      to: "one quarter",
      why: "One half counts two equally likely cases out of four. A quarter counts only one, so the share of children in that class falls.",
    },
    {
      re: /\bhalf(?=\s+(?:of\s+)?the\b)/i,
      to: "a quarter of",
      why: "Half the cases is fixed by the cross. A quarter changes the share without changing the gametes.",
    },
    {
      re: /\ba third\b/i,
      to: "two-thirds",
      why: "A third is the share the working produced. Two-thirds is the complement, so it describes the rest of the sample instead.",
    },
    {
      re: /\ba third\b/i,
      to: "a quarter",
      why: "A quarter is 25%, while the working gives about 36%. The two shares are close enough to look plausible but describe different amounts.",
    },
    {
      re: /\btwo-thirds\b/i,
      to: "a third",
      why: "Two-thirds is the complement of the stated share. Using it swaps which class is being counted.",
    },
    {
      re: /\bthree-quarters\b/i,
      to: "a quarter",
      why: "Three-quarters counts all but one part. A quarter counts only one part, so the fraction no longer matches the working.",
    },
    {
      re: /\ba quarter\b/i,
      to: "three-quarters",
      why: "A quarter is one part of four. Three-quarters is the rest, so it describes the other class.",
    },
    {
      re: /\bthree times as many\b/i,
      to: "one-third as many",
      why: "The ratio compares the two counts in one direction. Inverting it makes the larger quantity smaller and breaks the comparison.",
    },
    {
      re: /\btwice\b/i,
      to: "half",
      why: "The factor of two belongs on one side of the comparison. Halving it reverses the relationship.",
    },
    {
      re: /\bdoubles?\b/i,
      to: "halves",
      why: "The step states a doubling. Replacing it with a halving reverses the change while keeping the same starting value.",
    },
    {
      re: /\bhalf\b/i,
      to: "a quarter",
      why: "The share is fixed by the number of equally likely cases. A quarter counts fewer cases than the working allows.",
    },
  ];

  const out: StepMove[] = [];
  for (const rule of rules) {
    const match = step.content.match(rule.re);
    if (!match) continue;
    const flags = rule.re.flags.includes("g") ? rule.re.flags : `${rule.re.flags}g`;
    const global = new RegExp(rule.re.source, flags);
    const content = step.content.replace(global, rule.to);
    if (content === step.content) continue;
    const title = `Use ${short(rule.to, 24)} instead`;
    if (out.some((move) => move.title === title)) continue;
    out.push({ title, content, why: rule.why });
    if (out.length >= 2) break;
  }
  return out;
}

function trapValueMoves(step: Step, prev: Step | undefined): StepMove[] {
  const text = step.content;
  if (!/wrongly|would give|common error|avoid|trap|mistake|instead of|would suggest/i.test(`${step.title} ${text}`)) {
    return [];
  }

  const lead = text.match(
    /(?:^|[.;]\s*)((?:using|counting|reading|treating|taking)[^.;]{4,72}?)\s+(?:would\s+)?(?:wrongly\s+)?(?:suggest|give|gives|produce|produces|be)\b/i
  );
  const value = text.match(
    /(?:wrongly\s+)?(?:suggest|suggests|give|gives|produce|produces|be)\s+(?:about\s+)?([≈~]?\s*\d+(?:\.\d+)?\s*(?:[A-Za-z%°][^\s,;.]*)?)/i
  );
  if (!lead || !value) return [];

  const lhs = prev?.content.match(/^([A-Za-z][A-Za-z0-9₀-₉⁰-⁹^_]*)\s*=/)?.[1];
  const clause = lead[1].trim().replace(/^using\b/i, "Use").replace(/^counting\b/i, "Count");
  return [
    {
      title: short(clause, 44),
      content: lhs ? `${lhs} = ${value[1].trim()}` : value[1].trim(),
      why: `The step explicitly warns that this route is wrong: “${short(clause, 64)}”. Taking it returns the value from before the correction.`,
    },
  ];
}

const TROPHIC_NAMES = ["producer", "primary consumer", "secondary consumer", "tertiary consumer", "quaternary consumer"];

function trophicMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const text = step.content;
  const level = text.match(/\btrophic level\s+(\d+)\b/i) ?? text.match(/\blevel\s+(\d+)\b/i);
  const named = text.match(/\b(primary|secondary|tertiary|quaternary)\s+consumer\b/i);
  if (!level && !named) return [];

  const current = level ? Number(level[1]) : ["primary", "secondary", "tertiary", "quaternary"].indexOf(named![1].toLowerCase()) + 2;
  if (!current || current < 1 || current > 5) return [];

  const out: StepMove[] = [];
  for (const next of [current + 1, current - 1]) {
    if (next < 1 || next > 5) continue;
    let content = text;
    if (level) content = content.replace(level[0], level[0].replace(String(current), String(next)));
    if (named) content = content.replace(named[0], TROPHIC_NAMES[next - 1]);
    if (content === text) continue;
    out.push({
      title: `Place it at level ${next}`,
      content,
      why: `Each link in the chain adds one feeding level. Moving the organism ${next > current ? "up" : "down"} assigns it energy from the wrong link.`,
    });
  }
  return out;
}

function feedingMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const match = step.content.match(
    /^(.{2,70}?)\s+(feeds?\s+(?:directly\s+)?on|eats|preys?\s+(?:up)?on|gains?\s+energy\s+by\s+preying\s+upon)\s+(.{2,70}?)(?:\s+as\s+[^.]*)?[.;]?$/i
  );
  if (!match) return [];
  const strip = (s: string) => s.replace(/^the\s+/i, "").replace(/[.;]$/, "").trim();
  const left = strip(match[1]);
  const right = strip(match[3]);
  if (!left || !right) return [];
  const verb = match[2].replace(/^feeds/i, "feeds").replace(/^gains/i, "gains");
  return [
    {
      title: `Let the ${short(right, 24)} eat the ${short(left, 24)}`,
      content: `The ${right} ${verb} the ${left}.`,
      why: "A food chain runs from the eaten to the eater. Reversing the two reverses the energy flow, so the consumer becomes the food.",
    },
  ];
}

const ECOLOGY_ZONES = ["mangrove swamp", "rainforest", "guinea savanna", "sudan savanna", "sahel"];

function zoneMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const hay = `${step.title} ${step.content}`.toLowerCase();
  if (!/transect|vegetation|zone|rainfall|coast|sahel|savanna|mangrove/.test(hay)) return [];
  const text = step.content;
  for (let i = 0; i < ECOLOGY_ZONES.length; i++) {
    const zone = ECOLOGY_ZONES[i];
    const re = new RegExp(`\\b${escapeRe(zone)}\\b`, "i");
    if (!re.test(text)) continue;
    const next = ECOLOGY_ZONES[i + 1] ?? ECOLOGY_ZONES[i - 1];
    if (!next) return [];
    const shown = text.match(re)![0];
    const replacement = /^[A-Z]/.test(shown) ? next[0].toUpperCase() + next.slice(1) : next;
    return [
      {
        title: `Swap ${short(zone, 18)} for ${short(next, 18)}`,
        content: text.replace(re, replacement),
        why: `The transect runs from the coast inland. ${next} belongs at a different point, so its rainfall and species do not match this station.`,
      },
    ];
  }
  return [];
}

function successionMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const hay = `${step.title} ${step.content}`.toLowerCase();
  if (!/succession|colonis|pioneer|climax/.test(hay)) return [];
  const text = step.content;
  if (!/\bweeds? and grasses\b/i.test(text)) return [];
  return [
    {
      title: "Start with the climax trees",
      content: text.replace(/\bweeds? and grasses\b/i, "Trees"),
      why: "Trees are the climax community, not the pioneers. Starting with them removes the stages that build the soil.",
    },
    {
      title: "Start with lichens and mosses",
      content: text.replace(/\bweeds? and grasses\b/i, "Lichens and mosses"),
      why: "Lichens and mosses pioneer bare rock, not an abandoned field where soil and seeds already exist.",
    },
  ];
}

function limitingMoves(step: Step, ctx: StepContext): StepMove[] {
  if (!/stoichiometry|rates-equilibrium/.test(ctx.topic ?? "")) return [];
  const text = step.content;
  if (!/limiting|exhausts?|in excess|leaving .* over/i.test(text)) return [];
  const exact = text.match(/(?:exhausts?|leaving)\s+([\d.]+)\s*mol\s+of\s+([A-Z][a-z]?\d?(?:₂|₃|₄)?)/gi);
  const out: StepMove[] = [];
  if (exact && exact.length >= 2) {
    const first = exact[0].match(/([A-Z][a-z]?\d?(?:₂|₃|₄)?)\s*$/i)?.[1];
    const second = exact[1].match(/([A-Z][a-z]?\d?(?:₂|₃|₄)?)\s*$/i)?.[1];
    if (first && second) {
      const swapped = text
        .replace(new RegExp(escapeRe(first), "g"), "\u0000")
        .replace(new RegExp(escapeRe(second), "g"), first)
        .replace("\u0000", second);
      out.push({
        title: `Let ${first} be the excess`,
        content: swapped,
        why: `The equation consumes the reactants in a fixed mole ratio. Swapping which one runs out leaves the other reactant measured against the wrong species.`,
      });
    }
  }
  if (/exhausts?/i.test(text) && /leaving .* over/i.test(text)) {
    out.push({
      title: "Leave nothing over",
      content: text.replace(/leaving\s+[\d.]+\s*mol\s+of\s+([A-Z][a-z]?\d?)\s+over/i, "leaving no $1 over"),
      why: "One reactant is in excess because the other runs out first. Saying nothing is left over ignores the mole ratio in the equation.",
    });
  }
  return out;
}

function empiricalMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "chemistry") return [];
  const text = step.content;
  if (!/empirical/i.test(`${step.title} ${text}`)) return [];
  const formula = text.match(/\b([A-Z][a-z]?[0-9₀-₉]*){1,3}\b/);
  if (!formula) return [];
  const raw = formula[0];
  if (!/\d|₀-₉/.test(raw)) return [];
  const doubled = raw.replace(/(\d|₀-₉)/g, (d) => {
    const map: Record<string, string> = {
      "2": "4", "3": "6", "4": "8", "5": "10",
      "₂": "₄", "₃": "₆", "₄": "₈", "₅": "₁₀",
    };
    return map[d] ?? d;
  });
  if (doubled === raw) return [];
  return [
    {
      title: "Use the molecular formula",
      content: text.replace(raw, doubled),
      why: "The empirical formula is the simplest ratio. Doubling every subscript gives a molecular formula, which is a different formula unless the molar mass confirms it.",
    },
  ];
}

function acidBaseMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "chemistry" || !/acids-bases/.test(ctx.topic ?? "")) return [];
  const text = step.content;
  const out: StepMove[] = [];

  const grab = text.match(/\b(grabs?|accepts?|takes?)\s+a\s+proton\b/i);
  if (grab) {
    out.push({
      title: "Make the base donate a proton",
      content: text.replace(grab[0], "gives up a proton"),
      why: "A base accepts a proton from water and leaves hydroxide behind. Donating a proton would make it behave as an acid and reverse the reaction.",
    });
  }

  if (/OH⁻/.test(text) && /⇌/.test(text)) {
    out.push({
      title: "Release H₃O⁺ instead of OH⁻",
      content: text.replace(/OH⁻/g, "H₃O⁺"),
      why: "The carbonate ion accepts a proton, so the solution gains OH⁻, not H₃O⁺. Replacing the product reverses the acid–base direction.",
    });
  }

  return out;
}

function esterMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "chemistry" || !/organic/.test(ctx.topic ?? "")) return [];
  const text = step.content;
  if (!/CH₃COOC₂H₅|ester|sodium ethanoate/i.test(`${step.title} ${text}`)) return [];
  const out: StepMove[] = [];

  if (/CH₃COO⁻/.test(text) && /C₂H₅OH/.test(text)) {
    out.push({
      title: "Split the ester at the other C–O bond",
      content: text.replace(
        /breaks? into .*$/i,
        "breaks into CH₃OH and C₂H₅COO⁻ (with Na⁺)."
      ),
      why: "Alkaline hydrolysis breaks the acyl–oxygen bond, giving the carboxylate and the alcohol. Breaking the alkyl–oxygen bond gives methanol and a different carboxylate.",
    });
    out.push({
      title: "Leave the ester intact",
      content: "CH₃COOC₂H₅ stays unchanged in aqueous NaOH.",
      why: "Warm aqueous sodium hydroxide hydrolyses the ester. Leaving it intact means no saponification has happened.",
    });
  }

  if (/sodium ethanoate/i.test(text) && /ethanol/i.test(text)) {
    out.push({
      title: "Oxidise the alcohol to ethanal",
      content: text.replace(/ethanol/gi, "ethanal"),
      why: "Hydrolysis produces ethanol, not ethanal. Oxidation would need a separate oxidising step and would change the product.",
    });
  }

  return out;
}

function isomerMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "chemistry" || !/organic/.test(ctx.topic ?? "")) return [];
  const text = step.content;
  const out: StepMove[] = [];

  const five = text.match(/all five carbons in a line/i);
  if (five) {
    out.push({
      title: "Use four carbons in the chain",
      content: text.replace(five[0], "all four carbons in a line"),
      why: "Pentane has five carbons. A four-carbon straight chain is butane, a different formula, so it cannot be an isomer of pentane.",
    });
    out.push({
      title: "Use six carbons in the chain",
      content: text.replace(five[0], "all six carbons in a line"),
      why: "Pentane has five carbons. Six carbons in a line is hexane, one carbon too many.",
    });
  }

  if (/2-methylbutane/.test(text)) {
    out.push({
      title: "Shrink the parent chain",
      content: text.replace(/2-methylbutane/g, "2-methylpropane"),
      why: "2-methylbutane has a four-carbon parent chain. Shrinking it to propane gives a different molecule, not this isomer.",
    });
    out.push({
      title: "Number the branch from the far end",
      content: text.replace(/2-methylbutane/g, "3-methylbutane"),
      why: "The branch must take the lowest locant, so the name is 2-methylbutane. Numbering from the other end writes the same molecule as a different name.",
    });
  }

  if (/2,2-dimethylpropane/.test(text)) {
    out.push({
      title: "Add one carbon to the parent chain",
      content: text.replace(/2,2-dimethylpropane/g, "2,2-dimethylbutane"),
      why: "Neopentane has a three-carbon parent chain. A butane parent adds a carbon and gives a different formula.",
    });
    out.push({
      title: "Use 2-methylbutane instead",
      content: text.replace(/2,2-dimethylpropane/g, "2-methylbutane"),
      why: "2-methylbutane is a different isomer of pentane. It does not place both branches on the same carbon.",
    });
  }

  return out;
}

const SUB_DIGITS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];

function subNumber(n: number) {
  return String(n)
    .split("")
    .map((c) => SUB_DIGITS[Number(c)] ?? c)
    .join("");
}

function formulaCountMoves(step: Step): StepMove[] {
  const text = step.content;
  const atom = text.match(/\b(\d+)\s+([A-Z][a-z]?)\s+atoms?\b/);
  if (!atom) return [];
  const element = atom[2];
  const count = Number(atom[1]);
  if (!Number.isFinite(count) || count < 2 || count > 8) return [];

  const formula = text.match(
    /(?<![A-Za-z0-9₀-₉])([A-Z][a-z]?[0-9₀-₉]*(?:[A-Z][a-z]?[0-9₀-₉]*)+)(?![A-Za-z0-9₀-₉])/
  )?.[1];
  if (!formula) return [];
  const occurrence = formula.match(new RegExp(`${element}([0-9₀-₉]*)`));
  if (!occurrence) return [];
  const raw = occurrence[1] || "1";
  const parsed = scriptNumber(raw);
  if (parsed !== count) return [];

  const out: StepMove[] = [];
  for (const next of [count - 1, count + 1]) {
    if (next < 1) continue;
    const nextFormula = formula.replace(occurrence[0], `${element}${next === 1 ? "" : subNumber(next)}`);
    const content = text
      .replace(atom[0], `${next} ${element} atoms`)
      .replace(formula, nextFormula);
    if (content === text) continue;
    out.push({
      title: `Use ${next} ${element} atoms in ${formula}`,
      content,
      why: `The subscript after ${element} counts the atoms in one molecule. Changing it changes the formula as well as the number, so the molecule is no longer ${formula}.`,
    });
  }
  return out;
}

function algebraMoves(step: Step): StepMove[] {
  const match = step.content.match(
    /^(.{1,40}?)\s*=\s*0,\s*so\s+([A-Za-z])\s*=\s*(-?\d+(?:\.\d+)?)$/
  );
  if (!match) return [];
  const variable = match[2];
  const value = Number(match[3]);
  return [
    {
      title: "Drop the minus sign",
      content: step.content.replace(new RegExp(`${variable}\\s*=\\s*${match[3]}$`), `${variable} = ${fmt(Math.abs(value))}`),
      why: `Moving ${match[1]} across the equals sign changes its sign. Dropping the minus on ${variable} gives a value that does not satisfy the equation.`,
    },
    {
      title: "Move the constant the wrong way",
      content: step.content.replace(new RegExp(`${variable}\\s*=\\s*${match[3]}$`), `${variable} = ${fmt(value - 1)}`),
      why: `The constant is moved once, not twice. An off-by-one value leaves ${match[1]} equal to ${fmt(value - 1 + 1)}, not zero.`,
    },
  ];
}

function rootMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "mathematics") return [];
  if (!/\broots?\b|\bsolutions?\b|\bquadratic\b/i.test(`${step.title} ${step.content}`)) return [];
  if (/\breject|invalid|undefined|only\b/i.test(step.content)) return [];
  const roots = [
    ...step.content.matchAll(
      /\b([A-Za-z])\s*=\s*(-?\d+(?:\.\d+)?)\s*(?:s|m|cm|units?)?\b/g
    ),
  ];
  if (!roots.length) return [];
  const variable = roots[0][1];
  if (roots.some((r) => r[1] !== variable)) return [];
  const unique = [...new Map(roots.map((r) => [r[2], r])).values()];
  if (unique.length !== 2) return [];
  const out: StepMove[] = [];
  for (const root of unique) {
    const flipped = `${root[1]} = -${root[2]}`;
    out.push({
      title: "Give one root the wrong sign",
      content: step.content.replace(root[0], flipped),
      why: "Each root comes from setting one factor equal to zero. Changing the sign of one root does not make either factor zero.",
    });
  }
  return out;
}

function linearSolveMoves(step: Step): StepMove[] {
  const match = step.content.match(
    /(\d+)([A-Za-z])\s*=\s*(-?\d+(?:\.\d+)?)\s*,\s*so\s+\2\s*=\s*(-?\d+(?:\.\d+)?)/
  );
  if (!match) return [];
  const coefficient = Number(match[1]);
  const variable = match[2];
  const rhs = Number(match[3]);
  const value = Number(match[4]);
  if (!coefficient || !Number.isFinite(rhs) || !Number.isFinite(value)) return [];
  if (Math.abs(rhs / coefficient - value) > 1e-9) return [];
  const replaceTail = (next: number) =>
    step.content.replace(
      match[0],
      `${coefficient}${variable} = ${match[3]}, so ${variable} = ${fmt(next)}`
    );
  return [
    {
      title: "Multiply by the coefficient instead",
      content: replaceTail(rhs * coefficient),
      why: `The coefficient multiplies ${variable}, so the constant must be divided by ${coefficient}. Multiplying gives ${fmt(rhs * coefficient)} instead of ${fmt(value)}.`,
    },
    {
      title: "Use the coefficient as the answer",
      content: replaceTail(coefficient),
      why: `The coefficient ${coefficient} is what multiplies ${variable}; it is not the value of ${variable} itself.`,
    },
  ];
}

function logRootMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "mathematics") return [];
  const text = step.content;
  if (!/log|undefined|domain/i.test(text)) return [];
  const roots = text.match(/\b([A-Za-z])\s*=\s*([-−]?\d+)\s*or\s*\1\s*=\s*([-−]?\d+)/);
  if (!roots) return [];
  const parse = (value: string) => Number(value.replace(/[−–]/g, "-"));
  const first = parse(roots[2]);
  const second = parse(roots[3]);
  const rejected = first < 0 ? roots[2] : second < 0 ? roots[3] : null;
  if (!rejected) return [];
  return [
    {
      title: "Keep the rejected root",
      content: `${roots[1]} = ${rejected} is valid because it also satisfies the quadratic`,
      why: "This root solves the quadratic, but it makes the logarithm's argument negative, so it is outside the domain.",
    },
    {
      title: "Keep both roots",
      content: `${roots[1]} = ${roots[2]} or ${roots[1]} = ${roots[3]}`,
      why: "Both values solve the quadratic, but only the one that keeps every logarithm's argument positive is valid.",
    },
  ];
}

function tenPercentMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "biology") return [];
  const labels = [
    ...step.content.matchAll(
      /([A-Z][a-z]+):\s*(\d+(?:\.\d+)?)\s*[x×]\s*0\.1\s*=\s*(\d+(?:\.\d+)?)\s*kJ/g
    ),
  ];
  if (labels.length < 2) return [];
  const build = (factor: number) => {
    let previous = Number(labels[0][2]);
    const parts: string[] = [];
    for (const label of labels) {
      const next = previous * factor;
      parts.push(`${label[1]}: ${fmt(previous)} × ${fmt(factor)} = ${fmt(next)} kJ`);
      previous = next;
    }
    return `${parts.join(". ")}.`;
  };
  return [
    {
      title: "Use 1% at each level",
      content: build(0.01),
      why: "The ten-per-cent rule passes 0.1 of the energy to the next level. Using 0.01 passes only one per cent, so every later level is far too small.",
    },
    {
      title: "Pass 90% to the next level",
      content: build(0.9),
      why: "Only about ten per cent of the energy moves to the next trophic level. Passing 90% leaves almost all the energy at every level.",
    },
  ];
}

function triangleMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "mathematics") return [];
  const match = step.content.match(
    /Triangle\s+([A-Z]{3})\s+is right-angled at\s+([A-Z])(.*)$/i
  );
  if (!match) return [];
  const vertices = [...match[1].toUpperCase()];
  const right = match[2].toUpperCase();
  const alternatives = vertices.filter((v) => v !== right);
  if (!alternatives.length) return [];
  const wrong = alternatives[hash(step.content) % alternatives.length];
  return [
    {
      title: `Place the right angle at ${wrong}`,
      content: step.content.replace(
        new RegExp(`right-angled at\\s+${right}`, "i"),
        `right-angled at ${wrong}`
      ),
      why: `The bearing difference fixes the right angle at ${right}. Moving it to ${wrong} changes which side is opposite and which side is the hypotenuse.`,
    },
  ];
}

function matrixMoves(step: Step): StepMove[] {
  const pattern = step.content.match(/\[\[d,\s*-b\],\s*\[-c,\s*a\]\]/);
  if (pattern) {
    return [
      {
        title: "Keep the leading diagonal",
        content: step.content.replace(pattern[0], "[[a, -b], [-c, d]]"),
        why: "The adjugate swaps the leading diagonal and negates the other two entries. Keeping the original diagonal gives the wrong inverse.",
      },
      {
        title: "Negate every entry",
        content: step.content.replace(pattern[0], "[[-d, -b], [-c, -a]]"),
        why: "Only the two off-diagonal entries change sign in the adjugate. Negating every entry changes the product away from the identity.",
      },
    ];
  }
  const inv = step.content.match(
    /A⁻¹\s*=\s*\(1\/(\d+)\)\[\[(-?\d+),\s*(-?\d+)\],\s*\[(-?\d+),\s*(-?\d+)\]\]/
  );
  if (!inv) return [];
  const [a, b, c, d] = [Number(inv[2]), Number(inv[3]), Number(inv[4]), Number(inv[5])];
  const out: StepMove[] = [];
  if (b < 0 || c < 0) {
    out.push({
      title: "Drop the signs in the adjugate",
      content: step.content.replace(inv[0], `A⁻¹ = (1/${inv[1]})[[${a}, ${Math.abs(b)}], [${Math.abs(c)}, ${d}]]`),
      why: "The adjugate negates the off-diagonal entries. Dropping those signs changes the matrix product away from the identity.",
    });
  }
  out.push({
    title: "Keep the original diagonal",
    content: step.content.replace(inv[0], `A⁻¹ = (1/${inv[1]})[[${a}, ${c}], [${b}, ${d}]]`),
    why: "The adjugate swaps the leading diagonal and negates the other two entries. Keeping the original order gives the wrong inverse.",
  });
  return out;
}

function weightMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "physics") return [];
  const match = step.content.match(
    /([A-Za-z]+)\s*=\s*mg\s*=\s*(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)\s*N/i
  );
  if (!match) return [];
  const mass = Number(match[2]);
  return [
    {
      title: "Leave the load in kilograms",
      content: step.content.replace(match[0], `${match[1]} = ${fmt(mass)} kg`),
      why: "Weight is a force, mg, not the mass itself. Reporting kilograms leaves the load as a mass and breaks the efficiency ratio.",
    },
    {
      title: "Use g = 9.8 m/s²",
      content: step.content.replace(
        match[0],
        `${match[1]} = ${match[2]} × 9.8 = ${fmt(mass * 9.8)} N`
      ),
      why: "The stem fixes g at 10 m/s². Using 9.8 changes the load force and shifts the efficiency slightly.",
    },
  ];
}

function dilutionMoves(step: Step, ctx: StepContext): StepMove[] {
  if (!/stoichiometry|acids-bases/.test(ctx.topic ?? "")) return [];
  const match = step.content.match(
    /([A-Za-z])\s*=\s*C₁V₁\s*=\s*(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)\s*mol/
  );
  if (!match) return [];
  const concentration = Number(match[2]);
  const volume = Number(match[3]);
  const result = Number(match[4]);
  if (Math.abs(concentration * volume - result) > 1e-9) return [];
  const volumeCm3 = volume * 1000;
  if (volumeCm3 < 1) return [];
  return [
    {
      title: "Use the volume in cm³",
      content: step.content.replace(
        match[0],
        `${match[1]} = C₁V₁ = ${match[2]} × ${fmt(volumeCm3)} = ${fmt(concentration * volumeCm3)} mol`
      ),
      why: `The volume is ${fmt(volumeCm3)} cm³, which is ${fmt(volume)} dm³. Substituting the cm³ number without converting makes the mole count a thousand times too large.`,
    },
  ];
}

function momentumMoves(step: Step): StepMove[] {
  const match = step.content.match(
    /p\s*=\s*\((\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\)\s*v\s*=\s*(\d+(?:\.\d+)?)\s*v/
  );
  if (!match) return [];
  const a = Number(match[1]);
  const b = Number(match[2]);
  return [
    {
      title: "Multiply the masses instead",
      content: step.content.replace(
        match[0],
        `p = (${match[1]} × ${match[2]}) v = ${fmt(a * b)}v`
      ),
      why: "The coupled trolleys move together, so their masses add. Multiplying treats the total mass as a product and changes the momentum.",
    },
    {
      title: "Use only the moving trolley",
      content: step.content.replace(match[0], `p = ${match[1]}v`),
      why: "After coupling, both trolleys share the velocity. Omitting the second mass leaves out half the moving matter.",
    },
  ];
}

function heatMoves(step: Step): StepMove[] {
  const match = step.content.match(
    /m\s*c\s*\(\s*(\d+(?:\.\d+)?)\s*[-−]\s*T\s*\)\s*=\s*m\s*c\s*\(\s*T\s*[-−]\s*(\d+(?:\.\d+)?)\s*\)/
  );
  if (!match) {
    const kelvin = step.content.match(
      /T([₁₂])\s*=\s*(\d+(?:\.\d+)?)\s*K\s*,\s*T([₁₂])\s*=\s*(\d+(?:\.\d+)?)\s*K/
    );
    if (!kelvin) return [];
    const first = Number(kelvin[2]);
    const second = Number(kelvin[4]);
    if (first <= 273 || second <= 273) return [];
    return [
      {
        title: "Read the kelvins as Celsius",
        content: step.content.replace(/\bK\b/g, "°C"),
        why: `The stem gives Celsius, so ${first} K is ${first - 273} °C. Reporting the same numbers in °C changes the ratio the gas law uses.`,
      },
      {
        title: "Drop the 273 K offset",
        content: step.content.replace(
          kelvin[0],
          `T${kelvin[1]} = ${first - 273} K, T${kelvin[3]} = ${second - 273} K`
        ),
        why: `Kelvin is Celsius plus 273. Using the Celsius numbers as kelvin understates both temperatures and shifts the volume ratio.`,
      },
    ];
  }
  return [
    {
      title: "Add the temperatures instead of subtracting",
      content: step.content.replace(
        new RegExp(`\\(\\s*${match[1]}\\s*[-−]\\s*T\\s*\\)`),
        `(${match[1]} + T)`
      ),
      why: "Each side is a temperature change, found by subtracting the final temperature from the starting one. Adding turns the change into a sum with no physical meaning.",
    },
    {
      title: "Flip the cold side's direction",
      content: step.content.replace(
        new RegExp(`\\(\\s*T\\s*[-−]\\s*${match[2]}\\s*\\)`),
        `(${match[2]} − T)`
      ),
      why: "The cold water warms from 20 °C to T, so its change is T − 20. Writing 20 − T makes the gain negative and reverses the heat flow.",
    },
  ];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function averageMoves(step: Step): StepMove[] {
  const text = step.content;
  if (!/moving average|average placed/i.test(`${step.title} ${text}`)) return [];
  const window = text.match(
    /\buses\s+((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*)/
  );
  if (!window) return [];
  const parts = window[1].split(/,\s*/).map((p) => p.slice(0, 3));
  const centre = MONTHS.indexOf(parts[1]);
  if (centre < 1 || centre > 10) return [];
  const build = (start: number) => [0, 1, 2].map((i) => MONTHS[start + i]).join(", ");
  return [
    {
      title: "Use the trailing window",
      content: text.replace(window[1], build(centre - 2)),
      why: "A moving average placed at March is centred on March: February, March and April. A trailing window ends at March and misses April's rise.",
    },
    {
      title: "Use the leading window",
      content: text.replace(window[1], build(centre)),
      why: "The value placed at March must include the months either side. A leading window starts at March and reads the average one month too late.",
    },
  ];
}

function setMoves(step: Step): StepMove[] {
  const text = step.content;
  if (!/∪/.test(text) || !/∩/.test(text)) return [];
  const overlap = text.match(/\s*[-−]\s*n\([^)]*∩[^)]*\)/);
  if (!overlap) return [];
  const out: StepMove[] = [];
  out.push({
    title: "Add the overlap instead of subtracting",
    content: text.replace(overlap[0], overlap[0].replace(/[-−]/, "+")),
    why: "Students in both sets were counted once in n(E) and again in n(G). Adding the overlap counts them a third time instead of removing the double count.",
  });
  out.push({
    title: "Ignore the overlap",
    content: text.replace(overlap[0], ""),
    why: "The two sets share students. Dropping the intersection assumes the sets are disjoint, so the union comes out too large.",
  });
  return out;
}

function midpointMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "mathematics" || !/statistics/.test(ctx.topic ?? "")) return [];
  const label = step.content.match(/mid-?points?\s*:\s*([\d.,\s]+)/i);
  if (!label) return [];
  const nums = label[1].match(/\d+(?:\.\d+)?/g) ?? [];
  if (nums.length < 2) return [];
  const values = nums.map(Number);
  const width = values[1] - values[0];
  if (!(width > 0)) return [];
  const lower = values.map((v) => fmt(v - 0.5));
  const upper = values.map((v) => fmt(v + width / 2 - 0.5));
  const out: StepMove[] = [
    {
      title: "Use the lower class limits",
      content: step.content.replace(label[1], lower.join(", ")),
      why: "A class mid-point is the average of the two limits. The lower limit alone sits too low, so every product and the mean shift downward.",
    },
    {
      title: "Use the upper class limits",
      content: step.content.replace(label[1], upper.join(", ")),
      why: "The upper limit is not the centre of the class. Using it shifts every mid-point upward and inflates the mean.",
    },
  ];
  return out;
}

function factorTheoremMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "mathematics") return [];
  const text = step.content;
  if (!/factor theorem|is a factor|substitute x\s*=|P\(/i.test(`${step.title} ${text}`)) return [];
  const out: StepMove[] = [];

  const evalAt = text.match(/P\(\s*(-?\d+)\s*\)/);
  if (evalAt) {
    const n = Number(evalAt[1]);
    if (n < 0) {
      let wrong = text
        .replace(evalAt[0], `P(${Math.abs(n)})`)
        .replace(/=\s*-(\d+)(?=\s*\+)/, "= $1");
      const tail = wrong.match(/=\s*k\s*\+\s*(\d+)\s*$/);
      if (tail) {
        wrong = wrong.replace(tail[0], `= k + ${Number(tail[1]) + 2 * Math.abs(n)}`);
      }
      out.push({
        title: `Use P(${Math.abs(n)}) instead`,
        content: wrong,
        why: `A factor of x + ${Math.abs(n)} gives the root x = −${Math.abs(n)}. Substituting +${Math.abs(n)} tests the wrong point.`,
      });
    } else if (n > 0) {
      out.push({
        title: `Use P(−${n}) instead`,
        content: text.replace(evalAt[0], `P(−${n})`),
        why: `A factor of x − ${n} gives the root x = ${n}. Substituting −${n} tests the wrong point.`,
      });
    }
  }

  const zeroAt = text.match(/P\(\s*(-?\d+)\s*\)\s*=\s*0/);
  if (zeroAt) {
    out.push({
      title: `Set P(${zeroAt[1]}) equal to ${Math.abs(Number(zeroAt[1]))}`,
      content: text.replace(zeroAt[0], `P(${zeroAt[1]}) = ${Math.abs(Number(zeroAt[1]))}`),
      why: "The factor theorem says the remainder is zero, not the number in the factor. A non-zero remainder means the factor does not divide exactly.",
    });
  } else if (/P\(\s*-?\d+\s*\)\s*=.*=/.test(text)) {
    out.push({
      title: "Set the evaluated P to 0",
      content: text.replace(/=\s*[^=]+$/, "= 0"),
      why: "Setting P to zero is the condition to solve, not the result of substituting. Using it as the value removes the unknown from the equation.",
    });
  }

  const cube = text.match(/\(\s*(-?\d+)\s*\)³/);
  if (cube) {
    const n = Number(cube[1]);
    const cubeValue = n ** 3;
    out.push({
      title: `Treat the cube as ${fmt(-cubeValue)}`,
      content: text.replace(new RegExp(`=\\s*${escapeRe(String(cubeValue))}`), `= ${fmt(-cubeValue)}`),
      why: `(${n})³ = ${fmt(cubeValue)}. Changing the sign of the cube changes the constant the factor theorem is meant to balance.`,
    });
    const kTerm = text.match(/k\s*\(\s*(-?\d+)\s*\)/);
    if (kTerm) {
      const m = Math.abs(Number(kTerm[1]));
      out.push({
        title: `Multiply k by +${m}`,
        content: text
          .replace(kTerm[0], `k(${m})`)
          .replace(new RegExp(`[-−]\\s*${m}k`), `+ ${m}k`),
        why: `The substitution keeps the sign of the root: k(${kTerm[1]}) becomes ${kTerm[1]}k. Flipping that sign changes the equation for k.`,
      });
    }
  }

  return out;
}

function economicsMoves(step: Step, ctx: StepContext): StepMove[] {
  if (ctx.subject !== "economics") return [];
  const text = step.content;
  const out: StepMove[] = [];

  if (/\bdeficits?\b/i.test(text) && !/financ|borrow|debt/i.test(text)) {
    const trade =
      ctx.topic === "countries" ||
      /export|import|visible|balance of trade/i.test(text);
    out.push({
      title: "Call it a surplus",
      content: text.replace(/\bdeficits?\b/i, (m) => {
        const word = m.endsWith("s") ? "Surpluses" : "Surplus";
        return m[0] === "D" ? word : word.toLowerCase();
      }),
      why: trade
        ? "Visible imports are larger than visible exports, so the balance is negative. Calling it a surplus reverses the sign of the trade position."
        : "Spending is larger than revenue, so the balance is negative. Calling it a surplus reverses the sign of the budget position.",
    });
  }

  if (/\bdeficits?\b/i.test(text) && /financ|borrow|debt/i.test(text)) {
    out.push({
      title: "Finance the deficit with taxes",
      content: text.replace(/financed by borrowing|issuing domestic or external debt/i, "financed by raising taxes"),
      why: "A budget deficit is normally bridged by borrowing, domestic or external. A tax rise is a fiscal decision, not the standard financing step.",
    });
    out.push({
      title: "Print new currency",
      content: text.replace(/financed by borrowing|issuing domestic or external debt/i, "financed by printing new currency"),
      why: "Printing money is inflationary and not the standard way to finance a stated deficit. The usual options are domestic and external borrowing.",
    });
  }
  return out;
}

function deriveMoves(step: Step, prev?: Step): StepMove[] {
  const out: StepMove[] = [];
  const calc = findCalc(step.content);

  if (calc) {
    const top = lastTopOp(calc.expr);
    if (top) {
      const wrongOp = swapOp(top.op);
      const newExpr =
        calc.expr.slice(0, top.at) + wrongOp + calc.expr.slice(top.at + 1);
      const value = evalMath(newExpr);
      out.push({
        title: `Use ${OP_NAME[wrongOp]} instead`,
        content: contentWith(calc, newExpr, value),
        why: `The working is ${calc.expr}${calc.result ? ` = ${calc.result}${calc.unit ? ` ${calc.unit}` : ""}` : ""}; ${OP_NAME[wrongOp]} does not undo ${OP_NAME[top.op]}, so the relationship changes.`,
      });
    }

    const inverted = invertFraction(calc.expr);
    if (inverted) {
      out.push({
        title: "Invert the ratio",
        content: contentWith(calc, inverted, evalMath(inverted)),
        why: `The ratio is set by the relationship, not by convenience. Inverting ${calc.expr} swaps the quantities on top and bottom, so the result moves the wrong way.`,
      });
    }

    if (/²/.test(calc.expr)) {
      const noSquare = calc.expr.replace(/²/g, "").replace(/\^2/g, "");
      out.push({
        title: "Use the unsquared value",
        content: contentWith(calc, noSquare, evalMath(noSquare)),
        why: "The quantity is squared in this relation. Dropping the square changes both the size and the units.",
      });
    }

    if (/1\s*\/\s*2|0\.5/.test(calc.expr)) {
      const noHalf = calc.expr.replace(/1\s*\/\s*2\s*[×*]\s*/g, "").replace(/0\.5\s*[×*]\s*/g, "");
      if (noHalf !== calc.expr) {
        out.push({
          title: "Drop the ½",
          content: contentWith(calc, noHalf, evalMath(noHalf)),
          why: "The ½ comes from the area of a triangle (or from average velocity); removing it doubles the result.",
        });
      }
    }

    if (/±/.test(step.content)) {
      out.push({
        title: "Keep only the positive root",
        content: step.content.replace(/±\s*/g, ""),
        why: "A square has two roots. The negative one may be rejected by the context, but it cannot be discarded before that check.",
      });
    }
  }

  out.push(...keywordMoves(step));
  out.push(...textMoves(step, prev));
  return out;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function buildChoices(steps: Step[], index: number, stem = "", ctx: StepContext = {}): StepChoice[] {
  const step = steps[Math.max(0, Math.min(index, steps.length - 1))];
  const prev = index > 0 ? steps[index - 1] : undefined;
  const correct: StepChoice = {
    key: "right",
    title: step.title,
    content: short(step.content, 220),
    correct: true,
    why: step.note ? step.note.replace(/^#\s*/, "") : "The record stands — this move is earned.",
  };

  const seen = new Set<string>([step.content.trim()]);
  const seenTitles = new Set<string>();

  function validate(move: StepMove | null | undefined): StepMove | null {
    if (!move) return null;
    const clean = cleanMove(move, step);
    if (!clean) return null;
    /* Two families often describe the same substitution ("treat x as y" and
       "swap x for y"). The student sees identical content, so dedupe on the
       content itself rather than on the title. */
    const key = clean.content.trim();
    if (seen.has(key)) return null;
    if (seenTitles.has(clean.title)) return null;
    if (leaksFuture(clean, steps, index)) return null;
    seen.add(key);
    seenTitles.add(clean.title);
    return clean;
  }

  type Candidate = { move: StepMove; family: string; rank: number };
  const candidates: Candidate[] = [];
  const add = (move: StepMove, family: string, rank: number) => {
    const clean = validate(move);
    if (clean) candidates.push({ move: clean, family, rank });
  };

  for (const move of step.wrong ?? []) add(move, "authored", 0);
  for (const move of topicMoves(step, ctx)) add(move, "topic", 1);
  for (const move of bioMoves(step, ctx)) add(move, "biology", 1);
  for (const move of ratioMoves(step)) add(move, "ratio", 1);
  for (const move of geneticsMoves(step, ctx)) add(move, "genetics", 1);
  for (const move of phenotypeMoves(step, ctx)) add(move, "genetics", 1);
  for (const move of routeMoves(step, ctx)) add(move, "route", 1);
  for (const move of samplingMoves(step, ctx)) add(move, "sampling", 1);
  for (const move of electrochemMoves(step, ctx)) add(move, "electrochem", 1);
  for (const move of combinatoricsMoves(step)) add(move, "combinatorics", 1);
  for (const move of trophicMoves(step, ctx)) add(move, "trophic", 1);
  for (const move of feedingMoves(step, ctx)) add(move, "feeding", 1);
  for (const move of zoneMoves(step, ctx)) add(move, "zone", 1);
  for (const move of successionMoves(step, ctx)) add(move, "succession", 1);
  for (const move of limitingMoves(step, ctx)) add(move, "limiting", 1);
  for (const move of empiricalMoves(step, ctx)) add(move, "empirical", 1);
  for (const move of acidBaseMoves(step, ctx)) add(move, "acid-base", 1);
  for (const move of esterMoves(step, ctx)) add(move, "ester", 1);
  for (const move of isomerMoves(step, ctx)) add(move, "isomer", 1);
  for (const move of formulaCountMoves(step)) add(move, "formula-count", 1);
  for (const move of algebraMoves(step)) add(move, "algebra", 1);
  for (const move of linearSolveMoves(step)) add(move, "linear", 1);
  for (const move of rootMoves(step, ctx)) add(move, "root", 1);
  for (const move of logRootMoves(step, ctx)) add(move, "log-root", 1);
  for (const move of matrixMoves(step)) add(move, "matrix", 1);
  for (const move of triangleMoves(step, ctx)) add(move, "triangle", 1);
  for (const move of tenPercentMoves(step, ctx)) add(move, "ten-percent", 1);
  for (const move of weightMoves(step, ctx)) add(move, "weight", 1);
  for (const move of dilutionMoves(step, ctx)) add(move, "dilution", 1);
  for (const move of momentumMoves(step)) add(move, "momentum", 1);
  for (const move of heatMoves(step)) add(move, "heat", 1);
  for (const move of averageMoves(step)) add(move, "average", 1);
  for (const move of midpointMoves(step, ctx)) add(move, "midpoint", 1);
  for (const move of factorTheoremMoves(step, ctx)) add(move, "factor-theorem", 1);
  for (const move of setMoves(step)) add(move, "set", 1);
  for (const move of economicsMoves(step, ctx)) add(move, "economics", 1);
  for (const move of trapValueMoves(step, prev)) add(move, "trap", 1);
  for (const move of unitMoves(step)) add(move, "unit", 1);
  for (const move of formulaMoves(step)) add(move, "formula", 2);
  for (const move of sequenceMoves(step)) add(move, "sequence", 2);
  for (const move of relationMoves(step)) add(move, "relation", 2);
  for (const move of claimMoves(step)) add(move, "claim", 2);
  for (const move of resultMoves(step, prev)) add(move, "result", 2);
  for (const move of fractionMoves(step)) add(move, "fraction", 2);
  for (const move of discourseMoves(step)) add(move, "discourse", 2);
  for (const move of numberMoves(step)) add(move, "number", 2);
  for (const move of structureMoves(step, prev)) add(move, "structure", 2);
  for (const move of deriveMoves(step, prev)) add(move, "derived", 3);

  /* Deterministic jitter keeps two equally valid moves from always appearing
     in the same order, while the priority keeps the most specific move first. */
  const jitter = (text: string) => hash(`${step.title}|${index}|${text}`) % 13;
  candidates.sort((a, b) => {
    const ar = a.rank * 100 + jitter(a.move.title);
    const br = b.rank * 100 + jitter(b.move.title);
    return ar - br;
  });

  const picked: StepMove[] = [];
  if (candidates.length) picked.push(candidates[0].move);

  /* Authored wrong moves were written for this exact step, so when a step
     carries two of them show both instead of replacing the second with a
     generated distractor. Otherwise prefer a second move from a different
     family: one numeric transition and one conceptual one beats two
     variations of the same operation. */
  let second: Candidate | undefined;
  if (candidates[0]?.family === "authored") {
    second = candidates.find((c) => c.move !== picked[0] && c.family === "authored");
  }
  if (!second) {
    const different = candidates.find((c) => c.move !== picked[0] && c.family !== candidates[0].family);
    const anyOther = candidates.find((c) => c.move !== picked[0]);
    second = different ?? anyOther;
  }
  if (second) picked.push(second.move);

  if (picked.length < 2) {
    for (const move of lastResortMoves(step, prev, stem)) {
      if (picked.length >= 2) break;
      const clean = validate(move);
      if (clean) picked.push(clean);
    }
  }

  if (picked.length < 2) {
    const cleanup: StepMove = {
      title: "Leave the state unchanged",
      content: `The construction is unchanged after ${short(prev?.title ?? "the opening state", 36)}.`,
      why: "This is a no-op, so the quantity the step is meant to produce never appears.",
    };
    const clean = validate(cleanup);
    if (clean) picked.push(clean);
  }

  const all: StepChoice[] = [
    correct,
    ...picked.slice(0, 2).map((m, i) => ({
      key: `wrong-${i}`,
      title: m.title,
      content: short(m.content, 220),
      correct: false,
      why: m.why,
    })),
  ];

  const order = hash(`${step.title}|${step.content}|${index}`) % 3;
  const rotated =
    order === 1 ? [all[1], all[0], all[2]] : order === 2 ? [all[2], all[0], all[1]] : all;
  return rotated;
}

function leaksFuture(move: StepMove, steps: Step[], index: number) {
  /* Only the tile title can advertise a later step. Checking the whole
     content rejected legitimate moves on long prose steps, because the
     prose naturally mentioned later stage names. */
  const title = move.title.toLowerCase();
  return steps.slice(index + 1).some((s) => {
    const later = s.title.toLowerCase().trim();
    return later.length >= 12 && title.includes(later);
  });
}
