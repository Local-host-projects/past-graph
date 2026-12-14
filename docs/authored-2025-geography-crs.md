# Authored practice, 2025: Geography and Christian Religious Studies

**Status:** applied to the live question bank on 2026-12-14. This is wave 3 of
the eight-subject expansion (REQ-001, REQ-002).

## What was added

| Subject | Year | Questions | Topics | Free | Kind |
| --- | ---: | ---: | --- | ---: | --- |
| Geography | 2025 | 40 | 8 per topic across all five topics | 40 | single |
| Christian Religious Studies | 2025 | 40 | 8 per topic across all five topics | 40 | single |

The SQL source is `supabase/authored-2025-geography-crs.sql`. It is an
idempotent upsert on `(subject_slug, year, qnum)`, so re-running it updates the
same 80 rows rather than creating duplicates.

Key and topic balance, read back from the live database:

| Subject | A | B | C | D | Topic split |
| --- | ---: | ---: | ---: | ---: | --- |
| Geography | 10 | 10 | 10 | 10 | 8 map work, 8 physical, 8 climate, 8 population, 8 economic |
| CRS | 10 | 10 | 10 | 10 | 8 Old Testament, 8 New Testament, 8 ethics, 8 African tradition, 8 church history |

## Provenance

These are **original Past Graph practice items authored for this bank**, not
verbatim JAMB questions. No official paper, marking scheme or third-party
question text was copied, and no question is labelled as a past question. The
explanations are written from standard senior-secondary curriculum content.

- Geography items cover scale and map interpretation, plate tectonics and
  landforms, climate and vegetation, population and settlement, and economic
  geography.
- CRS items cover Old Testament covenant and prophecy, the Gospels and early
  church, Christian ethics, African Traditional Religion, and selected church
  history. They are broad curriculum questions, not a denominational catechism.
- Bible references and historical dates are stated only where they are standard
  and uncontested. The paper does not claim to cover every passage or every
  tradition in the syllabus.

## Review and validation

- Every item has exactly four distinct options, one key, a topic, a year, a
  question number and an explanation.
- A second pass over the generated key-and-explanation sheet checked each stored
  answer against its explanation. This is an internal editorial review, not an
  external examiner or church-authority sign-off.
- Automated checks confirmed 40 rows per subject, eight rows per topic, ten rows
  per key label, question numbers 1–40 and no duplicate stems.
- The live REST read-back after the upsert returned 40 Geography rows and 40 CRS
  rows for 2025, with the same topic and key distribution and no structural
  problems.
- All 80 rows are free because the schema generates `is_free` from
  `year >= 2021`. Each topic therefore has free samples in this paper.

## Limits and next work

- These are 2025 practice papers only. They do not give either subject a
  2000–2025 year matrix; that remains open.
- CRS is a broad subject with denominational differences. The paper stays with
  widely taught, curriculum-level material and does not claim to settle
  disputed doctrine.
- The remaining two zero-question subjects are Agric and Civic. Each needs its
  own 40-item paper, review and live read-back before its `SOON` badge can be
  removed.
- A browser smoke test that opens the new practice papers, answers one question
  and reads the explanation still needs to run once the UI is rebuilt.

## Reapply

Run the SQL in the Supabase SQL editor, or send the same rows through the REST
`questions` endpoint with the service role and
`on_conflict=subject_slug,year,qnum`. Then re-run `node scripts/coverage.mjs
--no-write` and confirm both subjects show 40 questions.
