# Past Graph — request log

Every product prompt from the user is recorded here, newest at the bottom.
`TODO.md` is the working ledger; this file is the source trail so a request
cannot get lost when the ledger is re-prioritised.

Status: `queued` · `active` · `done` · `parked` (blocked or waiting on data)

| ID | Date | Request | Status | Where |
| --- | --- | --- | --- | --- |
| REQ-001 | standing | Build the 2000–2025 JAMB/UTME catalog: real constructive 3D questions, connected videos/articles/sims, Pathfinder, premium access, ranked mobile-first feed. | active | `TODO.md`, `components/Stage3D.tsx`, `components/FeedApp.tsx` |
| REQ-002 | standing | Expand beyond the sciences; rich hands-on video popups; agent-based role-play worlds; ambient study music — without derailing deploy/payment. | active | `TODO.md` expansion section |
| REQ-003 | 2026-12-04 | Multistep options must be plausible transitions from the current state, never “jump ahead” or “force the answer”. Wrong picks stay visible with a reason. | done (engine), audit queued | `lib/step-moves.ts`, `components/StepScene.tsx` |
| REQ-004 | 2026-12-04 | Ledger-style interactions: click every control repeatedly and see each decision’s effect; wrong choices may continue, stop, or reveal only at the end with a buzz. | active | `components/sims/LedgerSim.tsx`, role-play engine queued |
| REQ-005 | 2026-12-04 | Pathfinder course combinations must be researched and correct for every course, especially Accounting and Commerce. | queued | `components/PathfinderApp.tsx` |
| REQ-006 | 2026-12-04 | Research Jev and serious alternatives; role-play must be a deterministic world, not an LLM toy. | research started | `TODO.md` |
| REQ-007 | 2026-12-04 | Ambient study music: solemn academic score, context-aware, not Spotify or generic music. | done (opt-in player) | `lib/ambience.ts`, `components/StudyAmbience.tsx` |
| REQ-008 | 2026-12-04 | Correction: music must **not autoplay**. You chose to play it; it may only be suggested. | done | offer + Play button in `StudyAmbience.tsx` |
| REQ-009 | 2026-12-04 | Videos need categories/tags: filter by subject (e.g. Economics), sort/read up by topic, and relate videos to exam years so students can find the right explainer. | active — subject/topic filters, search and sort added and building; year relevance still queued | `components/VideosIndex.tsx` |
| REQ-010 | 2026-12-04 | Make the generated resources feel less repetitive and more unique — especially sims and multistep questions. Add more detail and more resources, and give the free plan extra value. Repetition is acceptable when each instance has real specifics; avoid copy-paste. | active — step-choice audit clean (336 questions / 1,064 steps: 0 fallbacks, 0 duplicate title sets, 0 truncated); sim/lab uniqueness continuing | `components/Sim.tsx`, `components/QuestionView.tsx`, new free field kit |
| REQ-011 | 2026-12-04 | Build an economics macro world: goods market → IS curve, money market → LM curve, capital market, and the transitions between them; add circular flow of income and small walking agent characters. Queue after the current uniqueness/free-plan pass. | queued | economics sim family, `components/sims/` |
| REQ-012 | 2026-12-04 | Premium iPad-first whiteboard with an AI assistant: write with stylus or finger, stick notes, place problems, pin/thread connections between them. Also wire the video-to-video popup. Last request; queue after REQ-011. | queued | new whiteboard surface, `components/VideoStage.tsx` |
| REQ-013 | 2026-12-04 | Literature. Make sure Literature is a real, seeded subject, not only a curriculum stub. If the word was only context for the whiteboard, REQ-012 is the whole ask. | queued | `lib/curriculum.ts`, subject seed, content |
| REQ-014 | 2026-12-04 | Research the maths topics that genuinely need visualisation — geometry/Pythagoras, integration (disc and shell methods), logarithms, projectile motion and similar — then add the missing visual labs. Target 20 new visual kinds/sets with at least 10 question variations, reusing a lab's mechanics where the maths genuinely changes. Queue after the current step audit. | active — research note and first slice (Pythagoras, logs, disc/shell, projectile variants) built | `docs/visual-maths-research.md`, `components/sims/`, `components/LocalLabs.tsx` |
| REQ-015 | 2026-12-04 | Sign-up is missing or effectively unusable: the product lets you sign in but does not give you a clear way to create an account. Make account creation a first-class, discoverable flow and make the confirmation state actionable. | active | `components/LoginForm.tsx`, `app/login`, new `app/signup` |
| REQ-016 | 2026-12-06 | Build a living document where an interactive artifact and its prose stay true to each other: import and semantically zoom into sources, anchor/tether parts of the page, let either the text or the artifact drive the other, and add an AI loop whose marks are visible and contestable. Apply it to Past Graph articles, sims and questions. | research done — prototype queued | `docs/mirror-research.md`, article/sim surfaces |
| REQ-017 | 2026-12-07 | Multi-step learning: treat a problem as an autoregressive sequence of concrete domain moves. AI proposes candidate next moves; the learner samples one per step; the choice either blocks progress or carries them to a wrong artifact. Add more linear step systems in the style of Theresa/`feed.html`, showing every selected step, with 3D-heavy representations and 2D where it is clearer. Remove the step/move portion from single-step problems (clarified: the Beat My Path challenge belongs to multi-step questions only). | active — gate/scoring and full path log shipped; the AP construction now carries six authored wrong transitions; the remaining 335 step sets still need the same audit | `lib/step-moves.ts`, `components/StepScene.tsx`, `lib/attempts.ts`, `supabase/req017-authored-wrongs.sql` |
| REQ-018 | 2026-12-07 | Research JEV and use it for feed ranking, decision selection, and role-play/simulation characters. JEV is not a typo. Free Vercel credits may be usable; confirm access and limits before wiring it. | research done — `docs/jev-research.md`; integration queued (needs API key, cache, spend cap) | feed ranking, role-play engine, `docs/jev-research.md` |
| REQ-019 | 2026-12-07 | Mobile video viewing: landscape and full-screen support; video about 60% width with related information about 40%; pause on intercept questions and resume after answering; let the learner return to the relevant section. | active — 60/40 split, quiz pause/resume, review jump and full-screen shell built; device check queued | video surfaces, mobile layout |
| REQ-020 | 2026-12-07 | Real collaboration: preview an article or YouTube link before sharing, attach questions to timestamps or highlighted sections, share with a teacher or peer, and show answers from every respondent when the owner returns. | active — stable `/ask` links, preview composer, server grading and grouped owner inbox built; device check queued | `lib/collab.ts`, `app/api/collab`, `app/ask/[token]`, `CollabComposer`, `CollabAsk`, `CollabResponses`, `docs/collaboration.md` |
| REQ-021 | 2026-12-07 | Backlog activity database for feed personalization; premium monthly recap in the spirit of Spotify Wrapped, including progress and subject improvement. | active — activity ledger, feed signals, recap API and Recap UI built; progress UI and device check in progress | activity schema, feed ranking, premium recap |
| REQ-022 | 2026-12-07 | Book and article clubs; literature summaries for the current set text; post-JAMB/6-month performance graph. | built — TypeScript and live routes verified (`/clubs`, 2027 club, `/progress`, `/recap`); phone check pending | clubs, Literature surface, progress graph |
| REQ-023 | 2026-12-07 | Admin panel; make the user's admin account premium with full access; increase premium value by moving more content and features behind premium. | built — `/admin`, admin API, audit trail, durable self-grant, admin CSS and expanded premium shelf verified; owner still needs to add their email to `ADMIN_EMAILS` | admin route/API, pricing/entitlements |
| REQ-024 | 2026-12-07 | Ambient music library of roughly 20 focus/flow/energy tracks. Prefer open-source/public-domain scores converted to code when YouTube downloading is not licence-safe. Keep playback strictly opt-in. | active — 20-track procedural library, picker and licence record built; phone check queued | `lib/ambience.ts`, `components/StudyAmbience.tsx`, `docs/ambience-tracks.md` |
| REQ-025 | 2026-12-09 | Cover the Literature summary for the **2026/2027 JAMB set text** (confirm the official prescribed text and season, then publish licence-safe notes). | done — 2027 set text is *Wounds to Wings* by Samuel Adekoya; notes, club and archive label published | `lib/literature.ts`, `lib/clubs.ts`, `docs/request-log.md` |
| REQ-026 | 2026-12-09 | Add the annotation feature — selectable highlights and margin notes on the Literature/club reading surface. | active — select-to-highlight + margin notes built, persisted on device | `components/ReadingAnnotations.tsx`, `components/ClubView.tsx` |
| REQ-027 | 2026-12-09 | Build a clever deterministic symbolic role-play system in JavaScript/TypeScript — world facts, actor agendas, preconditions/effects, utility-scored decisions and visible reasons — instead of relying on an LLM toy. Apply it to the bill/committee role-play. | built + verified — generic engine with committee-room and policy-room labs | `lib/roleplay.ts`, `lib/roleplay-scenarios/committee-room.ts`, `lib/roleplay-scenarios/policy-room.ts`, `components/sims/RoleplayRoom.tsx` |
| REQ-028 | 2026-12-10 | Score every remaining request by how strongly it was asked for, how much it improves the initial launch, and how well it can be executed; define a grind scope for each feature and keep iterating objectively without violating the stated principles. | done — scored matrix and grind contract written | `docs/priority-matrix.md` |
| REQ-029 | 2026-12-10 | Admin growth console: every user metric, charts, and a feature bar that toggles every feature on/off, from core surfaces to the newest labs. | built — growth series, charts, feature registry/toggles and audit trail | `/admin`, `/api/admin`, `lib/features.ts` |
| REQ-030 | 2026-12-10 | Homepage feature-video rail: the latest feature walkthrough plays at the top; older feature videos scroll horizontally; leave a real slot now so a video can be attached later. | built — latest + archive rail with empty-state cards and admin attach form | `components/FeatureRail.tsx`, `/api/features`, admin |
| REQ-031 | 2026-12-10 | Web-controlled landscape cinema: rotate the page content 90° from inside the web app (not OS/accessibility rotation), lock it, flip to the other side, constrain the width, toggle 100% video vs 60/40 video + companion, and restore the page. Must work in mobile web on iOS and Android. | built — CSS-rotated cinema layer, flip, video-only and 60/40 modes, pinned companion | `components/VideoStage.tsx`, `app/globals.css` |
| REQ-032 | 2026-12-10 | Research real public-domain/out-of-copyright classical, jazz and mood music; build a full selectable library for intellectual background work and leave room to add more tracks. | built — 40-track library: 20 room scores, 10 public-domain classical themes, 5 jazz/ragtime studies, 5 deep-work moods; licence/source note | `lib/ambience.ts`, `components/StudyAmbience.tsx`, `docs/music-library.md` |
| REQ-033 | 2026-12-10 | Mirror: content exists to explain the artifact; text and artifact change each other, search brings in information that changes the article's context, circle anchors draw a line to a Vision-Pro-style portal preview, the underline persists and reopens, and answers are connected to the source/attention graph. | built — `/mirror` projectile prototype with readout, claim check, Wikipedia pulls, circle pins/portals, provenance graph and local persistence | `components/mirror/MirrorLab.tsx`, `app/mirror`, `app/api/mirror/search` |
| REQ-034 | 2026-12-10 | Real collaboration: paste a YouTube link or highlight article sections, send either to someone, and receive that person's answers. | built — article highlights already shipped; added external YouTube share composer and recipient video embed | `app/share`, `components/ExternalShareComposer.tsx`, `/api/collab`, `components/CollabAsk.tsx` |
| REQ-035 | 2026-12-10 | Two-tier pricing: ₦1,500 for 3 months and ₦3,000 for 6 months. Not ₦750 and not five months. | built — plan catalogue, pricing UI, checkout, verify/webhooks, claims and grants all read the same plan table | `lib/plans.ts`, `app/pricing`, checkout routes, `lib/premium.ts` |
| REQ-036 | 2026-12-10 | Role-play API research/integration: investigate the USL API system and JEV, integrate an optional ranker, and provide all API keys. | built adapter — server-only ranker, timeout and authored fallback; remote provider parked until the owner supplies a real URL/key | `lib/roleplay-ranker.ts`, `app/api/roleplay/rank`, `docs/roleplay-api.md` |
| REQ-037 | 2026-12-11 | Monthly Wrapped/progress feature: at the end of every month, show the learner their progress and the information drawn from the Backlog. Finish it correctly before starting anything else that depends on it and score it. | built - completed-month aggregation, `?month=` window, account Wrapped card with fresh stamp and premium gate | `components/AccountView.tsx`, `components/RecapApp.tsx`, `app/api/backlog` |
| REQ-038 | 2027-01-02 | Resend API for emails: wire the supplied send-only Resend key into transactional email. | built - branded transport + welcome, share-answer alert and Premium receipt; key stored only in `.env.local`, Worker secret documented | `lib/email.ts`, `lib/email-notifications.ts`, signup/share/payment routes |
| REQ-039 | 2027-01-02 | Replace the old role-play presentation with the supplied animated story engine, author roughly 150 stories across all 14 subjects, and integrate them into Practice and the feed. | built - bundled runtime, 150 stories / 295 questions validated, Practice stories mode and feed slides live; old role-play code/CSS removed | `lib/story-engine/`, `lib/story-data/`, `lib/stories.ts`, `components/Story*.tsx`, `components/PracticeApp.tsx`, `components/FeedApp.tsx` |
| REQ-040 | 2027-01-02 | Make Share a persistent multi-answer page: annotations/tags on article sections and video timestamps, shared or private, recipients add their own perspective (write, reuse an existing answer, or both), many respondents, owner sees all, and recipients jump to the timestamp/section with the question and answers beside it. | built - Share v2 additive over `events`, perspective wall, privacy, owner inbox, deep jumps; v1 `/ask` compatible | `lib/collab-v2*.ts`, `components/ShareSet*.tsx`, `components/ArticleShareBuilder.tsx`, `/api/collab/shares` |
| REQ-041 | 2027-01-02 | Feed needs a ranking algorithm with a daily Gemini brief suggesting what to study across subjects and formats. | built - once-per-UTC-day Gemini suggestions with deterministic daily fallback, feed boosts and welcome-card picks | `lib/feed-daily.ts`, `app/api/feed/route.ts`, `components/FeedApp.tsx` |
| REQ-042 | 2027-01-02 | Live Documents and their AI are Premium, and the LiveDoc AI should feel noticeably faster and snappier. | built - server/page gate plus AI 403 `premium_required`, tighter timeouts/token caps, client throttle, abort and stale-response guards | `lib/livedoc/access.ts`, `components/live-document/LiveDocument*.tsx`, `app/api/live-document/ai/route.ts` |
| REQ-043 | 2027-01-02 | Simplify cinema: remove the 60/40 split-pane modes and divider; one simple icon for all timestamps, move through timestamps, clicking a timestamp opens its popup immediately, and mobile must work. | built - single full-frame video, clock timestamp button + prev/next, immediate seek + popup, fullscreen overlay portal, upright desktop modal/mobile bottom sheet | `components/VideoStage.tsx`, `app/globals.css` |
| REQ-044 | 2027-01-02 | Article shares must be separate from the main article page; the Ask-question pill must appear under the selected passage (never above, covering text) and work on mobile. | built - `/articles/[slug]` reading-only, dedicated `/articles/[slug]/share` builder, legacy redirects, below-selection pill with edge clamp and mobile picker verified | `app/articles/[slug]/page.tsx`, `app/articles/[slug]/share/page.tsx`, `components/ArticleView.tsx`, `components/ArticleShareBuilder.tsx` |

