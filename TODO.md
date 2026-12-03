# Past Graph — task ledger

Keep this list current. Only add work relevant to the app and its curriculum
questions; don't invent unrelated scenes. User-added work stays queued; don't
let it pull you off finishing what's already started. "Extra work", not
blockers.

## Curriculum scope (measured, not guessed)

Pulled live from Supabase (REST, 4,142 questions):

- **Subjects (6):** `physics`, `chemistry`, `biology`, `mathematics`, `english`,
  `economics`.
- **43 topics.** Top counts: `english:lexis-structure`, `biology:systems`,
  `english:oral-forms`, `biology:ecology`, `chemistry:organic`,
  `mathematics:geometry`, `mathematics:statistics`, `english:antonyms-synonyms`,
  `physics:electricity`, `english:novel`, `biology:genetics`, ... `economics`.
- **Question kinds:** `single` 3,806; `multi` 336. (`blanks` supported in the
  schema `questions_kind_check`, not currently seeded.)
- **Multi-step (`kind='multi'` + `steps.length>1`, 336):** 5 have 2 steps, 270
  have 3, 61 have 4. **`Step.kind`:** `math` 654, `text` 365, `scene` 45.
- **`kind='multi'` concentration:** `biology:genetics`, `chemistry:stoichiometry`,
  `physics:electricity`, `chemistry:redox-electrochem`, `mathematics:statistics`,
  `physics:kinematics`, `physics:fluids-heat`, `mathematics:geometry`,
  `biology:systems`, `chemistry:acids-bases`, `mathematics:progressions`,
  `biology:cellular-processes`, `biology:ecology`, `physics:modern-physics`,
  `mathematics:calculus`, `chemistry:rates-equilibrium`, `mathematics:trigonometry`,
  `mathematics:quadratics`, `physics:light-optics`, `physics:work-energy`,
  `physics:dynamics`, `chemistry:organic`, `physics:waves-sound`, ... plus
  `economics:policy`/`macro-growth`/`countries`, `biology:cell-structure`,
  `biology:reproduction`, `biology:excretion-nerve`, `physics:magnetism`,
  `mathematics:indices-logs`, `chemistry:atomic-structure`, `chemistry:metals-nonmetals`.
- English has 780 `single`; **no English `kind='multi'`** in DB. Economics has
  106, incl. 6 `kind='multi'`. Science/Math topics are where constructive
  stepping matters most.
- Step `title`s in DB are curriculum-phrased ("Write out the gametes",
  "Apply Hund's rule", "Add the internal resistance", "Use the apex condition",
  "Take class mid-points", "Apply Charles's law", "Find the pre-tax market",
  "Find the included angle", "Split the ester at the C–O bond", ...). Contents
  are `math` (equation/result) or `text` or `scene`. 

## What already implements the multistep model

`components/StepScene.tsx` already does constructive gating; 3-choice tiles
(true move + two authored traps: jump ahead / force answer); wrong stays
marked + explains + ring shake; coach; cells fill; progress; replay; then real
answers. Progressive reconstruction + step `kind`, transitions/remount
(`pulse`, `stageKey`, `.stage-pop`, `.g`, `.stage-cycle`). 2D SVG only; no 3D
yet.

Motifs: `detectMotif(step)` keyword match + `SUBJECT_STAGES` per subject +
`MOTIF_MAP`. `circuit`, `bridge`, `punnett`, `osmosis`, `droplets`, `mesh`,
`cell`, `flask`, `arc`, `droplet`, `punnett`, `mesh`, ... = real curriculum
examples, not random.

## Current turn (multistep + visibility) — relevant fixes only

- [x] Options not clear: `.s-opt`, `.stepcoach`, `.solved`, `.build-chips`,
      `.s-opt.s-tried` were light-on-light. Reference
      `Multi-step feed-html (1).zip` uses **dark text on white**.
- [x] `.s-opt`: `#fff` bg, `#1C1C1E`, `#D0D0D6`, `.t`600, `.m` `#5C5C61`,
      tried `#FDECEC`/`#7A1F1F`.
- [x] `.stepcoach` `#3A3A3C` on `#E9E9EE`; `.lane-label` `#5C5C61`; `.s-opt`
      `.m .katex`.
- [x] `.solved` white/dark; `.bchip` `#F2F2F7` + `.win`; `.s-replay`.
- [x] `.opt` answer: `rgba(32,26,17,.3)`, `#fffdf7`, `opt-dim .78`, mobile
      `min-height:56`. `is-complete`, compact solved.
- [x] QuestionView auto-scrolls earned answer options (`smooth`, `nearest`,
      `scrollMarginBottom:96`). Verified `scrollIntoView(listbox)` called.
