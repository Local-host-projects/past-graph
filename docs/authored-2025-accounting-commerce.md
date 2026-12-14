# Authored practice, 2025: Financial Accounting and Commerce

**Status:** applied to the live question bank on 2026-12-14. This is wave 2 of
the eight-subject expansion (REQ-001, REQ-002).

## What was added

| Subject | Year | Questions | Topics | Free | Kind |
| --- | ---: | ---: | --- | ---: | --- |
| Financial Accounting | 2025 | 40 | 8 per topic across all five topics | 40 | single |
| Commerce | 2025 | 40 | 8 per topic across all five topics | 40 | single |

The SQL source is `supabase/authored-2025-accounting-commerce.sql`. It is an
idempotent upsert on `(subject_slug, year, qnum)`, so re-running it updates the
same 80 rows rather than creating duplicates.

Key and topic balance, read back from the live database:

| Subject | A | B | C | D | Topic split |
| --- | ---: | ---: | ---: | ---: | --- |
| Financial Accounting | 10 | 10 | 10 | 10 | 8 double entry, 8 final accounts, 8 partnership, 8 cost, 8 public sector |
| Commerce | 10 | 10 | 10 | 10 | 8 trade, 8 business units, 8 finance, 8 insurance, 8 marketing |

## Provenance

These are **original Past Graph practice items authored for this bank**, not
verbatim JAMB questions. No official paper, marking scheme or third-party
question text was copied, and no question is labelled as a past question. The
explanations are written from standard senior-secondary curriculum content:
double entry and final accounts, partnership and cost accounting, public-sector
accounting; trade, business units, business finance, insurance and marketing.

The Accounting items are objective single-answer questions. They do not claim to
be a complete ledger-construction paper or a full financial-statement
preparation exercise. The Commerce items are objective theory questions; they do
not claim to reproduce a particular examination paper.

## Review and validation

- Every item has exactly four distinct options, one key, a topic, a year, a
  question number and an explanation.
- A second pass over the generated key-and-explanation sheet checked each stored
  answer against its explanation. This is an internal editorial review, not an
  external examiner sign-off.
- Automated checks confirmed 40 rows per subject, eight rows per topic, ten rows
  per key label, question numbers 1–40 and no duplicate stems.
- The live REST read-back after the upsert returned 40 Accounting rows and 40
  Commerce rows for 2025, with the same topic and key distribution and no
  structural problems.
- All 80 rows are free because the schema generates `is_free` from
  `year >= 2021`. Each topic therefore has free samples in this paper.

## Limits and next work

- These are 2025 practice papers only. They do not give either subject a
  2000–2025 year matrix; that remains open.
- The Accounting paper does not include multi-step ledger or statement
  construction items. Those would be a separate constructive-question wave.
- The remaining four zero-question subjects are Geography, CRS, Agric and Civic.
  Each needs its own 40-item paper, review and live read-back before its `SOON`
  badge can be removed.
- A browser smoke test that opens the new practice papers, answers one question
  and reads the explanation still needs to run once the UI is rebuilt.

## Reapply

Run the SQL in the Supabase SQL editor, or send the same rows through the REST
`questions` endpoint with the service role and
`on_conflict=subject_slug,year,qnum`. Then re-run `node scripts/coverage.mjs
--no-write` and confirm both subjects show 40 questions.
