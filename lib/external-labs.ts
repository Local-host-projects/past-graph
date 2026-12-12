/**
 * Link-only external labs.
 *
 * These are the best open resources we found for topics Past Graph does not
 * yet simulate in-house. They are deliberately NOT iframed or copied:
 * PhET, OpenStax, Khan Academy, GeoGebra and CK-12 are non-commercial
 * licences, and Past Graph has a paid premium shelf. Linking out with clear
 * attribution is the respectful, lawful use.
 *
 * Our own sims are original code and live in components/sims.
 */

import type { SourceRef } from "./content-sources";
import { SOURCES } from "./content-sources";

export type ExternalLab = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  url: string;
  source: SourceRef;
  blurb: string;
  bestFor: string;
};

const lab = (
  id: string,
  title: string,
  subject: string,
  topic: string,
  url: string,
  sourceId: string,
  blurb: string,
  bestFor: string
): ExternalLab => ({ id, title, subject, topic, url, source: SOURCES[sourceId], blurb, bestFor });

export const EXTERNAL_LABS: ExternalLab[] = [
  lab("phet-projectile", "Projectile Motion", "physics", "kinematics",
    "https://phet.colorado.edu/en/simulations/projectile-motion", "phet",
    "Fire objects at a target, then add air resistance and compare the trajectory.", "Vectors, range, drag"),
  lab("phet-circuit", "Circuit Construction Kit: DC", "physics", "electricity",
    "https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc", "phet",
    "Build series and parallel circuits with real meters and bulbs.", "Current, voltage, resistance"),
  lab("phet-waves", "Wave Interference", "physics", "waves-sound",
    "https://phet.colorado.edu/en/simulations/wave-interference", "phet",
    "Two sources, interference patterns, and a detector you can move.", "Superposition, diffraction"),
  lab("phet-ph", "pH Scale", "chemistry", "acids-bases",
    "https://phet.colorado.edu/en/simulations/ph-scale", "phet",
    "Dilute, concentrate and test everyday liquids against the pH scale.", "Strong vs weak acids"),
  lab("phet-balance", "Balancing Chemical Equations", "chemistry", "stoichiometry",
    "https://phet.colorado.edu/en/simulations/balancing-chemical-equations", "phet",
    "Balance atoms with a visual tally that refuses to lie.", "Conservation of mass"),
  lab("phet-atom", "Build an Atom", "chemistry", "atomic-structure",
    "https://phet.colorado.edu/en/simulations/build-an-atom", "phet",
    "Add protons, neutrons and electrons and watch the element change.", "Isotopes, ions, shells"),
  lab("phet-gene", "Gene Expression Essentials", "biology", "genetics",
    "https://phet.colorado.edu/en/simulations/gene-expression-essentials", "phet",
    "Transcribe and translate a gene, then regulate the output.", "Protein synthesis"),
  lab("phet-selection", "Natural Selection", "biology", "evolution",
    "https://phet.colorado.edu/en/simulations/natural-selection", "phet",
    "Change the environment and watch allele frequencies shift.", "Evolution, selection pressure"),
  lab("phet-plates", "Plate Tectonics", "geography", "geo-physical",
    "https://phet.colorado.edu/en/simulations/plate-tectonics", "phet",
    "Move plates, build mountains and open ocean basins.", "Folding, faulting, boundaries"),
  lab("phet-greenhouse", "Greenhouse Effect", "geography", "geo-climate",
    "https://phet.colorado.edu/en/simulations/greenhouse-effect", "phet",
    "A layer model of the atmosphere with a photon view.", "Energy balance, climate"),
  lab("phet-graph", "Graphing Lines", "mathematics", "coordinate-geometry",
    "https://phet.colorado.edu/en/simulations/graphing-lines", "phet",
    "Slope and intercept as physical handles, not formulas.", "Gradients, equations"),
  lab("phet-area", "Area Model Algebra", "mathematics", "algebra",
    "https://phet.colorado.edu/en/simulations/area-model-algebra", "phet",
    "Factor and expand by changing the rectangle.", "Quadratics, factors"),
  lab("openstax-gov", "American Government 3e", "government", "gov-institutions",
    "https://openstax.org/books/american-government-3e/pages/1-introduction", "openstax",
    "A rigorous comparative reference for institutions and constitutional ideas.", "Institution design"),
  lab("openstax-econ", "Principles of Economics 3e", "economics", "policy",
    "https://openstax.org/books/principles-economics-3e/pages/1-introduction", "openstax",
    "Clear chapters on demand, elasticity, market failure and macro policy.", "Graphs and policy chains"),
  lab("openstax-accounting", "Principles of Accounting", "accounting", "acc-double-entry",
    "https://openstax.org/books/principles-accounting-volume-1/pages/1-introduction", "openstax",
    "A full double-entry course with worked statements.", "Ledgers and final accounts"),
  lab("openstax-bio", "Biology 2e", "biology", "cell-structure",
    "https://openstax.org/books/biology-2e/pages/1-introduction", "openstax",
    "The reference text behind many of the biology explanations.", "Cells, genetics, ecology"),
  lab("khan-grammar", "Grammar", "english", "lexis-structure",
    "https://www.khanacademy.org/humanities/grammar", "khan",
    "Short, sharp lessons on syntax, punctuation and usage.", "Concord, tense, punctuation"),
  lab("khan-finance", "Finance & Capital Markets", "commerce", "com-finance",
    "https://www.khanacademy.org/economics-finance-domain/core-finance", "khan",
    "The vocabulary of capital, interest and risk.", "Business finance"),
  lab("geogebra-geometry", "Geometry", "mathematics", "geometry",
    "https://www.geogebra.org/geometry", "geogebra",
    "Construct, drag and measure; the classic dynamic geometry board.", "Circle theorems, loci"),
  lab("ck12-geo", "Earth Science", "geography", "geo-physical",
    "https://www.ck12.org/earth-science/", "ck12",
    "Short readings and practice on landforms, weather and climate.", "Physical geography"),
  lab("mit-physics", "Classical Mechanics", "physics", "dynamics",
    "https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/", "mit-ocw",
    "The full university treatment for students who want the deep structure.", "Forces, energy, momentum"),
];

export function externalLabsFor(subject?: string, topic?: string): ExternalLab[] {
  return EXTERNAL_LABS.filter((l) => (!subject || l.subject === subject) && (!topic || l.topic === topic));
}
