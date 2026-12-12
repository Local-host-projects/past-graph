# Past Graph — scored priority matrix and grind contract

Date: 2026-12-10. This is the answer to the request: rank what is actually
wanted, score it honestly, then grind each item to a measurable finish instead
of adding more surface area.

## The three axes

| Axis | Weight | What earns a 5 |
|---|---|---|
| **Demand** | 40% | The owner asked for it repeatedly, named it explicitly, or corrected an earlier answer about it |
| **Launch value** | 35% | A first-time visitor or paying learner feels the difference immediately; it protects trust, revenue or the core learning loop |
| **Executability** | 25% | It can be built well in this stack, tested locally, and shipped without inventing data or waiting on an external key |

```
score = 0.40 × demand + 0.35 × launch + 0.25 × executability   (out of 5)
```

Demand is not "how cool it sounds". Launch value is not "how much code it is".
Executability penalises anything that needs a provider key, a production-only
callback, or a design decision the owner has not made.

## Scored board

`●` = shipped in this batch · `◐` = partly shipped · `○` = queued

| Rank | Request | D | L | E | Score | State | Why it sits here |
|---:|---|---:|---:|---:|---:|---|---|
| 1 | **REQ-035** two-tier pricing (₦1,500/3 mo, ₦3,000/6 mo) | 5 | 5 | 5 | **5.00** | ● | Explicit correction; revenue depends on it; every route can share one plan table |
| 2 | **REQ-029** admin growth + feature toggles | 5 | 5 | 4 | **4.75** | ● | Asked for as a whole console; unlocks safe rollout of every other feature |
| 3 | **REQ-030** homepage feature-video rail | 5 | 4 | 5 | **4.65** | ● | Explicitly requested with an empty-state affordance; low risk, high visible polish |
| 4 | **REQ-031** web-controlled landscape cinema | 5 | 5 | 3 | **4.50** | ● | Repeated correction; core mobile video value; CSS path is reliable but needs device care |
| 5 | **REQ-001** full catalog + 3D quality audit | 5 | 5 | 3 | **4.50** | ◐ | The product's promise; the remaining work is authoring and audit, not plumbing |
| 6 | **REQ-037** monthly Wrapped from the Backlog | 5 | 4 | 4 | **4.40** | ◐ | Asked for repeatedly; `/recap` and the ledger exist, so the missing work is the end-of-month moment |
| 7 | **REQ-034** collaboration with YouTube link / highlights | 5 | 4 | 4 | **4.35** | ● | Existing share loop needed the external-link path; high social value |
| 8 | **REQ-005** Pathfinder combination correctness | 4 | 5 | 3 | **4.10** | ○ | Wrong course advice is a trust failure; research-heavy but bounded |
| 9 | **REQ-015** production auth/confirmation | 4 | 5 | 3 | **4.10** | ◐ | Sign-up exists; the remaining blocker is Supabase SMTP/Site URL, not UI |
| 10 | **REQ-032** real classical/jazz/mood library | 4 | 4 | 4 | **4.00** | ● | Explicit research request; public-domain note data avoids licensing traps |
| 11 | **REQ-033** Mirror living document | 5 | 4 | 2 | **3.90** | ● | The biggest idea, but the AI layer is key-gated; shipped deterministic core |
| 12 | **REQ-021/022** device verification of recap/progress/clubs | 3 | 4 | 5 | **3.85** | ◐ | Built; the honest gap is a real phone/desktop pass |
| 13 | **REQ-017** remaining step-move audit | 4 | 4 | 3 | **3.75** | ◐ | Engine shipped; 335 generic step sets are content work with clear tests |
| 14 | **REQ-009** exam-year relevance tags | 3 | 3 | 4 | **3.25** | ◐ | Useful filter; needs authored metadata, do not infer years |
| 15 | **REQ-026** annotation phone verification | 2 | 3 | 5 | **3.10** | ◐ | Feature exists; a verification pass, not a rebuild |
| 16 | **REQ-010** sim/lab uniqueness and free value | 3 | 3 | 3 | **3.00** | ◐ | Important quality work, but diffuse; grind one lab family at a time |
| 17 | **REQ-013** Literature as a seeded subject | 3 | 3 | 3 | **3.00** | ○ | Needs DB rows and authored questions before any lab work |
| 18 | **REQ-014** next visual-maths slice | 3 | 3 | 3 | **3.00** | ◐ | Research-backed; continue only where the mathematical object changes |
| 19 | **REQ-011** economics macro world | 3 | 3 | 2 | **2.75** | ○ | Large deterministic world; valuable but not launch-critical |
| 20 | **REQ-012** premium iPad whiteboard + AI | 3 | 3 | 2 | **2.75** | ○ | Expensive, key-gated, and explicitly queued last |
| 21 | **REQ-018** JEV ranker | 2 | 2 | 3 | **2.25** | ○ | Research done; no key and no launch need until ranking is a measured problem |
| 22 | **REQ-036** USL/JEV role-play integration | 2 | 2 | 2 | **2.00** | ○ | Blocked on provider keys and a confirmed USL contract; the deterministic engine already works |