## REQ-014 detail

- Research first, then build. The point is not a wall of generic charts: each
  visual has to make a specific JAMB/UTME construction visible.
- Named starting points: Pythagoras and circle geometry, volume of revolution
  (disc and shell methods), logarithms, projectile motion.
- Candidate visual families to research: circle theorems, coordinate geometry,
  trigonometric graphs and the unit circle, vectors, matrices/transformations,
  mensuration and nets, probability trees/Venn diagrams, sets, bearings,
  sequences on a number line, quadratic graphs/discriminants, inequalities,
  function transformations, limits and tangents, area under a curve, solids of
  revolution, and 3D trigonometry.
- The user asked for up to 20 new kinds and 10 variations. Treat that as
  “20 visual families if the research supports them, plus at least 10 concrete
  question variants inside the first families” rather than padding with
  near-duplicates.
- Reuse a lab's mechanics only when the specific mathematical object changes
  visibly (e.g. disc vs shell changes the slicing, not just the labels).
- Add each lab to `SIM_LABS`, the free lab surface, and a matching seeded sim
  where the DB kind constraint allows; otherwise surface it as an in-code
  lab without inventing metadata.
- Keep the step audit, economics world, whiteboard and Literature queue ahead
  of the full 20; ship a first research-backed slice (Pythagoras, logs,
  projectile/disc–shell) before expanding.

## REQ-013 detail

- `lib/curriculum.ts` already carries Literature in English with five topics:
  drama, poetry, prose, literary devices, and African literature/oral tradition.
- It has no live `subjects`/`topics` rows yet, so its slug is not usable by
  questions, videos, articles or sims. Seed the subject and topics before
  authoring content, and keep the existing JAMB Literature scope.
- If “Literature” was only the context for the whiteboard, treat REQ-012 as the
  complete request and leave this as a subject-expansion note.

## REQ-012 detail

- Premium, iPad-first whiteboard. Stylus and finger both write; palm rejection
  and a comfortable canvas matter more than a desktop toolbar.
- Sticky notes and placed problems are first-class objects, not screenshots.
  Pins/threads connect one object to another so a revision board can show a
  causal or solution path.
- AI assistant sits beside the board: it can read the current board, suggest a
  next step, and place a note only when the student asks. It must not silently
  rewrite their work.
- Video-to-video popup: while one video is playing, a timed section can open
  another video at the exact moment, not only an article/sim.
- Queue after REQ-011. Do not let the whiteboard delay deploy, payment,
  verification, or the current free-plan pass.

## REQ-011 detail

- One connected world, not disconnected charts: goods market (IS), money market
  (LM), capital market, then the IS–LM crossing and what shifts each curve.
- Make the transitions visible — a change in the goods market should move the
  IS curve and the equilibrium, not silently swap to a new screen.
- Circular flow of income: households, firms, government and the foreign sector,
  with small walking characters carrying money/resources between them.
- Characters are deterministic simulation agents, not an LLM toy. Their paths
  and the numbers must be repeatable and inspectable.
- Keep it economics-native and premium in feel; no random decorative scenes.

## REQ-009 detail

- Category level: subject shelves or chips (all six current subjects, plus new
  subjects when seeded).
- Tags: topic on every card; later add exam-year relevance (which years a video
  best supports) once that metadata is authored.
- Controls: subject filter, topic filter that narrows with the subject, search,
  and a sort control. Default should remain the curated free/premium shelves.
- Do not hide locked videos; filtering still shows them with the premium mark.
- Keep the video detail route and existing deck/annotations untouched.

## REQ-015 detail

- The signed-out entry points currently lead to a sign-in form; the only
  create-account action is a muted text link below the form. Make the two
  modes a visible pair (tabs or buttons) at the top, with a dedicated
  /signup route and a Create account action on the signed-out account page.
- Do not promise a working account when Supabase still requires email
  confirmation. After sign-up, show the confirmation state, a resend action
  and a clear next step; if SMTP is not configured, say so in the launch
  checklist instead of silently failing.
- Keep the existing password, magic-link and Google paths.
- Root cause found: the Supabase Auth Site URL is still `http://localhost:3000`
  and `mailer_autoconfirm` is false. A generated signup link redirects to
  localhost, so a deployed user cannot complete confirmation.
- Interim bridge: `POST /api/auth/signup` creates the user already confirmed
  with the service role, gated by `AUTH_AUTO_CONFIRM=1`; the client signs in
  immediately. This is a pre-launch bridge, not the public auth model. Turn it
  off after fixing Site URL, redirect URLs and SMTP.
- Add a smoke check: fresh email -> sign-up -> immediate session or
  confirmation message -> /account.
- 2026-12-06 local smoke test passed through the interim bridge: a fresh
  `tester+mirror1206@pastgraph.dev` account was created confirmed, the client
  signed in immediately, and `/account` showed the email, Free plan and Sign
  out with no console errors.
