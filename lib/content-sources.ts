/**
 * Source register.
 *
 * The rule for this catalogue:
 *   - ADAPT  only material whose licence allows commercial reuse (CC BY,
 *            CC BY-SA, public domain, official public texts).
 *   - LINK   to world-class material that is non-commercial (PhET, OpenStax,
 *            Khan Academy, GeoGebra, CK-12) without copying or embedding it.
 *   - NEVER  reproduce a JAMB paper as if it were an official paper. Questions
 *            are reconstructed/UTME-style and the footer says so.
 *
 * Every adapted article carries a visible source strip. Every external lab
 * opens at the original site with the licence named on the card.
 */

export type SourceUse = "adapted" | "data" | "reference" | "external";

export type SourceRef = {
  id: string;
  name: string;
  url: string;
  licence: string;
  licenceUrl?: string;
  use: SourceUse;
  note?: string;
};

export const SOURCES: Record<string, SourceRef> = {
  "constitution-ng": {
    id: "constitution-ng",
    name: "Constitution of the Federal Republic of Nigeria, 1999",
    url: "https://www.placng.org/lawsofnigeria/laws/C23.pdf",
    licence: "Official public text",
    use: "reference",
    note: "Section numbers and institutional facts checked against the consolidated text.",
  },
  "inec": {
    id: "inec",
    name: "Independent National Electoral Commission (INEC)",
    url: "https://www.inecnigeria.org/",
    licence: "Official public information",
    use: "reference",
  },
  "world-bank": {
    id: "world-bank",
    name: "World Bank Open Data",
    url: "https://data.worldbank.org/",
    licence: "CC BY 4.0",
    licenceUrl: "https://datacatalog.worldbank.org/public-licenses",
    use: "data",
    note: "Figures are rounded and used as teaching illustrations, not as live statistics.",
  },
  "our-world-in-data": {
    id: "our-world-in-data",
    name: "Our World in Data",
    url: "https://ourworldindata.org/",
    licence: "CC BY 4.0",
    licenceUrl: "https://ourworldindata.org/license",
    use: "data",
  },
  "noaa": {
    id: "noaa",
    name: "NOAA / National Weather Service",
    url: "https://www.noaa.gov/",
    licence: "Public domain (US Government)",
    use: "reference",
  },
  "usgs": {
    id: "usgs",
    name: "USGS Water Science School",
    url: "https://www.usgs.gov/special-topics/water-science-school",
    licence: "Public domain (US Government)",
    use: "reference",
  },
  "nasa": {
    id: "nasa",
    name: "NASA Earth Observatory",
    url: "https://earthobservatory.nasa.gov/",
    licence: "Public domain (US Government)",
    use: "reference",
  },
  "usda": {
    id: "usda",
    name: "USDA National Agricultural Library",
    url: "https://www.nal.usda.gov/",
    licence: "Public domain (US Government)",
    use: "reference",
  },
  "un-udhr": {
    id: "un-udhr",
    name: "Universal Declaration of Human Rights",
    url: "https://www.un.org/en/about-us/universal-declaration-of-human-rights",
    licence: "UN official document",
    use: "reference",
  },
  "gutenberg": {
    id: "gutenberg",
    name: "Project Gutenberg",
    url: "https://www.gutenberg.org/",
    licence: "Public domain (where stated)",
    use: "adapted",
    note: "Public-domain poems and plays used for close-reading exercises; each text keeps its Gutenberg record link.",
  },
  "african-storybook": {
    id: "african-storybook",
    name: "African Storybook (Saide)",
    url: "https://www.africanstorybook.org/",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    use: "adapted",
    note: "Used as a model for oral-tradition and picture-story analysis; no story text is reproduced here.",
  },
  "web-bible": {
    id: "web-bible",
    name: "World English Bible",
    url: "https://ebible.org/web/",
    licence: "Public domain",
    use: "adapted",
    note: "Scripture references are paraphrased or quoted briefly from a public-domain translation.",
  },
  "jamb": {
    id: "jamb",
    name: "JAMB UTME brochure and syllabus",
    url: "https://www.jamb.gov.ng/",
    licence: "Official examination body",
    use: "reference",
    note: "Topic scope follows the published syllabus; questions here are reconstructed UTME-style items, not leaked papers.",
  },
  "phet": {
    id: "phet",
    name: "PhET Interactive Simulations, University of Colorado Boulder",
    url: "https://phet.colorado.edu/",
    licence: "CC BY-NC 4.0 — link only",
    licenceUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
    use: "external",
    note: "Excellent, but non-commercial. Past Graph links out; it does not embed or rebrand PhET.",
  },
  "openstax": {
    id: "openstax",
    name: "OpenStax, Rice University",
    url: "https://openstax.org/",
    licence: "CC BY-NC-SA 4.0 — link only",
    licenceUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    use: "external",
    note: "Link-only because the current licence is non-commercial.",
  },
  "khan": {
    id: "khan",
    name: "Khan Academy",
    url: "https://www.khanacademy.org/",
    licence: "CC BY-NC-SA — link only",
    licenceUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    use: "external",
  },
  "geogebra": {
    id: "geogebra",
    name: "GeoGebra",
    url: "https://www.geogebra.org/",
    licence: "Non-commercial — link only",
    licenceUrl: "https://www.geogebra.org/license",
    use: "external",
  },
  "ck12": {
    id: "ck12",
    name: "CK-12 Foundation",
    url: "https://www.ck12.org/",
    licence: "CC BY-NC — link only",
    licenceUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
    use: "external",
  },
  "mit-ocw": {
    id: "mit-ocw",
    name: "MIT OpenCourseWare",
    url: "https://ocw.mit.edu/",
    licence: "CC BY-NC-SA 4.0 — link only",
    licenceUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    use: "external",
  },
};