- [x] `tsc --noEmit` EXIT=0.
- [x] Circuit progressive fix: `CircuitMotif` uses `g on/off`; added `.g`.
- [x] `MOTIF_LABEL.bridge` = "The bridge".
- [x] `SUBJECT_STAGES` covers **all six subjects**: `mathematics`, `physics`,
      `chemistry`, `biology`, `english`, `economics`. Previously
      English/Economics fell back to **math** stage.
- [x] Added `EnglishStage` (clause assembly) + `EconStage` (market/supply
      rebuild to equilibrium). Relevant; no roleplay/king/random.
- [x] Removed random `world`/`king` keyword trigger.
- [x] **Topic-native worlds.** `StepScene` now receives `topicSlug` and maps all
      43 seeded topics to a construction that matches the question, not a
      generic/random scene:
      - physics: arc, force, ruler, circuit, wave, flask, atom.
      - chemistry: flask, molecule, atom, circuit, graph.
      - biology: cell, punnett, web.
      - mathematics: shape, graph, bars, number line.
      - english: sentence (ready for future `multi` English items).
      - economics: market.
      - Explicit bridge/truss questions still get `BridgeMotif`.
- [x] **Progressive chunks, not one jump.** Bridge builds piers → deck →
      truss; circuit builds pair → equivalent → total; atom fills shell by
      shell; wave draws crest by crest; distribution grows bar by bar; market
      finds demand → supply → equilibrium. Progress is `built / total`, so a
      3-step question reveals exactly three chunks.
- [x] CSS-3D stage was the interim step; replaced by the real Three.js
      `Stage3D` below. The old `.world3d` / SVG motif layers are gone.
- [x] `tsc --noEmit` = 0; production `next build` = 28 routes, no compile
      errors. Local OpenNext build on Windows hangs (unsupported per adapter);
      Workers Builds on Linux is the deploy path.

## Feed v2 — the surface the graph is judged by (current)

- [x] **Fix the structural feed bugs before more visual layers.** `.feed-rail`
      and `.feed-caption` are scoped to their own `.reel-section`; each slide
      owns its rail/caption, with separate mobile bands.
- [x] **Kill the mobile min-content overflow.** `.reel-body` uses
      `grid-template-columns: minmax(0, 1fr)` + `min-width: 0`; measured
      362px body / 356px slip at 390×844, no horizontal overflow.
- [x] **Video deck, not a clip list.** `VideoDeck` is a horizontal snap rail:
      centered card autoplays muted, inactive cards show posters, swipe moves
      one card, desktop arrows + dots, chapter chips.
- [x] **Keep the modal, change its function.** `ContentPreview` now has a
      `context` chapter sheet (timed section, why-this-moment, connected
      sim/article, “jump to this moment,” full-page escape). Article/sim/
      question previews still use the player mode.
- [x] **Video-to-video sections** remain supported through the same sheet.
- [x] **Mobile fit verified at 390×844.** Builder choices end at 666px inside
      a 618px body; earned exam options end at 675px above the action band;
      stage label + segs + cells overlay the 3D instead of stacking above it.
- [x] Active video pauses when the deck section leaves view (IntersectionObserver).
- [ ] Re-check the deck with YouTube unblocked in production; the local test
      blocks `youtube.com` to keep the run fast.

## Real 3D construction engine (replaces the CSS-3D SVG stage)

- [x] **Delete the “SVG in a perspective frame” approach.** `StepScene` now
      mounts `Stage3D`; all SVG motifs, `.world3d` layers, and the CSS-3D
      stage are gone.
- [x] `components/Stage3D.tsx`: real Three.js renderer, perspective camera,
      lights, shadows, floor grid, WebGL fallback, reduced-motion path,
      cleanup, resize observer. Dynamic import from `StepScene`.
- [x] **Construction grammar** with 30 parametric builders: bridge, circuit,
      arc, wave, atom, flask, cell, punnett, shape, bars, molecule, web, force,
      flow, fluids, thermo, market, ruler, numberline, graph, sentence,
      osmosis, mesh, droplets, sequence, book, pendulum, decay, balance,
      optics. Topic selects the family; bridge/truss/suspension, half-life,
      heat-vs-buoyancy and osmosis experiments have explicit overrides.
- [x] Relevance audit pass: `flow` now carries body-system / nerve-kidney
      pathway questions instead of a generic cell; `fluids` carries
      pressure/upthrust; `thermo` carries ice/steam/heat-capacity questions;
      thistle-funnel and red-cell osmosis questions use the osmosis bench.
      English novel/comprehension now label the book as “The passage”.
- [x] Each landed step reveals/animated a chunk; unbuilt chunks show as
      low-opacity wireframe ghosts, the next chunk glows, wrong picks shake the
      world and flash the marker red. Supports 2-, 3-, and 4-step builds and
      replay.
