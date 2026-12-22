import { T, Q } from "./_kit.mjs";

const topics = [
  T("mat-number-base", "Number Bases", "Conversion between bases and arithmetic in non-decimal bases.", [
    Q("Express 101101₂ in base ten.", "45", ["43", "47", "53"], "101101₂ = 32 + 8 + 4 + 1 = 45.", 1),
    Q("Convert 174₁₀ to base two.", "10101110₂", ["10101010₂", "11001110₂", "10111110₂"], "174 = 128 + 32 + 8 + 4 + 2, giving 10101110₂.", 2),
    Q("The value of 203₅ in base ten is", "53", ["28", "58", "32"], "203₅ = 2×5² + 0×5 + 3 = 50 + 3 = 53.", 1),
    Q("Simplify 456₈ + 173₈.", "651₈", ["641₈", "661₈", "561₈"], "Adding in base eight: 6+3 = 9 = 11₈ (write 1, carry 1); 5+7+1 = 13 = 15₈ (write 5, carry 1); 4+1+1 = 6. The sum is 651₈.", 3),
  ]),
  T("mat-sets", "Sets & Venn Diagrams", "Set notation, union, intersection and Venn diagram problems.", [
    Q("In a class of 40 students, 25 play football, 20 play basketball and 8 play both. How many play neither game?", "3", ["5", "7", "8"], "Students playing at least one game = 25 + 20 − 8 = 37, so 40 − 37 = 3 play neither.", 2),
    Q("If n(A ∪ B) = 30, n(A) = 18 and n(B) = 14, then n(A ∩ B) is", "2", ["4", "6", "32"], "n(A ∩ B) = n(A) + n(B) − n(A ∪ B) = 18 + 14 − 30 = 2.", 2),
    Q("The complement of a set A relative to the universal set U consists of", "all elements of U that are not in A", ["all elements of A that are not in U", "the elements common to A and U", "the empty set only"], "A′ contains every member of the universal set that is not a member of A.", 1),
    Q("Which symbol denotes 'is a subset of'?", "⊆", ["∈", "∪", "∩"], "⊆ means contained in; ∈ means 'is an element of'; ∪ and ∩ denote union and intersection.", 1),
  ]),
  T("mat-ratio", "Ratio, Proportion & Rates", "Dividing quantities in ratios and solving rate problems.", [
    Q("Divide ₦1,200 in the ratio 2 : 3 : 7.", "₦200, ₦300, ₦700", ["₦240, ₦360, ₦600", "₦200, ₦400, ₦600", "₦300, ₦400, ₦500"], "The ratio has 12 parts, so one part is ₦100; the shares are ₦200, ₦300 and ₦700.", 1),
    Q("If 5 machines produce 5 items in 5 minutes, how long will 100 machines take to produce 100 items?", "5 minutes", ["20 minutes", "100 minutes", "25 minutes"], "Each machine produces one item in 5 minutes, so 100 machines working together also take 5 minutes.", 2),
    Q("A car travels 180 km in 2.5 hours. Its average speed is", "72 km/h", ["75 km/h", "90 km/h", "60 km/h"], "Average speed = distance ÷ time = 180 ÷ 2.5 = 72 km/h.", 1),
    Q("Two numbers are in the ratio 3 : 5 and their sum is 64. The larger number is", "40", ["24", "48", "32"], "There are 8 parts, so one part is 8; the larger number is 5 × 8 = 40.", 1),
  ]),
  T("mat-consumer", "Consumer Arithmetic", "Profit, loss, discount, simple and compound interest.", [
    Q("An article is sold for ₦8,400 at a loss of 16%. Its cost price is", "₦10,000", ["₦9,000", "₦9,800", "₦7,056"], "Selling price is 84% of cost price, so cost price = 8,400 ÷ 0.84 = ₦10,000.", 2),
    Q("The simple interest on ₦5,000 for 3 years at 8% per annum is", "₦1,200", ["₦400", "₦1,500", "₦2,000"], "I = PRT/100 = 5,000 × 8 × 3 ÷ 100 = ₦1,200.", 1),
    Q("A trader marks his goods 40% above cost and then allows a 10% discount. His profit percent is", "26%", ["30%", "20%", "40%"], "If cost is 100, marked price is 140 and selling price is 90% of 140 = 126, giving a profit of 26%.", 3),
    Q("The compound amount on ₦20,000 for 2 years at 10% per annum, compounded annually, is", "₦24,200", ["₦24,000", "₦22,000", "₦26,000"], "Amount = 20,000 × (1.1)² = 20,000 × 1.21 = ₦24,200.", 2),
  ]),
  T("mat-inequalities", "Inequalities & Absolute Value", "Solving linear inequalities, number lines and modulus.", [
    Q("Solve the inequality 2x − 6 > 10.", "x > 8", ["x < 8", "x > 2", "x < 2"], "Add 6 to both sides: 2x > 16, so x > 8.", 1),
    Q("Solve the inequality −3x ≤ 12.", "x ≥ −4", ["x ≤ −4", "x ≥ 4", "x ≤ 4"], "Divide both sides by −3 and reverse the inequality sign: x ≥ −4.", 2),
    Q("If −2 < x < 5, which of the following could be a value of x?", "3", ["−3", "5", "6"], "Only 3 lies strictly between −2 and 5; −3 is below and 5 and 6 are not less than 5.", 1),
    Q("The solution set of |x − 3| < 5 is", "−2 < x < 8", ["x < −2 or x > 8", "2 < x < 8", "−8 < x < 2"], "|x − 3| < 5 means −5 < x − 3 < 5; adding 3 gives −2 < x < 8.", 2),
  ]),
  T("mat-functions", "Functions & Graphs", "Function notation, domain, range, inverse and quadratic graphs.", [
    Q("If f(x) = 3x² − 2x + 1, then f(−1) is", "6", ["2", "0", "4"], "f(−1) = 3(1) − 2(−1) + 1 = 3 + 2 + 1 = 6.", 1),
    Q("The domain of the function f(x) = √(x − 4) is", "x ≥ 4", ["x ≥ −4", "x > 4", "all real numbers"], "The expression under the square root must be non-negative, so x − 4 ≥ 0 and x ≥ 4.", 2),
    Q("The graph of a quadratic function y = ax² + bx + c with a > 0 opens", "upwards", ["downwards", "to the left", "to the right"], "A positive coefficient of x² makes the parabola open upwards, giving a minimum point.", 1),
    Q("If g(x) = 2x + 1, then g⁻¹(x) is", "(x − 1)/2", ["(x + 1)/2", "2x − 1", "1/(2x + 1)"], "Let y = 2x + 1; then x = (y − 1)/2, so g⁻¹(x) = (x − 1)/2.", 2),
  ]),
  T("mat-coordinate", "Coordinate Geometry", "Distance, midpoint, gradient and equations of straight lines.", [
    Q("The distance between the points (1, 2) and (4, 6) is", "5", ["6", "7", "√7"], "Distance = √[(4−1)² + (6−2)²] = √(9 + 16) = √25 = 5.", 1),
    Q("The midpoint of the line joining (−2, 5) and (4, −1) is", "(1, 2)", ["(1, −2)", "(2, 1)", "(6, 4)"], "Midpoint = ((−2+4)/2, (5−1)/2) = (1, 2).", 1),
    Q("The gradient of the line passing through (2, 3) and (6, 11) is", "2", ["1/2", "4", "−2"], "Gradient = (11 − 3)/(6 − 2) = 8/4 = 2.", 1),
    Q("The equation of the line with gradient 3 passing through (0, −4) is", "y = 3x − 4", ["y = 3x + 4", "y = −4x + 3", "y = 4x − 3"], "Using y = mx + c with m = 3 and intercept c = −4 gives y = 3x − 4.", 1),
  ]),
  T("mat-vectors", "Vectors", "Vector addition, magnitude, position vectors and section formula.", [
    Q("If a = (3, 4) and b = (1, 2), then a + b is", "(4, 6)", ["(2, 2)", "(4, 8)", "(3, 6)"], "Add corresponding components: (3 + 1, 4 + 2) = (4, 6).", 1),
    Q("The magnitude of the vector (6, 8) is", "10", ["14", "√14", "12"], "|v| = √(6² + 8²) = √(36 + 64) = √100 = 10.", 1),
    Q("The point dividing the line joining A(1, 5) and B(7, 2) internally in the ratio 2 : 1 is", "(5, 3)", ["(3, 5)", "(4, 4)", "(6, 3)"], "Section formula: ((2×7 + 1×1)/3, (2×2 + 1×5)/3) = (15/3, 9/3) = (5, 3).", 3),
    Q("Two vectors are parallel if", "one is a scalar multiple of the other", ["their magnitudes are equal", "their dot product is zero", "they act in perpendicular directions"], "Parallel vectors have the same or opposite direction, so one equals a non-zero scalar times the other; a zero dot product indicates perpendicular vectors.", 2),
  ]),
  T("mat-matrices", "Matrices & Determinants", "Matrix operations, determinants and inverses.", [
    Q("The determinant of the matrix [[3, 2], [1, 4]] is", "10", ["14", "12", "−10"], "For [[a, b], [c, d]] the determinant is ad − bc = 3×4 − 2×1 = 10.", 1),
    Q("The product of a 2 × 3 matrix and a 3 × 2 matrix has order", "2 × 2", ["3 × 3", "2 × 3", "3 × 2"], "Multiplying an m × n matrix by an n × p matrix gives an m × p matrix: here 2 × 3 by 3 × 2 gives 2 × 2.", 2),
    Q("The inverse of a 2 × 2 matrix exists only if", "its determinant is non-zero", ["all its entries are positive", "it is symmetric", "its trace is zero"], "A matrix is invertible only when its determinant is non-zero; otherwise it is singular.", 1),
    Q("If A is a 3 × 3 matrix and k is a scalar, then det(kA) equals", "k³ det A", ["k det A", "k² det A", "det A"], "Each of the three rows is multiplied by k, and the determinant is multiplied by k once per row, giving k³ det A.", 3),
  ]),
  T("mat-combinatorics", "Permutations & Combinations", "Arrangements, selections and counting principles.", [
    Q("In how many ways can 5 different books be arranged on a shelf?", "120", ["24", "60", "720"], "The number of arrangements is 5! = 5 × 4 × 3 × 2 × 1 = 120.", 1),
    Q("In how many ways can a committee of 3 be chosen from 7 people?", "35", ["21", "34", "42"], "C(7, 3) = 7!/(3!4!) = (7×6×5)/(3×2×1) = 35.", 2),
    Q("The value of ⁶P₂ is", "30", ["36", "12", "15"], "⁶P₂ = 6!/(6−2)! = 6 × 5 = 30.", 1),
    Q("In how many ways can the letters of the word APPLE be arranged?", "60", ["120", "20", "24"], "There are 5 letters with P repeated twice, so the number of arrangements is 5!/2! = 60.", 2),
  ]),
  T("mat-approximation", "Standard Form & Approximation", "Standard form, significant figures, decimal places and rounding.", [
    Q("Express 0.000784 in standard form.", "7.84 × 10⁻⁴", ["7.84 × 10⁻³", "78.4 × 10⁻⁵", "7.84 × 10⁴"], "Move the decimal point four places right, so 0.000784 = 7.84 × 10⁻⁴.", 1),
    Q("Express 47,658 correct to 3 significant figures.", "47,700", ["47,600", "48,000", "47,650"], "The first three significant figures are 4, 7 and 6; the next digit 5 rounds 6 up to 7, giving 47,700.", 2),
    Q("Approximate 2.9681 to 2 decimal places.", "2.97", ["2.96", "2.90", "3.00"], "The third decimal digit is 8, so the second digit 6 rounds up to 7: 2.97.", 1),
    Q("The number 349 expressed correct to two significant figures is", "350", ["340", "300", "349"], "The first two significant figures are 3 and 4; the next digit 9 rounds 4 up to 5, giving 350.", 1),
  ]),
  T("mat-transformation", "Transformation Geometry", "Reflection, rotation, translation and enlargement.", [
    Q("The reflection of the point (2, 3) in the y-axis is", "(−2, 3)", ["(2, −3)", "(−2, −3)", "(3, 2)"], "Reflection in the y-axis changes the sign of the x-coordinate: (x, y) → (−x, y).", 1),
    Q("A rotation of 90° anticlockwise about the origin maps the point (1, 0) to", "(0, 1)", ["(0, −1)", "(−1, 0)", "(1, 0)"], "Under a 90° anticlockwise rotation, (x, y) → (−y, x), so (1, 0) → (0, 1).", 2),
    Q("The image of (4, 6) under a translation by the vector (−2, 3) is", "(2, 9)", ["(6, 9)", "(2, 3)", "(6, 3)"], "Add the translation vector: (4 − 2, 6 + 3) = (2, 9).", 1),
    Q("An enlargement with scale factor −2 about the origin maps (1, 1) to", "(−2, −2)", ["(−1, −1)", "(2, 2)", "(−2, 2)"], "Multiplying each coordinate by −2 gives (−2, −2); the negative factor also places the image on the opposite side of the centre.", 2),
  ]),
];

export default { subject: "mathematics", topics };
