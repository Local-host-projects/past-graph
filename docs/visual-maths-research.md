# Visual mathematics — research and build order

Status: research complete enough to build; first slice in progress (REQ-014).
The purpose of this note is to stop “visual maths” becoming a wall of generic
charts. Every lab below has to make one JAMB/UTME construction visible that a
static formula hides.

## Method

1. Count the live archive by topic, so the build order follows what students
   actually meet, not what is easiest to draw.
2. Score each candidate family on **exam frequency × visual necessity**. A
   family earns a lab only when the manipulation changes the mathematical
   object itself (a slice, a reflection, a radius, a logarithm), not merely a
   label or a colour.
3. Prefer one lab that can carry several genuine question variants over five
   reskins. “20 kinds / 10 variants” is read as up to 20 visual families, with
   at least ten real variants inside the first families.
4. Reuse a mechanic only when the object visibly changes: disc → shell changes
   the slicing; 3-4-5 → 5-12-13 changes the triangle and the areas; base 2 →
   base 10 changes the curve and the inverse.

Live archive counts (all question kinds, 2000–2025; paginated REST count):

| Topic | Questions | Visual families it can carry |
| --- | ---: | --- |
| geometry | 121 | Pythagoras, circle theorems, coordinate geometry, mensuration/nets, bearings, sectors |
| statistics | 118 | probability trees, Venn diagrams, histograms, cumulative frequency, scatter/regression |
| number-surds | 105 | surd chains on a number line, rationalising, number bases |
| quadratics | 105 | parabola, discriminant, vertex form, inequalities regions |
| progressions | 101 | AP/GP on a number line, sum as area, convergence |
| indices-logs | 96 | exponential/log curves, inverse reflection, log laws as length |
| trigonometry | 90 | unit circle, sine/cosine graphs, sine/cosine rules, bearings |
| calculus | 78 | tangent/limit, Riemann area, disc method, shell method, optimisation |

Cross-subject: projectile motion is a mathematics-of-motion lab even though the
live questions sit under physics/kinematics. It belongs in the same visual
family because the trajectory, components and time of flight are the object.

## The 20 families, ranked

| # | Family | Why it needs a visual | Live support | First slice |
| ---: | --- | --- | --- | --- |
| 1 | Pythagoras and the area proof | The equality is an area identity, not a number to memorise | geometry | **yes** |
| 2 | Circle theorems | Angles, chords and tangents only make sense in the figure | geometry | next |
| 3 | Coordinate geometry / straight lines | Gradient, intercept and intersection are positions | geometry | next |
| 4 | Trigonometric ratios and the unit circle | Sine/cosine are projections, not table entries | trigonometry | next |
| 5 | Sine and cosine graphs | Amplitude, period and phase are transformations | trigonometry | next |
| 6 | Bearings and vectors | Direction and resultant are spatial | trigonometry/geometry | next |
| 7 | Transformations and matrices | The shape moves; the matrix is the recipe | needs authored topic | later |
| 8 | Quadratic parabola and discriminant | Roots, vertex and sign are visible | quadratics | next |
| 9 | Inequalities regions | The feasible region is the answer | quadratics | later |
| 10 | Function transformations | Shifts/stretches are operations on the graph | indices-logs/trig | later |
| 11 | Exponential and logarithmic curves | Inverse reflection explains the log | indices-logs | **yes** |
| 12 | Sequences and series on a number line | Common difference/ratio is a step, sum is accumulated length | progressions | next |
| 13 | Limits and the tangent | The secant becoming a tangent is the definition | calculus | next |
| 14 | Area under a curve (Riemann) | The sum is a set of rectangles | calculus | next |
| 15 | Disc method | Slicing the solid is the formula | calculus | **yes** |
| 16 | Shell method | A different slice gives the same volume | calculus | **yes** |
| 17 | Mensuration and nets | Surface area is a flat net; volume is a solid | geometry | later |
| 18 | Probability trees | Paths multiply; branches add | statistics | later |
| 19 | Venn diagrams and sets | Inclusion–exclusion is overlapping area | statistics/number | later |
| 20 | Projectile motion | Components, apex and range are a trajectory | physics/kinematics | **yes (existing + variants)** |

Eight families have direct live-topic support today; the rest need either a
cross-subject placement or a new authored topic. Do not invent a topic row just
to host a lab.

## First slice: four labs, ten-plus variants

### Pythagoras (`pythagoras-lab`)

- Drag either leg; the three squares rebuild and the areas update.
- Presets: 3-4-5, 5-12-13, 8-15-17, 7-24-25.
- Variants: find a triple; double both legs and compare the areas; hold `c`
  fixed and trade the legs; find a non-integer case and read `c`.
- Exam eye: the square on the hypotenuse is the sum of the two leg squares,
  not the hypotenuse itself.

### Logarithms (`log-lab`)

- Drag the base and the probe; `y = bˣ` and `x = log_b y` are drawn as inverse
  reflections across `y = x`.
- Presets: base 2, base e, base 10.
- Variants: read `log₂ 8`; solve `bˣ = 16`; compare `log 100` and `log 1000`;
  show why the log of a negative number is undefined in the real plane.
- Exam eye: a logarithm is an exponent. The curve is the inverse, not a
  different function with the same shape.

### Disc and shell (`revolution-lab`)

- One region under `y = f(x)`; switch between discs (slices perpendicular to
  the axis) and shells (nested cylinders).
- Drag the upper limit; both Riemann sums converge to the same volume.
- Presets: `y = √x` on `[0, 4]`, `y = x²/4` on `[0, 2]`, a linear profile.
- Variants: predict which method is easier for a given region; compare the
  sums at 6, 12 and 24 slices; explain why the two formulas agree.
- Exam eye: the disc method integrates `πr²`; the shell method integrates
  `2πrh`. They are different slices of the same solid, not competing answers.

### Projectile motion (existing lab + variants)

- The existing cannon already exposes angle, speed and the trajectory.
- Add question variants rather than a new board: same-range angles, apex time,
  horizontal/vertical components, and the effect of launch height.
- Exam eye: horizontal velocity is constant; vertical velocity is the one the
  clock follows.

## Build rules

- Every lab is direct manipulation: drag the object, not a play button.
- The readout must be a real mathematical quantity, not a decorative number.
- Wrong states stay visible and explain the misconception.
- Free labs live on `/sims` through `components/LocalLabs.tsx` until the live
  `sims_kind_check` constraint is widened; never fake a DB row.
- Each lab gets three lab-card challenges and an exam-eye note in the same
  style as the seeded sims.
- Licence-safe references only: GeoGebra, PhET, OpenStax, Khan Academy, CK-12,
  and official JAMB syllabus text.

## References

- JAMB official syllabus and brochures: <https://www.jamb.gov.ng/>
- OpenStax Calculus Volume 1: <https://openstax.org/books/calculus-volume-1/pages/1-introduction>
- OpenStax Calculus Volume 2, slicing: <https://openstax.org/books/calculus-volume-2/pages/2-2-determining-volumes-by-slicing>
- OpenStax Calculus Volume 2, shells: <https://openstax.org/books/calculus-volume-2/pages/2-3-volumes-of-revolution-cylindrical-shells>
- GeoGebra Geometry: <https://www.geogebra.org/geometry>
- PhET Projectile Motion: <https://phet.colorado.edu/en/simulations/projectile-motion>
- Khan Academy logarithms: <https://www.khanacademy.org/math/algebra2/x2ec2f6f830c9fb89:logs>
- CK-12 Geometry: <https://www.ck12.org/geometry/>
