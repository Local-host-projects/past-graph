# Mirror — research and interaction spec

Working research note for **REQ-016**. Date: 2026-12-06.

**Verdict up front.** The text ↔ artifact loop is a real interaction idea with
good learning-science support, but the support is conditional. The evidence is
strongest for making the student *commit* to a prediction or claim before the
explanation arrives, and for asking them to explain. It is weak for "watch the
prose rewrite itself". The AI layer is the least proven part and the easiest to
get wrong. Build the loop first on one simulation, with a prediction gate; add
anchors, imports and model marks only after the loop proves it teaches.

The document is called a **Mirror**. The four surfaces are **Pulls** (imports),
**Tethers** (anchors), **Subject/Readout** (artifact and prose), and **Marks**
(the model loop). A student edit to prose becomes a **Claim**; a claim is
checked, not silently obeyed.

---

## 1. What the feature is

A Mirror is a document whose prose describes the current state of an
interactive artifact, and whose artifact can be driven by that prose. It has
four connected surfaces:

1. **Pulls.** Import a source through search or documentation. It arrives
   collapsed, with source and scope visible, and can be zoomed into
   semantically — topic → section → claim/data → primary source — without
   losing the page.
2. **Tethers.** Circle, underline or select any text span, artifact part,
   import fragment or video timestamp, then draw a link to another one. Tapping
   either end flashes the other. Tethers are reader-authored relationships and
   become part of the document.
3. **Subject and Readout.** The artifact is the subject; the prose is a readout
   of its state. Change the artifact and the dependent sentences rewrite.
   Change a sentence and the artifact either follows (an explicit command) or
   checks the sentence (a claim). Text and artifact must never silently
   disagree.
4. **Marks.** Forward: the reader thickens, stars or underlines passages, and
   those marks steer what the model is given and retrieves. Backward: the
   model writes its evidence and uncertainty back as margin marks, which the
   reader can accept, erase, re-weight or contest with a quick check.

Applied to Past Graph, a Mirror sits across an article, a simulation and a
JAMB question. The student can edit "range peaks at 60°", watch the projectile
simulation disprove it, drag the angle and watch the explanation describe the
new shot, tether "vertical component" to the velocity arrow and the exact video
moment, and see the system's weak-spot guesses as questions rather than
verdicts.

---

## 2. Evidence map

Legend: **Strong** = replicated or meta-analytic; **Moderate** = consistent but
context-dependent; **Precedent** = design/engineering precedent, not causal
evidence for learning; **Caution** = evidence of a failure mode.

