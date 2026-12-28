# Question-kind research note — 2026-12-26

**Purpose:** check how public past-question projects and open textbooks structure
multi-step, role-play and practical questions, so the Past Graph bank and the
feed's interactive extras cover realistic kinds. This is inspiration only: no
question text, options, figures or explanations were copied from any source
below, and none of them is cited as an official JAMB, WAEC or NECO paper.

## What was searched

- GitHub repository search API, `q=JAMB past questions`, 10 per page
  (`https://api.github.com/search/repositories?q=JAMB+past+questions&per_page=10`):
  HTTP 200, `total_count: 66`, fetched 2026-12-26.
- GitHub repository search API, `q=WAEC past questions`, 10 per page
  (`https://api.github.com/search/repositories?q=WAEC+past+questions&per_page=10`):
  HTTP 200, `total_count: 48`, fetched 2026-12-26.
- Web search was unavailable on this date (provider returned HTTP 402), so no
  search-engine claims are made.
- GitHub contents API calls for two repositories failed with a transport error
  after the searches above; only the metadata returned by the search API is
  recorded.

## Repositories returned by the searches (metadata as returned)

| Repository | Description in API | Language | License | Last push |
| --- | --- | --- | --- | --- |
| `Japhethca/past-questions-api` | Jamb/PUME past questions API | Python | MIT | 2018-06-20 |
| `lahan-xyz/jamb-past-questions` | Get JAMB past questions & answers in real time | JavaScript | MIT | 2026-08-08 |
| `Ozaveshe-Abdul/jamb-past-questions` | (no description) | Python | MIT | 2026-02-03 |
| `croniesng/Sdashapi` | The #1 Nigerian Past Questions API - JAMB, WAEC, NECO, Post-UTME, Universities and GSTs | — | Other | 2026-07-04 |
| `UniterInovar/WAEC-NECO-JAMB-IGCSE-past-questions` | (no description) | Python | none listed | 2026-02-20 |
| `Tajudeen001-security/JAMB-WAEC-NECO-Prep` | Android CBT practice app for JAMB (UTME), WAEC (WASSCE) and NECO exams ... Powered by ALOC past questions API | Dart | none listed | 2026-09-01 |
| `apreezofficial/beceyy-prep` | desktop and mobile app for bece (junior waec) preparation ... | Kotlin | none listed | 2026-12-18 |

READMEs fetched:
- `https://raw.githubusercontent.com/lahan-xyz/jamb-past-questions/main/README.md`
  returned only the repository tagline (no schema or data files documented).
- `https://raw.githubusercontent.com/Japhethca/past-questions-api/develop/README.md`
  returned one line: "Provides API endpoints for users/students to get exam past
  questions for Jamb/PUME."

No data files were downloaded or imported from these repositories, and no
repository above is described on Past Graph as an official source.

## Open textbook structure check

- OpenStax, *Chemistry 2e*, section 4.5 "Quantitative Chemical Analysis"
  (`https://openstax.org/books/chemistry-2e/pages/4-5-quantitative-chemical-analysis`),
  fetched 2026-12-26. The worked titration examples decompose into: convert the
  titrant volume to moles, apply the balanced-equation mole ratio, then compute
  the analyte concentration; gravimetric examples add mass-to-mole and
  mole-to-mass legs and a final percentage. That ordering is the same one used
  by Past Graph's titration multi-step questions (`moles -> ratio -> answer`).
  OpenStax content is CC BY-NC-SA 4.0 and its page states it may not be ingested
  into generative AI offerings; therefore nothing from the page was copied or
  ingested beyond reading this structural pattern.

## What was authored locally (after this check)

- Bank: 5,277 questions, all complete, kinds `single` 4,914, `multi` 349,
  `blanks` 14 (14 blanks added on 2026-12-26 across 6 subjects).
- Multi-step interactive trails: 12 items, 49 stages, 147 options across six
  artefact kinds (equation, timeline, essay, algorithm, ledger,
  national-income). Audit: `.temp/static-extras-audit.json`.
- Branching role-play worlds: 5 scenarios, 32 nodes, 18 outcomes; every node
  reachable from its start, every non-ending node has real choices, every
  ending resolves to an authored outcome.
- Live 3D reactions: 2 items, 5 stages each (blueprint plus four build stages).
- Simulation lab cards: 6 kinds (projectile, wave, ohm, punnett, demand, snell).

All of the above are original Past Graph material. Where year labels appear on
bank questions they come from the existing bank metadata; no official paper
was claimed or fabricated for years without one.
