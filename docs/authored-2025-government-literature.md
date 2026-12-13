# Authored practice, 2025: Government and Literature in English

**Status:** applied to the live question bank on 2026-12-13. This is wave 1 of
the eight-subject expansion (REQ-001, REQ-002, REQ-013).

## What was added

| Subject | Year | Questions | Topics | Free | Kind |
| --- | ---: | ---: | --- | ---: | --- |
| Government | 2025 | 40 | 8 per topic across all five topics | 40 | single |
| Literature in English | 2025 | 40 | 8 per topic across all five topics | 40 | single |

The SQL source is `supabase/authored-2025-government-literature.sql`. It is an
idempotent upsert on `(subject_slug, year, qnum)`, so re-running it updates the
same 80 rows rather than creating duplicates.

Key and topic balance, read back from the live database:

| Subject | A | B | C | D | Topic split |
| --- | ---: | ---: | ---: | ---: | --- |
| Government | 10 | 10 | 10 | 10 | 8 constitution, 8 federalism, 8 institutions, 8 elections, 8 foreign policy |
| Literature | 10 | 10 | 10 | 10 | 8 drama, 8 poetry, 8 prose, 8 devices, 8 African/oral |

## Provenance

These are **original Past Graph practice items authored for this bank**, not
verbatim JAMB questions. No official paper, marking scheme or third-party
question text was copied, and no question is labelled as a past question. The
explanations are written from standard senior-secondary curriculum content
(constitutional law and Nigerian government; drama, poetry, prose, literary
devices and African oral literature).

This matters because the existing six-subject bank is reconstructed practice
with era notes, not a claim that every official paper is present. The same
honesty applies here: a 2025 authored paper is a working practice paper, not a
recovered 2025 examination.

## Review and validation

- Every item has exactly four distinct options, one key, a topic, a year, a
  question number and an explanation.
- A second pass over the generated key-and-explanation sheet checked each stored
  answer against its explanation. This is an internal editorial review, not an
  external examiner sign-off.
- Automated checks confirmed 40 rows per subject, eight rows per topic, ten rows
  per key label, question numbers 1–40 and no duplicate stems.
- The live REST read-back after the upsert returned 40 Government rows and 40
  Literature rows for 2025, with the same topic and key distribution.
- All 80 rows are free because the schema generates `is_free` from
  `year >= 2021`. Each topic therefore has free samples in this paper.

## Limits and next work

- These are 2025 practice papers only. They do not give either subject a
  2000–2025 year matrix; that remains open.
- The Literature questions test genre, technique and oral tradition. They do not
  claim to cover a prescribed 2026/2027 set text. Set-text questions wait for a
  confirmed official prescription and licence-safe notes.
- The Literature notes in `lib/literature.ts` are not yet linked from the
  Literature subject page or club. That connection is still open.
- The remaining six zero-question subjects are Accounting, Commerce, Geography,
  CRS, Agric and Civic. Each needs its own 40-item paper, review and live
  read-back before its `SOON` badge can be removed.
- A browser smoke test that opens the new practice papers, answers one question
  and reads the explanation still needs to run once the UI is rebuilt.

## Reapply

Run the SQL in the Supabase SQL editor, or send the same rows through the REST
`questions` endpoint with the service role and
`on_conflict=subject_slug,year,qnum`. Then re-run `node scripts/coverage.mjs
--no-write` and confirm both subjects show 40 questions.