- [x] Reduced-motion path: reveals snap to final state; no animation loop.
- [x] Stage HUD: label + segment bar on the top scrim, earned step cells on the
      bottom scrim; the world fills the card (206px mobile / 236px desktop).
- [x] Step titles are passed to `Stage3D` as labels (default/sentence builders
      engrave them).
- [x] Visually reviewed all 30 builders at 312×206 (contact sheet); fixed the
      thermo calorimeter (transparent jacket, visible liquid/ice, scaled
      thermometer) and the fluids vessel (visible water, rim/foot, stronger
      upthrust). Temporary `app/stage-lab` removed.
- [ ] Finish the 336-question audit. Topic families are native for all 43;
      the heat/fluids, body-system and osmosis overrides close the clearest
      mismatches. Remaining: spot-check the less-common step paths (measurement
      micrometer, magnetism wire, work-energy pulley) for family fit.
- [x] 390×844 multi-slide sweep (production build, 8 constructive slides):
      7/8 fit. The Tt×Tt Punnett slide ended at 699 inside a 694 body; mobile
      stage trimmed 206→198px so the lane clears the body and the 710 nav band.
- [x] The sweep caught a false bridge override on a chemistry titration
      (a step note said “bridge”); bridge is now scoped to physics.
- [x] Re-ran the 8-slide sweep after the 198px rebuild: 8/8 fit.
      Tightest is the Punnett slide (options end 691, body 694).

## Relevant backlog (not random; not blocking)

- [x] Progressive reconstruction for all 336 `kind='multi'` questions is wired
      through the 30-family 3D grammar; scene steps use the same stage. Bridge
      and circuit are two families, not the model.
- [x] `replay` resets construction and re-hides answers: `StepScene` now sends
      `onRestart`, `FeedApp`/`PracticeApp` un-mark `constructed`, and locked
      questions keep their earned answers visible. Browser verification pending.
- [ ] Verify the circuit reference in a real question (builder contact sheet
      passed).
- [ ] Optional `scripts/expand-content.mjs --go` for `blanks` etc. (not run).
- [ ] **Video-to-video connections** relevant: `content_connections`
      video→video section + `/api/connections` + `ContentPreview`; `VideoStage`
      per-section currently article/sim/note. Wire, not distract.
- [ ] `npx skills add supabase/agent-skills` (not run).

## Core requirements / shipping

- [x] Cloudflare Workers + OpenNext, not Vercel/Pages.
- [x] Connected content timed sections; article; modal; full-page.
- [x] Answer rules: single 1; blanks 1; builder 2; Beat My Path unlimited.
- [x] Article `##` + bullets; section/quote scroll; `parseArticleBlocks`.
- [x] Flutterwave settle once; payment ledger before link; `premium_until`.
- [x] `docs/flutterwave-setup.md`, `docs/cloudflare-setup.md`.
- [x] `tsc` 0; `next build` 28 routes. Local OpenNext Windows build hangs
      (adapter explicitly unsupported); Workers Builds (Linux) is the deploy.
- [x] Commit + push `origin/main` through `d7b9fac`.
- [x] Visible verify: article scroll, sim + `/sims#slug`, `?t=`, Beat, 1/2-try,
      mobile 390×844, no nav cover, inline deck/chapter jump. Test user premium.
- [x] Full 8-slide constructive sweep on the production build at 390×844: 8/8
      fit; the Titration bridge mismatch found and fixed.
- [ ] **Local `.env.local` still holds a live `FLWSECK-…` key**; switch it to a
      test key before card/webhook testing.

## User-only setup

- [ ] Flutterwave test/live keys; webhook URL + `FLW_SECRET_HASH` +
      `charge.completed`; `NEXT_PUBLIC_APP_URL`; test cards/accounts; verify
      `payments` + `premium_until`. `docs/flutterwave-setup.md`.
- [ ] Cloudflare Workers Builds (`npx opennextjs-cloudflare build`,
      `npx wrangler deploy --keep-vars`, `NEXT_PUBLIC_APP_URL`, runtime
      secrets) OR `wrangler login`/`CLOUDFLARE_API_TOKEN`. Worker secrets:
      `SUPABASE_SERVICE_ROLE_KEY`, `FLW_SECRET_KEY`, `FLW_SECRET_HASH`,
      `AI_API_KEY`/`GEMINI_API_KEY`, optional `PAYSTACK_*`, `NEXT_PUBLIC_BANK_*`.
- [ ] Supabase Auth Site URL + Redirect URLs; `connections.sql`.
- [ ] **Rotate pasted secrets**: Supabase DB password, Supabase secret/service
      key, Flutterwave live `FLWSECK-…`, `FLW_SECRET_HASH`,
      `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`; reset test-user password.
