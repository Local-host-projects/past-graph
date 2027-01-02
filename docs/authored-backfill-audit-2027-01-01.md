# Question bank audit — 2027-01-01

Read-only audit of the live Supabase `questions` table plus the committed authored modules in `scripts/authored-years/`.

## Verdict

- Live questions: **12070** across **14** subjects and **280** topics.
- Kinds: **single** 11544, **multi** 511, **blanks** 15; multi-step questions carry **1947** steps.
- Authored expansion: **5850** rows planned, **5430** matched live, **420** pending live import.
- Live schema checks: **PASS**; authored pack live-match checks: **PASS** (420 row(s) still pending).
- Subject × year coverage: **14 missing cell(s)**.
- Authored years: every year has ≥30 rows, ≥11 distinct topics, ≥7 items per answer letter, and ≥5 items per difficulty level.

Authored rows are **original Past Graph practice questions** (derived from this bank's authored single-step items and written as descriptions, contextualised items and peer-answer drills). They are not verbatim JAMB papers and do not claim to be.

## Authored rows pending live import

420 authored rows are not yet live. Re-run `node scripts/apply-authored-years.mjs --go` after applying `supabase/upgrade-year-2026.sql` to the live project.

| Subject | Pending rows | Years (count) |
|---|---:|---|
| Financial Accounting | 30 | 2026 (30) |
| Agricultural Science | 30 | 2026 (30) |
| Biology | 30 | 2026 (30) |
| Chemistry | 30 | 2026 (30) |
| Civic Education | 30 | 2026 (30) |
| Commerce | 30 | 2026 (30) |
| Christian Religious Studies | 30 | 2026 (30) |
| Economics | 30 | 2026 (30) |
| English Language | 30 | 2026 (30) |
| Geography | 30 | 2026 (30) |
| Government | 30 | 2026 (30) |
| Literature in English | 30 | 2026 (30) |
| Mathematics | 30 | 2026 (30) |
| Physics | 30 | 2026 (30) |

## Subject × year matrix (live question counts)

| Subject | 00 | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | Total | Min |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Financial Accounting | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 34 | 34 | 34 | 34 | 33 | 101 | 0 | 870 | 0 |
| Agricultural Science | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 36 | 35 | 35 | 35 | 35 | 101 | 0 | 877 | 0 |
| Biology | 32 | 32 | 32 | 32 | 32 | 32 | 31 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 83 | 0 | 871 | 0 |
| Chemistry | 32 | 32 | 32 | 31 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 32 | 31 | 31 | 31 | 31 | 31 | 31 | 77 | 0 | 870 | 0 |
| Civic Education | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 34 | 34 | 34 | 34 | 33 | 101 | 0 | 870 | 0 |
| Commerce | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 35 | 35 | 35 | 35 | 34 | 101 | 0 | 875 | 0 |
| Christian Religious Studies | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 34 | 33 | 33 | 33 | 33 | 101 | 0 | 867 | 0 |
| Economics | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 20 | 20 | 20 | 20 | 97 | 0 | 807 | 0 |
| English Language | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 93 | 0 | 843 | 0 |
| Geography | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 35 | 35 | 35 | 34 | 34 | 101 | 0 | 874 | 0 |
| Government | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 34 | 34 | 34 | 34 | 33 | 104 | 0 | 873 | 0 |
| Literature in English | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 30 | 34 | 33 | 33 | 33 | 33 | 101 | 0 | 867 | 0 |
| Mathematics | 32 | 32 | 32 | 31 | 31 | 32 | 32 | 32 | 32 | 32 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 81 | 0 | 864 | 0 |
| Physics | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 31 | 30 | 30 | 30 | 30 | 30 | 30 | 73 | 0 | 842 | 0 |

Cells below 30 questions (pre-existing Economics 2021–2024 papers): economics 2021=20, economics 2022=20, economics 2023=20, economics 2024=20.

## Authored expansion by subject

| Subject | Pack rows | Live | Years | Topics | Min topics/yr | Key min/yr | Families (def/p1/p2/match) |
|---|---:|---:|---:|---:|---:|---:|---|
| Financial Accounting | 630 | 600 | 21 | 20 | 14 | 7 | 229/138/104/159 |
| Agricultural Science | 630 | 600 | 21 | 20 | 14 | 7 | 224/140/110/156 |
| Biology | 30 | 0 | 1 | 20 | 20 | 7 | 20/8/0/2 |
| Chemistry | 30 | 0 | 1 | 20 | 20 | 7 | 20/9/0/1 |
| Civic Education | 630 | 600 | 21 | 20 | 14 | 7 | 233/139/100/158 |
| Commerce | 630 | 600 | 21 | 20 | 13 | 7 | 225/143/107/155 |
| Christian Religious Studies | 630 | 600 | 21 | 20 | 15 | 7 | 237/140/91/162 |
| Economics | 660 | 630 | 22 | 20 | 12 | 7 | 160/141/140/219 |
| English Language | 30 | 0 | 1 | 20 | 20 | 7 | 20/6/1/3 |
| Geography | 630 | 600 | 21 | 20 | 15 | 7 | 237/141/94/158 |
| Government | 630 | 600 | 21 | 20 | 15 | 7 | 228/141/107/154 |
| Literature in English | 630 | 600 | 21 | 20 | 11 | 7 | 215/147/124/144 |
| Mathematics | 30 | 0 | 1 | 20 | 20 | 7 | 20/8/0/2 |
| Physics | 30 | 0 | 1 | 20 | 20 | 7 | 20/10/0/0 |

Pack totals by family: def 2088, p2 978, p1 1311, match 1473.

## Topic coverage

Every canonical topic is covered in the live bank. Back-filled authored years also cover all 20 canonical topics per subject overall (≥6 distinct topics in each authored year).

| Subject | Canonical topics | Live topics | Authored topics | Missing live |
|---|---:|---:|---:|---|
| Financial Accounting | 20 | 20 | 20 | — |
| Agricultural Science | 20 | 20 | 20 | — |
| Biology | 20 | 20 | 20 | — |
| Chemistry | 20 | 20 | 20 | — |
| Civic Education | 20 | 20 | 20 | — |
| Commerce | 20 | 20 | 20 | — |
| Christian Religious Studies | 20 | 20 | 20 | — |
| Economics | 20 | 20 | 20 | — |
| English Language | 20 | 20 | 20 | — |
| Geography | 20 | 20 | 20 | — |
| Government | 20 | 20 | 20 | — |
| Literature in English | 20 | 20 | 20 | — |
| Mathematics | 20 | 20 | 20 | — |
| Physics | 20 | 20 | 20 | — |

## Multi-step and blanks integrity

- Multi-step rows: 511; total steps: 1947; step kinds: math=1038, text=864, scene=45.
- Steps without an authored distractor list (`wrong` optional): 1061.
- Blanks rows: 15 (token-tray and diagram-label items); every answer label resolves into the option tray.
- All single-step rows have exactly four labelled options A–D, a valid answer label, a non-empty stem and explanation, and matching generated `is_free`.

## Baseline observations (pre-existing, not introduced by the expansion)

- Duplicate exact subject+stem groups in the live bank: 53; none contain any authored row (0 authored-involved groups).
  The 53 pre-existing groups are listed below; they are older reconstructed/resource overlaps and were left untouched.

| Subject | Stem | Occurrences |
|---|---|---|
| accounting | A suspense account is opened when | 2023#6, 2025#6 |
| agric | Agricultural extension is best described as | 2021#7, 2025#33 |
| agric | Integrated Pest Management (IPM) combines | 2023#26, 2025#66 |
| biology | The chamber of the mammalian heart that pumps blood into the aorta is the | 2000#10, 2009#9 |
| biology | The largest artery in the human body is the | 2004#34, 2012#34 |
| biology | Which of the following is a biotic factor in an ecosystem? | 2005#12, 2020#27 |
| biology | The structural and functional unit of the mammalian kidney is the | 2006#16, 2010#16 |
| biology | In a flowering plant, pollen grains are produced in the | 2007#15, 2013#14 |
| chemistry | The oxidation number of sulphur in tetraoxosulphate(VI) acid, H₂SO₄, is | 2000#14, 2007#9, 2009#15 |
| chemistry | The number of moles in 9.8 g of tetraoxosulphate(VI) acid, H₂SO₄ (M = 98 g mol⁻¹), is | 2002#12, 2011#13 |
| chemistry | A mixture of iron filings and powdered sulphur is best separated by | 2003#19, 2012#33 |
| chemistry | The IUPAC name of CH₃CH₂CH₂OH is | 2006#37, 2009#18 |
| chemistry | The general molecular formula of the alkynes is | 2007#27, 2015#18 |
| chemistry | Which of the following oxides is amphoteric? | 2013#23, 2017#18 |
| chemistry | Which of the following changes will DECREASE the rate of reaction between marble chips and dilute HC | 2023#17, 2025#17 |
| civic | Human rights are | 2023#7, 2025#9 |
| english | In some two-syllable words the stress shifts according to the part of speech. Which option is stress | 2000#13, 2000#30, 2001#13, 2001#26, 2002#13, 2002#26, 2003#13, 2003#26, 2004#13, 2004#30, 2005#13, 2005#26, 2006#13, 2006#26, 2007#13, 2007#26, 2008#13, 2008#30 |
| english | Fill each gap with the most appropriate option: A number of students ___ absent from the excursion. | 2000#15, 2001#10 |
| english | Choose the option in which the two words have the same vowel sound. | 2000#33, 2001#35, 2002#35 |
| english | Which of these words is stressed on its second syllable? | 2004#2, 2016#33 |
| english | Which of these words is stressed on its first syllable? | 2012#30, 2014#31, 2015#34 |
| english | Choose the word whose primary stress differs in position from the others. | 2012#38, 2013#37, 2014#37 |
| english | Which word is stressed on the FIRST syllable? | 2017#30, 2020#34, 2022#33 |
| english | Which word is stressed on its SECOND syllable? | 2019#31, 2023#33, 2025#33 |
| government | The first military coup in Nigeria took place in | 2021#24, 2025#73 |
| government | The Economic Community of West African States (ECOWAS) was established in | 2022#2, 2025#35 |
| government | Universal adult suffrage means that | 2023#4, 2025#71 |
| literature | An omniscient narrator is one who | 2020#8, 2025#65 |
| literature | A subplot is | 2020#13, 2025#56 |
| literature | A refrain is | 2020#15, 2025#15 |
| … | 23 more groups | |

- Answer-key balance warnings on older rows (min <3 of a letter): 6
  - commerce 2022: single keys A-D=8/2/9/11
  - economics 2021: single keys A-D=1/18/1/0
  - economics 2022: single keys A-D=2/17/0/1
  - economics 2023: single keys A-D=2/18/0/0
  - economics 2024: single keys A-D=4/15/1/0
  - physics 2016: single keys A-D=2/10/11/3

- biology 2007 #13 (b7594b26-c13f-4bd6-b53a-c7ee5a47ac71): duplicate option text (case-insensitive)

## Limits of this audit

- The audit is structural and consistency-based. It verifies schema, keys, options, explanations, topic/subject/year coverage, authored-to-live equality, duplicate stems and multi-step shape.
- It does not independently re-derive every factual claim in the 6,640 pre-existing rows; those were previously reviewed in their own source packs and docs.
- Authored items preserve the verified answer keys of the authored seed bank via meaning-preserving transformations (definition/description prompts, contextual wrappers and matching drills). Spot checks are recorded in `docs/authored-2000-2026.md`.
- Live 2026 rows require `supabase/upgrade-year-2026.sql` to have been applied to the live project before import.