### Operational rows (not product features)

| Item | D | L | E | Score | State |
|---|---:|---:|---:|---:|---|
| Public HTTPS origin + provider webhooks | 5 | 5 | 2 | 4.25 | blocked on owner/domain |
| Real device pass at 390×844 and 844×390 | 4 | 5 | 4 | 4.35 | queued |
| Cloudflare secrets + deploy | 5 | 5 | 2 | 4.25 | blocked on owner |

## Grind contract

The owner asked to grind every feature, keep iterating even when it looks
finished, and make it objectively better without crossing the stated
principles. Each feature therefore has:

1. **A finite first scope** — what must exist before it can be judged.
2. **An acceptance test** — a reproducible check, not a feeling.
3. **A measured second pass** — remove one specific defect or add one specific
   proof (clarity, speed, accuracy, accessibility, fewer failure states).
4. **A stop condition** — the feature is parked when the next pass would add
   surface area without improving the acceptance test.

| Feature | First scope | Acceptance test | Second-pass target | Stop condition |
|---|---|---|---|---|
| Two-tier pricing | Plan table, pricing UI, checkout, verify/webhook, grants, claims | Every route reads the same plan; a 3-month and 6-month settlement grant the right months exactly once | Replay callback + webhook race for both plans | Both plans settle once; no hardcoded old price remains |
| Admin growth | Signups, active, attempts/accuracy, revenue series; funnel | Charts match raw row counts for the same window | Add event mix + honest empty states | Every metric has a real source; no placeholder numbers |
| Feature flags | Registry of every feature, toggles, audit, public resolver | Toggle a nav feature off; entry disappears, deep link still resolves safely | Group filters + on/off count | A flag can be flipped without a deploy or data loss |
| Feature rail | Latest card, archive rail, empty state, admin attach | Empty state renders with no video; attached video becomes hero; archive scrolls | Keyboard/phone pass, broken-id guard | A missing video never renders a broken player |
| Cinema | 90° stage, flip, 100%, 60/40, exit, scroll lock | At 390×844 the stage fills the long edge; both modes and both flips restore the page | Safe-area + dynamic viewport units + route/timestamp preservation | No orientation API is used; exit restores the exact page |
| Monthly Wrapped | End-of-month moment, account entry, real Backlog aggregation | A learner who studied last month sees the completed window; a learner with no data sees an honest empty state; no invented achievement | Month-over-month movement and one concrete next step | Every number traces to a recorded ledger row |
| Music | 40 tracks across five categories, real PD themes, metadata | Every track starts, switches and stops; picker groups correctly; metadata complete | Ducking, hidden tab, phone layout | Every track has a licence/source note |
| Mirror | Artifact ↔ readout, claim gate, pull search, circle portal, provenance | Edit artifact → prose changes; edit prose → pass/fail claim; pin → portal opens/closes/reopens; pull → context changes | Phone layout and reduced motion | Deterministic core is honest without an AI key |
| Collaboration | External YouTube share + recipient answer | Paste link → preview → create → recipient answers → owner sees grouped answer | Bad URL/host guard, no-account path | Every share opens at the exact moment or shows a real error |
| Step audit | Author moves for a bounded batch of step sets | Each audited set has concrete wrong transitions and visible consequences | One English essay construction | No generic fallback on audited sets |
| Pathfinder | Research and correct the highest-risk course families | Spot-check Accounting/Commerce against the brochure sources | Add a source/checked date per combination | No unverified combination presented as fact |

## Build waves

**Wave 0 — trust and control (this batch):** pricing, admin growth, feature
flags, feature rail. These make the product sellable and operable.

**Wave 1 — the differentiators (this batch):** cinema, music, collaboration
link path, Mirror core. These are the surfaces a learner would describe to a
friend.

**Wave 2 — correctness:** Pathfinder, remaining step audit, production auth,
device verification, catalog/3D audit. These protect the promise.

**Wave 3 — expansion:** economics macro world, whiteboard, Literature subject,
next visual-maths families. These are added only after Wave 2 is honest.

**Wave 4 — key-gated:** JEV ranking and USL/JEV role-play. The symbolic engine
ships now; the ranker waits for real provider keys and a spend cap.

## Principles the grind may not violate

- No fabricated questions, sources, metrics or licences.
- No silent destructive write; admin actions are audited.
- No client-trusted payment; premium flips only after server verification.
- No autoplay audio; no accessibility/OS orientation dependency.
- Role-play stays deterministic; a model may rank authored candidates, never
  author effects or override a veto.
- Free shelf stays useful; premium value grows without deleting old routes.
- Mobile layout is the default test surface, not an afterthought.
