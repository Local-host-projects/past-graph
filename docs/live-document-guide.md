# Live Documents: deep guide and build contract

Status: working blueprint, written 2026-12-18 after the user's deeper brief.
Audience: whoever resumes this work after compaction or a handoff.

This guide is the durable source for **what a Live Document is**, **what the two supplied references actually achieve**, **where they stop**, and **how Past Graph builds the real thing natively**. Read it before touching `lib/livedoc/` or `components/live-document/`.

Related material:

- `docs/mirror-research.md` — learning-science evidence and the first Mirror interaction spec.
- `docs/request-log.md` — the prompt log; REQ-016, REQ-033 and the 2026-12-16/18 entries are the history of this feature.
- `docs/master-backlog-2026-12-11.md` §7.7 — build slices and acceptance criteria.
- Supplied references, unpacked locally under `.temp/uploads/` (gitignored): `livedoc-v1/dist/LIVEDOC-SPEC.md`, `livedoc-v2/dist/LIVEDOC-V2-SPEC.md`, their `src/` and `src2/` runtimes, and their tests.

---

## 0. The short version

> A Live Document is a stateful explanation. It is bound to a world — a model, simulation, role-play or AI — so that changing the world rewrites what the page says, changing the page edits or challenges the world, and attaching new context to part of the page changes what that part means. It stays inspectable, reversible and honest about what is computed, assumed and unverified.

"Live" is therefore not "animated" and not "numbers that update." It means **the document has semantic state, and that state and the prose stay in a valid, two-way relationship.**

The earlier explanation of this feature described the V1/V2 mechanisms correctly but treated them as the whole idea. They are only the first proof of the idea on scalar models. The larger target has five parts:

1. **A stateful world and an interactive artifact** (not a static article): formula, simulation, role-play, map, ledger, AI participant.
2. **Prose that is a computed view of that world** (not a template with holes): the planner decides *what is worth saying* from regimes, causes and futures before wording it.
3. **Bidirectional sync**: artifact → state → prose, and prose → typed edits → state. This must hold for rich state (structures, events, actors, choices), not only numbers.
4. **Growth by context**: the document can attach material to a part of itself (source, note, question, media, sim state, mark, tether, AI observation), absorb its meaning, and change what it says; attachments are scoped, inspectable and removable.
5. **Visible, steerable AI context**: when an AI writes or acts as an artifact, the reader can see what it was given and what it relied on, add or reduce context by marking the document, and see how the response changes — without pretending raw attention weights are a faithful explanation.

The supplied prototypes are a strong specification for parts 1–3 on simple models and for the guardrails around AI wording. They do **not** yet deliver the full growth, rich-state sync or AI-context control described above. Those are designed in this guide as the next layers.

---

## 1. What the user asked for (prompt history recap)

This is the complete feature history, consolidated. Later prompts deepen earlier ones; none cancels the earlier requirements unless stated.

### 1.1 REQ-016 — the original brief (2026-12-06)

Recorded in `docs/request-log.md` and `docs/mirror-research.md`:

- Build a **living document** where an interactive artifact and its prose stay true to each other.
- Four surfaces:
  - **Pulls / imports**: bring in a source through search or documentation; zoom into it semantically (topic → parts → depth) without leaving the page; keep source and scope visible.
  - **Tethers / anchors**: underline or circle a phrase, number, table cell or artifact part and link it to another part (imported block, paragraph, control, video timestamp). Tapping one end highlights the other. Tethers belong to the reader.
  - **Subject + readout**: the artifact is the subject and prose is its readout. Editing the artifact rewrites dependent prose; editing prose is treated as a **claim to check**, not silently as a command. Changed words highlight; structure settles after interaction pauses so the text does not flicker; text and artifact never silently disagree.
  - **Marks (AI loop)**: forward — reader marks (thicken, star, underline, "I don't get this") steer context, retrieval and prompt priority, not literal attention weights; backward — the model reports evidence/salience/uncertainty as marks the reader can accept, erase, re-weight or contest with a quick check.
- Apply it to Past Graph articles, simulations and questions (not a separate toy product).
- Start with one simulation + prediction gate to avoid the illusion of understanding; guardrails include text edit as claim vs command, settle timing, and honest AI marks.

### 1.2 REQ-033 — the Mirror prototype brief (2026-12-10)

- One artifact, one readout (first: a projectile launcher; angle, speed, gravity; prose from current state, changed words highlighted after settle).
- Prose edits become **claims**, evaluated against the model with pass/fail and measured evidence.
- A prediction gate asks for the expected maximum-range angle before the first reveal.
- A real search **pull** (Wikipedia fetched server-side) is added as a source card and changes the "living context"; attribution is visible and removing the source removes the clause.
- Circle anchor / pin: selected prose gets a hand-drawn ring plus persistent underline; a line runs to a Vision-Pro-style portal card previewing an image, video or explanation; tapping opens it; closing keeps the anchor; it reopens.
- Source/attention graph connects answers to paragraphs, artifact parts and pulls; tapping a node flashes the referenced prose. Deterministic AI salience until an API key exists.

### 1.3 2026-12-16 batch — Live Document naming and native rebuild

- Finish the bug/feature batch; the Live Document part was: rename **Mirror → Live Document** per the supplied `livedoc-v1.zip` and `livedoc-v2.zip`; UI wording "Live document"; old `/mirror` links redirect to `/live-document`; nav, features metadata and sitemap rename (keep the `mirror` feature-flag id for compatibility).
- **Do not serve the supplied reference HTML raw.** The first attempt served `public/live-document/livedoc-v2.html` through a route. The user rejected that; the feature must be rebuilt natively in Past Graph's paper/ink/zest theme.
- Author **50 genuine Live Documents** (not placeholders) across the JAMB subjects.
- Do not fabricate questions, sources, metrics, licences, API keys or provider endpoints.
- Live Documents should eventually sit beside articles, simulations and questions, with server persistence (still open).
- General batch constraints still apply to the repo: don't break other routes/data; `.temp/` and `supabase/.temp/` are excluded from commits; `app/globals.css` is byte-invalid UTF-8 so Live Document uses its own CSS file.

### 1.4 The deeper brief (2026-12-18)

The user's own framing, preserved as accurately as possible:

- Live Documents are called live because **they adapt to the context around them**.
- A document **can grow**: it can attach things to parts of itself, absorb new context, and **change its meaning dynamically**.
- Artifacts (interactive simulations, role-plays, AI models) and the prose that describes them have **states that are bidirectionally connected**:
  - change the simulation / artifact → the text describing it changes automatically;
  - go back to the text and **edit the text** → the simulation/world adapts.
- Complex simulations and role-plays **cannot be represented by anchoring numbers alone**. Number slots and claim words are a minimal implementation of the idea, not its full form.
- The same applies when **AI is the artifact**: you can see where the model's attention comes from in the document; underline more things for it to attend to; see how that changes what it produces. The point of seeing what it attends to is knowing **what to change** to get a better response to your question.
- The document must "evolve", "grow", and "change its state logically and semantically".
- The user asked to recap these prompts, study both documents deeply, return with a better understanding, and draft this elaborate guide so nothing is lost at compaction. The user also said to continue working on the implementation as appropriate; this guide does not replace building.

Hostile/unsafe readings to reject:

- "Live" does **not** mean auto-regenerating prose on every tick or stream of consciousness.
- "Growth" does **not** mean appending a citation card or an unbounded chat log.
- "AI attention" does **not** mean rendering raw transformer attention weights as truth, or letting the model invent facts.
- "Edit text to change the world" does **not** mean accepting arbitrary prose as state mutation.

---

## 2. What the two supplied references actually teach

The V1/V2 prototypes are the behavioural definition of the *mechanisms* (the V1 spec says: if text and prototypes disagree, prototypes win). What follows is both what they achieve and what they do not.

### 2.1 V1 — "a document and an interactive model are one object seen from two sides"

Primary reference: `livedoc-v1/dist/LIVEDOC-SPEC.md`; prototypes are a tomato market with levy/cap/floor and a pump-leak cell in a bath.

**The one rule: text is a derived view, not a template.**
The lazy version is a sentence with holes (`The price is {price}`). It fails because the structure of the explanation never changes when the regime changes. A real Living Document models:

- **regimes** — qualitatively different modes (cap slack vs binding; cell swell vs turgor vs lysis);
- **causes** — what produced the current state (computed attribution, not authored);
- **futures** — where it is heading (dynamic models run forward and say when "now" disagrees with the destination).

**Eight litmus tests the V1 spec sets:** regime change replaces reasoning (not merely numbers); cause attribution is computed and changes; counterfactuals are run, not asserted; surprises can contradict a reasonable guess; reverse edits ("make this 500") find levers and side effects; disagreement with a claim yields a verdict plus where the learner would be right; dynamic docs distinguish now from destination; sentences still make sense if a numeric variable is deleted (otherwise they are templates).

**Runtime pipeline (pure core + UI):**

```
params ──derive/what──► state (s, base, prev; regimes observable)
     ──context ctx──► semantic helpers: v/v0/f/chg/shap/what/withP/claim/...
     ──planner──► applicable moves ─► score (novelty, importance, tether,
                  focus, incumbent hysteresis, confusion, pin)
                  ─► group exclusion ─► section budget ─► order
     ──realizer──► markup: [[entity|text]] [[#slot|text]]
                            [[?claim|word]] [[+import|term]]
     ──reconciler──► live numbers patched in place; structure only on settle;
                     token diff ("wet ink"), removed sentences as ghosts
     ──surfaces──► prose ⇄ artifact ⇄ margin (imports, tethers, marks)
```

Data rules from V1 worth keeping verbatim in spirit:

- **Model contract**: `derive(params) -> state`, `what(params) -> counterfactual state`, a baseline, and regimes visible in `state`.
- **Entities are anchor points**: every quantity has an id, label, metric, formatter, optional parser/parameter/inverse; text, chart, controls, tethers and marks all refer to entity ids, not string positions.
- **Moves carry relevance and wording**: `id`, `section`, `group`, `when`, `weight`, `order`, `watch`, `entities`, `suggest`, `variants` (lenses), `unpack` ("I don't get this" replaces a sentence with simpler ones). A good document authors far more moves than the section budgets admit (spec examples: 23 moves for economics, 35 for cell). The plan inspector lists chosen moves with score parts and rejected moves with reasons.
- **Live vs settled**: numbers update continuously; structure changes after idle (reference: ~380 ms, max ~1.4 s; dynamic ~900 ms / 2.6 s). Blue ink = machine-written/changed; pink thread = reader-owned. This prevents flicker and preserves reading position.
- **Reverse direction**:
  - **Shapley attribution** over changed factors (bundles of parameters) — fair interaction sharing, 2^n runs, cached; text states who caused what, including opposing pulls.
  - **Inversion** — editing a non-parameter number scans each lever (90 samples + bisection) for roots, reports side effects on other entities, or says honestly why a lever cannot reach the target.
  - **Claims** — a word in prose stands for an experiment (`mod`, `measure`, truth `up/down/flat`, tolerance); displayed word is always the computed truth; tapping lets the reader disagree, shows verdict and evidence, previews the experiment as a ghost, and runs witness search over parameter space to offer "Show me" settings where the learner's word would be true.
  - **Prediction gates** — scenarios ask 1–2 questions with 2–4 options before revealing; option tests are functions of the actual outcome; a skip is always available; debrief says what the learner predicted vs what happened and why; running tally of predictions and claims.
  - **Imports and lenses** — an import has four zoom levels: one line, a paragraph, depth, and a **live worked example** from current state. Imports declaring a lens unlock move variants and expose lens weights ("use as a lens ×1.0"). This is the provenance loop: a fact can be framed plainly, through elasticity, or through surplus depending on what the reader weighted.
  - **Marks** — Important boosts score; "I don't get this" swaps the move for its `unpack` sentences; tethers survive rewrites because they bind to entity ids, and dormant tethers are listed when an end is off-page.
- **Surface rules**: one prose column and one sticky bench for the artifact (third column for sources/tethers at wide widths; sticky bench strip on phones); serif prose/system sans UI; direct chart labels; thin strokes, table view under every chart; no explanatory prose inside the artifact (it is a picture and controls — the document explains); motion only to show change; reduced-motion support; focusable/keyboard controls; `aria-live` announcement once per settle; honest assumptions stated in the prose; explicit "Lazy version" (variable-bound caption) button to expose the difference.
- **Where the LLM belongs in V1**: wording and source search only. A verified plan sits under every sentence:
  1. run the deterministic planner;
  2. give the LLM a fact table + plan;
  3. require markup referencing fact/entity ids;
  4. verify every number slot against the model at display precision and every claim word against the computed truth;
  5. fall back to rule wording on failure; never let the model supply numbers, directions/regimes, or truth; don't stream/regen every tick; cache by plan hash.

V1's own listed limits: no language model in the prototypes; sources are short original samples, not real search; models are illustrative; linked tether explanations are designed but not implemented; usability/testing of learning was not done (Chromium only).

### 2.2 V2 — AI writer, editable sentences, history, absorbable sources, portals

Primary reference: `livedoc-v2/dist/LIVEDOC-V2-SPEC.md` and `src2/{ai,app,sources,portals}.js`. V2 is additive over the same V1 runtime.

| Area | What V2 adds | Exact mechanics worth preserving |
|---|---|---|
| Writing | An AI model writes prose from a fact table; V1 rules planner stays as offline fallback | Replaces `LiveDoc.plan` at load; rules plan always computed; each AI sentence is an `ai:<id>` move with `when: () => true`; sanitised each frame; on state-key change debounce ~1 s (≥2.2 s between calls; 6 s for live cell); keep queued call; on error rules text stays and pill goes red |
| AI guard | Fact table + prompts + sanitiser + output verification | Facts include controls (now/start/range), entities (now/start/change), flags, extras, Shapley attributions for headline entities, counterfactuals per lever, and generic claim ids `c~param~delta~entity` with computed truth. Output JSON: per section items `{id, para, text, cites, from, keep}`; `keep:true` reuses previous unchanged sentence. Markup allowed: `[[#entityId|...]]` overwritten; `[[entityId|...]]` highlightable; `[[?claimId|word]]` re-truthed. Digits outside slots counted and reported as `loose`. `cites` mapped to fact text for Sources popover. |
| Honesty caveat | Directions/size words outside slots are *not verified* | "sharply", "falls" in ordinary prose and causal explanations are soft; prompt is strict and cited facts are shown. Same caution applies to the native rebuild. |
| Providers | Gemini, OpenRouter/OpenAI-compatible, Claude, Rules, Mock | Adapters in `ai.js`; keys are localStorage only when "remember" is ticked; V2 spec itself warns browser keys are acceptable only for a personal tool — a public site needs a server proxy |
| History | Drawer of wording versions with scrubber | Cap 80; stores time, kind (rules/ai), settings params, snapshot sentences (incl. `simT`), action label; scrub previews settings as ghost on artifact; restore settings tweens/runs; only AI wording can be restored as wording; live cell cannot rewind simulated time |
| Free editing | Select a sentence → Edit → "Keep my version" | AI: `interpretEdit` returns `{intent, params, verdict, note}`; params clamped to control ranges and tweened; sentence becomes a pinned (pink) user sentence replacing original; pin is passed to writer as untouchable context; unpin removes it. Offline rules: regex keywords around numbers set matching controls; otherwise kept as a note. |
| Sources | Search (library imports, Wikipedia, paste, uploaded txt/md/html), semantic zoom 1–5, then **absorb** | Card shows provenance and zoom slider (Gist → Short → Detail → Most of it → Full text). With AI, `zoomSource` rewrites levels 1–4; offline picks key sentences by word frequency. Absorb depths: light touch (one idea), worked in (few sentences), woven through (whole argument). AI: material goes into prompt under "use the ideas, never name or cite the source, word them to fit"; section budgets grow; sentences influenced carry `from` ids. Rules mode: extracts the most relevant source sentences and registers `abs:` moves in best-matching non-"what if" section. Absorbed text never names the source; chips under Sources list absorbed material and "Show origins" tints affected sentences; removing a chip rewrites without it. |
| Portals | Drawn rings/underlines anchor to portal cards | Draw mode captures pointer strokes over word rectangles; closed loop → ring, mostly horizontal → underline. Stores snippet + paragraph path + kind (explain/image/video/note) + attachments; after rewrite/resize re-finds snippet and re-fits stroke; if words disappear the anchor waits in a tray. Glass orb with connector line from marked words; tap words toggles portal; tap orb opens modal with Explanation (model-written for this state or offline), Image URL/Wikipedia/cleanSVG diagram, Video URL, Note. Persisted locally per document. |
| Other AI jobs | `interpretEdit`, `zoomSource`, `explainAnchor`, `diagram` with `cleanSVG` | `cleanSVG` strips scripts, `foreignObject`, images, `use`, styles, event attrs, dangerous URLs. This is the model of "AI proposes within a verifier". |
| Persistence | localStorage per document | Settings, pins, absorbed material, pasted sources, anchors; switching documents reloads (`?doc=cell`). No cross-device sync. |
| V2's own V3 list | Ideas not built | Anchors on the artifact itself; attention shown as a heat map on source sentences; shared documents. |

### 2.3 What V1/V2 solve — and what they leave open

| Capability | V1 | V2 | Gap vs the deeper brief |
|---|---|---|---|
| Numeric state ↔ prose | Yes: planner/realizer/slots/claims/inversion | Yes + AI wording | Works well for parametric models; conventions are still number/regime-centric |
| Complex simulations / role-plays | Only two scalar-ish dynamic examples (market, cell); model returns a flat state | Same | No adapter contract for structural state (actors, facts, timelines, goals, objects, spatial regions); no legal-action/constraint edit semantics |
| Edit prose → edit state | Claims, slots/inversion, scenario controls | `interpretEdit` maps edited sentence to `params` only | Complex state edits (facts, actions, ordering, relations, role-play moves, constraints) are not representable yet |
| Document growth | Authored imports with levels/lenses; absorbed mentions | Search/paste/file → zoom → absorb with depth; adds budget/moves; source/portal anchors | Attachments are mostly global source cards or prose anchors; no general scoped attachment model that changes meaning at a sentence/part/local level, adds new checks/relations, or grows new structures |
| AI context visibility | Only planned fact-table guardrail (not implemented in prototype) | Writer receives facts, marks, lens weights, tethers, absorbed material; sentences have `cites`/`from`; `Show origins` tint | Reader cannot see the full context manifest anchored on the page, cannot intentionally add/downweight specific spans for the AI and observe the response difference, and there is no influence/counterfactual test. Marks steer only at rewrite time indirectly |
| "Attention" | Design intent only | Pins, marks, lenses | Need honest "context influence" UI (Given / Used / Changed), not raw attention weights; needs ablation/counterfactual and uncertainty/reliance marks |
| History | Not in V1 runtime (settle state only) | Wording/settings drawer, cap 80 | No unified semantic event history across state, claims, annotations, attachments, AI calls; no snapshots/branch/fork/compare |
| Persistence / sharing | In-memory separate prototype | localStorage in one browser | No server persistence, snapshots, fork, sharing, cross-device; backlog's M1/M5/M6 still open |
| Artifacts | Hand-built per doc; no prose in chart; table view | Same | Our native runtime has SVG scenes + handles/readout; need richer reusable artifact types and integration with existing sims/role-play engine |
| Honesty / trust | Explicit assumptions, lazy version, inspector | Sanitiser, rules fallback, caveat about soft words | Must keep all of this through the extension; never let "growth" or "AI attention" become unverifiable decoration |
| Learning evidence | Speculative; no tests | Same | `docs/mirror-research.md` calls fluency illusion a main risk; prediction gates/claims are there, retention/transfer is unmeasured |

**What we must keep from V1/V2 (non-negotiable design DNA):**

- One canonical world/model state; prose is derived; never silently disagree.
- Rules planner and deterministic wording always exist and are the fallback/test oracle.
- AI only words or proposes inside verified contracts (fact table, sanitizer, citations, schema checks); no truth from the model.
- Prediction before reveal; claims are experiments, not author assertions; inverse edits show side effects or an honest refusal; witness search shows where a learner would be right.
- Live numbers, settled structure; diff/wet ink/ghosts; no flicker; reader owns pink marks/pins/annotations.
- Provenance for every claim, source, attachment and AI reliance; no fabricated citations or metrics.
- Source absorbs as *meaning*, not just a card; removal recomputes.
- Keyboard/a11y/reduced-motion/responsive; artifact contains no explanatory prose; mobile sheets must remain scrollable with reachable close.

---

## 3. The native model: state ↔ semantics, not numbers ↔ text

This is the part that turns the V1/V2 minimal implementation into the feature the user described.

### 3.1 Terms