const ARTICLE_SOURCE_IDS: Record<string, string[]> = {
  "bill-to-law-nigeria": ["constitution-ng", "inec", "jamb"],
  "federalism-nigeria-balance": ["constitution-ng", "world-bank", "jamb"],
  "read-a-poem-without-fear": ["gutenberg", "jamb"],
  "devices-that-carry-meaning": ["gutenberg", "african-storybook", "jamb"],
  "map-scale-and-gradient": ["usgs", "jamb"],
  "why-nigeria-has-two-seasons": ["noaa", "nasa", "jamb"],
  "producer-to-consumer": ["world-bank", "jamb"],
  "insurance-economics-of-risk": ["world-bank", "jamb"],
  "accounting-equation-story": ["jamb"],
  "trial-balance-to-final-accounts": ["jamb"],
  "soil-is-a-living-system": ["usda", "world-bank", "jamb"],
  "crop-rotation-business": ["usda", "world-bank", "jamb"],
  "covenant-thread-bible": ["web-bible", "jamb"],
  "good-samaritan-context": ["web-bible", "jamb"],
  "rights-come-with-limits": ["un-udhr", "constitution-ng", "jamb"],
  "spot-manipulation-public-life": ["un-udhr", "world-bank", "jamb"],
};

const SIM_SOURCE_IDS: Record<string, string[]> = {
  "titration-lab": ["jamb"],
  "cell-explorer": ["jamb"],
  "circuit-lab": ["jamb"],
  "contour-lab": ["usgs", "noaa", "jamb"],
  "bill-to-law": ["constitution-ng", "inec", "jamb"],
  "ledger-lab": ["jamb"],
  "farm-lab": ["usda", "world-bank", "jamb"],
  "poetry-lab": ["gutenberg", "jamb"],
  "rights-court": ["un-udhr", "constitution-ng", "jamb"],
  "parable-map": ["web-bible", "jamb"],
  "trade-route": ["world-bank", "jamb"],
  "snells-law": ["jamb"],
  "punnett-inheritance": ["jamb"],
  "market-equilibrium": ["jamb"],
};

export function sourcesForArticle(slug: string): SourceRef[] {
  return (ARTICLE_SOURCE_IDS[slug] ?? []).map((id) => SOURCES[id]).filter(Boolean);
}

export function sourcesForSim(slug: string): SourceRef[] {
  return (SIM_SOURCE_IDS[slug] ?? []).map((id) => SOURCES[id]).filter(Boolean);
}

export function sourceById(id: string): SourceRef | undefined {
  return SOURCES[id];
}