| # | Design claim | Evidence | What it supports in Mirror | Strength / caveat |
| --- | --- | --- | --- | --- |
| 1 | Put words and the thing they describe close together. | Mayer & Moreno (2003); Ginns (2006) meta-analysis of spatial and temporal contiguity. | The Readout belongs beside the Subject, not in a separate help panel. | **Strong**, but contiguity is not enough; do not duplicate the same sentence in three places. |
| 2 | Generating an answer improves memory more than reading it. | Slamecka & Graf (1978); generation effect across recall and recognition. | A student-edited claim is better than a prose sentence they only read. | **Strong** for memory; less direct for complex transfer. |
| 3 | Trying to retrieve before being told enhances later learning. | Richland, Kornell & Kao (2009) pretesting effect; Roediger & Karpicke (2006) testing effect. | Require a prediction/claim *before* the readout settles or the sim reveals the result. | **Strong**; unsuccessful retrieval still needs feedback. |
| 4 | Self-explanation improves understanding. | Chi et al. (1989); Bisra et al. (2018) meta-analysis, g ≈ 0.55 across 69 effect sizes. | Ask "why did that happen?" and let the student write the claim, not just move a slider. | **Strong**, but prompt quality matters; generic "explain" prompts can be gamed. |
| 5 | Productive struggle can precede instruction. | Kapur (2008). | Let the student commit to a wrong claim before the canonical explanation. | **Moderate**; works with prior knowledge and a later consolidation phase. |
| 6 | Unguided discovery is weak. | Kirschner, Sweller & Clark (2006); Alfieri et al. (2011); de Jong & van Joolingen (1998); Lazonder & Harmsen (2016). | A sandbox is not a lesson. The Mirror must pose a task and constrain the first move. | **Strong**; guidance can recede as expertise grows. |
| 7 | Fluency during study can create an illusion of understanding. | Koriat & Bjork (2005); Bjork, Dunlosky & Kornell (2013); Deslauriers et al. (2019). | Auto-rewriting prose is the biggest risk: it can feel like learning while the student watches. Prediction gate + delayed checks. | **Strong caution**; smoothness is not evidence of learning. |
| 8 | Node-link diagrams can support retention. | Nesbit & Adesope (2006), 55 studies / 5,818 participants; effects small to large depending on use. | Tethers are a disciplined, reader-made concept map. | **Moderate**; low-prior-knowledge students need scaffolding; too many links become clutter. |
| 9 | Multiple representations help only when their roles and connections are explicit. | Ainsworth (2006), DeFT framework. | Text, artifact and video should have distinct jobs and visible tethers, not be three copies. | **Moderate**; redundancy and split attention can cancel the benefit. |
| 10 | AI can improve practice performance while harming unaided performance. | Bastani et al. (2025), ~1,000 high-school maths students: GPT Base +48% during practice but −17% versus control when access was removed; a guarded "GPT Tutor" mitigated the harm. | No answer engine. AI should ask, hint, point to evidence, and require the student's own attempt. | **Strong caution**; one field experiment, but a large and directly relevant one. |
| 11 | AI explanations can increase confidence without increasing accuracy. | Steyvers et al. (2025): default explanations made users overestimate accuracy; longer explanations raised confidence even when accuracy did not improve; calibrated explanations narrowed the gap. | Show uncertainty explicitly; keep explanations short; never present model prose as the answer key. | **Moderate–strong**; lab tasks, not JAMB. |
| 12 | Raw attention weights are not a faithful explanation. | Jain & Wallace (2019); Wiegreffe & Pinter (2019) show attention can be meaningful under rigorous tests, but it is not guaranteed. | Never render "the model attended here" from raw weights. Ask the model for evidence spans and uncertainty, and verify them. | **Strong caution**; the nuance is important — do not claim all attention is meaningless. |
| 13 | Models can partially self-evaluate, but calibration is imperfect. | Kadavath et al. (2022). | Confidence marks are plausible as a signal, not a verdict; contest them with a check. | **Moderate**; calibration degrades on unfamiliar tasks. |
| 14 | Bidirectional view-update is a well-studied hard problem. | Foster et al. (2007) lenses; Czarnecki et al. (2009); Hempel, Lubin & Chugh (2019) Sketch-n-Sketch. | Use a single source of truth, provenance and least-change rules. Text → artifact cannot be fully automatic. | **Precedent**; engineering, not learning evidence. |
| 15 | Zoomable interfaces can preserve context while changing scale. | Bederson & Hollan (1994), Pad++. | Pulls can zoom semantically without a new page or a lost place. | **Precedent**; navigation pattern, not a learning effect. |
| 16 | Explorable explanations work best when authored and readable as static text first. | Victor (2011, 2012). | Keep a static-readable layer; let the reader nudge an example rather than dumping them in a sandbox. | **Precedent**; influential design essay, not peer-reviewed evidence. |
| 17 | Active learning can feel less effective while producing more learning. | Deslauriers et al. (2019). | Expect students to rate the prediction gate as harder or less helpful. Measure transfer, not satisfaction alone. | **Moderate–strong**; physics classroom study. |
| 18 | AI in education has positive average effects but a fragile evidence base. | Deng et al. (2024) meta-analysis of 69 experimental studies: better performance, affect, higher-order thinking propensity, lower mental effort; methodological limits. A 2025 ChatGPT meta-analysis was retracted in 2026. | Use AI as a tutor/responder, not as the source of truth; keep claims checkable. | **Moderate**; heterogeneous and fast-moving literature. |

### What this means

The learning case for Mirror is not "interactive documents teach". It is:

- **commit → test → explain → transfer** is well supported;
- **text next to the object** is well supported;
- **reader-made links** have moderate support;
- **auto-rewriting prose without a commitment** is the failure mode;
- **AI answer-giving** is a documented harm;
- **AI evidence/uncertainty marks** are promising but must be contestable.

---

## 3. Precise interaction model

### 3.1 Objects and ownership

| Object | Owner | Definition |
| --- | --- | --- |
| Document | Reader | A Mirror page with one Subject, one Readout layer, Pulls, Tethers and Marks. |
| Subject | Author | The interactive artifact. Its `state` is the single source of truth for quantities. |
| Readout | Generated | Prose rendered deterministically from Subject state. Always true by construction. |
| Claim | Reader | A reader-authored proposition about the Subject, usually created by editing a Readout sentence. Has status: `unchecked`, `true`, `false`, `untestable`. |
| Pull | Author / source | A read-only imported block with source, licence, retrieval date and semantic-zoom level. |
| Tether | Reader | A typed link between two anchors (text span, artifact part, pull fragment, video timestamp, question option). |
| Mark | Reader or model | A salience annotation. User marks steer context; model marks report evidence/uncertainty. |
| Snapshot | System | Immutable state + readout + tethers + marks at a moment; shareable and forkable. |

The key ownership rule: **the generated Readout is never silently rewritten by
the reader, and the reader's prose is never silently rewritten by the system.**
A reader edit creates a Claim layer over the Readout. This preserves authorship
and makes disagreement visible.

### 3.2 The four sync rules

1. **Artifact → Readout.** On Subject state change, recompute the dependent
   sentences from deterministic templates. Render after `pointerup` or ~200 ms
   of idle, not on every animation frame. Diff the words and highlight changed
   spans for ~1.2 s. Never update while the reader is selecting or typing in the
   Readout.
