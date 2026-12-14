# Authored practice, 2025: Agricultural Science and Civic Education

**Status:** applied to the live question bank on 2026-12-14. This is wave 4 of
the eight-subject expansion (REQ-001, REQ-002). With this wave, every seeded
subject has a non-empty question bank.

## What was added

| Subject | Year | Questions | Topics | Free | Kind |
| --- | ---: | ---: | --- | ---: | --- |
| Agricultural Science | 2025 | 40 | 8 per topic across all five topics | 40 | single |
| Civic Education | 2025 | 40 | 8 per topic across all five topics | 40 | single |

The SQL source is `supabase/authored-2025-agric-civic.sql`. It is an idempotent
upsert on `(subject_slug, year, qnum)`, so re-running it updates the same 80
rows rather than creating duplicates.

Key and topic balance, read back from the live database:

| Subject | A | B | C | D | Topic split |
| --- | ---: | ---: | ---: | ---: | --- |
| Agricultural Science | 10 | 10 | 10 | 10 | 8 soil, 8 crops, 8 livestock, 8 farm economics, 8 extension |
| Civic Education | 10 | 10 | 10 | 10 | 8 citizenship, 8 rights, 8 democracy, 8 values, 8 public health |

## Provenance

These are **original Past Graph practice items authored for this bank**, not
verbatim JAMB questions. No official paper, marking scheme or third-party
question text was copied, and no question is labelled as a past question. The
explanations are written from standard senior-secondary curriculum content.

- Agricultural Science items cover soil texture, pH and conservation; crop
  germination, spacing, rotation and storage; ruminant digestion, breeding,
  health and housing; farm records, costs, revenue and marketing; and extension
  methods, cooperatives and rural credit.
- Civic Education items cover citizenship and civic duties; human rights, the
  UDHR and the rule of law; democracy, elections and accountability; national
  values and integrity; and public health, first aid and road safety.
- Civic items describe Nigerian constitutional and legal principles at
  curriculum level. They do not offer legal advice or take a position on
  contested partisan questions.

## Review and validation

- Every item has exactly four distinct options, one key, a topic, a year, a
  question number and an explanation.
- A second pass over the generated key-and-explanation sheet checked each stored
  answer against its explanation. This is an internal editorial review, not an
  external examiner sign-off.
- Automated checks confirmed 40 rows per subject, eight rows per topic, ten rows
  per key label, question numbers 1–40 and no duplicate stems.
- The live REST read-back after the upsert returned 40 Agric rows and 40 Civic
  rows for 2025, with the same topic and key distribution and no structural
  problems.
- All 80 rows are free because the schema generates `is_free` from
  `year >= 2021`. Each topic therefore has free samples in this paper.

## Limits and next work

- These are 2025 practice papers only. They do not give either subject a
  2000–2025 year matrix; that remains open for all eight newer subjects.
- The papers are objective single-answer practice. They are not a complete
  practical agriculture scheme and do not replace the practical component of
  the curriculum.
- Coverage now reports 4,462 questions across all fourteen subjects, with no
  subject empty and all 83 topics carrying connected content. Three science
  topics (`biology/systems`, `chemistry/acids-bases`, `physics/work-energy`)
  still have no questions. Removing the zero-question subject gap does not prove
  that every official year or paper is present.
- The rebuilt subject pages still need a browser smoke test: open each new
  paper, answer one question, read the explanation, and confirm the `SOON`
  badge is gone where a paper is available.

## Reapply

Run the SQL in the Supabase SQL editor, or send the same rows through the REST
`questions` endpoint with the service role and
`on_conflict=subject_slug,year,qnum`. Then re-run `node scripts/coverage.mjs
--no-write` and confirm both subjects show 40 questions.