| Term | Meaning | Owner |
|---|---|---|
| **World / Subject** | The authoritative state and rules of the thing being explained: formula, simulation, map, role-play, ledger, or AI participant's environment | Author (adapter/model) |
| **Artifact** | The interactive visual/surface of the world (SVG plot, draggable sim, map, role-play board, chat/answer panel) and the operations it exposes | Author + reader |
| **Semantic view** | Named handles derived from world state: quantities, categories/regimes, events, relations, actors, legal actions, claims, counterfactuals | Adapter + runtime |
| **Readout / Prose** | The explanation of the current world state, computed by planner + realizer; never the source of truth | Runtime (rules or verified AI wording) |
| **Annotation** | Reader-owned content that doesn't alter world truth: marks, pins/notes, highlights, predictions, claim attempts, tethers | Reader |
| **Context attachment** | A scoped piece of external/linked material attached to the document or a part of it with declared semantic effect (evidence, lens, check, relation, explanation, media, constraint) | Reader / author / AI proposal |
| **Claim** | A proposition about the world that is checked by running the model or adapter; has status held/refuted/untestable and evidence/witness | Reader proposition; model verdict |
| **Snapshot** | Immutable capture of world params/state + overlays + prose version + context manifest at a point | System |
| **AI context manifest** | Exact structured list of what an AI call was given (facts, spans, sources, pins, weights, task, truncations) + what it reported using + test results | System/reader |

### 3.2 The sync law

For every interaction there is exactly one truth and a typed path between surfaces:

```
          reader marks / attachments / predictions / claims
                              │ (annotations + typed edits)
                              ▼
controls/artifact  ◄──►  WORLD STATE  ──►  semantic view  ──►  planner
     ▲                   (params,              (entities,          │
     │                    facts, meters,        regimes,           ▼
     └── legal ops ────── events, actors,       events,       rule realizer
                          relations, time)      actions)          │
                              ▲                                  ▼
                              │ typed edit                    prose tokens
                              │ (set / command /               (slots, claims,
                              │  constraint / claim             entities)
                              │  / attach / pin)                  │
                              └──────────── reader edit ◄────────┘
                                                   │
                                         optional AI wording
                                    (verified against semantic view)
```

Rules:

1. **World owns truth.** No prose edit may overwrite world state without an explicit validated operation. An edit can request one; the runtime checks it, previews it, and applies it via the adapter. If unsupported, it becomes a claim, a constraint, or a reader note — visibly labelled.
2. **Prose can only reference semantic ids.** Numbers in sentences are live slots; changing claims are claim ids; entities/events/relations/actions are handles; fragments without handles are allowed as connective/interpretive wording but cannot smuggle unverified numbers or directions.
3. **Contradictions stay visible.** A false reader claim is shown as false with evidence and witness, not silently applied; a world state that violates a prose assumption causes the planner to replace the sentence (with diff/ghost feedback).
4. **Everything is attributed.** Each sentence records which moves/facts/lenses/attachments/AI-plan produced it and which sources/facts it drew on; each state change records actor (reader/control/scenario/edit/AI proposal) and reason; each attachment records provenance and its effect.
5. **Same state → same rules output.** Rule wording is deterministic for testability; AI wording is optional and verified; model/rules fallback is always available.
6. **Storage is event + snapshot.** History is semantic (state deltas, annotation ops, edit intents, AI calls), not just previous strings.

### 3.3 Handling rich state (simulations, role-plays, AI artifacts)

Scalar slots are a special case. The adapter layer must expose richer state as semantic handles so prose and edits can remain typed.

**State kinds and their edit contracts:**

| State kind | Examples | Prose can say | Reader text edit becomes |
|---|---|---|---|
| Numeric scalar | price, angle, speed, half-life | live slots, changes, causes (Shapley), directions | `set` direct param / inverter chooses lever + side effects; or claim if hypothetical |
| Categorical / regime | cap/floor/none, animal/plant wall, company regime, phase | regime sentences chosen by `when`; transitions; "slack/binding" | option set, or scenario constraint if option exists; claim/witness if describing behavior |
| Structured object / graph | cell parts, circuit components, market actors, balance sheet entries, network edges | statements about named objects/relations, highlight on artifact | `command` if adapter exposes an operation (add component, change connection, reorder entry); otherwise claim/attach note; never raw free-text graph rewrite |
| Spatial / geometric | map extract, plot, field layout, lens rays | readable labels, comparisons, scale/ratio relations | set handle/param; or constraint if model supports; artifact handle drag has priority |
| Temporal / events | timelines, role-play turns, simulation trajectories, video moment | "after this action…", "before the costing…", staged forecasts, event sentence | authored action/turn selection, scenario re-run; ordering constraint if supported; timestamp attach; else claim/note |
| Role-play world | facts, meters (0–100), actors with agenda/tags/veto, authored actions, logs | why an actor chose a move, current constraints, tradeoffs, forecast consequences | legal move selection; authored fact/meter only through actions; scenario constraint only if authored; claim check against engine state; prose opinion pin is untestable |
| AI artifact | conversation, generated answer/diagram, model's evidence/reasoning summary | explanation of what was asked/answered, uncertainty, context used, alternatives | steer context (marks/weights/attachments), pin requirements, choose among proposed items, reject/contest; not a hidden state edit of model weights |

**Adapter contract (design target, additive to `LiveDocConfig`):**

```ts
// Conceptual target — not yet implemented in lib/livedoc/types.ts.
type WorldAdapter<S, P> = {
  derive(p: P): S;                  // current state
  what(p: P): S;                    // counterfactual / re-solve / re-run
  base(p0: P): S;                   // "where you started"
  handles(s: S, p: P): SemanticHandles;
  // SemanticHandles includes: quantities, options, regimes, facts, events,
  // relations, actors, legalActions, anchors (artifact part ids), claims,
  // and optionally inverse solvers/constraints.
  applyEdit?(intent: EditIntent, p: P, s: S): EditResult;
  // EditResult: { ok, nextParams/nextWorld?, preview?, reason?, kind }
  // Never accepts arbitrary text as mutation; matches registered handles/ops.
};
```

The existing `LiveDocConfig` (`derive`/`what`/`base`/entities/moves/claims/scenarios/levers/imports/artifact) is a valid adapter for scalar/analytic models. The 45 remaining 50-doc authors can use the current simpler contract; the runtime types should be extended additively, not break those docs.

**Text edit intents (the semantic bus):**

| Intent | When | Effect | Confirmation |
|---|---|---|---|
| `set` | Edited sentence states a different value for a control/quantity | Direct param set or inverse root; preview ghost; side effects | Immediate tween/apply; undoable; show what moved |
| `command` | Edited sentence requests/states a legal operation ("block the pump", "move Q to P", "the Whip tables the amendment") | Adapter operation/action applied to world | Confirm chip; show state delta; role-play actions only if legal/eligible |
| `claim` | Edited sentence asserts how the world behaves or what is true ("range peaks at 60°", "Finance has costed it") | Evaluated against model/current state (+ counterfactual if hypothetical); verdict + evidence + witness if refutable | No state change unless reader chooses "test this" |
| `constraint` | Edited sentence poses a hypothetical condition ("if the pump were blocked", "with a 10-unit levy") | If adapter supports scenario/what-if, run as preview/scenario; else untestable | Ask/stage as scenario; never silently permanent |
| `pin` / `note` | Reader's own explanation/opinion/wording not mappable to model | Owned annotation shown in prose; planner avoids contradicting it; AI told not to overwrite/contradict | Kept as reader-owned; marked unconnected if outside model |
| `attach` | Edited/annotated sentence linked to source/media/check | Adds scoped context attachment | Shows proposed semantic effect before/after absorb |
| `wording` | Paraphrase that does not change proposition (AI or reader) | Re-realised wording only; re-verified | Diff; no state change |

Ambiguity is never guessed silently: one short clarification with concrete choices (claim vs command vs note) is acceptable. `interpretEdit` (V2) is the scalar precursor; the native version must map to typed intents with a deterministic fallback (keyword/number parsing; otherwise keep as note).

**Role-play specifics (why the existing engine fits):** `lib/roleplay.ts` already has facts, meters, authored actions with preconditions/effects, actors with agendas/weights/vetoes, deterministic logs, and `takeTurn`. A Live Document adapter around it can:

- render a role-play board as the artifact; expose meters, facts, actors, turn, last actions and legal moves as handles;
- generate prose about *why* the current state looks like this (facts, vetoes, tradeoffs, remaining sittings) using computed values; moves can be authored in the document config;
- support legal action selection from prose/controls (same as clicking the board), prediction gates before an action, claim checks ("can the committee still pass the report?" -> evaluate via authored model or deterministic replay/rating function), and witness search over legal action choices if a small exhaustive search is feasible; if not, say untestable rather than fake;
- attach question/video notes to specific moves/actors/turns; keep AI out of state truth (LLM may only phrase or select among already eligible authored moves, matching the Jev/USL guardrail, with deterministic fallback);
- never let a prose pin invent a new fact/effect; pins are annotations or scenario constraints that the engine may reject.

**AI-artifact specifics:** see §5.4.

### 3.4 Growth: scoped context attachments that change meaning

"Grow" is a first-class operation. A document grows when the reader attaches context and the runtime changes the semantic view / plan / checks accordingly. It is not just a longer page.

**Attachment record (logical shape):**

```ts
type Attachment = {
  id: string;
  kind: "source" | "note" | "media" | "question" | "tether" | "check" |
        "ai-claim" | "ai-note" | "sim-state" | "constraint";
  scope:
    | { level: "document" }
    | { level: "section"; sectionId: string }
    | { level: "sentence"; sentenceKey: string; quote?: string; prefix?: string; suffix?: string }
    | { level: "span"; paragraphPath: string; quote: string }
    | { level: "entity"; entityId: string }
    | { level: "artifact"; partId: string }
    | { level: "time"; mediaId: string; seconds: number };
  payload: unknown;                // source text/segments, note text, url, question spec…
  provenance: {
    origin: "import" | "wikipedia" | "pasted" | "file" | "reader" | "ai-proposed";
    title: string; url?: string; author?: string;
    retrievedAt?: string; licence?: string;   // only if actually known
  };
  weight?: number;                 // emphasis/lens weight
  depth?: "gist" | "light" | "worked" | "woven" | "full";
  status: "proposed" | "active" | "absorbed" | "suppressed" | "dismissed";
  effects?: {                      // recorded outcome of applying it
    movesAdded?: string[];
    lensWeights?: Record<string, number>;
    constraints?: unknown[];
    factsAdded?: string[];
    checked?: boolean;
  };
  author: "reader" | "author" | "ai-proposed";
};
```

**Attachment kinds and their semantic contributions:**