2. **Readout edit → Claim.** Diff the edit against the canonical Readout.
   Classify it as a **claim** ("range peaks at 60°") or a **command** ("set the
   angle to 60°"). A claim is evaluated and shown as true/false/untestable; it
   does not move the artifact. A command shows a one-tap confirmation chip
   before it moves the artifact. Ambiguous edits get one disambiguation
   question with two or three concrete options; never guess silently.
3. **No silent disagreement.** The generated Readout always matches the
   Subject. A false Claim is shown as a false claim, not used to overwrite the
   Readout. If the reader wants their claim to become the new explanation, it
   must first pass the check (or be explicitly marked as a hypothesis).
4. **Snapshot, not live co-edit (first release).** Sharing freezes the state,
   Readout, Tethers and Marks. The recipient can interact and "Fork this
   Mirror"; they cannot silently change the sender's copy. Live co-editing is a
   later problem.

Additional rules:

- **Provenance.** Every Readout span records which Subject variables it depends
  on. Hovering or tapping the span highlights the corresponding artifact part.
  This is what makes the loop legible.
- **Undo.** One undo stack across Subject, Claims, Tethers and Marks. Snapshots
  are immutable.
- **Determinism.** Same Subject state + same template = same Readout. No LLM in
  the canonical Readout path; the model may propose, but the template renders.
- **Reduced motion.** Highlighting and zoom snap; no animated rewrite.

### 3.3 Claims: exact rules

A Claim is stored as:

```ts
type Claim = {
  id: string;
  documentId: string;
  sourceSpanId: string;       // the readout sentence it edits
  text: string;               // the reader's proposition
  kind: "claim" | "command";
  status: "unchecked" | "true" | "false" | "untestable";
  evidence?: string;          // which state variable or calculation settles it
  createdAt: string;
};
```

Evaluation examples for projectile range:

- "Range peaks at 60°" → evaluate `argmax(range(angle))`; status `false`,
  evidence "the maximum is at 45° for this model".
- "30° and 60° give the same range" → compare ranges; status `true` within
  tolerance.
- "Doubling speed doubles range" → evaluate; status `true` for this ideal
  model, with a note that it ignores air resistance.
- "The range is 80 m" → compare to the current state; `false` with the actual
  value.
- "The moon's gravity is 1.6 m/s²" → `untestable` by this artifact, unless a
  source Pull is attached; then it can be checked against the source.

The `untestable` state is important: not every sentence is a simulation claim.
Do not fake a verdict.

### 3.4 Tethers: exact rules

- **Create.** Select text or an artifact part → press `Tether` (or long-press
  on mobile) → tap the target. The link is undirected by default and can carry
  a label: `causes`, `example of`, `contradicts`, `uses`, `same as`.
- **Anchor persistence.** Text anchors store quote + prefix/suffix + paragraph
  ID, never raw character indices. Artifact anchors store a stable part ID
  (`velocity.vertical`, `angle.slider`). Pull anchors store source ID +
  fragment. Video anchors store video ID + seconds.
- **Display.** Draw a thin margin line with a small dot at each end, not a line
  across the prose. Tapping either end flashes the other for ~1 s and scrolls
  it into view. A "Tethers" list is available.
- **Clutter.** Show the full tether layer on hover/focus or when toggled; cap a
  section at 12 tethers; auto-suggested tethers are dashed, a different colour,
  and require accept.
- **No silent auto-linking.** The model may propose a tether, but it appears as
  a suggestion card, not as a permanent link.

### 3.5 Pulls: exact rules

- **Sources.** Past Graph corpus plus licence-safe external sources (OpenStax,
  PhET, Khan Academy, GeoGebra, CK-12, official exam text). Never invent a
  citation.
- **Collapsed card.** Title, author/publisher, licence, retrieval date, scope,
  "open source" link. The card stays collapsed until zoomed.
- **Semantic zoom levels.**
  0. topic summary;
  1. key claims/definitions;
  2. data, derivation or worked example;
  3. primary source / full text.
  Each level keeps a breadcrumb; zooming does not navigate away.
- **Quote vs link.** "Insert quote" copies a short excerpt with citation;
  "Link only" leaves the card. Quotes are immutable; a source update shows a
  diff and requires re-acceptance.
- **Licence guard.** CC BY / CC BY-SA / public domain / official text only;
  link-only for all rights reserved.

### 3.6 Marks: exact rules

**Forward (reader → model).**

- Reader gestures: highlight, star, "I don't get this", "important", "show me
  an example".
- Marks are stored with the anchor, type and timestamp.
- The prompt includes marked passages with priority; retrieval ranks them
  higher. This is context steering, not literal attention editing.
- Show a small "using 3 of your marks" indicator so the reader can see the
  influence.

**Backward (model → reader).**

- The model returns structured marks:
  `{ claim, evidenceSpanIds, confidence: "low"|"medium"|"high", reason }`.
- Render as margin chips: "relied on this", "unsure here", "missing
  prerequisite?". Never render raw attention weights.
- Marks are guesses. A mark can be accepted, erased, re-weighted, or contested
  by a 1–2 item check. Passing the check fades the mark; failing it opens a
  targeted resource.
- Default visibility: **on demand** for the first release (a "3 marks" chip),
  not a margin full of annotations. This is an open decision; see §7.
- The model never edits the Subject, the Readout or the reader's prose. It can
  propose a Claim, Tether or Pull, which requires acceptance.
- No chain-of-thought dumps. No percentages that imply precision the system
  cannot calibrate. Prefer low/medium/high plus a reason.

### 3.7 The learning loop

Use the same four-beat task on every Mirror:

1. **Predict.** The student commits a value or claim. It locks.
2. **Test.** The artifact runs; the outcome is visible.
3. **Explain.** The student edits the claim/readout or writes one sentence of
   why. The system checks the claim and asks one follow-up.
4. **Transfer.** One near-transfer and one far-transfer question, then a
   delayed re-check.

Do not let the Readout settle before step 1. After the prediction, free
exploration is allowed. This is the difference between a Mirror and a toy.

---

## 4. Applied to Past Graph

### 4.1 First prototype: projectile range

Why this topic:

- one crisp, testable claim ("range peaks at 45°");
- a common misconception ("60° gives maximum range");
- a visible artifact with a small state (`angle`, `speed`, `gravity`);
- an existing simulation (`components/sims/ProjectileSim.tsx`) and JAMB topic;
- complementary angles (30°/60°) give a second, non-trivial claim.

Prototype content:

- Article: "Why 45°?" with three Readout sentences tied to range, max height
  and time of flight.
- Sim: existing `ProjectileSim`, extended to expose its state and a
  `evaluateClaim` function.
- Claims: "range peaks at 60°", "30° and 60° have the same range", "doubling
  speed doubles range".
- Tethers: "vertical component" → velocity arrow; "45°" → angle slider; "same
  range" → the two trajectories.
- AI (later): one hint, one evidence mark, one uncertainty mark.

### 4.2 Surfaces and code

- `components/mirror/MirrorDoc.tsx` — document shell and layout.
- `components/mirror/Readout.tsx` — deterministic template rendering + diff
  highlight.
- `components/mirror/ClaimCard.tsx` — status, evidence, accept/revert.
- `components/mirror/TetherLayer.tsx` — anchors, margin lines, flashing.
- `components/mirror/PullCard.tsx` — source card + semantic zoom levels.
- `components/mirror/MarkMargin.tsx` — model/user marks, contest flow.
- `lib/mirror/claims.ts` — claim parsing, evaluation, tolerance.
- `lib/mirror/readout.ts` — templates and provenance.
- `lib/mirror/anchors.ts` — quote/prefix/suffix + artifact part IDs.
- Reuse `ProjectileSim` state rather than rewriting the sim.

Start with `localStorage` persistence and a feature flag. Do not add Supabase
tables until the loop is validated. When it is, the tables are:

```sql
mirror_documents (id, user_id, topic_slug, artifact_kind, artifact_state jsonb,
                  readout_template, created_at, updated_at)
mirror_claims    (id, document_id, source_span_id, text, kind, status,
                  evidence, created_at)
mirror_tethers   (id, document_id, from_anchor jsonb, to_anchor jsonb, label)
mirror_marks     (id, document_id, anchor jsonb, source, kind, confidence, reason)
mirror_snapshots (id, document_id, state jsonb, created_at)
```

### 4.3 Layout

- **Desktop:** article left (max ~62ch), artifact right (sticky), margin for
  Tethers/Marks. Readout lives directly under the relevant paragraph.
- **Mobile (390×844):** artifact as a sticky card at the top of the article
  section; Readout as a bottom sheet that can be peeked or expanded; Tether
  creation via long-press; marks behind a chip. Test against the existing
  builder layout and nav band.
- **Landscape:** two columns (text / artifact), tether margin collapsed into a
  drawer.
- **Reduced motion:** no zoom animation; instant scroll and flash.

### 4.4 Free vs premium

- Free: one Mirror per subject, prediction + claim check, static Tethers.
- Premium: AI Marks, imports/Pulls, unlimited Mirrors, snapshot sharing.
- Do not paywall the prediction loop itself; that is the learning.
- Keep the existing free field kit and lab cards; Mirror is additive.

---

## 5. Prototype and evaluation plan

### 5.1 Build order

1. **Loop only.** One article + one sim + Readout + claim check + predict gate.
   No AI, no imports, no persistent tethers.
2. **Tethers.** Add create/flash/delete and the margin layer.
3. **Pulls.** Add one licence-safe source and semantic zoom.
4. **Marks.** Add forward marks and model evidence/uncertainty with contest.

### 5.2 Study

Four conditions, within one JAMB topic:

- **A:** static article + free sim.
- **B:** article + live Readout (no claim edit).
- **C:** article + live Readout + claim edit.
- **D:** article + live Readout + claim edit + prediction gate.

Measures:

- immediate near and far transfer (new projectile items);
- delayed test after one week;
- prediction accuracy and number of claim checks;
- time on task and number of artifact interactions;
- self-reported understanding and confidence (to detect the fluency illusion);
- think-aloud on a subset.

Hypotheses:

- D > C > B ≈ A on delayed transfer.
- D may feel harder and produce lower confidence than B (Deslauriers et al.).
- B may produce the strongest "I understood that" rating with the weakest
  transfer — the illusion signal.

Success criteria:

- D improves delayed transfer by at least ~0.3 SD over A without doubling time;
- students can explain why 45° maximises range;
- the "60° peaks" misconception drops;
- students do not simply watch the prose change.

Kill criteria:

- if D is no better than B, the loop is decoration;
- if students skip the prediction or ignore the Readout, simplify;
- if AI marks increase confidence without increasing check accuracy, remove
  them.

### 5.3 Instrumentation

Log (with consent): prediction value, claim text, claim status, time to first
artifact interaction, number of artifact changes after prediction, tether
creations, mark contests, and the final transfer answers. Never log free text
without a retention rule.

---

## 6. Risks and mitigations

| Risk | Why it happens | Mitigation |
| --- | --- | --- |
| Illusion of understanding | Fluent prose + smooth sliders feel like learning. | Predict/commit before the Readout settles; delayed transfer; "explain back". |
| Passive watching | The prose rewrites itself and the student only reads. | Lock the first prediction; count artifact interactions; ask for one written reason. |
| Jitter / lost place | Sentences change under the cursor. | Debounce ~200 ms; update on release; diff highlight; never rewrite while typing. |
| Text → artifact ambiguity | Natural language is ambiguous. | Claim vs command; one disambiguation question; never guess. |
| AI over-trust | Confident, long explanations raise confidence. | Short, calibrated explanations; low/medium/high; contest by check; no verdicts. |
| AI answer-giving | The model does the work. | Tutor prompts; hints/evidence; no final answer before an attempt. |
| AI salience misinformation | Raw attention is not an explanation. | Do not show raw weights; ask for evidence spans + uncertainty; verify. |
| Cognitive load | Too many surfaces at once. | One Subject, one claim, one tether task at a time; progressive disclosure. |
| Tether clutter | Every link visible. | Margin layer, toggle, cap, dashed suggestions, hover/focus only. |
| Pull hallucination | Fake citations or stale content. | Source cards with licence/date; immutable quotes; re-pull diff. |
| Performance | Re-rendering prose + 3D on every tick. | Deterministic templates; debounce; derived memo; local state. |
| Accessibility | Canvas-only interactions. | Keyboard claim/tether creation; screen-reader Readout; reduced motion; status not by colour alone. |
| Mobile | Three-column desktop layout does not fit. | Sticky artifact + bottom-sheet Readout; long-press tether; 390×844 test. |
| Authorship | System overwrites the student's words. | Canonical Readout vs Claim layer; accept/revert; undo. |
| Academic integrity | AI writes the answer. | Process evidence; no answer engine; claims checked, not generated. |

---

## 7. Open decisions for the user

1. **Text edit default.** Claim or command? Recommendation: **claim** by
   default, with an explicit "set to…" command chip. This keeps the system
   predictable and preserves the student's authorship.
2. **Model marks.** Visible by default or only when asked? Recommendation:
   **on demand** for the first release, with a small count chip. A margin full
   of guesses is noise and invites over-trust.
3. **First topic.** Projectile range is the recommendation. The alternative is
   Pythagoras (area proof) because it is visual and has a crisp claim, but the
   range misconception is stronger.
4. **Scope.** Web only first, or iPad? The whiteboard is REQ-012; Mirror should
   not wait for it. Recommendation: responsive web first.
5. **Sharing.** Snapshot + fork first, live co-edit later. Recommendation:
   snapshot.
6. **AI provider.** Keep the existing AI route/provider; do not add a second
   stack. The model only proposes marks/claims; the simulation is the judge.

---

## 8. Naming

**Recommended: Mirror.**

- The document is **a Mirror**; the prose mirrors the artifact.
- The parts: **Pull**, **Tether**, **Subject**, **Readout**, **Claim**,
  **Mark**.
- "Mirror" captures the truth constraint: the text reflects the artifact's
  current state, and a false claim is visibly false.
- It is short, pronounceable and works as a verb ("mirror this page") and a
  noun ("open a Mirror").

Alternatives:

- **Living Page** — plainest, but generic and says nothing about truth.
- **Tandem** — captures two-way motion, but sounds like a collaboration tool.
- **Gloss** — elegant for the prose-as-gloss idea, but obscure to students.

Avoid "AI document" or "smart document": they centre the model, not the
student's loop.

---

## 9. Sources

Learning science:

- Mayer, R. E., & Moreno, R. (2003). Nine ways to reduce cognitive load in
  multimedia learning. *Educational Psychologist, 38*(1), 43–52.
  https://doi.org/10.1207/S15326985EP3801_6
- Ginns, P. (2006). Integrating information: A meta-analysis of the spatial
  contiguity and temporal contiguity effects. *Learning and Instruction,
  16*(6), 511–525. https://doi.org/10.1016/j.learninstruc.2006.10.001
- Slamecka, N. J., & Graf, P. (1978). The generation effect: Delineation of a
  phenomenon. *Journal of Experimental Psychology: Human Learning and Memory,
  4*(6), 592–604. https://doi.org/10.1037/0278-7393.4.6.592
- Richland, L. E., Kornell, N., & Kao, L. S. (2009). The pretesting effect: Do
  unsuccessful retrieval attempts enhance learning? *Journal of Experimental
  Psychology: Applied, 15*(3), 243–257. https://doi.org/10.1037/a0016496
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking
  memory tests improves long-term retention. *Psychological Science, 17*(3),
  249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Chi, M. T. H., Bassok, M., Lewis, M. W., Reimann, P., & Glaser, R. (1989).
  Self-explanations: How students study and use examples in learning to solve
  problems. *Cognitive Science, 13*(2), 145–182.
  https://doi.org/10.1207/s15516709cog1302_1
- Bisra, K., Liu, Q., Nesbit, J. C., Salimi, F., & Winne, P. H. (2018).
  Inducing self-explanation: A meta-analysis. *Educational Psychology Review,
  30*, 703–725. https://doi.org/10.1007/s10648-018-9434-x
- Kapur, M. (2008). Productive failure. *Cognition and Instruction, 26*(3),
  379–424. https://doi.org/10.1080/07370000802212669
- Kirschner, P. A., Sweller, J., & Clark, R. E. (2006). Why minimal guidance
  during instruction does not work. *Educational Psychologist, 41*(2), 75–86.
  https://doi.org/10.1207/s15326985ep4102_1
- Alfieri, L., Brooks, P. J., Aldrich, N. J., & Tenenbaum, H. R. (2011). Does
  discovery-based instruction enhance learning? *Journal of Educational
  Psychology, 103*(1), 1–18. https://doi.org/10.1037/a0021017
- de Jong, T., & van Joolingen, W. R. (1998). Scientific discovery learning
  with computer simulations of conceptual domains. *Review of Educational
  Research, 68*(2), 179–201. https://doi.org/10.3102/00346543068002179
- Lazonder, A. W., & Harmsen, R. (2016). Meta-analysis of inquiry-based
  learning: Effects of guidance. *Review of Educational Research, 86*(3),
  681–718. https://doi.org/10.3102/0034654315627366
- Koriat, A., & Bjork, R. A. (2005). Illusions of competence in monitoring
  one's knowledge during study. *Journal of Experimental Psychology: Learning,
  Memory, and Cognition, 31*(2), 187–194.
  https://doi.org/10.1037/0278-7393.31.2.187
- Bjork, R. A., Dunlosky, J., & Kornell, N. (2013). Self-regulated learning:
  Beliefs, techniques, and illusions. *Annual Review of Psychology, 64*,
  417–444. https://doi.org/10.1146/annurev-psych-113011-143823
- Bjork, R. A., & Bjork, E. L. (2020). Desirable difficulties in theory and
  practice. *Journal of Applied Research in Memory and Cognition, 9*(4),
  475–479. https://doi.org/10.1016/j.jarmac.2020.09.003
- Deslauriers, L., McCarty, L. S., Miller, K., Callaghan, K., & Kestin, G.
  (2019). Measuring actual learning versus feeling of learning in response to
  being actively engaged in the classroom. *PNAS, 116*(39), 19251–19257.
  https://doi.org/10.1073/pnas.1821936116
- Nesbit, J. C., & Adesope, O. O. (2006). Learning with concept and knowledge
  maps: A meta-analysis. *Review of Educational Research, 76*(3), 413–448.
  https://doi.org/10.3102/00346543076003413
- Ainsworth, S. (2006). DeFT: A conceptual framework for considering learning
  with multiple representations. *Learning and Instruction, 16*(3), 183–198.
  https://doi.org/10.1016/j.learninstruc.2006.03.001
- Chi, M. T. H., & Wylie, R. (2014). The ICAP framework: Linking cognitive
  engagement to active learning outcomes. *Educational Psychologist, 49*(4),
  219–243. https://doi.org/10.1080/00461520.2014.965823
- Freeman, S., et al. (2014). Active learning increases student performance in
  science, engineering, and mathematics. *PNAS, 111*(23), 8410–8415.
  https://doi.org/10.1073/pnas.1319030111

Interaction and engineering:

- Victor, B. (2011). *Explorable Explanations*.
  https://worrydream.com/ExplorableExplanations/
- Victor, B. (2012). *Learnable Programming*.
  https://worrydream.com/LearnableProgramming/
- Bederson, B. B., & Hollan, J. D. (1994). Pad++: A zooming graphical
  interface for exploring alternate interface physics. *UIST '94*.
  https://doi.org/10.1145/192426.192435
- Foster, J. N., Greenwald, M. B., Moore, J. T., Pierce, B. C., & Schmitt, A.
  (2007). Combinators for bidirectional tree transformations: A linguistic
  approach to the view-update problem. *ACM TOPLAS, 29*(3), 17.
  https://doi.org/10.1145/1232420.1232424
- Czarnecki, K., Foster, J. N., Hu, Z., Lämmel, R., Schürr, A., & Yen, J.
  (2009). Bidirectional transformations: A cross-discipline perspective.
  *ICMT 2009*. https://doi.org/10.1007/978-3-642-02408-5_19
- Hempel, B., Lubin, J., & Chugh, R. (2019). Sketch-n-Sketch: Output-directed
  programming for SVG. *UIST '19*. https://doi.org/10.1145/3332165.3347925

AI and uncertainty:

- Jain, S., & Wallace, B. C. (2019). Attention is not explanation. *NAACL
  2019*. https://doi.org/10.18653/v1/N19-1357
- Wiegreffe, S., & Pinter, Y. (2019). Attention is not not explanation.
  *EMNLP-IJCNLP 2019*. https://doi.org/10.18653/v1/D19-1002
- Kadavath, S., et al. (2022). Language models (mostly) know what they know.
  arXiv:2207.05221. https://arxiv.org/abs/2207.05221
- Steyvers, M., Tejeda, H., Kumar, A., Belém, C., et al. (2025). What large
  language models know and what people think they know. *Nature Machine
  Intelligence*. https://doi.org/10.1038/s42256-024-00976-7
- Bastani, H., Bastani, O., Sungu, A., et al. (2025). Generative AI without
  guardrails can harm learning: Evidence from high school mathematics. *PNAS*.
  https://doi.org/10.1073/pnas.2422633122
- Deng, R., Jiang, M., Yu, X., Lu, Y., & Liu, S. (2024). Does ChatGPT enhance
  student learning? A systematic review and meta-analysis of experimental
  studies. *Computers & Education, 213*, 105224.
  https://doi.org/10.1016/j.compedu.2024.105224
- Wang, J., & Fan, W. (2025). The effect of ChatGPT on students' learning
  performance, learning perception, and higher-order thinking: A meta-analysis.
  *Humanities and Social Sciences Communications* — **retracted 2026**.
  Retraction: https://doi.org/10.1057/s41599-026-07310-z

Evidence note: the retraction is included deliberately. The AI-in-education
literature is moving quickly and some widely cited summaries do not survive
scrutiny. Build on mechanisms (commitment, feedback, guidance), not on a single
meta-analysis.
