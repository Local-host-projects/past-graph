/**
 * Free field kit — one authored card per core topic.
 *
 * This is deliberately not another generated blob. The rule, the trap and the
 * drill are written for the topic; the question supplies the worked method and
 * the live links. Free questions therefore carry a small, specific study
 * dossier instead of only an explanation.
 */

export type FieldKit = {
  name: string;
  rule: string;
  trap: string;
  drill: string;
  /** in-house sim slug, when a live board exists */
  sim?: string;
};

export const FIELD_KITS: Record<string, FieldKit> = {
  "physics:kinematics": {
    name: "Kinematics",
    rule: "Separate horizontal and vertical motion. The only quantity the two axes share is time.",
    trap: "Applying v = u + at across a direction change without resolving first.",
    drill: "Resolve a 30° launch into uₓ and uᵧ before you write a single time equation.",
    sim: "projectile-motion",
  },
  "physics:dynamics": {
    name: "Dynamics",
    rule: "Draw the free-body diagram first; the resultant force sets the acceleration.",
    trap: "Counting a force twice — weight and the normal reaction are not an action-reaction pair.",
    drill: "Resolve every force along and perpendicular to the plane, then set the perpendicular sum to zero.",
  },
  "physics:measurement": {
    name: "Measurement",
    rule: "Read the main scale, then the vernier; subtract zero error with its sign and quote the least count.",
    trap: "Forgetting that a negative zero error is added, not subtracted.",
    drill: "Take three readings, average them, then apply the zero correction to the average.",
  },
  "physics:electricity": {
    name: "Current electricity",
    rule: "Series shares current; parallel shares voltage. Reduce the network before using V = IR.",
    trap: "Adding parallel resistors directly instead of adding their reciprocals.",
    drill: "Mark the current path, find one equivalent resistance, then work backwards for each branch.",
    sim: "ohms-law",
  },
  "physics:magnetism": {
    name: "Magnetism",
    rule: "Use Fleming's left-hand rule for a force; conventional current is opposite to electron flow.",
    trap: "Reversing only one of field or current when applying the rule.",
    drill: "Sketch field, current and force arrows before you calculate anything.",
  },
  "physics:waves-sound": {
    name: "Waves and sound",
    rule: "v = fλ and T = 1/f. A path difference maps to a phase difference; the boundary condition decides the harmonic.",
    trap: "Using 340 m/s for every medium or every wave.",
    drill: "Find λ first, then identify whether the pipe is open or closed at each end.",
    sim: "wave-motion",
  },
  "physics:light-optics": {
    name: "Light and optics",
    rule: "Every angle is measured from the normal. Real and virtual images are decided by the direction of the outgoing rays.",
    trap: "Using the angle between the ray and the surface instead of the normal.",
    drill: "Draw the normal at every boundary before applying the mirror or lens formula.",
  },
  "physics:fluids-heat": {
    name: "Fluids and heat",
    rule: "Pressure rises with depth; heat changes temperature or phase, not both at once.",
    trap: "Using Q = mcΔT while the substance is melting or boiling.",
    drill: "Split the heating curve into temperature segments and phase segments, then add the energies.",
  },
  "physics:work-energy": {
    name: "Work, energy and power",
    rule: "Work is force times displacement along the force; energy is conserved when only conservative forces act.",
    trap: "Using total distance travelled where the formula needs displacement.",
    drill: "Write the energy before and after, then account for every loss between them.",
  },
  "physics:modern-physics": {
    name: "Modern physics",
    rule: "Photon energy is E = hf; radioactive decay is exponential, so count half-lives rather than halving linearly.",
    trap: "Treating a half-life as “half the sample disappears every second”.",
    drill: "Count whole half-lives first, then apply the remaining fraction to the original mass.",
  },

  "chemistry:stoichiometry": {
    name: "Stoichiometry",
    rule: "Balance the equation, convert to moles, use the mole ratio, then convert back to the asked unit.",
    trap: "Using the mass ratio straight from the coefficients.",
    drill: "Write the balanced equation and underline the two substances the question connects.",
  },
  "chemistry:acids-bases": {
    name: "Acids, bases and titration",
    rule: "At equivalence, moles of H⁺ equal moles of OH⁻; pH = −log[H⁺].",
    trap: "Multiplying concentrations without converting both volumes to moles.",
    drill: "Calculate moles, not concentrations, at the endpoint and only then divide by the total volume.",
  },
  "chemistry:separation": {
    name: "Separation techniques",
    rule: "Choose the method from the physical property that differs: boiling point, solubility, particle size or magnetism.",
    trap: "Naming a technique before naming the property that makes it work.",
    drill: "State the property difference in one line, then choose the apparatus.",
  },
  "chemistry:rates-equilibrium": {
    name: "Rates and equilibrium",
    rule: "Rate depends on collision frequency; a catalyst changes rate, not the equilibrium position.",
    trap: "Saying a catalyst shifts equilibrium to the products.",
    drill: "Separate “how fast” from “how far” before answering.",
  },
  "chemistry:organic": {
    name: "Organic chemistry",
    rule: "Identify the functional group first; it decides the reaction and the product.",
    trap: "Applying alkane substitution to an alkene or an alcohol.",
    drill: "Circle the functional group and name the homologous series before predicting anything.",
  },
  "chemistry:atomic-structure": {
    name: "Atomic structure",
    rule: "Protons define the element, neutrons define the isotope, electrons define the charge.",
    trap: "Changing the proton number when only the neutron number changes.",
    drill: "Write proton, neutron and electron counts in a small table before answering.",
  },
  "chemistry:periodicity-bonding": {
    name: "Periodicity and bonding",
    rule: "Across a period, nuclear charge rises and atomic radius falls; bonding follows the electronegativity difference.",
    trap: "Confusing group number with period number.",
    drill: "Locate the element, then compare across its period and down its group.",
  },
  "chemistry:metals-nonmetals": {
    name: "Metals and non-metals",
    rule: "Metals lose electrons and non-metals gain them; displacement follows the reactivity series.",
    trap: "Assuming every metal reacts with cold water.",
    drill: "Check the reactivity series before predicting whether a displacement happens.",
  },
  "chemistry:redox-electrochem": {
    name: "Redox and electrochemistry",
    rule: "Oxidation loses electrons at the anode; reduction gains electrons at the cathode.",
    trap: "Reversing the anode and cathode in a cell diagram.",
    drill: "Assign oxidation numbers and write both half-equations before combining them.",
  },

  "biology:cell-structure": {
    name: "Cell structure",
    rule: "Structure follows function; the plasma membrane controls exchange, the wall only supports.",
    trap: "Treating the plant cell wall as the selectively permeable barrier.",
    drill: "Match every organelle in the diagram to one job in a sentence.",
  },
  "biology:cellular-processes": {
    name: "Cellular processes",
    rule: "Diffusion is passive; osmosis is water across a semi-permeable membrane; active transport needs energy.",
    trap: "Saying water moves towards the higher water potential.",
    drill: "Compare water potential on both sides before predicting the direction of movement.",
  },
  "biology:systems": {
    name: "Body systems",
    rule: "Follow the pathway: input → transport → exchange → output.",
    trap: "Mixing pulmonary and systemic circulation.",
    drill: "Trace one molecule from entry to exit and name every vessel or organ it meets.",
  },
  "biology:excretion-nerve": {
    name: "Excretion and nerves",
    rule: "The nephron filters, reabsorbs and secretes; nerve impulses are electrochemical, not electrical wires.",
    trap: "Assuming everything filtered at the glomerulus is excreted.",
    drill: "Draw the nephron and mark where glucose, water and ions return to the blood.",
  },
  "biology:genetics": {
    name: "Genetics",
    rule: "Separate the alleles into gametes, then combine them; a Punnett square gives expected ratios.",
    trap: "Writing a gamete with both alleles of a heterozygous parent.",
    drill: "Write each parent's possible gametes before drawing the square.",
    sim: "punnett-square",
  },
  "biology:reproduction": {
    name: "Reproduction",
    rule: "Meiosis halves the chromosome number; fertilisation restores the diploid number.",
    trap: "Confusing mitosis with the formation of gametes.",
    drill: "Track the chromosome number through meiosis I, meiosis II and fertilisation.",
    sim: "punnett-square",
  },
  "biology:ecology": {
    name: "Ecology",
    rule: "Energy flows and nutrients cycle; every trophic level loses usable energy.",
    trap: "Reversing the arrow direction in a food web or energy pyramid.",
    drill: "Label producers, consumers and decomposers, then trace one nutrient and one energy path.",
  },
  "biology:evolution": {
    name: "Evolution",
    rule: "Variation plus selection plus inheritance changes allele frequencies across generations.",
    trap: "Saying an individual evolves during its lifetime.",
    drill: "Name the selection pressure, the favoured trait and the evidence in the population.",
  },

  "mathematics:geometry": {
    name: "Geometry",
    rule: "Draw the diagram, mark equal angles and sides, then choose the theorem the markings support.",
    trap: "Assuming a line is a tangent, diameter or bisector without evidence.",
    drill: "Write the given and the goal on the diagram before adding any construction line.",
  },
  "mathematics:trigonometry": {
    name: "Trigonometry",
    rule: "Match the known and wanted sides to sine, cosine or tangent; use the inverse to recover an angle.",
    trap: "Choosing the ratio before labelling opposite, adjacent and hypotenuse.",
    drill: "Label the three sides from the angle you are using, then pick the ratio.",
  },
  "mathematics:quadratics": {
    name: "Quadratics",
    rule: "Factor, complete the square or use the formula; the discriminant says how many real roots exist.",
    trap: "Dropping the negative root without checking the context.",
    drill: "Compute b² − 4ac before solving so you know what to expect.",
  },
  "mathematics:calculus": {
    name: "Calculus",
    rule: "Differentiate for a rate, integrate for an accumulation; add the constant when the limits are absent.",
    trap: "Forgetting the chain rule or the constant of integration.",
    drill: "Write the inner function and its derivative before differentiating the whole expression.",
  },
  "mathematics:indices-logs": {
    name: "Indices and logarithms",
    rule: "Same base: add exponents when multiplying, subtract when dividing; log laws mirror index laws.",
    trap: "Multiplying powers instead of adding them.",
    drill: "Rewrite every root and fraction as a power before combining.",
  },
  "mathematics:statistics": {
    name: "Statistics",
    rule: "The mean is a balance point, the median is positional, and spread needs its own measure.",
    trap: "Using the mean of grouped data without class midpoints.",
    drill: "Write the class midpoints and frequencies before calculating any average.",
  },
  "mathematics:progressions": {
    name: "Progressions",
    rule: "An AP has a common difference; a GP has a common ratio. Use the nth-term and sum formulas for that structure.",
    trap: "Mixing n with n − 1 in the nth-term formula.",
    drill: "Write the first three terms and the common difference or ratio before choosing a formula.",
  },
  "mathematics:number-surds": {
    name: "Number and surds",
    rule: "Simplify surds before combining; rationalise a denominator by multiplying by its conjugate.",
    trap: "Adding surds by adding the numbers under the root.",
    drill: "Factor out the largest square factor, then collect like surds.",
  },

  "english:lexis-structure": {
    name: "Lexis and structure",
    rule: "Concord, tense and word class must agree with the logic of the whole sentence, not the nearest noun.",
    trap: "Matching the verb to the noun closest to it instead of the subject.",
    drill: "Underline the subject, then the verb, then read the sentence again.",
  },
  "english:oral-forms": {
    name: "Oral forms",
    rule: "Stress and intonation carry meaning; test consonant and vowel contrasts by sound, not spelling.",
    trap: "Confusing a silent letter with a different sound.",
    drill: "Say the pair aloud and mark the stressed syllable before choosing.",
  },
  "english:antonyms-synonyms": {
    name: "Antonyms and synonyms",
    rule: "Use the sentence's tone and register; a synonym must fit the same grammatical slot.",
    trap: "Choosing a word with the right meaning but the wrong connotation.",
    drill: "Replace the word, then reread the whole sentence for tone.",
  },
  "english:novel": {
    name: "The novel",
    rule: "Answer from evidence: character, setting, conflict and theme, not from a plot summary.",
    trap: "Retelling the story instead of answering the question asked.",
    drill: "Quote one detail and link it to the theme in a single sentence.",
  },
  "english:comprehension": {
    name: "Comprehension",
    rule: "Read the question first, locate the exact line, then paraphrase it in your own words.",
    trap: "Copying a whole sentence that contains the keyword but not the answer.",
    drill: "Underline the key word in the question before you scan the passage.",
  },

  "economics:policy": {
    name: "Economic policy",
    rule: "Policy changes incentives; trace the chain through price, output and welfare before judging it.",
    trap: "Stopping at the first effect and calling it the whole result.",
    drill: "Draw the before and after curves, then say who gains and who loses.",
    sim: "market-equilibrium",
  },
  "economics:macro-growth": {
    name: "Macroeconomic growth",
    rule: "Real growth is output over time; inflation is a change in the price level. Nominal figures mix the two.",
    trap: "Using nominal GDP as if it measured real growth.",
    drill: "Separate nominal from real before comparing two years.",
  },
  "economics:countries": {
    name: "Country studies",
    rule: "Compare structure: resources, institutions, trade and development indicators, not a single headline number.",
    trap: "Treating one country's policy as universal.",
    drill: "Name one similarity and one difference before evaluating the policy.",
  },
};

export function fieldKitFor(topicSlug: string): FieldKit | null {
  return FIELD_KITS[topicSlug] ?? null;
}
