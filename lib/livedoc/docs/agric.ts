import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, naira, num } from "../fmt";

/* ------------------------------------------------------------------ */
/* 1. Crop spacing, surviving stand and yield                          */
/* ------------------------------------------------------------------ */
const cropSpacing = defineDoc({
  slug: "crop-spacing",
  title: "Spacing, stand and yield",
  subject: "agric",
  topic: "agr-crops",
  subtitle: "How row and plant spacing set plant population, the surviving stand and the crop you expect",
  blurb: "Open the rows or close the plants and watch a hectare fill up, thin out and yield.",
  about:
    "Plant population is the field area divided by the ground each plant occupies. One hectare is 10,000 m², so row spacing times plant spacing (converted from centimetres to metres) gives the area per plant, and 10,000 m² divided by that gives the target population per hectare. Survival scales the target down to the stand that actually establishes, and because yield per plant is held fixed, that surviving stand sets the predicted yield. This is management arithmetic: it ignores the competition, lodging and nutrient limits that make very dense stands yield less per plant.",
  params: {
    area: P.num("Field area", 1, 0.1, 10, 0.1, (v) => `${v.toFixed(1)} ha`),
    rowSpacing: P.num("Row spacing", 75, 30, 120, 5, (v) => `${v.toFixed(0)} cm`),
    plantSpacing: P.num("Plant spacing", 30, 10, 60, 1, (v) => `${v.toFixed(0)} cm`),
    survival: P.num("Survival", 90, 40, 100, 1, (v) => `${v.toFixed(0)}%`),
    yieldPerPlant: P.num("Yield per plant", 150, 50, 500, 10, (v) => `${v.toFixed(0)} g`),
  },
  model: (p) => {
    const spacingArea = (Math.max(1, p.rowSpacing) * Math.max(1, p.plantSpacing)) / 10000;
    const plantsPerHa = 10000 / spacingArea;
    const stand = plantsPerHa * (clamp(p.survival, 0, 100) / 100);
    const yieldKgHa = (stand * Math.max(0, p.yieldPerPlant)) / 1000;
    const totalYield = (yieldKgHa * Math.max(0, p.area)) / 1000;
    return { area: p.area, plantsPerHa, stand, spacingArea, yieldKgHa, totalYield };
  },
  entities: {
    area: { label: "the field area", fmt: (v) => `${v.toFixed(1)} ha` },
    plantsPerHa: { label: "the target population", fmt: num(0, "plants/ha") },
    stand: { label: "the surviving stand", fmt: num(0, "plants/ha") },
    spacingArea: { label: "the ground per plant", fmt: (v) => `${v.toFixed(3)} m²` },
    yieldKgHa: { label: "the predicted yield", fmt: num(0, "kg/ha") },
    totalYield: { label: "the field total", fmt: (v) => `${v.toFixed(1)} t` },
  },
  moves: [
    {
      id: "now.stand",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["plantsPerHa", "spacingArea", "stand"],
      entities: ["plantsPerHa", "spacingArea", "stand"],
      say: (c) =>
        `The spacings on the sliders give each plant [[#spacingArea]] of ground, so a hectare holds a target of [[#plantsPerHa]]. After the survival setting is applied, the stand that actually establishes is [[#stand]].`,
    },
    {
      id: "now.yield",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      watch: ["yieldKgHa", "totalYield"],
      entities: ["yieldKgHa", "totalYield", "area"],
      say: (c) =>
        `Each surviving plant is credited with the yield-per-plant setting, so the crop is predicted at [[#yieldKgHa]]. Across the [[#area]] in the field, that comes to [[#totalYield]].`,
    },
    {
      id: "mech.spacing",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      watch: ["plantsPerHa", "spacingArea"],
      entities: ["plantsPerHa", "spacingArea"],
      say: (c) =>
        `Population is area divided by the ground one plant occupies. One hectare is 10,000 m², so with [[#spacingArea]] per plant the target works out to [[#plantsPerHa]]. Widen either spacing and each plant claims more ground, so fewer fit.`,
    },
    {
      id: "mech.survival",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      watch: ["stand", "yieldKgHa"],
      entities: ["stand", "yieldKgHa"],
      say: (c) =>
        `Survival acts as a multiplier on the target, not on the spacing: the surviving stand of [[#stand]] is the target scaled by the survival rate. Yield then follows the stand in proportion, because yield per plant is held fixed.`,
    },
    {
      id: "mech.limit",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["yieldKgHa", "stand"],
      say: (c) =>
        `That fixed yield-per-plant assumption is the model's limit. Up to a point closer spacing raises yield through more plants per hectare, but real crops compete for light, water and nutrients, so yield per plant falls as the stand thickens and the predicted [[#yieldKgHa]] is an upper reading rather than a promise.`,
    },
    shapMove("yieldKgHa", (id) =>
      id === "rowSpacing"
        ? "row spacing"
        : id === "plantSpacing"
          ? "plant spacing"
          : id === "survival"
            ? "the survival rate"
            : id === "yieldPerPlant"
              ? "yield per plant"
              : id === "area"
                ? "field area"
                : id,
    ),
    {
      id: "claim.row",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["plantsPerHa"],
      say: (c) => `Widen the rows by 15 cm and the target population would ${c.claim("row-population")}.`,
    },
    {
      id: "claim.survival",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["yieldKgHa"],
      say: (c) => `Lift survival by 10 points and predicted yield would ${c.claim("survival-yield")}.`,
    },
    {
      id: "claim.plant",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["plantsPerHa"],
      say: (c) => `Halve plant spacing and the target population would ${c.claim("dense-population")}.`,
    },
  ],
  claims: [
    {
      id: "row-population",
      label: "Target population with wider rows",
      mod: (p) => ({ ...p, rowSpacing: clamp(p.rowSpacing + 15, 30, 120) }),
      measure: (p, s) => s.plantsPerHa,
      fmt: num(0, "plants/ha"),
      why: (c) =>
        c.p.rowSpacing >= 120
          ? "Row spacing is already at the slider's maximum, so this move changes nothing."
          : "Wider rows give each plant more ground, so fewer plants fit in a hectare; population is inversely proportional to row spacing.",
    },
    {
      id: "survival-yield",
      label: "Predicted yield with better survival",
      mod: (p) => ({ ...p, survival: clamp(p.survival + 10, 40, 100) }),
      measure: (p, s) => s.yieldKgHa,
      fmt: num(0, "kg/ha"),
      why: (c) =>
        c.p.survival >= 100
          ? "Survival is already at the slider's maximum, so the stand and yield cannot rise further."
          : "Yield is the surviving stand times yield per plant, so a higher survival rate lifts the stand and the predicted yield in proportion.",
    },
    {
      id: "dense-population",
      label: "Target population with half the plant spacing",
      mod: (p) => ({ ...p, plantSpacing: clamp(p.plantSpacing / 2, 10, 60) }),
      measure: (p, s) => s.plantsPerHa,
      fmt: num(0, "plants/ha"),
      why: (c) =>
        c.p.plantSpacing <= 10
          ? "Plant spacing is already at the slider's minimum, so halving it changes nothing."
          : "Halving plant spacing halves the ground each plant occupies, so the target population doubles unless the slider already sits at its minimum.",
    },
  ],
  scenarios: [
    {
      id: "wide-rows",
      label: "Wider rows",
      hint: "Open row spacing to 100 cm, as for a tall maize crop",
      mod: (p) => ({ ...p, rowSpacing: 100 }),
      predict: [
        {
          id: "wide-rows-yield",
          q: "Rows are widened to 100 cm. What happens to the predicted yield per hectare?",
          entity: "yieldKgHa",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.rowSpacing <= 100
              ? "Row spacing is already at or beyond 100 cm, so the scenario changes little."
              : "Wider rows reduce the plant population per hectare, and with yield per plant fixed the surviving stand and predicted yield fall with it.",
        },
        {
          id: "wide-rows-stand",
          q: "And the surviving stand?",
          entity: "stand",
          opts: dirOpts(0.02),
          why: () => "Survival is a fixed multiplier on the target population, so the stand moves in the same direction as population.",
        },
      ],
    },
    {
      id: "good-establishment",
      label: "Good establishment",
      hint: "Set survival to 100%",
      mod: (p) => ({ ...p, survival: 100 }),
      predict: [
        {
          id: "est-stand",
          q: "Survival reaches 100%. What happens to the surviving stand?",
          entity: "stand",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.survival >= 100
              ? "Survival was already at 100%, so the stand does not move."
              : "With every target plant establishing, the stand rises toward the target population.",
        },
        {
          id: "est-yield",
          q: "And the predicted yield?",
          entity: "yieldKgHa",
          opts: dirOpts(0.02),
          why: () => "Yield is proportional to the surviving stand at a fixed yield per plant, so it rises with establishment.",
        },
      ],
    },
    {
      id: "close-planting",
      label: "Close planting",
      hint: "Bring plants to 15 cm apart within the row",
      mod: (p) => ({ ...p, plantSpacing: 15 }),
      predict: [
        {
          id: "close-pop",
          q: "Plant spacing is narrowed to 15 cm. What happens to the target population per hectare?",
          entity: "plantsPerHa",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.plantSpacing <= 15
              ? "Plant spacing is already at or below 15 cm, so there is little to change."
              : "Narrower spacing leaves each plant less ground, so more plants fit into the same hectare.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "population",
      title: "Plant population from spacing",
      source: "Standard agronomy calculation",
      gist: "Plants per hectare = 10,000 m² ÷ (row spacing × plant spacing in metres).",
      detail:
        "Convert both spacings from centimetres to metres, multiply them for the area of ground one plant occupies, then divide the 10,000 m² in a hectare by that area. The same arithmetic gives seed rate once seeds per hill and expected germination are known.",
      worked: (c) =>
        `Here each plant owns ${c.f("spacingArea")}, giving a target of ${c.f("plantsPerHa")}. Applying the survival setting leaves an established stand of ${c.f("stand")}.`,
      liveIds: ["spacingArea", "plantsPerHa", "stand"],
    }),
    noteImport({
      id: "yield-product",
      title: "Why the predicted yield is a ceiling",
      source: "Past Graph model note",
      gist: "Yield per hectare = surviving stand × yield per plant; the model holds yield per plant constant.",
      detail:
        "In the field, yield per plant is not fixed: closer spacing increases competition for light, water and nutrients, and lodging or disease can thin a dense stand. The model therefore gives a useful first estimate and a clear arithmetic, but it should not be read as evidence that endlessly narrowing spacing keeps raising yield.",
      worked: (c) =>
        `Predicted yield is ${c.f("yieldKgHa")} from a stand of ${c.f("stand")}, and the field total is ${c.f("totalYield")}. Lowering yield per plant or survival moves those figures directly.`,
      liveIds: ["yieldKgHa", "stand", "totalYield"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "rowSpacing",
      yEntity: "yieldKgHa",
      title: "Predicted yield as rows widen",
      xLabel: "row spacing (cm)",
      yLabel: "predicted yield (kg/ha)",
      tableIds: ["plantsPerHa", "stand", "yieldKgHa", "spacingArea"],
    }),
});

/* ------------------------------------------------------------------ */
/* 2. Gross margin per farm enterprise                                 */
/* ------------------------------------------------------------------ */
const grossMarginFarm = defineDoc({
  slug: "gross-margin-farm",
  title: "Gross margin of a farm enterprise",
  subject: "agric",
  topic: "agr-economics",
  subtitle: "Output value minus variable costs, per hectare and for the whole field",
  blurb: "Move yield, price and variable cost and see which lever actually grows the margin.",
  about:
    "Output value is hectares × yield × price, and variable costs are hectares × cost per hectare. The gross margin is what remains. It is not profit: fixed costs such as land, buildings, machinery and management are left out, and the model assumes the whole crop is sold at one price with no losses. Margin per hectare strips the area effect out, which is why it is the usual figure for comparing two enterprises.",
  params: {
    hectares: P.num("Area cropped", 5, 1, 50, 0.5, (v) => `${v.toFixed(1)} ha`),
    yieldT: P.num("Yield", 4, 0.5, 12, 0.1, (v) => `${v.toFixed(1)} t/ha`),
    price: P.num("Price per tonne", 350000, 50000, 1000000, 10000, naira(0)),
    variableCostHa: P.num("Variable cost per ha", 250000, 20000, 800000, 10000, naira(0)),
  },
  model: (p) => {
    const ha = Math.max(0.1, p.hectares);
    const revenue = ha * Math.max(0, p.yieldT) * Math.max(0, p.price);
    const variableCost = ha * Math.max(0, p.variableCostHa);
    const grossMargin = revenue - variableCost;
    const marginPerHa = Math.max(0, p.yieldT) * Math.max(0, p.price) - Math.max(0, p.variableCostHa);
    const breakEvenYield = Math.max(0, p.variableCostHa) / Math.max(1, p.price);
    return { revenue, variableCost, grossMargin, marginPerHa, breakEvenYield };
  },
  entities: {
    revenue: { label: "the output value", fmt: naira(0) },
    variableCost: { label: "the variable cost", fmt: naira(0) },
    grossMargin: { label: "the gross margin", fmt: naira(0) },
    marginPerHa: { label: "the margin per hectare", fmt: naira(0) },
    breakEvenYield: { label: "the break-even yield", fmt: (v) => `${v.toFixed(2)} t/ha` },
  },
  moves: [
    {
      id: "now.margin",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["revenue", "variableCost", "grossMargin"],
      entities: ["revenue", "variableCost", "grossMargin"],
      say: (c) =>
        `Selling the crop gives an output value of [[#revenue]], and the variable costs come to [[#variableCost]]. The gross margin is what remains: [[#grossMargin]].`,
    },
    {
      id: "now.perha",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      watch: ["marginPerHa", "breakEvenYield"],
      entities: ["marginPerHa", "breakEvenYield"],
      say: (c) =>
        `Per hectare the margin is [[#marginPerHa]]. At the current price, the enterprise covers its variable costs once yield reaches [[#breakEvenYield]].`,
    },
    {
      id: "mech.output",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      watch: ["revenue"],
      entities: ["revenue"],
      say: (c) =>
        `Revenue is a product of three things: hectares, yield per hectare and price per tonne. Yield and price multiply each other, so raising either by a tenth raises revenue by a tenth, while raising area scales revenue and cost together.`,
    },
    {
      id: "mech.cost",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      watch: ["variableCost", "grossMargin"],
      entities: ["variableCost", "grossMargin"],
      say: (c) =>
        `Variable costs here are seed, fertiliser, chemicals and casual labour that scale with the area cropped: they are [[#variableCost]] across the field. Subtract them from output value and you have the gross margin of [[#grossMargin]]. Fixed costs are deliberately outside this sum.`,
    },
    {
      id: "mech.notprofit",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["grossMargin", "marginPerHa"],
      say: (c) =>
        `A positive gross margin does not yet mean the farm made a profit. Land rent, machinery depreciation, permanent staff and interest must still be paid from [[#grossMargin]]. The figure of [[#marginPerHa]] per hectare is for comparing enterprises, not for a tax return.`,
    },
    shapMove("grossMargin", (id) =>
      id === "hectares"
        ? "the area cropped"
        : id === "yieldT"
          ? "yield per hectare"
          : id === "price"
            ? "the price per tonne"
            : id === "variableCostHa"
              ? "variable cost per hectare"
              : id,
    ),
    {
      id: "claim.price",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["grossMargin"],
      say: (c) => `Lift the price by ₦50,000 a tonne and the gross margin would ${c.claim("price-margin")}.`,
    },
    {
      id: "claim.yield",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["grossMargin"],
      say: (c) => `Add a tonne per hectare and the gross margin would ${c.claim("yield-margin")}.`,
    },
    {
      id: "claim.area",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["marginPerHa"],
      say: (c) => `Double the area cropped and the margin per hectare would ${c.claim("area-perha")}.`,
    },
  ],
  claims: [
    {
      id: "price-margin",
      label: "Gross margin with a higher price",
      mod: (p) => ({ ...p, price: clamp(p.price + 50000, 50000, 1000000) }),
      measure: (p, s) => s.grossMargin,
      fmt: naira(0),
      why: (c) =>
        c.p.price >= 1000000
          ? "Price is already at the slider's maximum, so this move changes nothing."
          : "Each extra naira per tonne is earned on every tonne harvested, so a higher price adds revenue without changing variable cost.",
    },
    {
      id: "yield-margin",
      label: "Gross margin with one more tonne per hectare",
      mod: (p) => ({ ...p, yieldT: clamp(p.yieldT + 1, 0.5, 12) }),
      measure: (p, s) => s.grossMargin,
      fmt: naira(0),
      why: (c) =>
        c.p.yieldT >= 12
          ? "Yield is already at the slider's maximum, so this move changes nothing."
          : "Extra tonnes add revenue at the current price. Because variable cost is entered per hectare, the model assumes the extra yield costs nothing to produce; in reality extra fertiliser or irrigation would raise cost.",
    },
    {
      id: "area-perha",
      label: "Margin per hectare after doubling the area",
      mod: (p) => ({ ...p, hectares: clamp(p.hectares * 2, 1, 50) }),
      measure: (p, s) => s.marginPerHa,
      fmt: naira(0),
      why: (c) =>
        c.p.hectares >= 50
          ? "Area is already at the slider's maximum, so doubling it is not possible and nothing moves."
          : "Revenue and variable cost both scale with hectares, so doubling area doubles each in step and leaves margin per hectare unchanged.",
    },
  ],
  scenarios: [
    {
      id: "price-slump",
      label: "Price slump",
      hint: "Price falls by 30%",
      mod: (p) => ({ ...p, price: clamp(p.price * 0.7, 50000, 1000000) }),
      predict: [
        {
          id: "slump-margin",
          q: "The selling price drops by 30%. What happens to the gross margin?",
          entity: "grossMargin",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.price <= 50000
              ? "The price was already at the bottom of its slider, so the margin hardly moves."
              : "Variable cost per hectare is unchanged, so a lower price cuts revenue on every tonne and the margin falls.",
        },
        {
          id: "slump-breakeven",
          q: "And the break-even yield needed to cover variable costs?",
          entity: "breakEvenYield",
          opts: dirOpts(0.02),
          why: () => "Break-even yield is variable cost per hectare divided by price, so a lower price means more tonnes are needed to cover the same cost.",
        },
      ],
    },
    {
      id: "cost-blowout",
      label: "Cost blowout",
      hint: "Variable cost per hectare rises by half",
      mod: (p) => ({ ...p, variableCostHa: clamp(p.variableCostHa * 1.5, 20000, 800000) }),
      predict: [
        {
          id: "cost-margin",
          q: "Variable costs rise by 50%. What happens to the gross margin?",
          entity: "grossMargin",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.variableCostHa >= 800000
              ? "Variable cost is already at the top of its slider, so the change is limited."
              : "Revenue is untouched while the cost bill grows with area, so the margin is squeezed.",
        },
        {
          id: "cost-perha",
          q: "And the margin per hectare?",
          entity: "marginPerHa",
          opts: dirOpts(0.02),
          why: () => "The per-hectare margin subtracts variable cost per hectare from revenue per hectare, so it falls when cost rises.",
        },
      ],
    },
    {
      id: "expand",
      label: "Expand the farm",
      hint: "Double the area cropped",
      mod: (p) => ({ ...p, hectares: clamp(p.hectares * 2, 1, 50) }),
      predict: [
        {
          id: "expand-margin",
          q: "The farmer doubles the area cropped. What happens to the total gross margin?",
          entity: "grossMargin",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.hectares <= 1 || c.p.hectares >= 50
              ? "Area is at a slider end where doubling cannot take effect, so the margin barely moves."
              : "Both revenue and variable cost double, and so does their difference, the total gross margin.",
        },
        {
          id: "expand-perha",
          q: "And the margin per hectare?",
          entity: "marginPerHa",
          opts: dirOpts(0.02),
          why: () => "Margin per hectare depends only on yield, price and cost per hectare, none of which the area change touches.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "gross-margin",
      title: "Gross margin is not profit",
      source: "Standard farm-management accounting",
      gist: "Gross margin = output value − variable costs. Fixed costs are excluded.",
      detail:
        "Variable costs change with the area grown or the size of the enterprise: seed, fertiliser, sprays, casual labour and running repairs. Fixed costs — rent, permanent labour, machinery and buildings — do not vary with one enterprise's area in the short run, so they are deducted later to get profit or net farm income. Comparing gross margins per hectare is the usual way to rank competing crops.",
      worked: (c) =>
        `Here output is ${c.f("revenue")} and variable cost is ${c.f("variableCost")}, leaving a gross margin of ${c.f("grossMargin")}, or ${c.f("marginPerHa")} per hectare.`,
      liveIds: ["revenue", "variableCost", "grossMargin", "marginPerHa"],
    }),
    noteImport({
      id: "break-even",
      title: "Break-even yield and the cost-price squeeze",
      source: "Past Graph model note",
      gist: "Break-even yield = variable cost per hectare ÷ price per tonne.",
      detail:
        "Below the break-even yield the enterprise does not cover its variable costs, so each hectare grown adds to the loss. The model holds cost per hectare constant when yield changes, which exaggerates the benefit of higher yield if extra inputs would cost more; it also ignores wastage, grading losses and transport.",
      worked: (c) =>
        `At the current price the farm must average ${c.f("breakEvenYield")} to cover variable costs. The actual yield on the slider is compared with that figure by the gross margin of ${c.f("grossMargin")}.`,
      liveIds: ["breakEvenYield", "grossMargin", "marginPerHa"],
    }),
  ],
  artifact: (s, c) =>
    barScene({
      title: "Output value, variable cost and gross margin",
      items: [
        { label: "Output value", value: s.revenue, color: C.leafDeep, display: c.f("revenue") },
        { label: "Variable cost", value: s.variableCost, color: C.zestSoft, display: c.f("variableCost") },
        { label: "Gross margin", value: s.grossMargin, color: C.teal, display: c.f("grossMargin") },
      ],
      max: Math.max(s.revenue, s.variableCost, 1),
      fmt: naira(0),
      table: tableOf(c, ["revenue", "variableCost", "grossMargin", "marginPerHa"]),
    }),
});

/* ------------------------------------------------------------------ */
/* 3. Soil erosion: an illustrative USLE-style teaching model          */
/* ------------------------------------------------------------------ */
const soilErosion = defineDoc({
  slug: "soil-erosion",
  title: "Soil erosion: cover, slope and rainfall",
  subject: "agric",
  topic: "agr-soil",
  subtitle: "An illustrative USLE-style model showing why cover and steepness matter so much",
  blurb: "Strip the cover or steepen the field and see the erosion index climb past the tolerable mark.",
  about:
    "This is a teaching version of the Universal Soil Loss Equation structure, A = R × K × LS × C. R is a rainfall erosivity proxy, K a soil erodibility factor, LS the slope length and steepness factor, and C the cover-management factor. Here the slope factor uses the familiar length-and-gradient expression, and cover enters as an exponential C factor that falls as vegetation protects the surface. All factors are illustrative teaching numbers, not measurements from a particular field, and the tolerable-loss figure is a slider, not a site verdict.",
  params: {
    slopeLength: P.num("Slope length", 50, 5, 200, 5, (v) => `${v.toFixed(0)} m`),
    slopePct: P.num("Slope gradient", 5, 0.5, 20, 0.5, (v) => `${v.toFixed(1)}%`),
    cover: P.num("Ground cover", 40, 0, 100, 5, (v) => `${v.toFixed(0)}%`),
    rain: P.num("Rainfall erosivity proxy", 100, 20, 300, 5, (v) => `${v.toFixed(0)} (index)`),
    soil: P.num("Soil erodibility factor K", 0.3, 0.05, 0.6, 0.01, (v) => `${v.toFixed(2)} (illustrative)`),
    tolerable: P.num("Tolerable loss benchmark", 5, 1, 12, 0.5, (v) => `${v.toFixed(1)} t/ha/yr`),
  },
  model: (p) => {
    const len = Math.max(0.1, p.slopeLength);
    const s = Math.max(0, p.slopePct);
    const lsFactor = Math.sqrt(len / 22.13) * (0.065 + 0.045 * s + 0.0065 * s * s);
    const coverFactor = Math.exp(-0.04 * clamp(p.cover, 0, 100));
    const erosion = Math.max(0, p.rain) * Math.max(0, p.soil) * lsFactor * coverFactor;
    const tolerable = Math.max(0.1, p.tolerable);
    const ratio = erosion / tolerable;
    return { erosion, lsFactor, coverFactor, ratio, tolerable };
  },
  entities: {
    erosion: { label: "the erosion index", fmt: (v) => `${v.toFixed(1)} t/ha/yr` },
    lsFactor: { label: "the slope factor LS", fmt: (v) => v.toFixed(2) },
    coverFactor: { label: "the cover factor C", fmt: (v) => v.toFixed(2) },
    ratio: { label: "erosion against the tolerable benchmark", fmt: (v) => `${v.toFixed(1)}×` },
    tolerable: { label: "the tolerable benchmark", fmt: (v) => `${v.toFixed(1)} t/ha/yr` },
  },
  moves: [
    {
      id: "now.loss",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["erosion", "ratio"],
      entities: ["erosion", "ratio"],
      say: (c) =>
        `With the factors on the sliders, the illustrative erosion index is [[#erosion]]. Against the tolerable benchmark that is [[#ratio]], so the model is ${c.v("ratio") <= 1 ? "within" : "above"} the chosen limit.`,
    },
    {
      id: "now.factors",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      watch: ["lsFactor", "coverFactor"],
      entities: ["lsFactor", "coverFactor"],
      say: (c) =>
        `The slope length and steepness factor works out to [[#lsFactor]], and ground cover leaves a cover factor of [[#coverFactor]]. The rainfall and soil factors enter directly from their sliders.`,
    },
    {
      id: "mech.cover",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      watch: ["coverFactor", "erosion"],
      entities: ["coverFactor", "erosion"],
      say: (c) =>
        `Cover enters exponentially, so each extra ten points of ground cover multiplies the cover factor by about 0.67 and shaves the same proportion off the erosion index. At [[#coverFactor]] here, a bare field would carry a factor of 1 and lose ground many times faster.`,
    },
    {
      id: "mech.slope",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      watch: ["lsFactor", "erosion"],
      entities: ["lsFactor", "erosion"],
      say: (c) =>
        `The slope factor combines length and steepness: length enters as a square root, while steepness enters through a linear plus a quadratic term. That is why steepening a slope raises [[#lsFactor]] and [[#erosion]] faster than lengthening it by the same proportion.`,
    },
    {
      id: "mech.benchmark",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["tolerable", "ratio"],
      say: (c) =>
        `The tolerable benchmark of [[#tolerable]] is a teaching control, not a measured limit for this field. Real tolerable loss depends on soil depth and how fast new soil forms. It matters here only as the divisor that turns the erosion index into [[#ratio]].`,
    },
    shapMove("erosion", (id) =>
      id === "slopeLength"
        ? "slope length"
        : id === "slopePct"
          ? "slope gradient"
          : id === "cover"
            ? "ground cover"
            : id === "rain"
              ? "rainfall erosivity"
              : id === "soil"
                ? "soil erodibility"
                : id === "tolerable"
                  ? "the tolerable benchmark"
                  : id,
    ),
    {
      id: "claim.cover",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["erosion"],
      say: (c) => `Add 20 points of ground cover and the erosion index would ${c.claim("cover-erosion")}.`,
    },
    {
      id: "claim.slope",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["erosion"],
      say: (c) => `Steepen the slope by 5 points and the erosion index would ${c.claim("slope-erosion")}.`,
    },
    {
      id: "claim.length",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["erosion"],
      say: (c) => `Double the slope length and the erosion index would ${c.claim("length-erosion")}.`,
    },
  ],
  claims: [
    {
      id: "cover-erosion",
      label: "Erosion index with 20 more points of cover",
      mod: (p) => ({ ...p, cover: clamp(p.cover + 20, 0, 100) }),
      measure: (p, s) => s.erosion,
      fmt: (v) => `${v.toFixed(1)} t/ha/yr`,
      why: (c) =>
        c.p.cover >= 100
          ? "Ground cover is already at 100%, so the exponential cover factor cannot fall further."
          : "More cover shields the surface and binds soil, so the cover factor falls and the erosion index with it.",
    },
    {
      id: "slope-erosion",
      label: "Erosion index on a 5-point steeper slope",
      mod: (p) => ({ ...p, slopePct: clamp(p.slopePct + 5, 0.5, 20) }),
      measure: (p, s) => s.erosion,
      fmt: (v) => `${v.toFixed(1)} t/ha/yr`,
      why: (c) =>
        c.p.slopePct >= 20
          ? "The slope gradient is already at the slider's maximum, so nothing moves."
          : "Steeper ground accelerates runoff. Both the linear and the quadratic terms in LS grow, so erosion rises faster than the gradient itself.",
    },
    {
      id: "length-erosion",
      label: "Erosion index with double the slope length",
      mod: (p) => ({ ...p, slopeLength: clamp(p.slopeLength * 2, 5, 200) }),
      measure: (p, s) => s.erosion,
      fmt: (v) => `${v.toFixed(1)} t/ha/yr`,
      why: (c) =>
        c.p.slopeLength >= 200
          ? "Slope length is already at the slider's maximum, so doubling it is not possible."
          : "Length enters LS as a square root, so doubling it multiplies erosion by about 1.41 — more than before, but less than doubling.",
    },
  ],
  scenarios: [
    {
      id: "cover-crop",
      label: "Protect the surface",
      hint: "Raise ground cover to 90%",
      mod: (p) => ({ ...p, cover: 90 }),
      predict: [
        {
          id: "cover-erosion-q",
          q: "Ground cover is raised to 90%. What happens to the erosion index?",
          entity: "erosion",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.cover >= 90
              ? "Cover is already at or near 90%, so there is little to gain."
              : "More cover lowers the cover factor C, so the product R × K × LS × C falls.",
        },
        {
          id: "cover-ratio-q",
          q: "And the erosion index relative to the tolerable benchmark?",
          entity: "ratio",
          opts: dirOpts(0.02),
          why: () => "The benchmark is unchanged, so the ratio falls whenever the erosion index falls.",
        },
      ],
    },
    {
      id: "steep-field",
      label: "A steeper field",
      hint: "Raise the slope gradient to 15%",
      mod: (p) => ({ ...p, slopePct: 15 }),
      predict: [
        {
          id: "steep-erosion-q",
          q: "The slope gradient rises to 15%. What happens to the erosion index?",
          entity: "erosion",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.slopePct <= 15
              ? "The slope is already at or beyond 15%, so the scenario changes little."
              : "A steeper slope raises the LS factor, especially through its quadratic term, so erosion climbs.",
        },
        {
          id: "steep-ls-q",
          q: "And the slope factor LS itself?",
          entity: "lsFactor",
          opts: dirOpts(0.02),
          why: () => "Both the linear and quadratic terms in the slope expression increase with gradient, so LS rises.",
        },
      ],
    },
    {
      id: "long-slope",
      label: "A longer slope",
      hint: "Extend the slope length to 150 m",
      mod: (p) => ({ ...p, slopeLength: 150 }),
      predict: [
        {
          id: "long-erosion-q",
          q: "The slope is lengthened to 150 m. What happens to the erosion index?",
          entity: "erosion",
          opts: dirOpts(0.02),
          why: (c) =>
            c.p.slopeLength >= 150
              ? "Slope length is already at or above 150 m, so the factor barely changes."
              : "Longer slopes collect more runoff, raising LS in proportion to the square root of length, so erosion rises.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "usle",
      title: "The Universal Soil Loss Equation",
      source: "Standard USLE structure (Wischmeier and Smith, 1978)",
      gist: "A = R × K × LS × C × P estimates long-term average annual soil loss from rainfall, soil, slope, cover and support practice.",
      detail:
        "USLE was fitted to runoff-plot data, mainly in the eastern United States, and later revised as RUSLE and RUSLE2. R is rainfall erosivity, K soil erodibility, LS slope length and steepness, C cover management and P conservation practice. This page drops P and replaces the empirical factors with simple illustrative controls, so the output is a teaching index, not a site prediction.",
      worked: (c) =>
        `At these settings LS is ${c.f("lsFactor")}, C is ${c.f("coverFactor")}, and the resulting index is ${c.f("erosion")} — ${c.f("ratio")} the benchmark of ${c.f("tolerable")}.`,
      liveIds: ["lsFactor", "coverFactor", "erosion", "ratio", "tolerable"],
    }),
    noteImport({
      id: "cover-factor",
      title: "Why cover gets an exponential factor",
      source: "Past Graph model note",
      gist: "The cover factor is modelled as C = exp(−0.04 × cover%), falling fastest at low cover.",
      detail:
        "Real C values are tabulated from plot experiments by crop, residue and canopy; they are empirical, not a universal formula. The exponential is chosen here because the first patches of cover already break up raindrop impact and slow runoff, while extra cover at very high levels adds less. Different soils and rainfall regimes shift the curve.",
      worked: (c) =>
        `With the cover control where it stands, C is ${c.f("coverFactor")}, so cover alone is multiplying the bare-soil index by that fraction. The resulting erosion index is ${c.f("erosion")}.`,
      liveIds: ["coverFactor", "erosion", "lsFactor"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "cover",
      yEntity: "erosion",
      title: "Soil loss against ground cover",
      xLabel: "ground cover (%)",
      yLabel: "illustrative loss (t/ha/yr)",
      yFmt: (v) => v.toFixed(1),
      guides: [{ axis: "y", at: s.tolerable, label: "tolerable (slider)", color: C.rose }],
      tableIds: ["erosion", "ratio", "coverFactor", "lsFactor", "tolerable"],
    }),
});

export const agricDocs = [cropSpacing, grossMarginFarm, soilErosion];