- The same test exposed signed-out CTAs ("Join free", footer/mobile "Create
  account") still rendering for signed-in users. They are now hidden behind a
  client `AuthProvider`/`AuthLinks` state; the root layout stays static.
- Re-tested on the clean production build: sign-in with the created account,
  sign-out, and the mobile More sheet all behave correctly (signed out shows
  Create account; signed in hides it). No console errors.
- Build after the chrome fix: 29 routes, `ƒ /signup`, `ƒ /api/auth/signup`.
- Still pending: the real email-confirmation path against the deployed Site
  URL, SMTP, and the Cloudflare `AUTH_AUTO_CONFIRM` secret.

## REQ-016 detail

Working name: **Mirror**. Alternatives: Living page, Tandem, Gloss. The
document is a four-surface system, and the surfaces must stay consistent:

- **Pulls (imports).** Bring in a source through search or documentation. It
  arrives as a collapsed block you can semantically zoom into: a topic expands
  into its parts, and each part can expand again, without losing the page you
  were reading. Sources and scope stay visible.
- **Tethers (anchors).** The reader underlines or circles any phrase, number,
  table cell or artifact part and draws a tether to another part of the
  document — imported material, a paragraph, a simulation control or a video
  timestamp. Tapping one end highlights the other. Tethers are user-authored
  relationships, not automatic links.
- **Subject + readout (artifact ↔ prose).** The page has an interactive
  artifact whose current state is the subject; the prose is a readout of that
  state. Editing the artifact rewrites the sentences that depend on it.
  Editing the prose is treated as a **claim to check**, not silently as a
  command: the artifact tests the claim and shows whether it holds. Changed
  words are highlighted briefly, and prose settles after the interaction
  pauses rather than flickering on every tick. Text and artifact must never
  disagree; a shared snapshot keeps the state readable when shared.
- **Marks (model loop).** Forward: the reader thickens, stars or underlines
  passages, and those marks steer the model through context, retrieval and
  prompt priority — not through literal attention weights. Backward: the
  model writes its salience and uncertainty back as marks ("I relied on this",
  "unsure here"), which the reader can accept, erase or re-weight. A contested
  mastery mark must be settleable by a quick check, not by argument.

Applied to Past Graph:

- An article on projectile range says "range peaks at 45°"; the student edits
  it to 60°, and the simulation runs the claim and visibly disproves it. This
  is generation/testing, not answer recognition.
- Dragging the simulation's angle rewrites the explanation to describe the
  current shot.
- A student tethers "vertical component" in the question to the simulation's
  velocity arrow and to the exact video moment. Their links become their notes.
- Thickened lines feed targeted pop-ups and Pathfinder's picture of weak spots;
  the system's mastery guesses appear as questions ("shaky? tap to test me"),
  can be contested by a check, and stay sparse.
- This extends the existing article ↔ simulation link rather than adding a
  separate product.

Build order and guardrails (from the research): prove the text ↔ artifact loop
on one simulation first; then anchors; then imports; then the AI marks. Use a
predict-then-edit step so the prose rewrite does not create an illusion of
understanding. Test against a plain simulation group on a later multistep
question before expanding.

Open questions: text edit as claim vs command; when prose settles (on release,
after a prediction, or on demand); whether model marks are visible by default;
how much of this fits mobile and the existing 390×844 builder layout; which
single JAMB topic is the prototype.

## REQ-017 detail

**Core model.** A problem is an autoregressive sequence of choices, not a single
answer-recognition event. At each step the system proposes a small distribution
of concrete next moves; the learner samples one. A wrong move must either block
progress or carry the learner into a visibly wrong artifact, so the consequence
is inspectable rather than merely marked wrong.

- Candidate moves must be domain moves, not generic UI moves. Example from
  rocket propellant loading:
  - fill the tanks with methane;
  - fill 60% of the tanks;
  - fill the larger tank with methane and the smaller with oxygen;
  - fill the larger tank with methane and the other with nitrogen.
- The learner should see the whole path they selected, not only the final
  answer. Each step should remain legible after it is chosen.
- Add more linear step systems in the style of Theresa and
  `C:\Users\Ramadan\Desktop\Theresa\ui\feed.html`: one continuous sequence,
  explicit selected steps, and a clear next move.
- Favour 3D representations heavily; keep 2D where the two-dimensional layout
  is genuinely clearer (tables, circuits, timelines, parsed prose).
- Remove the step/move portion from single-step problems. There is no value in
  showing step choices when the question has only one step. Clarified
  2026-12-07: the Beat My Path challenge card is the part that belongs to
  multi-step questions; single-step questions should not offer it.
- Preserve existing data, routes, answer rules, mobile layout, 3D quality, and
  the free/premium shelves.

**Done when:** the step choices are concrete transitions, wrong choices have
visible consequences, the selected path is always shown, and the Theresa-style
linear sequencer works on at least one mathematics or essay construction.

### REQ-017 audit pass (2026-12-09)

- The solved `StepScene` card now carries a full path log: every selected step,
  its artifact and its working remain visible after the final answer, so the
  learner can inspect the route rather than only the destination.
- The 2025 AP construction (“sum of the first 15 terms of 7, 10, 13, …”) now
  has six authored wrong transitions — two per step — instead of relying on
  the generic derivation. Each one is a real student move: reading the gap as
  the first term, using the term count as `d`, using `n` instead of `n − 1`,
  halving only `a`, dropping the `n/2`, and stopping at the average term.
  Reproducible change: `supabase/req017-authored-wrongs.sql`.
- Audit result: 336 multi-step questions / 1,064 steps; only the AP row above
  carries authored wrong moves, and the English shelf currently has **zero**
  multi-step questions. The next pass should author one essay construction and
  move the remaining step sets off generic derivations.
- The engine still supplies two concrete derived alternatives whenever a step
  has no authored pair; that fallback remains in place, but it is no longer the
  only layer on the audited construction.

## REQ-018 detail

- Research JEV documentation before integrating. The name is intentional; do
  not “correct” it to another product.
- First uses: feed ranking, selecting among candidate decisions, and driving
  role-play/simulation characters.
- Role-play worlds must stay deterministic and inspectable; if JEV is used for
  character decisions, the same input must produce the same character move.
- Check whether free Vercel credits cover the required API usage and document
  the limit. Do not put a paid dependency on the critical path until the free
  allowance and fallback are known.

## REQ-019 detail

- Mobile video should work in landscape and full-screen without losing the
  route or the learner's place.
- Default split: video about 60% of the width, related information about 40%.
  On narrow portrait screens, stack rather than shrink the video below a
  usable size.
- When an intercept question appears, pause the video. Resume only after the
  learner answers, and offer a control that returns to the exact section or
  timestamp that raised the question.
- Keep the existing video detail route, annotations and premium marks intact.

## REQ-020 detail

- A share action must preview the article or YouTube link first: title,
  source, section/timestamp, and the question(s) being attached.
- Attach questions to a video timestamp or a highlighted article section. The
  recipient should land on that exact point, not the top of the page.
- Share with a teacher or peer through a stable link or invitation.
- When the owner returns, show answers from every respondent, grouped by
  question and respondent, without pretending an unanswered question was
  answered.

## REQ-021 detail

- Record meaningful activity in a Backlog: questions attempted, steps chosen,
  simulations used, videos watched, articles read, time on task, and outcomes.
- Use the Backlog to personalize the feed; do not reduce it to a single opaque
  score.
- Premium monthly recap: a Wrapped-style review of progress, strongest and
  weakest subjects, step-level improvements, and a comparison with the
  learner's earlier months.
- The recap must be built from real recorded activity, not fabricated
  achievements.

## REQ-022 detail

- Book clubs and article clubs: a shared text, a reading window, discussion
  prompts, and questions attached to sections.
- Literature summaries for the current set text, with source/licence checks
  before publishing. Do not invent plot or character details.
- Post-JAMB/6-month performance graph: show the learner's trajectory after the
  exam season and across the following six months, including subject-level
  improvement and regression.

## REQ-023 detail

- Build an admin panel for content, users, entitlements, and premium status.
  Keep destructive actions explicit and auditable.
- Make the user's admin account premium with full access. The account identity
  or email is still needed before this can be applied.
- Increase premium value by moving more content and features behind premium;
  keep the existing free shelf and free field kit useful enough to demonstrate
  the product.
- Do not break settle-once Flutterwave payments, the premium slug allowlist, or
  the existing `premium_until` checks.

### REQ-023 implementation (2026-12-09)

- `app/admin/page.tsx` + `components/AdminApp.tsx`: archive counts, user lookup,
  grant/revoke premium, one-question shelf move, durable self-grant and recent
  audit rows. Non-admins see the exact email/user ID the deployment owner must
  add to `ADMIN_EMAILS` or `ADMIN_USER_IDS`.
- `app/api/admin/route.ts`: verifies the allowlist before using the service-role
  client. Every write appends an `events` row with `kind = "admin_action"` and a
  JSON ref containing the actor, action, target and note. No migration.
- The admin account already inherits premium from the allowlist. The panel can
  also write a durable ten-year `is_premium` row, which is the requested full
  access without relying on the environment forever.
- Premium expansion: added `terminal-voltage`, `periodic-group-first`,
  `mitosis-bookkeeping` and `factor-first` to the article allowlist;
  eight second-pass videos; and `market-equilibrium` to the advanced sims. The
  existing free starter articles, recent papers and free field kit remain free.
- Pricing copy now names the 2027 Wounds to Wings circle, the monthly recap and
  the six-month progress graph. The Flutterwave settle-once flow and the
  existing premium slug allowlist were not changed.
- Remaining setup: the owner must supply the email (or user ID) to place in
  `ADMIN_EMAILS` (`ADMIN_USER_IDS`). The panel deliberately does not bootstrap
  the first visitor as admin.

### Verification pass (2026-12-09)

- `npx tsc --noEmit` exits 0 across the literature, club-deck, annotation,
  admin, recap and progress work.
- Live dev server on `127.0.0.1:3000` returns 200 for `/clubs`,
  `/clubs/wounds-to-wings-reading-circle`, `/clubs/life-changer-reading-circle`,
  `/progress`, `/recap` and `/pricing`. The 2027 club payload contains all
  seven authored checkpoints and the *Wounds to Wings* season note.
- Unauthenticated `/admin` redirects to sign-in; `/api/admin` returns
  `401 {"error":"signed_out"}` rather than leaking archive data.
- The expanded premium shelf was read back from the live database: all four
  article slugs, all eight video IDs and both advanced sims exist.
- The admin console styles are now in `app/globals.css`, including the
  1080/760/430 px layouts for stats, user rows and the audit list.
- Local payment callback was corrected from `http://localhost:3001` to
  `http://localhost:3000` so the Flutterwave/Paystack redirect lands on the
  running dev server. Production must set `NEXT_PUBLIC_APP_URL` to the public
  HTTPS origin; the webhook is `/api/webhooks/flutterwave`.

## REQ-024 detail

- Target roughly 20 focus/flow/energy tracks, tagged by mood and study context.
- Prefer open-source or public-domain scores converted to code or synthesized
  locally. Do not download YouTube audio unless the licence is verified.
- Playback remains strictly opt-in: the offer may suggest a track, but only an
  explicit Play starts audio. Pause, volume, reduced-motion and tab-hidden
  behaviour must continue to work.
- Record the licence/source for every track in `docs/`.

## REQ-025 detail

- The Literature summary must match the text JAMB has prescribed for the
  2026/2027 UTME, not the 2022–2025 text carried by the archive.
- Confirm the set text and season from an official JAMB source before
  publishing; a social post or blog is not enough. Until confirmed, the page
  must state the season it actually covers instead of implying it is current.
- Publish only licence-safe notes: original analysis built from Past Graph's
  own question bank, no passages, dialogue or chapter text reproduced.
- Update the Literature notes, the book-club season copy and the exam-fact
  list together so the club cannot show a stale text beside fresh notes.
- Record the source URL/date checked in `docs/request-log.md` when confirmed.

### REQ-025 source check (2026-12-09)

- Set text: **Wounds to Wings: A Journey of Reclamation and Rise** by
  **Samuel Adekoya**.
- Season: **2027 UTME Use of English**. The user reported that JAMB replaced
  *The Lekki Headmaster* with this title; *The Lekki Headmaster* remains the
  2025–2026 text.
- Public source checked:
  `https://myschoolgist.com/news/wounds-to-wings-utme-196280/` (published
  7 December 2026) and the eleven chapter guides linked from it
  (`/wounds-to-wings/chapter-1-196325/` through `chapter-11-196335/`).
- The JAMB homepage still links a 404 UTME syllabus PDF, and the IBASS bundle
  inspected on 2026-12-09 does not expose a stable novel page. The literature
  page therefore carries a season-check line telling learners to confirm that
  the printed copy issued at their CBT centre is the same title and author.
- The archive mapping for *The Life Changer* remains 2022–2025 and is now
  labelled as archive in both the notes and the club catalogue. No old rows or
  routes were deleted.

## REQ-026 detail

- Selecting a sentence in the reading surface should offer two actions:
  highlight, or add a margin note.
- Highlights must not mutate the article text or break server rendering; the
  note list must survive a reload and stay scoped to the shared text.
- The margin-notes list should show the quoted passage, the note, a jump-to-text
  control and a remove action. Notes remain on the device.
- Keep the existing club notebook and its local persistence; annotations are
  an addition, not a replacement.
- Work at 390×844: the selection toolbar must stay on-screen and the note
  editor must not overflow the viewport.

## REQ-027 detail

- Build the role-play as a symbolic world, not a natural-language toy: facts,
  numeric meters, actors with agendas, actions with preconditions and effects.
- Actors choose from the same authored candidate set using utility scores
  derived from their agenda tags, with explicit vetoes. The same world and the
  same turn must always produce the same move; no `Math.random()` or wall clock.
- Every NPC move must expose its reasons: which agenda tag, veto or state
  condition drove it. The learner should be able to inspect and replay the path.
- Keep the engine generic enough for the queued economics agent world and for
  the existing bill-to-law stage model. JEV may later rank or sample the
  authored candidates, but it must never author effects or change the rules;
  the symbolic engine remains the validator and fallback.
- Ship one visible integration in the Government lab and document the contract
  in `docs/roleplay-engine.md`.
- The shared board is `components/sims/RoleplayRoom.tsx`; the engine owns
  `takeTurn` and `listPlayerActions`, while each scenario owns its facts,
  meters, actors, authored moves and `npcOrder`.
- Second visible integration: **The policy room** (Economics) with inflation
  control, credibility, growth and liquidity meters, a six-sitting decision
  gate, a Governor easing veto and a treasurer tightening veto. This proves the
  engine is a system rather than a single bespoke lab.
- Verification (2026-12-10): compiled the engine and both scenarios to
  `.temp/rp-test` and ran `.temp/test-roleplay.cjs`. Committee: winning path,
  early-vote loss, replay equality, first NPC move and Finance veto. Policy:
  win on the sixth sitting, blocked-decision reason, six-raise day-limit loss
  and Governor veto. `tsc --noEmit -p tsconfig.json` exits 0.
- Scope note: Bill-to-law remains the stage-checklist lab. The engine's two
  visible worlds are the committee room and the policy room; both use the same
  board and the existing `committee-*` styles.

## REQ-028 detail

- Score every remaining request on three axes: **demand** (how often and how
  explicitly the owner asked for it), **launch value** (how much it improves
  the first real release), and **executability** (how reliably it can be built
  well in the current stack).
- Publish the weights, the raw scores, the resulting order and the grind scope
  in `docs/priority-matrix.md` so the ranking can be argued with rather than
  guessed.
- Grinding rule: each feature gets a finite first scope, an acceptance test, a
  second pass that removes a measured defect, and a stop condition. "Better"
  means a measured improvement (fewer dead ends, faster path, clearer evidence,
  smaller bundle, fewer console errors, more accurate copy) — not more surface
  area.
- Every pass must preserve the standing principles: no fabricated content, no
  silent data loss, no autoplay, no client-side payment trust, deterministic
  role-play, mobile-first layouts, free/premium separation and the premium slug
  allowlist.

## REQ-029 detail

- Growth metrics: sign-ups, active learners, attempts, accuracy, time/events,
  premium conversions, revenue, pending payments and event mix over time.
- Charts must be server-derived counts from real rows, not invented data.
  Buckets are daily for the last 30 days and monthly for the wider window.
- Feature bar: one registry for every feature, grouped Core / Learning /
  Growth / Labs. Toggle writes an append-only `events` record with
  `kind = "feature_flag"`; the latest record wins. Defaults are merged so a
  missing flag never hides the product.
- The public app reads the resolved flags (cached briefly) and hides disabled
  navigation entries. Disabling a feature must not delete data or break an
  existing deep link; it makes the entry point unavailable and the route shows
  the feature-off notice.

## REQ-030 detail

- The homepage rail is an affordance now: a large latest-video card, a
  horizontal archive, and honest empty states ("the first walkthrough lands
  here") instead of fake thumbnails.
- Admin can attach a feature video with a title, one-line description, YouTube
  URL/ID and the feature it announces. The latest record becomes the hero; the
  rest become the horizontal archive.
- Clicking a card opens an in-page player. A missing video must never render a
  broken embed.
- The rail is feature-flagged (`feature-rail`) and can be pinned above the
  homepage hero without changing routes.

## REQ-031 detail

- Landscape is controlled by the web page itself. No Screen Orientation API,
  no OS rotation setting, no accessibility setting.
- On a portrait phone the cinema layer is a fixed stage whose long axis is the
  viewport height, rotated 90° with CSS. The stage is width-constrained to the
  visible long edge and the page behind it is scroll-locked.
- **Flip** rotates the stage to the other side (90° ↔ −90°). **100% video**
  hides the companion; **60/40** keeps the video at 60% and the companion at
  40% with an independent scroll. **Exit** restores the page, route, timestamp
  and scroll position.
- On a device already in landscape the stage fills the viewport without a
  redundant quarter turn. The same controls remain.
- iOS Safari does not expose element fullscreen or orientation lock for
  arbitrary pages; the CSS cinema layer is the cross-platform path and does not
  depend on either API.

## REQ-032 detail

- Real compositions, not a claim of studio recordings: public-domain scores
  (composer died long enough ago for the composition to be out of copyright)
  are transcribed as note data and rendered locally by the Web Audio engine.
  The sound recording is therefore original and no recording licence is needed.
- Categories: Focus, Flow, Energy, Classical, Jazz. Every track carries
  composer/work/era/licence metadata; the picker groups by category and keeps
  the choice persisted.
- The library leaves room for more tracks: adding a definition to the catalogue
  is enough, and the licence note in `docs/music-library.md` is the release
  gate.
- Playback remains strictly opt-in, ducks under unmuted video, suspends while
  the tab is hidden, and never claims cognitive enhancement.

## REQ-033 detail

- One artifact, one readout: a projectile launcher with angle, speed and
  gravity; the prose is generated from the current state and highlights changed
  words after the interaction settles.
- Prose edits become claims, not commands. The claim checker evaluates the
  sentence against the model and shows pass/fail with the measured evidence.
- A prediction gate asks for the expected maximum-range angle before the first
  reveal, so watching the prose rewrite cannot masquerade as understanding.
- Search is a real pull: Wikipedia results are fetched server-side, added as a
  source card, and change the "living context" of the article. The context is
  visibly attributed; removing the source removes the clause.
- Circle anchor: select prose, choose "Circle & pin", and the selection gets a
  hand-drawn ring plus an underline that persists. A line runs from the ring to
  a Vision-Pro-style portal card; the portal previews an image, video or
  explanation, opens on tap, closes without deleting the anchor, and reopens
  from the ring or underline.
- Answers/provenance: a source/attention graph lists which paragraphs, artifact
  parts and pulls an answer depends on; tapping a node flashes the referenced
  prose. The AI salience loop stays deterministic until an API key exists.

## REQ-034 detail

- The existing article-highlight share is retained: select prose → attach
  questions → preview → stable `/ask/<token>` link.
- Add an external YouTube path: paste a link, preview the real video, pick the
  subject/topic, attach questions, send. The recipient sees the embedded video
  cued to the chosen second and answers without an account.
- Owner inbox groups external shares the same way as seeded videos.
- URL parsing only accepts YouTube hosts and extracts an 11-character video id;
  no arbitrary iframe or redirect is accepted.

## REQ-035 detail

- Plan catalogue is the single source of truth:
  - **Term pass** — ₦1,500 for 3 months.
  - **Season pass** — ₦3,000 for 6 months. This is the higher plan.
- Checkout, verify routes, webhooks, settlement and grants must derive the
  amount and month count from the same catalogue; no route may hardcode a
  different price.
- Settlement remains exactly-once even when the browser callback and webhook
  race. Amount and currency are checked against the server-seeded payment row.
- Manual transfer claims accept only the two plan amounts. The live
  `transfer_claims.amount = 750` check must be widened by
  `supabase/pricing-v2.sql` before that fallback is used.

## REQ-036 detail

- Research the named "USL API system" and JEV before wiring anything. JEV is
  TypeSafe AI's System One model. USL is not assumed; record what is actually
  available and never invent an endpoint.
- Integration shape: an optional server-side ranker that receives the authored
  role-play candidates and returns a ranking. The symbolic engine remains the
  validator and the fallback; a missing key, timeout or malformed response
  returns the deterministic order.
- API keys are provider-issued secrets. The app can document the exact
  environment variables and where to obtain each key, but it must not fabricate
  keys or ship a placeholder that looks real. Until the owner supplies keys,
  the feature is parked, not silently enabled.

## REQ-037 detail

- A monthly recap is a **time-based moment**, not only a page someone remembers
  to open. When a new month starts (or the last month is complete), the account
  surface offers "Your <Month> Wrapped" with the real numbers already computed
  from the Backlog.
- The recap is built only from recorded activity: questions attempted, steps
  chosen, time on task, sims/videos/articles opened, subject accuracy, strongest
  and weakest topics, and month-over-month movement. Never invent an achievement
  or a streak.
- Free learners see the existence of the recap and a truthful summary of what
  premium adds; the full Wrapped card remains premium, matching REQ-021.
- The month boundary is local to the learner where possible, and the payload
  states the exact window it covers so a "monthly" label cannot lie.
- The existing `/recap` route and `RecapApp` are reused; this request adds the
  end-of-month surfacing, the account entry point and a clean empty state.
- Score: demand 5, launch value 4, executability 4 → 4.40. It sits beside
  collaboration and above the music library because it is a repeated request
  and the data already exists.

## REQ-028+ verification (2026-12-11)

- `npx tsc --noEmit` exits 0 after the ranker, share, Mirror and CSS passes.
- `/api/features` returns 200 with every default flag and `videos: []` until an
  owner attaches a real walkthrough; no thumbnail or embed is fabricated.
- Homepage renders the feature rail's honest empty state above the archive of
  placeholder cards. `/admin` correctly refuses an account that is not in
  `ADMIN_EMAILS` and shows the exact identity to add.
- Account (premium test user) renders the Nov 2026 Wrapped card with real
  Backlog totals; `/recap?month=2026-11` opens the same month and states its
  window. The six-month bars match the recorded attempts.
- `/api/roleplay/rank` with no provider returns `enabled: false` and the
  authored symbolic order; the board stays usable.
- External share end to end: created a YouTube share through `/share`; an
  unauthenticated request to `/api/collab?token=…` received questions without
  answer keys; an unauthenticated `respond` stored the answer; the owner's
  `mine=1` view returned the respondent, the picked option and the correct
  summary. This pass fixed a duplicate `req.json()` read in the route that had
  made every create/respond POST return 400.
- `/ask/<token>` renders the shared title, the nocookie YouTube embed, the
  sender/recipient note and the attached question with no account.
- Device pass (2026-12-11): headless Chrome at 390×844 with touch emulation
  visited `/`, `/share`, `/mirror`, `/videos/:id` and `/sims`.
  `documentElement.scrollWidth` never exceeded the viewport, so there is no
  horizontal overflow on those routes.
- Cinema entered from a real video route: `[data-cinema="left"]` applied,
  `html`/`body` overflow became `hidden`, the 90° CSS rotation rendered, the
  60/40 mode measured 462/308 px in an 800×582 viewport, flip side changed the
  rotation, and Toggle back removed the controls and restored scrolling. No
  Screen Orientation API and no OS lock are used.
- The ambience library reports "THE STUDY LIBRARY · 40 SCORES": four groups
  (Rooms, Classical, Jazz & ragtime, Deep work) and 40 track buttons. It stays
  behind the explicit Play control; choosing a score replaces the current room
  and never autoplays.
- Mirror: the 45° prediction check passed, a Wikipedia pull for "projectile
  motion" returned attributed sources, "Add to context" changed the Living
  Context block, selecting a generated sentence opened "Circle & pin", and the
  pinned tether drew one portal card plus the connector line and persisted to
  `localStorage`. Tether geometry was corrected so a card below the prose gets
  a downward curve from the underline instead of a suppressed line.
- Committee room: the optional ranker request returned 200 with
  `{enabled:false, remote:false}` and the authored order/hint stayed active.
- Account: wrapped the initial load in `try/finally` so a failed auth or
  backlog read still releases the loading state; the card then shows either
  real Wrapped data or its honest empty state instead of "Loading…" forever.
- Known non-blocking console noise: a Three.js curve in one sim canvas throws
  `Cannot read properties of undefined (reading 'x')` on `/sims`; it does not
  stop the committee or sim boards.
- Subject coverage: six subjects have question banks (Biology, Chemistry,
  Economics, English, Mathematics, Physics); the eight additional curriculum
  subjects still need authored questions before Practice can open a paper.
- Curriculum catalogue (2026-12-11): the eight mapped subjects and their 40
  topics are now rows in Supabase, written reproducibly in
  `supabase/curriculum-v2.sql`. `/practice` merges the database list with
  `lib/curriculum.ts`, so all 14 subjects appear even in a fresh environment;
  the eight without questions carry a "soon" badge and an honest in-authoring
  card instead of a paper. No placeholder questions were invented.
- Practice verification: desktop and 390-ish mobile renders list all 14
  subjects, mark exactly the eight unseeded subjects "soon" and keep the six
  question banks selectable. Government shows the in-authoring card, exposes
  its five mapped topics through Wander, and never renders a year rail or a
  "Sit this paper" button; Biology still opens its 26-year rail and 2025 paper
  card. No horizontal overflow and no console errors were observed.
- Rebuild check (2026-12-11): after the fresh production build, Mirror reloaded
  its persisted anchor and portal, drew the tether once the underline was
  active, and Account rendered the plan/Wrapped card without a stuck
  "Loading…". Practice, Mirror and Account reported no console errors.



## 2026-12-12 — Ledger consequences, Share v2, Music Room

- Ledger (`/sims#ledger-lab`) now proves three outcomes in the browser:
  a wrong-but-balanced Dr Equipment / Cr Capital entry posts, shows the live
  wrong trial balance and offers a correcting entry; the correction restores
  the balance and the journal shows both lines. A one-sided entry at
  transaction 6 marks the ledger IMBALANCED and stops final accounts; deferring
  depreciation reveals the restatement (profit N3,000 / assets N73,000 as
  posted vs N1,800 / N71,800 with depreciation) and the deferred charge can
  then be posted. Double-clicking post/correct/defer never duplicated a line;
  reset mid-entry and "Try again" returned to a clean entry 1. No console
  errors.
- Share v2 article flow: created a two-anchor set from Ecological Pyramids
  (quote + section, three questions), answered all three as a named recipient,
  reloaded and saw the same answers and name restored, then opened the owner
  answer sheet at /shares/<token>: one respondent, 3 answers, 2 correct, 67%,
  per-anchor keys/explanations. Close disabled the recipient controls and
  showed the closed banner; reopen restored collection without losing answers.
- Share v2 video flow: created a two-moment set (2:30 and 4:10) from a hall
  video and opened /s/<token>; the real YouTube IFrame player mounted (API and
  embed 200). The first recipient click on a moment exposed a React
  `removeChild` crash caused by the YouTube API replacing its mount node; the
  host is now isolated from React children and the loading text is an overlay.
  Re-test is pending the rebuilt server.

## 2026-12-12 — Music Room M1–M10 and Share v2 video re-test

- Music Room acceptance now runs as `npm run smoke:music` (headless Chrome,
  fresh signed-out profile, 390×844 touch then 1280×900). M1–M10 pass: 40 rows
  and five counts; no AudioContext before Play; Gymnopédie shows Satie/1888 and
  the public-domain motif note; Play creates exactly one engine; the selected
  track and `pg_ambience_volume=0.35` survive reload; page and floating player
  pause/play each other; filters respond to Space; the status live region is
  polite; the flag-off interception shows the closed notice, removes top,
  mobile-More and footer Music links, and creates no AudioContext; desktop nav
  shows Music; `/music` is in `sitemap.xml`.
- The first run exposed a real hydration error (#418) on `/music`: the layout
  restored a stored track before the streamed page hydrated. `useAmbienceState`
  now returns a frozen server snapshot for hydration, then re-renders with the
  restored track. The same run showed the footer Music link still ignored the
  `ambience` flag; footer feature links now share `FlaggedFooterLinks`.
  `StudyAmbience` also keeps the pill visible after playback starts elsewhere,
  so pausing from the Music Room leaves a paused transport instead of hiding it.
- Share v2 video re-test on the rebuilt production server: token
  `228254c7992c12e462f993ff2074a8a1` mounts one YouTube iframe, moment 01/02
  navigation seeks to 2:30 and 4:10, both answers save (`2/2 answered`), the
  name and answers survive a reload, and the owner sheet reports 1 respondent,
  2 answers, 2 correct, 100%. No `removeChild` crash and no console errors.
- Build note: `prebuild` now removes `.next/cache/.tsbuildinfo`; the Windows
  TypeScript worker had failed on a case-only path comparison after a cancelled
  build. `npm run build` completes; the only output is the existing Tailwind
  `::highlight()` pseudo-element warning. Screenshots:
  `docs/verification/music-mobile-2026-12-12.png` and
  `docs/verification/music-desktop-2026-12-12.png`.
## 2026-12-13 - Authored wave 1: Government and Literature

- Authored and applied 80 original practice questions: Government 40 and
  Literature in English 40, all 2025 (therefore free under the generated
  `is_free` rule). Each subject has eight questions on each of its five topics.
  The SQL is `supabase/authored-2025-government-literature.sql`; provenance,
  limits and the review record are in
  `docs/authored-2025-government-literature.md`.
- The answer key is balanced at ten A, ten B, ten C and ten D per subject.
  A deterministic shuffle replaced the first draft's repeating key pattern.
  Every item has four distinct options, one key and an explanation.
- Live read-back after the REST upsert: Government 40 rows, Literature 40 rows,
  questions 1-40 present, topic splits 8/8/8/8/8, key splits 10/10/10/10.
  `scripts/coverage.mjs --no-write` now reports 4,222 questions, 951 free and
  six zero-question subjects (Accounting, Agric, Civic, Commerce, CRS,
  Geography).
- These are authored practice items, not reconstructed or verbatim JAMB
  questions. No official paper is claimed. Literature items cover genre,
  technique and oral tradition, not a prescribed set text.
- Still open for these two subjects: a browser smoke test that opens the paper
  and reads an explanation; Literature notes/club linked from the subject page;
  years other than 2025; and the remaining six subject papers

## 2026-12-13 - Authored wave 2: Accounting and Commerce

- Authored and applied 80 more original practice questions: Financial
  Accounting 40 and Commerce 40, all 2025 and therefore free. Each subject has
  eight questions on each of its five topics. SQL:
  `supabase/authored-2025-accounting-commerce.sql`. Provenance, review record
  and limits: `docs/authored-2025-accounting-commerce.md`.
- Keys are balanced at ten A, ten B, ten C and ten D per subject. Live read-back
  after the REST upsert: 40/40 rows, questions 1-40 present, topic splits
  8/8/8/8/8, key splits 10/10/10/10, four options and a present key on every
  row, no structural problems.
- `scripts/coverage.mjs --no-write` now reports 4,302 questions and 1,031 free.
  Ten subjects have questions. Four remain at zero: Agric, Civic, CRS and
  Geography, covering 20 topics.
- These are authored practice items, not verbatim JAMB questions. The
  Accounting paper is objective single-answer practice, not a full ledger or
  financial-statement construction paper.
- Still open: the four remaining subject papers, a browser smoke test of the new
  practice papers, and a coverage export refresh once all eight subjects land

## 2026-12-13 - Authored wave 3: Geography and CRS

- Authored and applied 80 more original practice questions: Geography 40 and
  Christian Religious Studies 40, all 2025 and therefore free. Each subject has
  eight questions on each of its five topics. SQL:
  `supabase/authored-2025-geography-crs.sql`. Provenance and limits:
  `docs/authored-2025-geography-crs.md`.
- Keys are balanced at ten A, ten B, ten C and ten D per subject. Live read-back:
  40/40 rows, questions 1-40 present, topic splits 8/8/8/8/8, key splits
  10/10/10/10, four options and a present key on every row, no structural
  problems.
- `scripts/coverage.mjs --no-write` now reports 4,382 questions and 1,111 free.
  Twelve subjects have questions. Two remain at zero: Agric and Civic, covering
  10 topics.
- These are authored practice items, not verbatim JAMB questions. CRS items stay
  with widely taught curriculum material and do not claim to settle disputed
  doctrine.
- Still open: the Agric and Civic papers, a browser smoke test of the new
  practice papers, and a coverage export refresh once all eight subjects land

## 2026-12-13 - Authored wave 4: Agric and Civic

- Authored and applied the final 80 original practice questions: Agricultural
  Science 40 and Civic Education 40, all 2025 and therefore free. Each subject
  has eight questions on each of its five topics. SQL:
  `supabase/authored-2025-agric-civic.sql`. Provenance and limits:
  `docs/authored-2025-agric-civic.md`.
- Keys are balanced at ten A, ten B, ten C and ten D per subject. Live read-back:
  40/40 rows, questions 1-40 present, topic splits 8/8/8/8/8, key splits
  10/10/10/10, four options and a present key on every row, no structural
  problems.
- `scripts/coverage.mjs --no-write` now reports 4,462 questions and 1,191 free
  across 14 subjects and 83 topics. No subject is empty. All 83 topics have
  connected content, but three science topics still have no questions:
  `biology/systems`, `chemistry/acids-bases` and `physics/work-energy`.
- This completes the eight-subject authored-paper backlog. It does not prove a
  complete 2000-2025 archive: each newer subject still has only a 2025 paper.
- Still open: the mobile layout rebuild check, a browser smoke test that opens
  each new paper and answers a question, and the refreshed coverage export.

## 2026-12-15 - Mobile fit and subject UI smoke

- Request: the mobile layout overflows horizontally a little and does not fit
  the screen. Three fixes: the footer link row now wraps with `flex-wrap` and
  centered `gap-y-2` (`app/layout.tsx`); the homepage sample equation sits in a
  scrollable block so it cannot widen the card (`app/page.tsx`); the Advisor
  composer input gets `min-w-0` so its flex row fits 320px
  (`components/AdvisorChat.tsx`).
- Practice UI copy now tells the truth about paper length: removed the false
  "30 questions" blurb, "NO year-030" and "30 QUESTIONS" badges, changed the
  badge to "FULL PAPER" and noted that the eight newer subjects have 40
  questions (`components/PracticeApp.tsx`).
- Added `scripts/smoke-mobile.mjs`, a reusable headless-Chrome check that
  emulates 390x844 and 320x640 phones, loads each route, requires
  `scrollWidth <= clientWidth`, prints the widest offending elements and can
  save screenshots. Run: `node scripts/smoke-mobile.mjs --url=http://localhost:3000 --shots=.temp/mobile-final`.
- Result on the production build: 20/20 checks pass across `/`, `/practice`,
  `/music`, `/pathfinder`, `/pricing`, `/sims`, `/videos`, `/ask`, `/login`
  and `/signup`; every route reports client 390/scroll 390 and client 320/
  scroll 320. The one console line is a benign 404 for Chrome's automatic
  `/favicon.ico` probe; the app's declared icon is served.
- Subject UI smoke: on the production build at 390x844 the practice list has
  no `SOON` badges and names all 14 subjects; each of the eight newer papers
  opens with 40 sections, four options, an answer can be picked and the
  EXAMINER'S NOTE explanation is shown (8/8). The reusable script is
  `scripts/smoke-subjects.mjs`; it also confirms `/` and `/practice` fit
  320px. Evidence screenshots:
  `docs/verification/subject-list-390-2026-12-15.png`,
  `docs/verification/subject-paper-government-390-2026-12-15.png`; mobile:
  `docs/verification/mobile-home-320-2026-12-15.png`,
  `docs/verification/mobile-pathfinder-320-2026-12-15.png`,
  `docs/verification/mobile-practice-390-2026-12-15.png`,
  `docs/verification/mobile-music-320-2026-12-15.png`.
- Docs updated: master backlog `SOON` checkbox ticked, Latest/Current wave
  lines refreshed, TODO subject-smoke and mobile-overflow items ticked.
## 2026-12-16 - Bug batch: practice, modals, cinema, Live Document, music, recap, clubs, projectile

- Request: fix new-subject practice papers and mobile modals; rework video
  cinema and mobile layout/contextual popups; rebuild the projectile simulation
  from researched designs; replace the music catalogue with supplied MP3 zips;
  rename Mirror to Live Document per `livedoc-v1.zip`/`livedoc-v2.zip`; add
  last-month AI recap; simplify clubs and add chat.
- Practice: added `app/api/practice/route.ts` (paginated Supabase reads,
  timeouts, explicit 400s) and rewired `components/PracticeApp.tsx` to load
  counts/papers via the API with Supabase fallback, stale-request guard and
  retry UI. Production checks: counts 200 (14 subjects), all eight newer
  subjects return 40-question 2025 papers, missing params 400, mock 71.
  `scripts/smoke-subjects.mjs` passes 8/8 click flows and deep links.
- Modals: fixed CSS for preview sheet scrolling, z-index, mobile More sheet,
  feature player, quiz overlay and Live Document portal modal in
  `app/globals.css`. ContentPreview on `/feed` 6/6 checks at 390/320;
  CollabComposer and More sheet fit with reachable close; `smoke-mobile.mjs`
  20/20.
- Cinema: `components/VideoStage.tsx` + new `components/CompanionContext.tsx`
  implement pure-video default, timed prompt above frame, click-to-split 60/40
  companion (real Wikipedia/OSM data and hands-on sims), X back to video, and
  rotated-portrait rows so the vertical simulator sits beside video. 43/43
  CDP checks at desktop/portrait/landscape (`.temp/verify-cinema.mjs`).
- Projectile: `components/sims/ProjectileSim.tsx` rebuilt as a target game
  (draggable cannon/target, sliders, Earth/Mars/Moon gravity, air resistance,
  predicted arc, last-shot trail, apex, impact/velocity vectors, hit/short/long
  scoring); brief/challenges/hint updated in `lib/sim-labs.ts` and
  `components/Sim.tsx`. Focused browser check still open.
- Live Document: `app/live-document/route.ts` serves
  `public/live-document/livedoc-v2.html`; `app/mirror/page.tsx` 307
  redirects; nav/mobile/features/sitemap updated in `components/MobileNav.tsx`,
  `components/FlaggedNavLinks.tsx`, `lib/features.ts`, `app/sitemap.ts`.
  Verified title, no Mirror wording, 390/320 fit, doc switch, settings dialog,
  and mock writer plan (14 prose blocks, 0 errors).
- Music: supplied zips unpacked to `public/music/` (43 MP3s: 30 classical,
  13 jazz); `lib/music-catalog.ts` generated from filenames/ID3/CREDITS;
  `lib/ambience.ts`, `components/StudyAmbience.tsx`,
  `components/MusicRoom.tsx` and `app/music/page.tsx` moved to one lazy
  `HTMLAudioElement` with opt-in playback. Docs `docs/music-library.md` and
  `docs/ambience-tracks.md` rewritten honestly (classical licence gap stated;
  jazz provenance cited). `scripts/smoke-music.mjs` passes M1–M10.
- Recap: `lib/backlog.ts`, `app/api/backlog/route.ts`,
  `components/RecapApp.tsx` add month switch, closed-month Wrapped framing,
  paginated reads, on-demand AI review (`?ai=1`) grounded only in shown
  aggregate metrics with 4/10min rate limit and ledger fallback. Verified
  premium month switch to Nov 2026 Wrapped, AI request/success/fallback, free
  lock and API payload, signed-out surface.
- Clubs: removed notebook clutter in `components/ClubView.tsx`; added
  `components/ClubChat.tsx` and `app/api/clubs/chat/route.ts` using the
  `events` ledger (`club_message:<slug>`, signed-in only, premium gate,
  500-char plain text, 10 posts/min). Verified signed-out, send/reload (test row
  cleaned up), premium gate, free club access, 404/401 API cases.
- Testing notes: the 59-check round suite ran 56/59; all three failures were
  harness-side (signed-out selector copy, month-switch race, fallback label
  regex) and were confirmed with targeted reruns. `npx tsc --noEmit` and
  `npm run build` passed. Six screenshots copied to `docs/verification/`
  with `-2026-12-16` names. Master backlog rows/sections/log updated.
- Still blocked/open: real-device YouTube pass; projectile browser check;
  Live Document placement/persistence; year matrix; recap timezone/empty-state;
  collab-v2 SQL, admin identity, payments/HTTPS/SMTP, Cloudflare static output,
  USL/JEV provider, feature video, brochure provenance.

## 2026-12-20/21 - Coverage expansion, year flow, Step feed & role-play, native LiveDoc

- Request (saved in `docs/prompt-2026-12-20.md`): verify every subject/year
  visually and give every subject ≥20 JAMB-relevant topics; add multi-step
  questions across subjects (Government first) using Theresa `feed.html`
  mechanics; build a native multi-step feed with branching role-play worlds and
  a 3D stage (bumper harvest, tax incidence); finish the LiveDoc programme
  natively (50 docs, bidirectional prose ↔ model, never serve raw HTML); record
  the annotation question type for later; update ledgers and push.
- Coverage: authoring kit `scripts/topics/_kit.mjs` plus 14 subject packs in
  `scripts/topics/*.mjs` and applier `scripts/apply-topics.mjs`; 197 new
  authored topics and 788 questions written to Supabase and read back through
  PostgREST. `lib/curriculum.ts` `NEW_SUBJECTS` fallback now lists 20 topics
  per newer subject. Snapshot `supabase/topics-expansion-2026-12-20.sql`.
  `scripts/coverage.mjs` regenerated `docs/coverage-2026-12-11.md`/`.csv`
  (658 data rows): 14 subjects, 280 topics, 5,263 questions (1,992 free;
  349 multi-step, 1,113 steps), 31 articles, 51 videos, 6 sims, 0 topics with
  zero questions, 0 topics with no connected content. No filler and no
  fabricated sources; public libraries were not needed for original practice
  items.
- Multi-step expansion: `scripts/multistep/_kit.mjs` plus 10 subject packs and
  `scripts/apply-multistep.mjs`; 13 authored 3–4-step constructive questions
  (two explained wrong moves per step, keys rotated A–D) written and read back
  (Government 4: institutions, elections, federalism, constitution; English,
  Accounting, Economics, Geography, Civic, Commerce, CRS, Agric and Literature
  1 each). Snapshot `supabase/multistep-expansion-2026-12-21.sql`. Existing
  duplicates on five topic slugs in the topics snapshot were excluded so the
  multi rows stay in their own snapshot.
- Year flow: `app/api/practice/route.ts` adds `yearsBySubject` to
  `/api/practice?counts=1`; `components/PracticeApp.tsx` filters paper and mock
  year rails to years that hold questions, keeps a still-valid selected year or
  clears an invalid one on subject switch, and shows an explicit
  `NO PAPER FOR {year}` slip (topic-practice and latest-paper actions) when a
  deep link asks for a year with no questions. Expected real combinations:
  5 core subjects × 26 years + Economics × 5 + 8 newer subjects × 1 = 143
  (the earlier "138" count was a miscount; the audit computes it dynamically).
- Step feed: `/steps` (`app/steps/page.tsx`, `components/steps/StepsFeedApp.tsx`,
  `TrailSlide.tsx`, `RoleplaySlide.tsx`, `lib/step-feed.ts`,
  `lib/step-feed-data.ts`) renders nine locked-order slides: complete-the-square
  equation trail, bumper-harvest role-play, bill-to-law timeline,
  tax-incidence role-play, cash-account ledger (rows fill with a live balance),
  essay integrity phases, veto-override role-play, national-income working
  rows and max-of-three algorithm. Only completed + current slides render;
  wrong moves are explained, cost points and are removed; each item finishes
  with a score and finale; the wrap slide lists per-item scores and the full
  path log with copy, `.txt` download and restart. Styling is appended to
  `app/globals.css` in the Past Graph paper/ink/zest theme; nav and mobile More
  links sit behind flag `feed`.
- Role-play + 3D: `lib/roleplay-feed.ts`, `lib/roleplay-feed-scenarios.ts`,
  `components/RoleplayStage3D.tsx` (Three.js) place a protagonist at centre
  with small background characters and other parties who own rules, agendas and
  meters. Each step is a choice; prompts react to live state, the world and
  parties react, effects are itemised and a target outcome is shown. Economics
  bumper harvest (subsidy / minimum price / maximum price → price range) and
  tax incidence (absorb / pass on / survey elasticity → perfectly elastic
  market changes the next options) plus Government veto override (campaign /
  whip / talks → override or amendment).
- Tab bar CSS: the `/steps` Playwright audit found `.mobile-tabs` still showing
  at desktop widths because the unlayered `.mobile-tabs { display: grid }` rule
  outranked Tailwind's layered `sm:hidden`, intercepting clicks on lower page
  chrome. Restated `display: none` for `.mobile-tabs` and
  `.mobile-more-backdrop` at ≥640 px in `app/globals.css`; rebuilt and re-ran
  the audit.
- LiveDoc: native `/live-document` and `/live-document/[slug]` replace the raw
  `livedoc-v2.html` (deleted; never served), 50 teaching documents across the
  14 subjects in `lib/livedoc/docs/*.ts`, planner and deterministic rules
  oracle with typed edit intents (`lib/livedoc/engine.ts`, `edits.ts`), and a
  validated optional AI wording / edit endpoint
  (`app/api/live-document/ai/route.ts`). Guide: `docs/live-document-guide.md`;
  validator passes 50/50.
- Annotation question type: recorded as deferred in
  `docs/prompt-2026-12-20.md` §6 (drag hooks/tags onto image/simulation/3D
  artifact, judged placement). A search of `docs/prompts/` and all docs found
  no earlier annotation-question spec; existing "annotation" code is text
  highlighting/notes in the reader and LiveDoc marks. Not shipped because the
  live `questions_kind_check` constraint still gates new question kinds.
- Verification: Playwright `.temp/audit-steps.mjs` **132 pass / 0 fail** (nine
  trails, all role-play branches, ledger balance, wrap 9/9 average 98/100 with
  download/copy/restart, 3D canvases, 390/320 fit, no page/console errors);
  Playwright `.temp/audit-year-flow.mjs` **62 pass / 0 fail** — all **143/143**
  subject×year papers opened (5,263 question sections, the whole bank),
  unavailable-year deep link and fallback actions, mock union rail and 390/320
  fit, zero upstream retries or 500s. Paper-bank resilience added after a
  143-paper probe found 140 OK and 3 transient upstream `fetch failed`
  responses (one 79s stall): `/api/practice` retries each Supabase read up to
  three times with a 9s per-attempt ceiling and short backoff, and the practice
  client budget is 35s. Screenshots: `docs/verification/steps-feed-*-2026-12-21.png`
  and `year-flow-*-2026-12-21.png`.
- Open after this round: LiveDoc placement beside articles/sims/questions and
  server persistence; annotation question type build; real official papers for
  the newer subjects remain 2025-only (nothing fabricated); real-device pass;
  production blockers unchanged (collab-v2 SQL, payments/HTTPS/SMTP, Cloudflare
  LiveDoc static output, USL/JEV provider, feature video, brochure provenance).

## 2026-12-22 - Cinema layout and popup side-by-side fix

- Request: on a vertical/portrait screen the video popup/companion should sit
  below the video (there is no room beside it); on a horizontal/landscape
  screen or 90° cinema it must be beside the video at 60/40, not below it.
- Root cause: `VideoStage` sets `data-cinema="off"` outside cinema, but the CSS
  used the attribute-presence selector `[data-cinema]`, which still matches
  `data-cinema="off"`. Cinema-only rules leaked onto the normal video page:
  `.watch-side` was hidden in `data-mode="video"`, `.video-frame` collapsed to
  zero height, and the grid overrides blocked the normal landscape split.
- Fix: all 14 `[data-cinema]` selectors in `app/globals.css` are scoped with
  `:not([data-cinema="off"])`. `components/VideoStage.tsx` also carries a
  request-sequence guard so a pending sim/article lookup cannot reopen a
  companion after close, 100% video, enter or exit; the cinema 100% video
  control now clears the pane (and its pending lookups) before returning to
  pure video.
- Verification: `npx tsc --noEmit` exits 0. Playwright
  `.temp/audit-cinema-fix.mjs` **18 pass / 0 fail** — portrait normal 390×844
  (336×189 video frame, companion below, close button reachable); rotate with
  popup already open (60/40 beside, ratio 0.600, 844/844 fit); fresh landscape
  normal 844×390 (beside video, ratio 0.600, frame 438×247, close button in
  viewport, closing restores 766px video); rotated portrait cinema 60/40;
  landscape cinema 60/40; 100% video removes the companion and 60/40 returns a
  side-by-side companion; zero horizontal overflow and zero page errors.
  Hardened `.temp/verify-cinema.mjs` (waits for the new document and hydrated
  player, then polls real Wikipedia context) **43/43** with no console errors.
  Production build and restart clean. Screenshots:
  `docs/verification/cinema-fix-portrait-below-2026-12-22.png`,
  `cinema-fix-landscape-6040-2026-12-22.png`,
  `cinema-fix-rotated-split-2026-12-22.png`.

## 2026-12-26/28 - Literature, Clubs workspace, fit and Flutterwave payments

- Request: repair and evolve Past Graph so all authored surfaces render live;
  finish the redesigned Clubs workspace (WhatsApp-style Chat + regular-feed
  Club Feed, shared goal/topic rooms); set up bank-transfer payment with
  Flutterwave plus the payment callback/webhook and Supabase auth callback, and
  explain how to add them in the Supabase dashboard; improve desktop
  side-by-side layout for interactive slides and mobile vertical-space use
  without tiny scaling or inner scrolling.
- Literature: shelf + reader at `/literature` and `/literature/[slug]` with
  chapter notes, checkpoint questions and reading circles; current 2027 set
  text *Wounds to Wings* and archive *The Life Changer* (2022–2025) rendered
  and live-tested; `lib/literature-data.ts` snapshot cache/fallback; years
  beyond 2025 remain honest (no invented texts or papers).
- Clubs: `/clubs` prompt-to-club home, 280-topic-room directory (5,277
  questions), literature cards; `/api/clubs/create` returns stateless
  `goal--<words>--<hash>` slug (400 `prompt_too_generic`, 422 `no_match`,
  optional best-effort `prompt_clubs` table). Goal and topic rooms render one
  `ClubWorkspace`: Club Feed (regular snap-scroll question walk with
  walk-through/role-play/reaction extras) and WhatsApp-style Club Chat on a
  right-side Chat ↔ Feed tab (`?tab=chat`, `?q=`/`?x=` deep links). Guest chat
  explains sign-in before auth and sends zero POSTs; tagged/public payloads do
  not leak answers. Chat supports replies, notes, voice notes, question/extra/
  note/video attachments (4 max), tags, leaderboard and feed→chat sharing;
  `/api/clubs/group` handles goal+topic GET hydration and POST validation/caps.
  `/api/feed` cache/hydration/completeness filtering retained.
- Fit/layout: multi-step desktop ≥900px uses stage/visual left + choices/earned
  options right; compact built/locked state folds stage to a 48px outline
  strip; mobile stacks with short-phone density and outer-scroller fallback;
  no tiny scaling or inner scrolling. Static extras audit clean (12 trails/49
  stages/147 options, 5 role-plays/32 nodes/18 outcomes, 2 reactions/10 stages,
  6 sim labs, 0 issues).
- Payments/auth: Term ₦1,500/3 months and Season ₦3,000/6 months (legacy ₦750
  stays settleable); hosted Flutterwave checkout requests `banktransfer` or
  `card,banktransfer`; webhook verifies `verif-hash` constant-time and settles
  `pending→success` once before `grantPremium`; verify route checks ownership;
  `/pricing/success` polls/retries; `/auth/callback` handles PKCE `?code=` and
  `?token_hash=&type=`, sanitises `next`; operator guide
  `docs/payments-auth-dashboard-setup.md` gives exact URLs and dashboard steps;
  stale ₦750 copy corrected in `docs/flutterwave-setup.md`, `README.md` and
  route comments.
- Verification (build11, local production server): build exit 0; premium
  settle-once unit test 28/28; payments/auth/webhook route checks 22 pass /
  0 warn / 0 fail; Clubs home harness 24 pass / 0 fail; signed-in chat harness
  50 pass / 0 fail; workspace inspect goal/topic/steps at desktop/390/320 all
  fit with rail/caption no overlap, 0 console errors, guest 0 POSTs; multi-step
  click-through clean (bodyScroll 0, cardBottomInView, no rail/caption hit);
  `verify-app` feed/docs/rest regression 264 pass / 0 fail (22 visits clean,
  LiveDocs 50/50, `/steps` 307 → `/feed`, `/api/feed` 21 mixed items with 4/4
  complete questions); fresh screenshots in
  `docs/verification/clubs-*-2026-12-27.png` and
  `docs/verification/chat-*-2026-12-28.png`.
- Live audit after Cloudflare deploy of `0d36f1d`: `/clubs` home, goal and
  topic rooms, `/feed` (20 snap sections with trail + reaction), `/steps` →
  `/feed`, `/literature` shelf and both readers, `/pricing` (₦1,500/₦3,000 +
  Bank transfer), `/auth/callback` → `/login?error=auth`, LiveDocs 50/50,
  `livedoc-v2.html` 404, `/api/feed` 21 mixed items (4/4 complete questions),
  `/api/clubs/groups` 280/5,277 db, `/api/clubs/group` complete, `/api/clubs/create`
  400/422/200 stable slug, mobile 390/320 fit, 0 page/console errors; desktop/
  API sweep 43/43 non-mobile checks and separate mobile sweep 8/8 (two mobile
  gates hit a local connection drop in the desktop run). Degraded until Worker
  secrets are added: checkout/webhook/verify return 503 `not_configured` and
  chat shows "Live chat isn't connected on this deployment yet"
  (`socialUnavailable: true`, missing `SUPABASE_SERVICE_ROLE_KEY` alongside
  Flutterwave keys/hash). Evidence
  `docs/verification/live-audit-*-2026-12-28.json`, `live-*-2026-12-28.png`.
- Still owner-blocked: Supabase Auth URL Configuration/SMTP and removing
  `AUTH_AUTO_CONFIRM`; `supabase/upgrade.sql` + `pricing-v2.sql` (+ optional
  `prompt-clubs.sql`); Worker secrets `SUPABASE_SERVICE_ROLE_KEY`,
  `FLW_SECRET_KEY`, `FLW_SECRET_HASH` and build var `NEXT_PUBLIC_APP_URL`;
  registering the Flutterwave webhook; live Flutterwave verification (local
  `.env.local` key is live-mode, so test-mode checkout is unverified).

### 2026-12-29 - Auth callback session fix + direct email/password sign-in

- Auth callback: `/auth/callback` collects Supabase's outgoing cookies and sets
  them directly on the redirect response. Middleware forwards a bare Site URL
  fallback (`/?code=...`, `?token_hash=&type=...`, `?error_code=...`) to
  `/auth/callback?next=/account`; `/login?error=auth` explains an expired link.
- Account page: `/api/me` returns the signed-in email; `AccountView` renders
  from `/api/me` first and loads attempts stats + recap independently with
  timeouts, so a slow Supabase REST query cannot leave `/account` on Loading.
- Direct email/password: `/api/auth/signup` no longer uses
  `AUTH_AUTO_CONFIRM`; with the service-role key it creates confirmed users and
  confirms legacy unconfirmed accounts. `LoginForm` drops the magic-link,
  confirmation and resend UI; the `signUp` fallback signs in directly when
  Supabase Confirm email is off, and first sign-in confirms a legacy
  unconfirmed account before retrying.
- Verified locally: `npx tsc --noEmit` exit 0; `npm run build` exit 0
  (build13); `.temp/verify-auth-fix.mjs` **6 pass / 0 fail** (login UI no email
  code, direct signup + `/account` email shown, legacy unconfirmed account
  confirmed + signed in, token_hash callback -> `/account` email shown, root
  `/?code=` -> `/auth/callback` -> `/login?error=auth`, Google OAuth start
  includes PKCE verifier and `/auth/callback?next=/account`).
- Owner step for live: Worker lacks `SUPABASE_SERVICE_ROLE_KEY`; turn Confirm
  email OFF in Supabase -> Authentication -> Providers -> Email (or add the
  Worker secret) so fallback direct signup works.

### 2026-12-30 - Theme, design & visual system guide

- Request (pauses auth hardening): produce a comprehensive theme/design
  document (Markdown, skill or PDF) describing the site's theme, design,
  layout, colours and every visual detail, usable by another agent to start
  building/designing or making a video.
- Delivered `docs/theme-design-guide.md` (14 sections): brand/theme, design
  tokens, typography, layout/chrome/motion primitives, core components,
  surface-by-surface specs for all current routes, motion/sound, responsive and
  touch behaviour, accessibility, voice/copy, known inconsistencies, an
  implementation brief and a video/motion brief (60s master, 30s, 15s, 6s
  bumper, shot list, production/deliverables checklist). Proposed extensions
  and video direction are clearly separated from observed implementation.

### 2026-12-30 - Auth hardening verification

- Hardened auth after code review: origin-parsed `safeNext` (rejects
  backslash/protocol-relative/absolute redirect targets), `Cache-Control:
  no-store` on callback and `/api/me`, middleware bypass for `/auth/callback`
  and `/api/auth/signup`, timed profile upserts, `/api/me` 4s profile timeout,
  `CF-Connecting-IP` rate-limit key, explicit signup error codes/timeouts,
  `AuthProvider` server-session fallback, local-scope sign-out fallback.
- Verified locally against production build14 (`next start -p 3000`):
  `npx tsc --noEmit` + `npm run build` passed;
  `.temp/verify-auth-fix.mjs` **6 pass / 0 fail** (one earlier attempt failed
  on a transient Supabase network error, then passed cleanly);
  `.temp/verify-auth-hardening.mjs` **10 pass / 0 fail** (unsafe redirect
  rejection, safe relative `next`, invalid PKCE `?code=` clean failure with no
  session cookie + no-store, token_hash callback session + `/account` email +
  signed-in header, sign-out clears server session, signed-out `/api/me`,
  confirmed signup + duplicate 409, legacy unconfirmed confirm, input
  validation, CF-Connecting-IP rate-limit isolation).
- Automated coverage remains partial for the real Google consent + successful
  PKCE `?code=` exchange (requires a human Google account); OAuth start +
  verifier cookie and invalid-code callback are verified, token_hash callback
  succeeds end-to-end.
- Live setting checked: Supabase `/auth/v1/settings` returns
  `mailer_autoconfirm=false`, so Confirm email is still ON. Production direct
  signup remains blocked until Worker secret `SUPABASE_SERVICE_ROLE_KEY` is
  added and redeployed (or Confirm email is turned OFF in Supabase).

### 2026-12-30 - Dynamic bank-transfer checkout + auth callback diagnostics

- Replaced the hosted Flutterwave checkout with a one-time NGN virtual-account
  flow. `POST /api/checkout/flutterwave` validates the lesson plan/session,
  mints `pgva-<uuid>`, seeds the pending `payments` row (`method: "transfer"`),
  then requests `POST /v3/virtual-account-numbers` (`is_permanent: false`,
  exact plan amount, `expires: "3600"`) with automatic PWBT fallback
  `POST /v3/charges?type=bank_transfer`. `/pricing` renders the account number,
  bank, exact amount, reference, 60-minute countdown, copy button and polling
  state; no hosted page, card or PayPal UI. A provider rejection parks the row
  `failed`.
- Checkout/verify responses are `Cache-Control: no-store` on every path.
  `POST /api/checkout/flutterwave/verify` checks ownership from our ledger,
  verifies with Flutterwave (`verify_by_reference`), and returns retryable 503
  for transient ledger/settlement failures.
- Webhook `POST /api/webhooks/flutterwave` checks `verif-hash` constant-time,
  loads the ledger row by `tx_ref`, and re-verifies with Flutterwave before
  settling; it requires `successful`, NGN and the exact plan amount. Webhook and
  polling share `settlePayment` (atomic `pending → success`, single
  `grantPremium` stacked from `max(now, premium_until)`, update must affect a
  row). Legacy `pgflw-` refs still validate. Optional server-only
  `FLUTTERWAVE_API_BASE` is documented for local mock tests only.
- `/auth/callback` now reports sanitized `reason`/`detail`
  (`access_denied`, `provider_error`, `missing_code`, `verifier_missing`,
  `expired`, `unavailable`, `code_exchange_failed`), falls back to per-flow PKCE
  verifier slots via the flow index, and `AuthFragmentHandler` on `/login`
  completes fragment `#access_token` / `#error` returns. `LoginForm` shows
  reason-specific messages.
- Operator docs updated (`docs/flutterwave-setup.md`,
  `docs/payments-auth-dashboard-setup.md`, `docs/cloudflare-setup.md`,
  `README.md`, `.env.example`) with the exact webhook URL
  `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`,
  dashboard steps and the live-key warning.
- Verified locally with the production build on port 3100 plus the mock
  Flutterwave server using fake test env vars (never the live key):
  `.temp/verify-payments.mjs` **23 pass / 0 fail**;
  `.temp/verify-auth-diagnostics.mjs` **7 pass / 0 fail**;
  `.temp/verify-auth-fix.mjs` **6 pass / 0 fail**;
  `.temp/verify-auth-hardening.mjs` **10 pass / 0 fail** on the prior auth
  build (auth code unchanged; final-build reruns were interrupted by transient
  Supabase network `fetch failed` errors on this machine).
- Remaining owner steps: paste the webhook URL + matching `FLW_SECRET_HASH`
  in Flutterwave → Settings → Webhooks, tick `charge.completed`, enable
  retries; add/redeploy Worker secret `SUPABASE_SERVICE_ROLE_KEY` (or turn
  Confirm email OFF) so direct signup stops returning `503 admin_unavailable`;
  run one real transfer and one real Google consent flow.

### 2026-12-31 - Feed step fixes, recap month, music persistence, drag annotations

- Committed `8bf8376` (pushed to `main`, deployed on production):
  - `StepScene`: wrong options shake for 520ms then reset for retry; worked steps append inside `.step-terminal`; solved state keeps 3D view visible with options + retry/replay button.
  - `FeedApp`: removed the "Logged · …" toast; solves log silently with an optional graffiti splash; replay clears answers. `FeedStepCard` no longer rescales to fit.
  - `RecapApp`, `/api/backlog`, `AccountView`: default month is always the current month (Dec 2026 open Wrapped; "Last month" switches to closed November).
  - Internal navigation converted to `next/link` across 39 app/components files so the root-layout `StudyAmbience` and module-singleton audio survive soft navigation.
  - `BlankView`: pointer-event drag-and-drop (mouse/pen/touch) with tap fallback + drag ghost + drop highlight, plus `[[figure:digestive]]` inline SVG diagram with four hotspots. Seeded the figure blank via `supabase/blanks-figures-2026-12-31.sql` (row `91f0bef1-be34-4aa9-8ac4-0c36a0a7f4b7`).
  - Verified on the rebuilt local production server: `.temp/verify-round2.mjs` **28/28**.
- Role-play interaction pass (no voice narration, per request):
  - `RoleplayStage3D`: chosen moves make the protagonist and reacting party act out the result (step/wave/recoil/stagger + halo), the environment reacts (sky, fog, key/rim lights, floor tint, camera push), and the stage supports pointer drag-to-look.
  - `RoleplaySlide`: live subtitle/status overlay on the stage shows the reacting party's line or world consequence, is driven by the choice result, and resets on replay; options enlarged for touch (min-height 52-54px, 14px labels).
  - Verified `.temp/verify-roleplay.mjs` **12/12** (desktop + mobile): WebGL canvas mounts, subtitle switches to reaction with matching quality tone, next choice updates it, no `speechSynthesis` call, no page errors, no mobile overflow.
- Production payment/auth probes (no mutations): Flutterwave webhook returns `401 bad_signature` for an unsigned POST, so `FLW_SECRET_KEY` + `FLW_SECRET_HASH` are present on the Worker; existing-email signup probe returns `409 exists` instead of `503 admin_unavailable`, so `SUPABASE_SERVICE_ROLE_KEY` is present. Supabase `payments` still has only 5 legacy pending `pgflw-...` rows (no `pgva-...` dynamic-account attempts yet) and 0 premium profiles. The new VA checkout has not yet been exercised with a real transfer; Flutterwave dashboard webhook URL + matching hash and one real end-to-end payment remain owner/live checks.

### 2027-01-01 - In-place study sets, timeline moments, club chat paper redesign, step UX

- **Article study set now happens on the article.** `ArticleView` lets the
  reader select prose, opens an "Ask a question" popup, then a searchable
  free-shelf picker bound to the article topic; chosen questions become a
  block highlight with numbered edit chips and a bottom `.study-dock` tray.
  Multiple highlights accumulate in one draft (`localStorage`
  `pg_study_draft_<slug>`). Signed-out Save & share shows a sign-in prompt
  carrying a safe `?next=` back to the article with the draft intact. Saving
  creates `/s/<token>`; recipients see the highlighted article and answer in
  place, and the owner sees answers in `/shares/<token>`. Legacy
  `/shares/new?article=…&quote=…` links redirect to `?study=1`. Removed the
  old highlight bar, `CollabComposer` and `CollabResponses` flows.
  `.temp/check-study-flow.mjs` **25 pass / 0 fail**.
- **YouTube study set works on the player timeline.** `ShareSetComposer`
  renders a timeline rail under the player. Drag scrubs/seeks; holding still
  460ms (or pen/touch pressure ≥0.85 over baseline, or right-click) opens a
  popup under the held spot with "＋ Attach question"; the picker sheet
  attaches free-shelf questions and commits a numbered marker at the rounded
  0.1s timestamp. Clicking a marker reopens its questions for editing. Quick
  drags scrub without opening the popup; Escape/outside closes it. Manual
  timestamp input and range buttons are gone from the normal flow (a manual
  time field appears only as a fallback when the player API fails).
  `BuilderPlayer` exposes throttle-safe seek/pause with retry confirmation and
  a 9s API-failure fallback that recovers when YouTube's API loads late.
  `.temp/check-video-timeline.mjs` **26 pass / 0 fail** desktop and mobile.
- **Club chat paper/ink/zest redesign.** Search + All/Questions/Notes/Voice
  filters with result counts, draft persistence (`pg:club-draft:<slug>`),
  long-message expand, reaction chips/picker, quote-reply jump with highlight
  flash, jump-to-latest chip, and YouTube thumbnails on video attachments.
  Reactions are stored in `events` as `club_group:<slug>:react` keyed by
  `{group, messageId, emoji}`; GET aggregates counts + `mine`, POST
  `action:"react"` validates the message/emoji and toggles under a 60/min rate
  limit. Live `.temp/check-club-chat-live.mjs` **26 pass / 0 fail** against
  the local production server, including mobile 390px no-overflow.
- **Step UX terminal rule.** `StepScene` no longer renders `.step-terminal`;
  terminal presentation lives only on no-3D trails, restyled like Theresa's
  `feed.html` log inside `.ts-term` while preserving `.ts-*` audit selectors.
  `.temp/check-feed-steps.mjs` confirmed 3 trails / 3 `.ts-term` /
  0 `.step-terminal`, all 8 3D step scenes without terminals, wrong-move red
  styling, trail completion, mobile no overflow and 0 errors.
- **Earlier local commit `e6a291b` pushed with this batch.** Ships
  `scripts/apply-resource-2020-2024.mjs` (import run: 1,362 rows = 1,200
  single + 162 multi, 834 steps across 8 subjects; idempotent re-run skips all;
  DB now 6,640 questions / 280 topics), `wrangler.jsonc` +
  `docs/cloudflare-setup.md` runtime/config env documentation (no secrets),
  and authored step moves in `lib/step-moves.ts`. No source data exists for
  2000–2019 in the newer subjects.
- **Verification.** `npx tsc --noEmit` exit 0; production `next build` exit 0
  with the final timeline changes; all four browser suites above passed on the
  local production server, 0 page errors.
- **Still open for the owner:** complete a real Google consent flow; paste the
  Flutterwave webhook URL `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`
  + matching `FLW_SECRET_HASH` in the dashboard, tick `charge.completed`, and
  run one real transfer to confirm settlement/premium unlock. Local Wrangler
  commands still need Node ≥22.12 (machine has v21.1.0).

### 2027-01-01 - Authored 2000–2020 backfill, 2026 sets, full question audit

- **Original authored practice, not recovered papers.** Added 5,850 original
  Past Graph items under `scripts/authored-years/<subject>.mjs` (plan in
  `_plan.mjs`): Accounting, Agric, Civic, Commerce, CRS, Geography, Government
  and Literature each get 2000–2019 + 2026 (21 × 30 = 630); Economics gets
  2000–2020 + 2026 (22 × 30 = 660); Biology, Chemistry, English, Mathematics
  and Physics get 2026 only (30 each). Canonical topic map remains 20 topics
  per subject / 280 total (`canonical-topics.json`). Items are meaning-
  preserving transformations of the bank's own single-step seeds
  (definitions/descriptions 2,088; contextual wrappers 2,289 total; learner
  matching drills 1,473), preserving the seed answer key and explanation. No
  new external source was fetched; the 2026 sets are practice for the 2027
  UTME cycle and make no unverified claims about the new Literature set text.
- **Validation and import.** `scripts/validate-authored-years.mjs` passes all
  14 modules (30/year, 20 canonical topics/subject, ≥11 topics/year, ≥6 items
  per answer letter, ≥5 per difficulty, unique stems). `scripts/apply-authored-
  years.mjs` validates live topics, is idempotent by normalised stem, continues
  qnums, retries transient REST failures, uses deterministic pagination and
  supports `--skip-year=2026`. Imported 5,430 rows; removed two duplicate rows
  created by the prior unstable pagination. Live bank is now **12,070**
  questions / 280 topics; dry run shows only 420 2026 rows waiting (all
  subjects, 30 each). The remaining 2026 gap is caused by the live
  `questions_year_check` constraint still rejecting 2026 (Postgres 23514), not
  missing source data.
- **UI/docs updates.** 2026 rails and copy in `PracticeApp.tsx`,
  `app/page.tsx`, `app/layout.tsx`, `app/pricing/page.tsx`,
  `app/api/ai/chat/route.ts`, `public/manifest.webmanifest`, `README.md` and
  `scripts/coverage.mjs` (2000–2026). Practice UI labels back-filled years and
  2026 as original practice prepared for the 2027 UTME cycle, not recovered
  JAMB papers; 2021–2026 is shown as the free band. Provenance, method, limits
  and reapply steps: `docs/authored-2000-2026.md`.
- **Full audit.** `scripts/audit-questions.mjs` is a read-only live audit
  (schema, four options/keys, kinds, canonical topics, year matrix, authored
  module↔live equality, duplicate stems, answer-key spread, multi-step shape).
  Snapshot: 12,070 live; 0 hard schema failures; 5,430 authored rows matched
  live; 420 pending (all 2026); 0 authored-involved duplicate stems; 53
  pre-existing duplicate-stem groups; 6 pre-existing key-balance warnings and
  1 pre-existing duplicate-option warning. A deterministic 51-item spot review
  across all subjects/families found no key/explanation mismatch. Report:
  `docs/authored-backfill-audit-2027-01-01.md`.
- **Blocked live step for owner:** re-run `supabase/upgrade-year-2026.sql` in
  the SQL editor for project `odzeuyonqwjwvjnglghz` (the live constraint is
  still 2000–2025), verify the constraint definition, then run
  `node scripts/apply-authored-years.mjs --go` to insert the 420 2026 rows and
  rerun the audit (expected 12,490 live / 5,850 matched / 0 missing cells).

### 2027-01-02 - Transactional email via Resend (REQ-038)

- **Transport.** `lib/email.ts` posts branded HTML + plain-text mail to Resend's
  `POST /emails` with a 15s timeout, `Idempotency-Key` support, HTML escaping
  and safe URL checks. Missing key or Resend errors log and return
  `{ ok: false }`; no product action waits on email. `RESEND_API_KEY` is a
  server-only secret in `.env.local` (send-only key), documented in
  `.env.example`, `README.md`, `wrangler.jsonc` (`secrets.required`) and
  `docs/cloudflare-setup.md`. `EMAIL_FROM` defaults to
  `Past Graph <onboarding@resend.dev>`; a verified domain sender must be set
  before real recipients can receive production mail.
- **Events.** Welcome email on newly created email/password signup; share-owner
  alert on the first answer from each respondent on a shared (non-private)
  share; Premium receipt when a payment first settles (both verify routes and
  both webhooks, exactly-once via `settlePayment` + idempotency key). Sends run
  inside Next `after()` so responses stay snappy.
- **Verification.** `npx tsc --noEmit` exit 0. Resend's API accepted a live
  test from the stored key to `delivered@resend.dev` (`200`, message id
  returned); local network was flaky for a follow-up send, production Worker
  secrets/domain sender are owner actions.

### 2027-01-02 - Product wave: stories, Share v2, daily feed, LiveDoc Premium, cinema, article-share split

- **Animated stories replace role-play (REQ-039).** Bundled the supplied
  engine under `lib/story-engine/{core,library}/*.js` with `player.js`,
  `types.ts` and React wrappers `StoryPlayer`, `StorySlide`, `StoryRunner`;
  no copyrighted media file is bundled, and voice narration remains a later
  pass. `lib/story-data/*.json` + `lib/story-index.ts` hold 150 original
  stories / 295 questions across all 14 subjects, served summary-only by
  `/api/stories?subject=` and by id at `/api/stories/[id]`. Practice has a
  Stories mode (`?mode=stories`), feed reels and Club Feed render story
  slides, and `StoryRunner` drives Practice. Deleted the old role-play API/
  ranker/scenarios, 3D stage, role-play sims and slide, role-play feed extras
  and their dead CSS rules (`.rps-*`, `.rp-*`, `.committee-*`).
- **Share v2 perspectives and privacy (REQ-040).** Additive over the `events`
  ledger (`collab_v2_share`, `collab_v2_state`, `collab_v2_answer`); v1
  `/ask/<token>` stays compatible. Owners build multi-anchor shares from
  article passages or video timestamps and pick `shared`/`private` visibility.
  Recipients jump to the highlighted passage/timestamp with attached questions
  and the full perspective wall beside it, then answer with an existing
  perspective, their own words, or both (`picked`/`text`/`basedOn`); edits
  revise the respondent's own answer. Private shares only load/accept answers
  for the signed-in owner. The owner inbox and `/shares/<token>` show every
  respondent's answers with no grading. Resend alerts fire on the first answer
  from each respondent on shared shares.
- **Daily Gemini feed brief (REQ-041).** `lib/feed-daily.ts` asks Gemini once
  per UTC day (in-memory day cache, short timeout, failure cooldown, max 420
  tokens) for three distinct subject/format suggestions plus headline/note,
  validating the JSON against the 14-subject catalogue and feed types.
  `/api/feed` boosts matching subject/type candidates and labels the first
  matching item, returns `daily` in the response, and the welcome slide shows
  clickable picks that scroll to matching feed sections. With no key or an
  upstream failure it falls back to a deterministic date-rotated three-stop
  brief (`source: "daily"`).
- **Live Documents gated as Premium + faster AI (REQ-042).** The library and
  doc pages show `LiveDocumentGate` to visitors without Premium; every AI
  request re-checks `getLivedocAccess` and returns
  `403 { ok:false, error:"premium_required", fallback:"rules" }`. AI speed
  work: 6.5s write / 9s interpret route timeouts, 450/1000 token caps, client
  12s write / 8s interpretation aborts, trailing throttle around 850ms with
  minimum 1.4s spacing, request-key dedupe and stale-response guards.
- **Cinema simplified (REQ-043).** Removed split-pane modes, divider,
  companion pane and timed prompt; video is always a single full-frame stage.
  Clock-icon timestamp button opens an upright sheet of all timestamps and
  prev/next buttons step/wrap through them. Clicking a row seeks immediately
  and opens its popup at once; during native fullscreen the sheet and popup
  portal into the player shell so they stay paintable. Desktop uses an upright
  centered modal, mobile an upright bottom sheet with 44px controls; the live
  note overlay stays on the player. Removed dead split/cinema prompt/companion
  CSS.
- **Article sharing split from reading (REQ-044).** `/articles/[slug]` is
  clean reading-only with connected deep links (`?section=`/`?quote=`) and a
  link to its own builder; `/articles/[slug]/share` hosts the highlight/tag
  builder (`ArticleShareBuilder`). Legacy `/shares/new?article=…` and
  `/articles/[slug]?study=1` redirect to the builder carrying quote, section
  and heading. The "Ask a question" pill always sits under the selected
  passage (`rect.bottom + 10`, viewport-clamped; the page scrolls slightly if
  room below is tight), never above the selected text, and works on mobile.
- **Verification.** `npx tsc --noEmit` exit 0; production `npm run build`
  exit 0 (37/37 static pages); `node scripts/validate-stories.mjs` 150 stories
  / 295 questions / 0 failures; local production Playwright run
  `.temp/check-wave-final.mjs` **50/50** (desktop + mobile cinema/timestamp
  sheet/popup/prev-next, clean article vs builder, Ask pill below selection on
  desktop and 390px mobile, stories API 150, daily feed 3 suggestions, LiveDoc
  page gate and AI 403, 0 page errors). Local feed returned the deterministic
  `daily` fallback because Gemini was unreachable at test time.