| Kind | Examples | Semantic effect (must be real, not decorative) |
|---|---|---|
| **Source / evidence** | Wikipedia search result, pasted text, file, library import | Segmented into levels (gist → detail → depth → live worked example if local import); marks a **lens** when framing matters; supplies evidence/facts cited by sentence; when absorbed, becomes an `abs:` move / AI `from` material and may increase section budget; removing it re-plans without it |
| **Note / explanation** | Reader note at a sentence; model explanation of an anchor | Portal/popover at anchor; optional `abs:`/expansion move that participates in planning; survives rewrites via snippet re-finding; editable locally; marked as reader-owned or AI-generated |
| **Media** | Video timestamp (e.g. cinema/companion pane), image, diagram | Anchor highlights prose and seeks/pauses media bidirectionally; optional caption/explanation move; must be real content/existing route, no placeholder |
| **Question / check** | Prediction gate, quiz item, recall prompt attached to a section/span | Adds a commitment gate before reveal or a "check me" card; answers logged to prediction/calibration tally; affects planner (`confused`/important) and can feed backlog/Pathfinder calibration; no answer-key leak |
| **Tether** | Reader relation between span/entity/artifact part/import/video timestamp | Relation is selectable/visible; planner may activate a "relationship" move (V1's designed-but-missing linked-tether explanation); tap one end highlights the other; persists as entity/handle ids + quote fallback; stale links listed, never silently re-pointed |
| **Sim state / artifact binding** | Embed a sim's state or bind a variable to a slider | Interactive sub-artifact shares canonical state with prose; budget rules apply; handles map to entities |
| **Question to AI / AI claim / AI note** | Model-proposed explanation, suggested constraint, uncertainty mark | Appears as a proposal card; reader accepts/rejects/edits/re-weights; if accepted, enters annotation or attachment set with provenance; never alters world truth unless accepted as validated command/pin |
| **Constraint** | "Hold temperature at 300 K", "assume no drag", scenario doc | Only if adapter supports it: creates a scenario/assumption overlay whose derived state is used in planning; shown with a clear chip and removal; otherwise stored as untestable note, not silently applied |

**Why local scope matters (the difference from V2):**
V2 attach/absorb is mostly document-global: a source's material shifts any section by relevance, and portals attach at drawn word spans. In the full model, attaching to a *part* restricts and directs its effect: a source attached to a paragraph adds evidence and possible lenses there; a check attached to a claim gates that claim; a note attached to an actor's action explains that action; a constraint attached to a section only holds in that scenario; a video timestamp attaches to a specific moment and paragraph. The UI should make scope visible ("attached to this sentence", "whole document") and let the reader promote/demote scope.

**Growth pipeline:**

1. **Propose** (search/paste/upload/ask/select text/link media/ask AI for explanation).
2. **Normalise + verify provenance** (title, origin, retrieval date, known licence; never invent).
3. **Inspect** (card shows semantic zoom where applicable, scope, proposed effects: "adds 1 lens, 2 evidence facts, may add examples").
4. **Attach / absorb** (depth: light/worked/woven/full; or note/check/constraint/tether).
5. **Recompute** (planner + overlays + AI plan if enabled; diff shows new/changed/removed sentences; artifact highlights related entities; provenance chip appears).
6. **Persist + history event** (snapshot can restore; remove/release recomputes and preserves event log).
7. **Fallback honesty**: if fetching fails or text is too short, say why; offline summariser still works; no fake source.

**Effect visibility:** every attachment can be inspected: "What is this doing here?" → list of moves/variants/facts/checks it influences, with a button to disable/preview without it. That is the concrete proof that the document grew semantically.

### 3.5 AI context and "attention" — honest, inspectable, steerable

AI has two roles, both need the same visibility layer:

1. **AI writer / explainer** — words the prose, edits, source zooms, anchor explanations, diagrams, or answers about the document. The world/rules planner still owns truth.
2. **AI as artifact / participant** — a tutor, role-play actor, question answerer, or reasoning partner whose responses are part of the document. Here "attention" matters most to the reader.

**Do not display raw attention weights as explanation.** The V1 spec and `docs/mirror-research.md` are clear: attention weights are not a faithful explanation; long confident AI explanations raise confidence even when wrong. We show **observable context influence** instead:

**The context manifest (what the model gets):**

```ts
type ContextManifest = {
  id: string; at: number; provider: string; model: string; task: string;
  worldFacts: { id: string; text: string }[];          // fact table from state
  spans: { id: string; sentenceKey: string; quote: string;
           weight: number; reason: "underlined" | "starred" | "pinned" |
           "lens" | "attachment" | "history" | "context"; attachmentId?: string }[];
  sources: { id: string; title: string; url?: string; retrievedAt?: string;
             segment: string; licence?: string }[];
  pins: string[];
  excluded: { what: string; why: "below weight" | "budget" | "not relevant" |
              "suppressed" | "truncated" }[];
  previous: { sentenceId: string; text: string }[];     // for keep:true stability
};
```

The manifest is both a prompt payload and a UI model. It is built before every call and recorded in history (cap + hash).

**Three visible layers (this is what we call "attention" in the UI):**

- **Given** — the exact facts, spans/sentences, sources, pins and task sent. In the document, included spans show a subtle marker; a context panel lists all chips with weights and reasons. The reader can inspect/remove/suppress/add.
- **Used / relied on** — the model must return citations/evidence: for the writer, the existing `cites` facts and `from` absorbed-material ids (plus, for richer answers, `usedSpans` referencing span ids in output); for AI-as-artifact, `{usedContextIds, uncertainty: low|medium|high, missing?, reason}`. The validator filters to ids that exist in the manifest; the UI renders "relied on this" / "unsure here" chips anchored to spans. These are **claims by the model**, checked for existence and open to contest, not proof of internal attention.
- **Changed** — after the reader underlines more/less, pins something, attaches a source, or suppresses a chip, show a manifest diff (`+2 spans, +1 source, weight lens ×1.5`) immediately; after the next generation, diff the response (new/changed/removed sentences or answer paragraphs) against the previous one. Optional **counterfactual test**: "Test without this span" reruns with that entry removed/downweighted (server-side, rate-limited, cached) and shows whether/how the output changes. If nothing changes, say so honestly.

**Reader controls directly on the document:**

- Underline/star a span → adds it to the manifest as a weighted context span ("attend to this") and increases its planner importance; visibly marked.
- Pin a sentence/passage → always included verbatim in manifest with high weight; writer is told not to overwrite/contradict it.
- Attach a source at a span/section → adds its segments to manifest as evidence/lens, with provenance.
- Remove/erase a mark or suppress a chip → excluded and listed in `excluded` with reason.
- "Why this answer?" → opens manifest + used spans/uncertainty + which rules/facts or sources drove each part.
- "What changed?" → diff against previous answer/wording; history scrubber shows manifest versions.
- "Can you improve this?" / regenerate → uses current manifest; show cost/limit/fallback; rules fallback when no AI key.

**AI writer contract (native adaptation of V2):**

- System prompt: write only about *this* state, use only fact-table numbers, write numbers as live slots, use real entity ids, express predictions only as claim ids, use absorbed material without naming/citing the source (unless the mode is "cite sources" for AI-as-artifact), never rewrite/contradict pins, keep unchanged previous sentences via `{id, keep:true}`, respect section budgets + absorbed extras.
- Output JSON: `{ sections: { [sectionId]: [{ id, para?, text, cites?: factIds[], from?: absorbedIds[], keep?: boolean }] }, note? }`; error/empty/malformed -> keep rules plan, show toast/status, don't blank the page.
- Validation after generation and on every frame:
  - every `[[#id]]` slot overwritten with current formatted value;
  - every `[[?claimId]]` word replaced with current computed truth (word class mapping must be robust; conflicting/multi-word claims -> normalize);
  - unknown entity ids stripped to plain text and counted; `cites` filtered to real fact ids; `from` filtered to active absorbed ids;
  - digits outside slots counted and reported (`loose`) in status/inspector (visible honesty);
  - pins merged on top afterward and not overridden;
  - output length/budget bounded; keep/reuse only previous ids that exist;
  - soft claims (causal language, direction/size words outside claim tokens) are labelled as soft in the inspector/prompt; don't claim they're verified.
- Cost/cache/rate limits: only on settle/action, debounce + minimum interval, cache by `hash(slug+params+overlays+manifest)`, per-user/IP limits, timeout and abort, max tokens; server-side key only (`lib/ai.ts` env), never send provider key to browser; log errors without leaking keys; fallback deterministic.
- Server endpoint (`/api/live-document/ai`) validates slug against registry, params types/ranges, allowed modes, sizes; never accepts arbitrary prompts/URLs/keys from the client; no answer-key leakage.

**AI-as-artifact contract (future layer):**

- Any AI answer/diagram/explanation is validated like above: facts from model/state, sources from manifest with real provenance, output schema-checked; `cleanSVG` for diagrams.
- If the AI is acting in a role-play, the symbolic engine remains the authority for facts/meters/legal actions; AI may only phrase dialogue or rank already-eligible authored moves; show what context (actor agenda, meters, known facts, relevant prose/sources) was supplied and let the reader add context marks to steer the next response. Log fallback `source: "rules"` when remote fails.
- Uncertainty/contest: high-impact marks (claim about mastery, causal assertion, generated fact) carry a "check me" or are contested by test; never present model prose as answer key. `docs/mirror-research.md` §6 gives the full risk list.

**Explicit non-goal:** interpretability research. We are not exposing or claiming to expose real internal attention; we make the *given context*, *reported reliance*, and *observed sensitivity* inspectable. Copy should say "context used" / "relied on" / "when removed, the answer changed", not "the model attended 0.42 here."

### 3.6 History, snapshots, forks

Every meaningful operation appends a semantic event:

```ts
type SessionEvent =
  | { type: "params"; from: Params; to: Params; source: "control" | "scenario" |
      "inversion" | "edit" | "history" | "reset"; label: string; at: number }
  | { type: "scenario"; id: string; prediction?: PredictionRecord; at: number }
  | { type: "annotation"; op: "add" | "update" | "remove"; target:
      "mark" | "pin" | "tether" | "note" | "claim" | "prediction"; payload: unknown; at: number }
  | { type: "attachment"; op: "propose" | "attach" | "absorb" | "suppress" |
      "dismiss" | "remove"; payload: Attachment; at: number }
  | { type: "editIntent"; intent: EditIntent; result: EditResult; at: number }
  | { type: "ai"; mode: string; manifest: ContextManifest; accepted: boolean; at: number }
  | { type: "snapshot"; id: string; label?: string; at: number };
```

- Undo/redo across all layers with one stack; a snapshot captures world params/state, annotations, active attachments, overlays (lens weights, absorbed), current prose version, predictions; snapshots are immutable, comparable and forkable.
- History panel can scrub and preview earlier snapshots without side effects (ghost preview for parameter diffs). V2's wording-only restore for AI entries can remain a convenience shortcut, but the native history should restore full semantic snapshots (or fork), not just strings.
- Dynamic/live simulations that have real time: either replay deterministically from start state/time or restore settings only (clearly say so); never pretend to rewind an unrecorded simulated world.
- Persistence tiers:
  1. **Local first** (`localStorage`, namespaced `ld:v1:<slug>`), debounced and catch-wrapped; works signed out; clear/reset.
  2. **Server** (signed-in): documents/snapshots/annotations; sync with conflict policy (last-write-wins with version or explicit fork); sharing links carry snapshot; never silently co-edit in first release.
- Suggested logical records: `live_documents` (owner, slug/surface, title, created/updated), `live_document_snapshots` (document, world state/changes JSON, overlays, prose, context manifest, created_at), annotation/event table or JSON on document. Master backlog currently calls these `mirror_documents`/`mirror_snapshots`; choose one naming before writing SQL and don't create half-applied parallel tables.

---

## 4. The reader experience (native Past Graph surface)

The reference's visual language is a starting point, but Past Graph should use its own **paper / ink / zest** theme: warm paper, ink text, zest orange accents, leaf/teal/sand supporting colours already in `lib/livedoc/art.ts` (`C`). It should feel like an annotated textbook bench, not a dashboard.

### 4.1 Page anatomy

**Document page `/live-document/[slug]`:**

1. **Header**: breadcrumb (`Live documents / Biology`), title, subtitle, subject/topic chips, short "About this model" note (what is illustrative/assumed), tool buttons: Undo/Redo, Reset, History, Sources, Work backwards, Ask/Write with AI, Settings.
2. **Bench / hero row** (desktop: artifact left ~60%, controls card right ~40%; mobile: stacked in one column or sticky compact strip):
   - **Artifact**: SVG from `Art(config)`, draggable handles + keyboard nudge, direct labels, no explanatory prose; readout table below (buttons focus entity).
   - **Controls**: sliders with live values, segmented option controls, scenario chips ("Try a shock"), prediction-gate state, "working backwards" target.
3. **Prose sections**: default `Right now` (budget 4), `What's driving it` (budget 4), `What if…` (budget 3), plus generated `Sources`/absorbed section when applicable. Each sentence is a `PlannedSentence` rendered through a token renderer:
   - text tokens;
   - entity mentions (hover/focus highlights matching chart/control/other sentence; click opens entity sheet or focuses artifact);
   - live number slots (button; popover to set directly or solve inversely; focus/selection styles);
   - claim words (underlined; tap cycles options/opens claim sheet with verdict, evidence, witness, apply);
   - importable terms (`[[+id|term]]`; click opens source card/absorb).
   - selection of a sentence reveals an action bar: Mark important, "I don't get this" (unpack), Edit / Pin, Note, Tether, Add context/source, Ask AI, Sources/Why.
   - wet-ink highlight on new/changed tokens; ghosts for removed sentences; never while typing/selecting.
4. **Margin/rail** (desktop ≥ ~1200–1360px; mobile as shelves/drawers):
   - **Sources**: search/import library, Wikipedia, paste, file; zoom card; absorb; absorbed chips; lens weights; attachments list; "Show origins"/inspect effects.
   - **Marks/tethers/predictions tally**: prediction held count, claims held count, tethers list with dormant state, reader notes.
   - **AI context panel** (when AI enabled or rules provenance when not): context manifest chips (Given), model reliance marks (Used), response/manifest diff (Changed), ablation button; status pill ("Rules engine" / model name / error fallback).
5. **Below the prose (or tabs on mobile)**:
   - **Predictions & claims ledger**: what the reader predicted, what happened, why; held/refuted status; witness "Show me" buttons.
   - **Plan inspector**: chosen moves/scores and rejected moves/reasons; X-ray labels on sentences; **naive reading** (variable-bound caption) comparison; plan/lazy toggle; soft-claims/loose-digits report if AI wrote.
   - **History** timeline/drawer with scrubber, restore/fork.
   - **Why this sentence?**: for a selected sentence show move id, score parts, facts/cites, lens, sources/from, attachments, AI plan entry; lets reader adjust weights/marks.

### 4.2 Sheets, modals and mobile

Hard-won constraints from previous rounds:

- Any dialog/sheet must be **scrollable** (`max-height` within dvh/safe area, `overflow-y:auto` body, sticky footer/action row, close X ≥ 44px, Escape closes, focus trapped/returned). Never a fixed-height overlay that traps content on 320×640 or 390×844.
- Sheets: claim details/witness, slot/inversion, source card/zoom/absorb, attachment inspector, context manifest/attention, edit sentence, history, plan inspector, AI settings/status, note/portal. Use a shared accessible `Sheet` component.
- On mobile the page stays one column, no horizontal scroll; prose readable; artifact fits width; token popovers become sheets/anchors within viewport. Test at 320×640 and 390×844, plus desktop 1280×800.
- The artifact and controls need not sit side-by-side on narrow phones; a compact bench with tabs (Artifact / Controls) or stacked cards is fine, but the prose must stay contiguous and readable.
- Motion: wet-ink fade ~2–3 s, ghost removal ~4 s, apply-witness tween ~500–700 ms; `prefers-reduced-motion` snaps everything.
- Accessibility: semantic buttons for entities/slots/claims/terms; keyboard accessible handles (arrow keys) and drawing anchors (keyboard alternative); `aria-live` region announces "The explanation updated." once per settle; no status encoded by colour alone; text contrast in light/dark. Dark mode uses separate token palette, not filter inversion.
- Colour semantics: **blue/ink wet = machine-written/new**, **pink/rose thread = reader-owned** (marks, pins, claims, tethers, predictions, notes). Palette series colours from `C` stay consistent between text swatches and chart/artifact; do not use them as success/failure status colours.

### 4.3 Document index `/live-document`

- Browse/search/filter by subject/topic; 50 document cards with title, subject/topic, one-line blurb, "model" type tag if useful, and honest status (no fake popularity/usage).
- Explain what Live Documents are and how to use them (controls, claims, predictions, sources, work backwards) in a short intro/help sheet, not a wall of text.
- Featured/start documents may be chosen; don't invent metrics. Link to related practice subjects/sims where genuinely relevant.
- `/mirror` keeps redirecting 307 to `/live-document`; nav/mobile/features/sitemap already use "Live Document" naming. Preserve the `mirror` feature flag id.

---

## 5. Native implementation architecture

### 5.1 What already exists (status as of 2026-12-20)

**Pure runtime (written, typechecked, validated):**

- `lib/livedoc/types.ts` — config/context/artifact/move/claim/import/scenario types.
- `lib/livedoc/core.ts` — language kit, markup parse/plain, `diffTokens`, `shapley`, `invert`, `witness`, claims, `buildFacts`, `sanitize`.
- `lib/livedoc/engine.ts` — `defaultParams`, `makeRuntime`, `buildPlan` with AI/absorbed/import/pin overlays, `markShown`, `solveTarget`, `claimEvidence`.
- `lib/livedoc/fmt.ts`, `simple.ts`, `patterns.ts`, `art.ts` — formatting, `defineDoc`/`P`, shared patterns, SVG scene builders.
- `lib/livedoc/docs/biology.ts` (5 docs), `docs/english.ts` (2 docs), `docs/index.ts` (registry, subject/topic helpers).
- `lib/livedoc/edits.ts` — **reverse direction**: `interpretEdit` turns an edited sentence into typed `EditIntent`s (`set`/`claim`/`note`) using token-level LCS alignment of numbers/claim words, then inverts a slot through its direct param or `solveTarget`, or searches for a witness where the reader's claim word holds. `clampParamValue`, `applyEditParams`, `allowedParamsFor`, and `validateAiInterpretation` re-derive and clamp any AI-proposed intents server-side. Unreachable numbers are reported honestly with the closest reachable value.

**Native surface (written, in browser verification):**

- `components/live-document/{LiveDocumentApp,ProseView,ArtifactView,SourcesPanel,LiveDocumentIndex,Sheet}.tsx` — controller (params, overlays, persistent history/undo, planner with live/settled phases, wet ink, ghosts, predictions, AI toggle), token prose renderer, SVG artifact/readout/controls, sources absorb/paste, index with search + subject filters, modal/bottom sheets.
- `app/live-document/{layout,page,[slug]/page}.tsx` + `app/live-document/livedoc.css` — native paper/ink surfaces; no raw HTML served. Raw `app/live-document/route.ts` and `public/live-document/livedoc-v2.html` deleted; `/mirror` redirect and nav rename kept.
- `app/api/live-document/ai/route.ts` — server-only Gemini via `lib/ai.ts`; `mode: "write"` (sanitized slots/claims from fact table) and `mode: "interpret"` (typed intents validated/clamped; deterministic rules interpretation always returned as reference/fallback when AI is off, unavailable, busy or invalid).
- Browser check (2026-12-20, local dev, rules path): `/live-document` listed 7 docs with filters; `cell-in-water` loaded; editing the live outside value `231 → 266` produced preview "Salt outside 0.5% → 0.6% NaCl"; **Apply to the model** moved the Salt slider to 0.6, changed readouts (outside 265, drive +71, turgor 27%) and re-planned prose; Undo enabled and sheet closed. AI write call timed out at the client's 30 s limit in local dev and correctly fell back to rules wording with a status note. A dev-only React hydration warning on SVG attributes was observed and still needs cleanup. Screenshots of the old raw dump in `docs/verification/` still need replacing.
- Validated (`npx tsc --noEmit` clean; runtime harness "ALL LIVEDOC CHECKS PASSED" for 7 docs; edit harness checked number edit, claim edit, witness failure and AI-intent validation).

All **50/50** documents are now authored across 14 subject files in `lib/livedoc/docs/` and registered in `docs/index.ts` (biology 5, chemistry 5, physics 6, mathematics 5, economics 4, english 2, government 3, literature 2, geography 4, commerce 3, accounting 3, agric 3, crs 2, civic 3). Runtime validation: `node .temp/ldjs4/.temp/validate-livedoc.js` → "Checked 50 docs. ALL LIVEDOC CHECKS PASSED" (2026-12-20).

**Not built yet:**

- Deeper layers (§3.3–3.6): rich-state/sim/role-play adapters, scoped attachments/growth graph, AI context manifest/attention panel, semantic snapshots/forks, server persistence/placement. Replacing the 30 s client timeout or caching AI writes is also deferred.
- Browser verification of the 18 newly authored Government / Geography / Commerce / Accounting / CRS / Civic docs; stale raw-dump screenshots in `docs/verification/` still need replacing.

### 5.2 File map (as built)

```
lib/livedoc/
  types.ts, core.ts, engine.ts, fmt.ts, simple.ts, patterns.ts, art.ts, edits.ts
  docs/
    biology.ts (5), chemistry.ts (5), physics.ts (6), mathematics.ts (5),
    economics.ts (4), english.ts (2), government.ts (3), literature.ts (2),
    geography.ts (4), commerce.ts (3), accounting.ts (3), agric.ts (3),
    crs.ts (2), civic.ts (3)                 (50 docs total)
    index.ts              (ALL_DOCS, bySubject, docBySlug, subject metadata)
  runtime/ or additions (later):
    context.ts            (attachments, scopes, absorption/release)
    history.ts            (events, snapshots, undo/fork)
    attention.ts          (context manifest, AI verification, diffs)
    adapters/             (sim, roleplay, AI artifact, rich-state helpers)

components/live-document/
  ArtifactView.tsx        (existing)
  LiveDocumentApp.tsx     (controller: params, overlays, planner, live/settled)
  LiveDocumentIndex.tsx   (browse/search 50 docs)
  ProseView.tsx / tokens  (sentences, entities, slots, claims, imports)
  Sheets.tsx / Sheet       (accessible modal/bottom-sheet primitive)
  ClaimSheet.tsx, SlotSheet.tsx, SourceSheet.tsx, HistoryDrawer.tsx,
  PlanInspector.tsx, ContextPanel.tsx, AttachmentSheet.tsx, ...
  useLiveSession.ts / storage.ts / ai client helpers
  livedoc-client.css (or styles imported by layout; never app/globals.css)

app/live-document/
  layout.tsx              (imports app/live-document/livedoc.css)
  page.tsx                (index)
  [slug]/page.tsx         (document host; generateStaticParams for 50 slugs; async params Next 15; metadata)
  livedoc.css             (paper/ink/zest tokens + all `ld-` component styles)

app/api/live-document/
  ai/route.ts             (server-only validation + Gemini via lib/ai.ts)
  (later) session/ route, search route (or reuse /api/mirror/search)
```

### 5.3 Server AI route contract

`POST /api/live-document/ai`

- Request (client sends only what the server needs; no key, no arbitrary prompt):
  ```json
  {
    "slug": "projectile-launch",
    "mode": "write" | "interpret" | "zoom" | "explain" | "diagram" | "attention",
    "params": { "...": 0 },
    "overlays": {
      "marks": { "important": {}, "confused": {}, "entity": {} },
      "weights": {}, "pins": [], "absorbed": [], "attachments": [],
      "previousPlan": {}
    },
    "input": { "...": "mode-specific bounded fields (sentence, edit text, source excerpt, question) " }
  }
  ```
- Server steps:
  1. Check sign-in if auth is available/required later; for standalone free preview, allow signed-out with strict IP rate limit as with other `/api/ai`-style routes (follow existing Past Graph policy; never leak keys). Use `rateLimit(key, limit, window)` from `lib/ai.ts`.
  2. Validate slug via `docBySlug` (404 unknown); validate params against `cfg.params` (types/options/finite/clamp; reject otherwise); validate overlay shapes and lengths; reject oversized input.
  3. Build `params`, `rt = makeRuntime(cfg, params, { marks, weights, pins, absorbed, ... })`, `buildFacts`, claim truths, context manifest (if attention).
  4. If `!aiReady()` or no key: return `503 { error: "no_key", fallback: "rules" }` (or local mock only when env explicitly enables test mock; never ship a mock that pretends to be a model).
  5. Call `geminiGenerate` / compatible helper from `lib/ai.ts` with a strict system prompt per mode, JSON mode, bounded output, timeout; do not call providers from the browser.
  6. Parse/validate JSON. For `write`: sanitise every sentence against current runtime (`sanitize` + overlay validation: real section ids, bounded sentence counts/lengths, `cites` real fact ids, `from` active absorbed ids, pins still applied on top; cap/reject if invalid/empty). For `interpret`: typed intents (`set`/`claim`/`note`) validated against allowed numeric levers and clamped, with claims resolved by witness search against the same runtime; the deterministic `interpretEdit` result is always computed first and returned when AI is disabled, unavailable or invalid. For `zoom`: 4 bounded strings; for `explain`: bounded text; for `diagram`: clean SVG (no scripts/external/refs; strip dangerous attrs). For `attention`: usedContextIds filtered to manifest ids + uncertainty + reason.
  7. Return `{ ok: true, plan/report/result, manifestId?, model, report: { bad, fixed, loose, kept } }`; on upstream error/timeout return `502 { error: "upstream", fallback: "rules" }` and log sanitized reason. Client keeps rules wording, shows status error/fallback, never blanks.
- UI "Model settings" for the native build should not ask for browser API keys on a public site. Use server configuration; optionally expose an env-gated mock for tests (`?mock=1` in dev/test only, clearly labelled).
- The deterministic rules engine is always available offline and is the test oracle.

### 5.4 Client runtime design (foundation)

- **One controller hook (`useLiveSession`/`LiveDocumentApp`)** owns `params`, `overlays` (marks, tethers, pins, notes, weights, absorbed, attachments, predictions, history), `mode` (rules / AI), status, selection, `mem.shown`.
- On parameter/overlay change:
  - **live**: `makeRuntime` + recompute artifact scene + live values for already-rendered sentences: render tokens from plan; numeric slots recompute every frame; claims re-truth every frame; no structural replan.
  - **settled** (debounce ~380 ms, max ~1.4 s; explicit actions settle immediately): run `buildPlan` with mem + overlays + optional AI plan; compare section structures; show ghost removal/insertion; mark changed tokens for wet ink; update `mem.shown`; call AI on settle if enabled (debounced/cached/min interval), keeping rules text until verified AI plan arrives; append history event.
  - Never replan while the user is typing/editing/selecting; pause updates during open sheets where needed; resume on close.
- **Rendering tokens**: parse each sentence into tokens with stable keys; `SentenceView` emits spans/buttons; learn from V1/V2 markup parser. Preserve sentence keys for stable diff and history/reselect.
- **Overlays**:
  - Marks important/confused per move and entity; clicking sentence action adds mark -> planner bubble; "I don't get this" swaps to unpack; "Got it" clears.
  - Pins replace/insert user sentences; editing a sentence opens editor sheet; keep creates pin with optional checked note; unpin restores.
  - Claims: clicking cycles options (or opens sheet with choice buttons); computes evidence via `claimEvidence(..., wantWitness=true)`; apply witness updates params/tween.
  - Slots: click opens slot sheet; if entity has `param` set directly; else `solveTarget` returns lever rows with roots/range/side effects; apply root tweens params.
  - Scenarios: click opens prediction gate (if predictions and gate on) -> options -> user must choose or "Skip prediction" -> apply `sc.mod`, tween to params, settle, pin debrief sentence/report; tally in state; log. If no predictions, apply directly.
  - Sources: library cards from `cfg.imports` (use `importLevels` for 4 levels; `levels` authored functions); search/paste/file -> card state with provenance; zoom levels; absorb depth -> add absorbed overlay (plus source sentences/AI `from`); chips list with remove; "Show origins" highlights. External search via existing `/api/mirror/search` (server proxy) or new route; record title/url/extract/retrievedAt, never fabricate.
  - Tethers/portals/attachments: foundation can implement reader selections/links and source/notes; full growth graph later.
  - History: state snapshots (at minimum params+overlays+prose snapshot) for undo/reset/restore; V2-style scrubber optional; full semantic event log later.
  - Inspector & naive: render `PlanResult.inspector` chosen/rejected with scores/reasons; X-ray labels; naive caption from `cfg.naive` entities (`naiveReading`: e.g. "The price is 40k, quantity 600" no explanation) toggled.
- **Persistence**: localStorage per slug (`JSON` of params, marks, pins, absorbed, notes, etc.) with try/catch and version key; an explicit Reset clears storage + state. Do not persist AI API keys client-side in native build. Avoid stale saved keys across doc model changes (validate/clamp on load).
- **Artifact**: integrate `ArtifactView` with `artifact: (s, c, ghost) => ArtScene`; support ghost rendering optionally via overlay style; params updates from handles; focus entity from readout/mentions; table view always accessible. Keep no explanatory prose in SVG.

### 5.5 Future layers mapped to code (after foundation)

1. **Typed edit bus** (`lib/livedoc/edits.ts` + adapter support): intents/categories, edit-result preview, `interpretEdit` server call for AI intent classification; deterministic keyword/number fallback; UI edit sheet shows intent and lets reader switch "Set / Check as claim / Keep as note". Add `applyEdit` hooks to rich adapters.
2. **Attachment/growth graph** (`lib/livedoc/context.ts`): attachment store, scope resolution (sentence key/entity/artifact part/time), semantic effects (moves/variants/facts/lens/constraints/checks), absorption pipeline, `why is this here?` listing, remove/recompute, provenance. Integrate with existing `buildPlan` overlays.
3. **History/snapshots/sync** (`lib/livedoc/history.ts`, API routes/tables): event log, undo/redo, snapshot compare/fork, server sync with auth; share snapshot URL.
4. **Rich adapters**: wrap `lib/roleplay.ts` and existing sims (`ProjectileSim` etc.) in `WorldAdapter`; extend artifact scenes for role-play board/maps/timelines; authored moves for narrative; deterministic claim checks; AI only ranks authored moves/words.
5. **AI context manifest & attention UI** (`lib/livedoc/attention.ts`, `app/api/live-document/ai` `attention`/`edit` modes, `ContextPanel`): manifest build/serialize, client highlight marks, usedContext verification, response diff, ablation "test without", uncertainty chips; store manifest ids/hash in history. Make provider optional; rules provenance panel always available as the honest baseline.
6. **Placement**: embed Live Document alongside articles/sim routes/questions (e.g. companion panel/links), share anchor/snapshot, link predictions to Backlog/Pathfinder calibration (only aggregate real attempts; never invent mastery).
7. **Learning measurement**: if tested with learners, follow `docs/mirror-research.md` §5: prediction/claim logs, delayed transfer; do not claim learning from engagement or in-session calibration.

### 5.6 CSS / theming rules

- Dedicated `app/live-document/livedoc.css` imported from `app/live-document/layout.tsx` (or route-specific CSS allowed by Next app router). Don't edit `app/globals.css` unless strictly necessary; it is currently invalid UTF-8 and any edit must be byte-safe.
- Tokens: paper `#f5f0e4`, card `#fffcf3`, ink `#201a11`, zest `#ff6320`, zest soft `#ffd9c7`, leaf `#c8f55b`/`#a5d63c`, muted `#6b6353`, hair `#d8cfbc`, teal `#1f8a8a`, sky `#3f7fd6`, rose `#c4547a`, sand `#ecdfc2` (mirror `C` in `lib/livedoc/art.ts`; put CSS vars in sync).
- Namespaced classes (`ld-*`, `lvd-*`) to avoid collisions with existing global CSS; check existing `globals.css` rules that might target generic elements (`button`, `dialog`, `.modal`) and override locally where needed.
- Typography: serif/reading font stack for prose (system Georgia/Charter fallback or existing Past Graph font variables if defined), system sans for UI/labels, tabular numbers for readouts; generous line-height; max prose width ~65ch.
- Dark mode: separate selected palette via `prefers-color-scheme` or class; keep "ink" wet-blue adapted; don't just invert artifact colours.
- Focus-visible rings; target sizes ≥44px; sheets safe-area padding; test no overflow.

---

## 6. The 50-document authoring programme

### 6.1 Distribution and planned slugs

Current: **50/50** authored and runtime-validated across all 14 subjects.

| Subject | Count | Slugs (topic) | Status |
|---|---:|---|---|
| Biology | 5 | `cell-in-water` (cell-structure), `enzyme-activity` (cellular-processes), `population-growth` (ecology), `hardy-weinberg` (evolution), `punnett-cross` (genetics) | **Done** (`biology.ts`) |
| Chemistry | 5 | `strong-acid-titration` (acids-bases), `ideal-gas-law` (stoichiometry), `haber-equilibrium` (rates-equilibrium), `electrolysis-faraday` (redox-electrochem), `fermentation-yield` (organic) | **Done** (`chemistry.ts`) |
| Physics | 6 | `projectile-launch` (kinematics), `ohms-law-circuit` (electricity), `lens-image` (light-optics), `wave-speed` (waves-sound), `half-life-decay` (modern-physics; C-14 5,730 y), `inclined-plane` (work-energy) | **Done** (`physics.ts`) |
| Mathematics | 5 | `quadratic-explorer` (quadratics), `trig-triangle` (trigonometry), `compound-growth` (indices-logs), `ap-gp-series` (progressions), `data-spread` (statistics) | **Done** (`mathematics.ts`) |
| Economics | 4 | `market-equilibrium` (policy), `compound-interest-inflation` (macro-growth), `multiplier-gap` (macro-growth), `comparative-advantage` (countries) | **Done** (`economics.ts`) |
| English | 2 | `reading-time-budget` (comprehension), `readability-flesch` (lexis-structure) | **Done** (`english.ts`) |
| Government | 3 | `election-seats` (gov-elections; D'Hondt/largest remainder), `federal-allocation` (gov-federalism; illustrative teaching model), `veto-override` (gov-institutions) | **Done** (`government.ts`) |
| Literature | 2 | `tragedy-arc` (lit-drama), `device-density` (lit-devices) | **Done** (`literature.ts`) |
| Geography | 4 | `map-scale` (geo-mapwork), `population-growth-geo` (geo-population), `lapse-rate` (geo-climate), `von-thunen-rings` (geo-economic) | **Done** (`geography.ts`) |
| Commerce | 3 | `channel-markup` (com-trade), `insurance-risk` (com-insurance), `working-capital-cycle` (com-finance) | **Done** (`commerce.ts`) |
| Accounting | 3 | `double-entry-trial` (acc-double-entry), `break-even-cost` (acc-cost), `depreciation-accounts` (acc-final-accounts) | **Done** (`accounting.ts`) |
| Agriculture | 3 | `crop-spacing` (agr-crops), `gross-margin-farm` (agr-economics), `soil-erosion` (agr-soil) | **Done** (`agric.ts`) |
| CRS | 2 | `sower-yield` (crs-old-testament), `stewardship-budget` (crs-ethics) | **Done** (`crs.ts`) |
| Civic | 3 | `voter-funnel` (civ-citizenship), `outbreak-immunity` (civ-health), `stopping-distance` (civ-health) | **Done** (`civic.ts`) |

Authoring rules are in `.temp/livedoc-brief.md` (gitignored) and exemplified by `lib/livedoc/docs/biology.ts`:

- Strict TypeScript; export `export const <subject>Docs = [...]`.
- `defineDoc({ slug, title, subject, topic, subtitle, blurb, about, params, model, entities, moves, claims, scenarios, imports, artifact, naive?, startImports? })`.
- `P.num(label, value, min, max, step, fmt)` / `P.opt(label, value, options, optLabels?)`.
- `model(p)` pure, finite over every valid combination (guard division by zero/domain edges; don't mutate `p`; state keys match entity ids).
- Moves: default sections `now` (budget 4), `drivers` (4), `whatif` (3). Each doc should have 2+ now, 2+ drivers, 2–4 whatif moves using `c.claim(id)` for every claim; all `c.claim` ids must exist in `claims`; every `[[#id]]`/`c.n(id)`/`liveIds`/`tableOf` id must resolve to an entity.
- Every control-dependent number in prose must be a live slot (`c.n`/`c.e` etc.); no hardcoded changing numbers; no unescaped `[[`. Numbers must have units. Rule-driven wording, not templates with holes.
- Claims: `mod` clamps to ranges; `measure` is finite; direction defaults relative change with tol 0.004 (or floor); `why(c)` is accurate/dynamic and can use markup; `fmt` for readable default run. Avoid no-op claims unless the flat behavior is the lesson.
- Scenarios: 2–3 per doc; predictions partition all outcomes (`dirOpts` or `levelOpts` with a catch-all option); `entity` must exist; `mod` clamps; meaningful questions.
- Imports: 1–2 `noteImport` per doc with honest sources ("Standard physics/chemistry result" or "Past Graph model note" — no invented studies/statistics), gist/detail/worked/live levels; level 4 uses real live entity values. Imports resolve in registry validation.
- Artifacts: `ArtScene`; use `sweepPlot` or `plotScene`/`barScene`/`scene` with real geometry; 420–460 wide, ~220–300 tall, labels inside bounds; handle drags where useful; no prose captions inside artifact; table readouts (`tableOf`) for entity values. Custom flagship scenes known from planning: projectile parabola, lens rays, circuit, incline, triangle, map extract, Von Thünen rings, crop field, chamber seats, T-account ledger, budget bars, voter funnel.
- Honesty: genuine teaching models; label illustrative assumptions (Nigerian federal allocation model, Von Thünen constants, efficiency numbers, etc.); external constants (F = 96,485 C/mol, C-14 half-life 5,730 y, Flesch formula, constitution s.35 wording) must be accurate; never claim empirical data/studies not verified.
- Keep docs compact (~70–150 lines each); each should have one or two insightful claims, 2–3 prediction scenarios, genuine imports, readable artifact, live prose that visibly changes with controls.

### 6.2 Authoring operations

- Subagent authoring in 8 parallel workers previously failed because of provider free usage limit (`Free usage limit reached`) and produced no files. Retry in smaller batches when quota allows, or author directly. Don't let coordination failures block the registry/UI; UI can launch with 5 docs + registry and grow to 50.
- Validate every new doc with scripts: all slugs unique; 50 expected; each claim resolved; all move/entity/level/table ids exist; model sweep finite; planner regime sweep no empty `now`/`drivers` sections (whatif may be empty only if intentionally no applicable move — ideally author a fallback); no `undefined`/`NaN`/`[[` in realized text; prediction exhaustive; Shapley sums within 1e-9; inversion roots valid; deterministic plan.
- Until the deep adapter layer exists, the 50 docs are Tier 1 scalar/analytic Live Documents (V1/V2 completeness). They are still real Live Documents; richer role-play/AI artifacts come from the adapters in §3.3 and §5.5 and should not force rewriting these 50 docs.

---

## 7. Invariants, tests and acceptance

### 7.1 Pure runtime checks (Node, no DOM)

- **Registry**: 50 unique slugs, every subject count matches; titles/subjects/topics present; imports/scenarios/claims resolve.
- **Model sweep**: for each doc, sweep numeric params over 5–10 values (bounded combinations; sample if huge) + all option combos; `model(p)` finite/no NaN/Infinity where not deliberately formatted; no mutation of input; hand-verify 3–5 key values and conservation identities where relevant.
- **Planner regime sweep**: every sampled state has no `undefined`, `NaN`, `Infinity`, unfilled `[[`; every section intended non-empty has sentences; groups at most one move; every `say`/`when` doesn't throw; output deterministic for same state; flicker test along 1D sweeps (chosen sets change near boundaries, not every pixel).
- **Markup validation**: all slot/entity ids exist; all claim ids resolve; no unknown `[[+id]]`; live number slot values at display precision equal `ctx.f(id)`; every claim word equals independently computed truth over sweep; sanitizer counts/replaces correctly; pins/overlays never introduce invalid markup.
- **Claims/witness**: for each claim, if the opposite state is reachable in parameter space, `witness` finds a setting and running there yields the learner's word; otherwise returns none; measure handles zero/floor safely.
- **Attribution**: Shapley parts sum to total within 1e-9; zero changed factors -> empty/zero.
- **Inversion**: root solves target within tolerance; lever pinned/unreachable reports honest range; side effects computed from before/after.
- **Scenarios/predictions**: every valid state maps to exactly one option for each prediction (partition); no option test throws; applying scenario yields finite params.
- **AI contracts (mock/failure)**: mock plan passes output validation; injected wrong/unknown ids replaced/counted; empty/malformed/upstream error -> rules fallback remains; no NaN/undefined/`[[`; `sanitize` enforces live values/claims; SVG cleaner strips dangerous nodes/attrs; request validation rejects unknown slug/bad params/oversize; rate limit returns 429.

### 7.2 Browser checks

- Build production (`npm run build`), start `next start`, test with headless Chrome/CDP (short runs — long runs get killed by environment restarts).
- 320×640, 390×844, 1280×800: no horizontal overflow (`documentElement.scrollWidth <= innerWidth`); prose readable; sheets scroll and close; header tools fit; artifact and controls usable; touch targets.
- Interactions: slider/drag changes readout and live slots; structure settles and ghosts appear; claim tap verdict + witness "Show me"; slot edit inverse panel + apply/side effects; scenario prediction gate + skip + debrief/tally; source search/zoom/absorb/remove; pin/edit/unpin; mark important/confused; history undo/restore; reset; inspector/X-ray/naive toggle; AI mock write / upstream failure fallback status; rules mode works offline.
- Accessibility basics: keyboard tab through controls/handles/buttons; focus returns after closing sheets; Escape closes; `aria-live` announces once per settle; no console errors; reduced-motion emulation.
- Persistence: reload restores params/marks/pins/absorbed/settings for slug; Reset clears; no localStorage errors when storage blocked.
- Deep features later: seed a source scope to sentence/entity -> prose/plan effect visible; remove -> reverts; predicate exhaustive; edit intent sheet maps to set/claim/note and shows preview; context manifest Given/Used/Changed; underline adds span and next generation diff; ablation test; AI-as-artifact restricted to authored actions; snapshots compare/fork.

### 7.3 Honesty & safety checklist

- No fabricated source titles/URLs/quotes/authors/dates/licences/empirical numbers; external fetch failures stated; retrieval dates shown.
- No fabricated provider endpoints/keys; AI optional; server key never exposed; mock only in explicit tests/dev.
- "Attention" labelled as context/reliance/sensitivity, not raw neural weights; model uncertainty not precision percentages unless validated; marks contestable.
- Rules fallback always tested with AI down; soft claims (free-text direction/causal language) never represented as verified.
- No answer keys in Live Document payloads/questions; prediction results not leaked before attempt; no age-inappropriate/unsafe generated content (system constraints).
- Session/log data: don't log free text without retention rule; don't claim learning effect until measured; keep prediction/claims "within-session calibration" wording (mirror research §5).
- Demo/placeholder content clearly labelled; if a model constant is illustrative, say so in `about`/prose.

---

## 8. Build order (what to do when resuming)

The sequencing matters: get the native foundation shippable on 5 docs, finish the 50-doc body, then deepen semantics. Don't attempt the entire vision in one pass.

### Phase 0 — clean up and lock the foundation (immediate)

- [x] Run `npx tsc --noEmit` on current tree; fix any outstanding errors.
- [x] Create `lib/livedoc/docs/index.ts` registry; add remaining subject files as they arrive; export helpers.
- [x] Write Node invariant script(s) for registry + 5 bio docs; fix failures (this catches core/engine bugs before UI).
- [x] Decide deletion of `app/live-document/route.ts` + `public/live-document/livedoc-v2.html` (replace with native routes in same change/commit); keep `/mirror` redirect and nav naming.
- [x] Keep unrelated dirty batch work separate; don't commit `.temp/`.

### Phase 1 — native parity (native routes + React runtime + 50 docs)

- [x] Build `LiveDocumentApp` controller + storage + live/settled planner/wet-ink/ghosts.
- [x] Build `ProseView` token renderer; controls; integrate `ArtifactView`; readout focus; keyboard handling.
- [x] Build sheets: claim/witness, slot/inverse, scenarios/prediction gate, sources/zoom/absorb, edits/pins, marks, history, inspector, naive.
- [x] Implement scenario/prediction tally; marks; pins; absorbed chips; lens weights; rules-only path; mock AI path.
- [x] Build `app/live-document/layout.tsx`, `page.tsx` (index), `[slug]/page.tsx`, `livedoc.css`; remove raw route.
- [x] Build `/api/live-document/ai` using `lib/ai.ts` with validation/sanitize/rate limit/fallback.
- [ ] Author remaining 45 docs in batches (start with 2–3 subjects; validate each batch). (7 of 50 done: 5 biology + 2 English)
- [ ] Verify 320/390/1280, tsc/build, runtime invariants, no console errors (hydration warning to fix), AI fallback; screenshots + verification log.
- [ ] Update master backlog/TODO/request log; logical commits and push as appropriate.

### Phase 2 — semantic edit bus and growth

- [x] Define typed `EditIntent`/`EditInterpretation` and deterministic + AI interpretation (`lib/livedoc/edits.ts`, AI `interpret` mode).
- [x] Replace simple sentence edit with intent sheet (set/claim/note preview + confirm; wording-only keep pin); undo wired.
- [ ] Introduce scoped `Attachment` store and pipeline; local note/check/media/tether/source attachments; effects on planner/fact table; inspect/remove recompute.
- [ ] Move history to semantic events + snapshots; scrub/comparison/ghost preview.
- [ ] Build `ContextPanel` for rules provenance and manifest preview; label influence clearly.

### Phase 3 — rich artifacts, role-play, AI attention

- [ ] Wrap `lib/roleplay.ts` and existing sims into adapters; role-play prose moves/claims; legal action edits; state board artifact.
- [ ] Artifact anchors (selection over SVG parts), portal anchoring on artifact; tethers across prose/artifact/media.
- [ ] AI context manifest + reader marks/weights; model reliance/uncertainty; response diff; ablation "test without"; AI-as-artifact mode with engine authority.
- [ ] Integrate questions/predictions with practice/backlog; optional video timestamp anchors in companion/cinema.

### Phase 4 — persistence, sharing, placement, measurement

- [ ] Server persistence/snapshots/fork/share for signed-in users; optional server-side context history.
- [ ] Embed/beside articles/sims/questions; select real model artifacts per subject/topic.
- [ ] Telemetry (consented) + delayed-transfer evaluation; update copy with measured truth only.

---

## 9. Immediate next actions (checklist)

When resuming without other instruction:

1. `git status`, `git log --oneline -5`; remember branch is `main`; identify uncommitted batch vs LiveDoc files.
2. Read this guide, `.temp/livedoc-brief.md`, `lib/livedoc/types.ts`, `simple.ts`, `patterns.ts`, `docs/biology.ts` top/bottom.
3. Create registry and run pure model/planner checks on 5 biology docs; fix core before UI.
4. Build the native client/routes/CSS/AI endpoint (Phase 1) and verify at 320/390/1280.
5. Author the 45 remaining docs (retry subagents only for bounded batches; verify each file; fall back to direct authoring).
6. Once 50 docs + native page pass, begin Phase 2/3: edit bus, scoped growth attachments, history, role-play adapters, AI context manifest/attention. Keep the V1/V2 invariants in every change.

---

## 10. Open decisions (do not silently settle)

1. **Edit default**: when an edit is ambiguous between stating a current value (command) and asserting a belief (claim), which does the UI default to? V2 used `intent`; REQ-016 recommends claim-first with explicit "set to…" confirmation. Choose and document; don't guess silently.
2. **"Attention" UI wording**: how far to expose "Given / Used / Changed" and ablation without implying internal attention or turning the page into a debugging console. Decide labels and defaults (likely on demand via a chip, like marks in mirror-research).
3. **Scoped attachment depth**: how much semantic freedom attachments get (lenses/moves only vs new claims/constraints/sections). Guard against generated content posing as authored curriculum.
4. **Per-doc rich state**: which of the 50 docs deserve rich adapters (role-play/simulation) after the scalar foundation; role-play integration likely via `lib/roleplay.ts` scenarios (committee room/policy room) first.
5. **Persistence/schema naming**: `live_document_*` vs existing backlog `mirror_*`; whether localStorage is the shipping initial store for signed-out and what server sync requires (`supabase/collab-v2.sql`/new migration; owner/admin credentials).
6. **AI provider/key policy**: server key via `lib/ai.ts`/env; whether free/premium limits gate AI writing/attention (keep prediction/claim checks free per Mirror research recommendation); rate limits; mock only in tests.
7. **AI-as-artifact scope**: which AI interactions are allowed in role-play/questions (word-only vs rank authored moves); no invented facts/effects.
8. **Sharing**: snapshot/fork first vs live co-edit (deferred); URL shape for shared states; privacy of notes/marks.
9. **Learning measurement**: delayed transfer study vs shipping first; don't claim learning from watch-time or in-session calibration.
10. **Artifact anchors**: V2 explicitly did not build anchors on the chart/SVG; decide priority vs text portals first.

---

## 11. Glossary of native names

- **Live Document**: the whole page/artifact/prose/context object; route `/live-document`.
- **World / Subject**: canonical model state (params + derived state/timeline/world).
- **Artifact**: visual interactive representation (`ArtScene` → `ArtifactView`, sim, role-play board, AI panel).
- **Readout / prose**: sentences planned from state; tokens `[[ent|text]]`, `[[#slot|...]]`, `[[?claim|...]]`, `[[+term]]`.
- **Move**: potential sentence/statement with `when`/score/variants; chosen by planner within budget.
- **Slot**: editable numeric token; edit maps to direct `set` or inverse solving.
- **Claim**: token word with an experiment (`mod`/`measure`); always displays computed truth; reader objection triggers verdict + witness.
- **Witness**: settings found by search where the reader's contrary claim would be true.
- **Scenario**: authored shock (`mod`) with optional prediction gate/debrief.
- **Import / source**: authored or fetched material with levels/lenses; absorb integrates its meaning.
- **Absorbed**: source material integrated into planning/prose; shown as chips/origins; removable.
- **Attachment**: scoped piece of external/reader/AI context and its semantic effect (growth unit).
- **Annotation**: reader-owned marks/pins/notes/claims/tethers/predictions.
- **Manifest**: exact context given to an AI call (Given/Used/Changed source of truth for attention-style UI).
- **Rules engine**: deterministic planner + authored wordings; always-on fallback/test oracle.
- **Naive / lazy version**: variable-bound caption shown for contrast.
- **Snapshot**: immutable full state/overlay/prose/context record; can restore/fork/compare.

---

## 12. Supplied reference file map (for deeper study)

Unpacked locally at `.temp/uploads/` (gitignored; not part of commits):

- V1: `livedoc-v1/dist/LIVEDOC-SPEC.md` (full spec), `dist/livedoc-economics.html`, `dist/livedoc-cell-biology.html`, `src/runtime-core.js` (~217 lines, pure), `src/runtime-ui.js` (~609 lines, DOM), `src/econ-model.js`/`src/cell-model.js`, `src/econ.js`/`src/cell.js`, `test/{sweep,...}.js`.
- V2: `livedoc-v2/dist/LIVEDOC-V2-SPEC.md`, `dist/livedoc-v2.html`, `src/{runtime-core.js,runtime-ui.js,econ.js,cell.js,...}`, `src2/{ai.js,app.js,sources.js,portals.js,mock.js,v2.css}`, `test/{v2.js,...}`.
- Past Graph research/backlog: `docs/mirror-research.md`, `docs/roleplay-engine.md`, `docs/request-log.md` (REQ-016/033 and 2026-12-16 entries), `docs/master-backlog-2026-12-11.md` §7.7, `.temp/livedoc-brief.md`.

If the `.temp/` unpacked copies are gone after cleanup, re-extract from the supplied zips or rely on this guide plus the commits; the V1/V2 specs are the behavioural reference for the minimal mechanisms, and this guide is the reference for the extended semantic design.
