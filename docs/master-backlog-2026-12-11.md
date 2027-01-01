# Past Graph — Master Backlog, Share v2 and the Music Room

**Date:** 2026-12-11, updated 2027-01-01  
**Repo:** `C:\Users\Ramadan\Desktop\past-graph`  
**Branch:** `main` (commit history is the source of truth)  
**Status:** implementation and verification in progress. The 2026-12-16 round
replaced the synthesised music library with 43 supplied MP3s, shipped the
first Live Document V2 surface, rebuilt the video/cinema companion flow, added
the month-end AI recap and club chat, and rebuilt the projectile lab. The
2026-12-20/21 round replaced the raw Live Document HTML with a native
50-document programme, expanded the bank to 20 JAMB-relevant topics per
subject (197 new topics, 788 questions; 280 topics / 5,263 questions in
total) plus 13 further multi-step questions (Government +4), fixed the
year/subject "Let's start" bounce with availability-aware rails (143 real
subject×year combinations), shipped the `/steps` Step feed with nine trails
and three 3D branching role-play worlds, and recorded the annotation question
type as a written deferred spec. The 2027-01-01 round made study-set creation
in-place on articles (selection popup → picker → highlights/dock) and on the
YouTube timeline (hold-to-attach popup → picker → numbered markers), redesigned
club chat in paper/ink style with reactions/search/draft persistence, removed
the terminal from 3D `StepScene` (terminal log now only on no-3D trails), and
pushed the 2020–2024 import/metadata commit `e6a291b` (6,640 questions / 280
topics). Real-device YouTube and the external production blockers below
remain.  
**Owner gate:** the owner asked for the backlog to be worked through; the wave
order and the remaining external blockers are recorded below.

> This is the working master document. It is Markdown on purpose: the checkboxes
> stay editable, the specs can be corrected, and a PDF can be exported from it
> after approval. The last audit found that a shorter “what’s left” list was not
> enough; this document goes back through every request and records the actual
> state, the missing behaviour, the acceptance test and the next move.

---

## Contents

- [0. Executive summary](#0-executive-summary--what-the-audit-actually-found)
- [1. Prompt recap](#1-prompt-recap--every-request-reconstructed)
- [2. Honest status matrix](#2-honest-status-matrix)
- [3. Share v2 — one link, many moments](#3-share-v2--one-link-many-moments)
  - [3.3 Article shares](#33-article-shares--the-shared-reading-edition)
  - [3.4 Video shares](#34-video-shares--the-timed-question-sequence)
  - [3.9 Acceptance tests](#39-acceptance-tests)
- [4. Share v2 — data model](#4-share-v2--data-model)
- [5. Share v2 — API design](#5-share-v2--api-design)
- [6. The Music Room](#6-the-music-room--a-front-door-for-the-library)
- [7. The unfinished work, feature by feature](#7-the-unfinished-work-feature-by-feature)
- [8. Quality gates](#8-quality-gates--what-done-is-allowed-to-mean)
- [9. Recommended phased plan](#9-recommended-phased-plan)
- [10. Open decisions for the owner](#10-open-decisions-for-the-owner)
- [11. How to use this backlog](#11-how-to-use-this-backlog)
- [12. Appendix — research, evidence and references](#12-appendix--research-notes-evidence-and-references)

---

## 0. Executive summary — what the audit actually found

The product is not “almost finished”. It is a strong prototype with a small number
of genuinely finished surfaces and a long tail of features that were started,
partly shipped, or honestly blocked on the owner’s environment. The important
finding is that the gaps are not all the same kind:

1. **The share feature is structurally the wrong shape for the new request.**
   Collaboration v1 is a *single-anchor* share: one video moment or one article
   quote, with a flat list of questions. The new request is a *multi-anchor study
   set*: many article sections/highlights, or many video timestamps/ranges, each
   with its own questions, one reusable link, many respondents, persistent
   answers and an owner view that groups by anchor as well as by question.
   Adding a timestamp field to the current composer would not be enough.

2. **The external YouTube share has no timestamp authoring and its owner inbox
   is effectively unreachable.** `ExternalShareComposer` collects a URL, title,
   recipient, note and free questions, but no time. The share is stored as a
   `youtube` target with no `tStart`/`tEnd`. The “Your shares” link goes to
   `/account`, but `AccountView` does not render `CollabResponses`; the inbox only
   appears on a local article or local video page. An external YouTube share
   therefore has no screen on which the owner can read the answers, even though
   `/api/collab?mine=1` returns them.

3. **Article sharing is one highlight at a time, not a shared reading edition.**
   `ArticleView` captures one selection (16–320 characters), offers one “Ask
   about this highlight” action, and opens a composer for one quote/heading.
   There is no way to mark several sections, attach different questions to each,
   and publish the whole reading as one link. The recipient page shows one
   excerpt and a flat question sidebar; there is no section tap → modal, no
   persistent highlight layer, no per-section progress.

4. **The video share is a static embed, not a timed question sequence.** The
   recipient page embeds the video at `tStart` (and an optional `end` URL
   parameter). It does not use the YouTube IFrame API, does not pause at a
   timestamp, does not reveal a question at 4:00, and cannot represent several
   anchors in one share. The owner cannot attach a question to a *range* in the
   external composer at all.

5. **The music library is built but has no front door.** Forty locally
   synthesised scores, four groups, licence metadata, opt-in playback and
   ducking all exist in `lib/ambience.ts` and `StudyAmbience.tsx`. The only way
   to reach the library is the floating “quiet room” offer on a learning page.
   There is no `/music` route, no Music navigation entry, no footer link, and no
   way to open the library intentionally. The `ambience` feature flag also does
   not hide the floating player, because `StudyAmbience` never reads the flag.

6. **The catalog promise is still content-bound, but no subject is empty.**
   There are 4,462 questions across fourteen subjects: the six original subjects
   hold 4,142, and Government, Literature, Accounting, Commerce, Geography, CRS,
   Agric and Civic hold 40 each. All 83 topics have connected content, and 80
   have at least one question; three science topics still have no questions.
   There are 336 multi-step questions and 1,064 steps. “Complete 2000–2025
   catalog” is still not proven: the eight newer subjects each have a single
   2025 paper, there is no year-by-year paper matrix, and answer keys have not
   all been externally verified.

7. **Pathfinder silently drops subjects it does not know.** `PathfinderApp`
   maps only English, Mathematics, Physics, Chemistry, Biology and Economics,
   then slices the result to four. A course whose brochure combination includes
   Government, Accounting, Commerce, Literature, Geography, Agric, CRS or Civic
   will lose those subjects when “Use this combo in Mock” is pressed. The
   combination table itself has no source/checked-date field. This is a trust
   bug, not a cosmetic one.

8. **Several features are built but not verified on a real phone or a real
   YouTube embed.** Cinema was verified; mobile video, recap, progress, clubs,
   annotations, the share sheet, `/ask`, and the owner inbox still need a
   reproducible 390×844 / 844×390 pass with YouTube reachable. The `/sims`
   Three.js console error is known and non-blocking but should not be left in a
   “finished” build.

9. **The research questions have answers now.** The two important mechanics for
   share v2 are well documented: article anchors should use a W3C-style
   text-quote + text-position selector (quote, prefix, suffix, start/end), and
   video timing must use the YouTube IFrame API (`seekTo`, `getCurrentTime`,
   `playVideo`, `pauseVideo`, state events), not URL `start`/`end` alone.
   Persistence should move from JSON in `events` to dedicated, indexed tables
   with server-side grading and owner-only result reads.

### The opinion in one paragraph

**Do the Music room first, then Share v2 as a dedicated schema-and-player wave,
then stop and repair trust before adding more worlds.** Music is small,
independent, immediately visible and mostly reuses code that already exists;
it is the cheapest way to make the product feel like it has a front door for a
feature the owner explicitly asked for. Share v2 is the larger, higher-value
piece, but it needs a real persistence model, a new recipient surface and a
timed video runtime; it should not be squeezed into the old single-anchor
composer. After those two, the honest order is Pathfinder correctness, the
remaining step-move audit, production auth/payment/deploy, and only then the
economics world, the whiteboard, the next visual-maths families and the
AI-gated JEV work. Content expansion (the eight subjects, Literature questions,
catalog coverage) is the long pole and cannot be faked with placeholders.

---

## 1. Prompt recap — every request, reconstructed

### 1.1 How this recap was made

- `docs/request-log.md` is the source trail for REQ-001–REQ-037. Those entries
  are structured recaps and verification notes, not verbatim transcripts.
- The latest prompt is saved verbatim at
  `docs/prompts/2026-12-11-share-v2-music-audit.md`.
- `TODO.md` is the working ledger and was read in full; where it conflicts with
  newer verification notes, the newer note is used and the conflict is called
  out.
- No request has been dropped because it was old, embarrassing or blocked.

### 1.2 The phases

#### Phase A — the original promise (standing briefs)

| ID | What the owner asked for |
|---|---|
| REQ-001 | Build the 2000–2025 JAMB/UTME catalog: real constructive 3D questions, connected videos/articles/sims, Pathfinder, premium access and a ranked, mobile-first feed. |
| REQ-002 | Expand beyond the sciences; add rich hands-on video popups, agent-based role-play worlds and ambient study music — without derailing deploy or payments. |

#### Phase B — the learning engine and content expansion (2026-12-04)

| ID | What the owner asked for |
|---|---|
| REQ-003 | Multistep options must be plausible transitions from the current state, never “jump ahead” or “force the answer”. Wrong picks stay visible with a reason. |
| REQ-004 | Ledger-style interactions: click every control repeatedly and see each decision’s effect; wrong choices may continue, stop, or reveal only at the end with a buzz. |
| REQ-005 | Pathfinder course combinations must be researched and correct for every course, especially Accounting and Commerce. |
| REQ-006 | Research Jev and serious alternatives; role-play must be a deterministic world, not an LLM toy. |
| REQ-007 | Ambient study music: a solemn academic score, context-aware, not Spotify or generic music. |
| REQ-008 | Correction: music must **not** autoplay. The learner chooses to play it; it may only be suggested. |
| REQ-009 | Videos need categories/tags: filter by subject, narrow by topic, sort, and relate videos to exam years. |
| REQ-010 | Make generated resources feel less repetitive and more unique, especially sims and multistep questions. Add more detail and more resources; give the free plan real value. |
| REQ-011 | Build an economics macro world: goods market → IS curve, money market → LM curve, capital market, transitions, circular flow of income and small walking agents. |
| REQ-012 | Premium iPad-first whiteboard with an AI assistant: stylus/finger writing, sticky notes, placed problems, pin/thread connections and a video-to-video popup. Queue after REQ-011. |
| REQ-013 | Literature must be a real seeded subject, not only a curriculum stub. If “Literature” was only context for the whiteboard, REQ-012 is the whole ask. |
| REQ-014 | Research the maths topics that genuinely need visualisation (geometry/Pythagoras, disc/shell integration, logarithms, projectile motion and similar), then add the missing visual labs: target up to 20 visual kinds/sets with at least 10 question variations, reusing mechanics only when the maths visibly changes. |

#### Phase C — accounts, collaboration, activity and clubs (2026-12-06 → 12-07)

| ID | What the owner asked for |
|---|---|
| REQ-015 | Sign-up is missing or effectively unusable: make account creation a first-class, discoverable flow; make the confirmation state actionable. |
| REQ-016 | Mirror: a living document where an interactive artifact and its prose stay true to each other — semantic-zoom imports, anchors/tethers, bidirectional text/artifact edits, and a visible, contestable AI loop. Apply it to articles, sims and questions. |
| REQ-017 | Multistep learning as an autoregressive sequence of concrete domain moves; AI proposes candidate next moves, learner samples one, wrong moves block or carry to a visibly wrong artifact. Show every selected step. Add Theresa-style linear sequencers, 3D-heavy representations, 2D where clearer. Remove the step/move portion from single-step problems; Beat My Path belongs to multi-step only. |
| REQ-018 | Research JEV and use it for feed ranking, decision selection and role-play characters. Confirm free Vercel credits and limits before wiring; keep a fallback. |
| REQ-019 | Mobile video: landscape and full-screen; video about 60% width and related information 40%; pause on intercept questions and resume after answering; let the learner return to the relevant section. |
| REQ-020 | Real collaboration: preview an article or YouTube link before sharing; attach questions to timestamps or highlighted sections; share with a teacher/peer; show answers from every respondent when the owner returns. |
| REQ-021 | Backlog activity database for feed personalisation; premium monthly recap in the spirit of Spotify Wrapped, including progress and subject improvement. |
| REQ-022 | Book and article clubs; Literature summaries for the current set text; post-JAMB/6-month performance graph. |

#### Phase D — admin, premium, music, Mirror and external share (2026-12-07 → 12-10)

| ID | What the owner asked for |
|---|---|
| REQ-023 | Admin panel; make the owner’s admin account premium with full access; increase premium value by moving more content/features behind premium. |
| REQ-024 | Ambient music library of roughly 20 focus/flow/energy tracks. Prefer open-source/public-domain scores converted to code when YouTube downloading is not licence-safe. Playback strictly opt-in. |
| REQ-025 | Cover the Literature summary for the **2026/2027 JAMB set text**: confirm the official prescribed text and season, then publish licence-safe notes. |
| REQ-026 | Add annotation: selectable highlights and margin notes on the Literature/club reading surface. |
| REQ-027 | Build a clever deterministic symbolic role-play system in JavaScript/TypeScript — world facts, actor agendas, preconditions/effects, utility-scored decisions and visible reasons — instead of an LLM toy. Apply it to the bill/committee role-play. |
| REQ-028 | Score every remaining request by demand, launch value and executability; define a grind scope for each feature and keep iterating objectively without violating the principles. |
| REQ-029 | Admin growth console: every user metric, charts, and a feature bar that toggles every feature on/off, from core surfaces to the newest labs. |
| REQ-030 | Homepage feature-video rail: the latest feature walkthrough plays at the top; older feature videos scroll horizontally; leave a real slot now so a video can be attached later. |
| REQ-031 | Web-controlled landscape cinema: rotate the page content 90° from inside the web app, lock it, flip to the other side, constrain the width, toggle 100% video vs 60/40 video + companion, and restore the page. Must work in mobile web on iOS and Android. |
| REQ-032 | Research real public-domain/out-of-copyright classical, jazz and mood music; build a full selectable library for intellectual background work and leave room to add more tracks. |

#### Phase E — the final batch (2026-12-10 → 12-11)

| ID | What the owner asked for |
|---|---|
| REQ-033 | Mirror: content exists to explain the artifact; text and artifact change each other; search brings in information that changes the article’s context; circle anchors draw a line to a Vision-Pro-style portal preview; the underline persists and reopens; answers are connected to the source/attention graph. |
| REQ-034 | Real collaboration: paste a YouTube link or highlight article sections, send either to someone, and receive that person’s answers. |
| REQ-035 | Two-tier pricing: ₦1,500 for 3 months and ₦3,000 for 6 months. Not ₦750 and not five months. |
| REQ-036 | Role-play API research/integration: investigate the USL API system and JEV, integrate an optional ranker, and provide all API keys. |
| REQ-037 | Monthly Wrapped/progress: at the end of every month, show the learner their progress and the information drawn from the Backlog. Finish it correctly before starting anything else that depends on it and score it. |

#### The current prompt — 2026-12-11 (share v2, music navigation, full audit)

The saved prompt says, in substance:

- The previous “what’s left” list was incomplete.
- Recap **all** prompts, then draft everything actually not done into a deeply
  detailed Markdown or PDF, with checkboxes to tick as items ship.
- **Article share:** highlight basic articles and add questions to each
  highlight/section; share a special link; the recipient can see the questions
  in each section, tap a section and answer in a modal or sidebar, directly.
  Answers persist and the owner sees them.
- **Video share:** paste a video link; the video shows at different timestamps;
  attach questions to those timestamps and to timestamp **ranges**; share one
  link with as many people as possible; recipients answer at those moments; all
  answers persist and the owner sees them.
- Persistence is required for interactive features, not just local one-off state.
- Add a dedicated **Music navigation button** and a music section where users
  select music. Today the only access is through the ambient prompt.
- Some new features were “not done right”. Go back to the prompts, understand
  them deeply, research where marked, draft the detailed document, then come
  back with an opinion. The owner will then say **start**.
- If the owner says **“start and research”**, research first; if **“start”**,
  build.
- If the session is ever compacted, start the task from the beginning again.

### 1.3 Research-marked vs build-only

The owner explicitly distinguished requests marked as research from requests
that are simply build work. This is the honest split:

| Research-marked | Research state | Build state |
|---|---|---|
| REQ-005 Pathfinder combinations | **Not done** — no official-brochure verification | Not started |
| REQ-006 JEV / deterministic alternatives | Research done (`docs/jev-research.md`) | Symbolic engine done; JEV not wired |
| REQ-014 visual mathematics | Research done (`docs/visual-maths-research.md`) | First slice done; next slice queued |
| REQ-016 Mirror | Research done (`docs/mirror-research.md`) | Core prototype done; full system partial |
| REQ-018 JEV feed/decision ranking | Research done | Adapter not wired; no key |
| REQ-024 / REQ-032 music licensing | Research done (`docs/music-library.md`) | 43 supplied MP3s; `/music`, nav and shared player shipped |
| REQ-025 Literature set text | Research done and recorded | Notes/clubs done; subject questions missing |
| REQ-033 Mirror specifics | Research done | Prototype done; full spec partial |
| REQ-036 USL/JEV API | Research done; USL unconfirmed | Adapter built; provider keys absent |
| Latest share v2 / music access | **This document** is the research pass | Not started |

| Build-only (not marked research) | State |
|---|---|
| REQ-003 multistep transitions | Engine done; audit partial |
| REQ-004 ledger consequences | Done and verified |
| REQ-007 / REQ-008 ambience and no-autoplay | Done |
| REQ-009 video filters | Partial — exam-year tags missing |
| REQ-010 uniqueness/free value | Partial |
| REQ-011 economics macro world | Not started |
| REQ-012 whiteboard | Not started |
| REQ-013 Literature subject | Partial — seeded, no questions |
| REQ-015 sign-up | Built; production auth blocked |
| REQ-017 multistep sequence | Engine done; content audit partial |
| REQ-019 mobile video | Built; device check pending |
| REQ-020 / REQ-034 collaboration | v2 built; article + video flows verified |
| REQ-021 Backlog/recap | Built; phone check pending |
| REQ-022 clubs/progress | Built; phone check pending |
| REQ-023 admin | Built; owner allowlist blocked |
| REQ-026 annotations | Built; phone check pending |
| REQ-027 role-play engine | Done |
| REQ-028 scoring | Done |
| REQ-029 admin growth/toggles | Built; owner allowlist blocked |
| REQ-030 feature rail | Built; no real video |
| REQ-031 cinema | Done and verified |
| REQ-035 pricing | Built; SQL/live payment blocked |
| REQ-037 monthly Wrapped | Done and verified |

---

## 2. Honest status matrix

`Done` means the acceptance test passed and the result is verified. “Built but
not verified on a phone / with a real provider” is `Partial` or `Blocked`, not
`Done`. This matrix is deliberately harsh; it is the only way the checkboxes
mean something.

| REQ | Promise | State | Code / evidence | What remains |
|---|---|---|---|---|
| 001 | Complete 2000–2025 catalog, 3D, connected content, Pathfinder, premium, ranked mobile feed | **Partial** | 4,462 questions; 14 subjects; 83 topics; 336 multi; 30 Stage3D builders; year rails | Eight subjects have only a 2025 paper; no subject × year coverage proof; answer keys not all externally re-verified; 3D family spot-checks |
| 002 | Expand beyond sciences; video popups; agent worlds; ambient music; don’t derail deploy/payments | **Partial** | Library, clubs, Mirror, role-play, local labs | Economics world, whiteboard, new-subject content, Stage3D families |
| 003 | Plausible multistep transitions; wrong picks stay visible with a reason | **Partial** | `lib/step-moves.ts`, `StepScene`; 336 questions / 1,064 steps audited for fallbacks | 335 step sets still rely on generic derivations; English has 0 multi-step questions |
| 004 | Ledger controls show immediate/deferred/terminal effects; wrong can continue/stop/end | **Done** | `LedgerSim` consequence state machine; continue/defer/terminal paths browser-verified 12 Dec | — |
| 005 | Pathfinder combinations researched and correct, especially Accounting/Commerce | **Partial** | 14-subject registry; conservative aliases; unmapped warnings; 4-subject mock preview; `jamb-combos-source.sql`; 34-row audit | Brochure research/source values; Accounting/Commerce verified against brochure; 4 flagged rows |
| 006 | Research JEV/alternatives; deterministic role-play world | **Partial** | `docs/jev-research.md`; `lib/roleplay.ts`; two worlds | JEV not wired; no key; ranker only |
| 007 | Ambient study music, solemn/context-aware, not Spotify | **Done** | `lib/ambience.ts`, `StudyAmbience`, `MusicRoom`; 43 local MP3s; one lazy `<audio>` element; opt-in only | — |
| 008 | No autoplay; music only after explicit choice | **Done** | Offer + Play; pause/resume; ducking; hidden-tab suspend | — |
| 009 | Video categories/tags, subject/topic filters, sort, exam-year relevance | **Partial** | `VideosIndex`: subject chips, topic filter, search, sort | Exam-year metadata/filter absent; no authored year relevance |
| 010 | More unique/detailed sims and steps; more resources; free-plan value | **Partial** | 30 Stage3D families; 9 local labs; field kit; lab cards | Per-lab affordances/readouts; remaining step audit; content depth |
| 011 | Economics macro world: IS–LM, capital market, circular flow, walking agents | **Not started** | Existing `market-equilibrium` and policy room are not the IS–LM world | Full world design, deterministic agents, transitions, acceptance |
| 012 | Premium iPad whiteboard + AI; notes, problems, pins/threads; video-to-video | **Not started** | No canvas surface | Research + build; premium gate; persistence; AI contract |
| 013 | Literature as a real seeded subject | **Partial** | 40 authored 2025 questions across all five topics; subject + five topics seeded; clubs/notes exist | Remaining years; set-text coverage; subject-to-club link; UI smoke |
| 014 | Research visual maths; up to 20 families, 10+ variants | **Partial** | `docs/visual-maths-research.md`; 4 labs shipped | Next nine families; circle/coordinate/unit circle/quadratic/sequences/Riemann; only where the object changes |
| 015 | Discoverable sign-up; actionable confirmation | **Blocked** | Signup UI, `/api/auth/signup` bridge, resend copy | Supabase Site URL/redirect/SMTP; `AUTH_AUTO_CONFIRM`; production smoke test |
| 016 | Mirror → Live Document: pulls, tethers, subject/readout, marks | **Partial** | Live Document V2 at `/live-document` (standalone `livedoc-v2.html`); `/mirror` 307 redirects; V2 model settings, rules writer, mock verified AI plan, pins/sources/portals, local history | Initial V2 placement is the standalone surface; placement beside articles/sims/questions and server persistence remain |
| 017 | Autoregressive multistep sequence; Theresa-style; 3D; single-step cleanup | **Partial** | Path trace; Beat gated to multi; AP set has 6 authored wrongs | 335 step sets; one English essay construction; less-common 3D family checks |
| 018 | JEV for feed ranking, decision selection, role-play; fallback | **Blocked** | Research done; role-play ranker adapter; `/api/roleplay/rank` returns enabled:false | Feed/step adapters; cache table; spend cap; provider key |
| 019 | Mobile video 60/40, landscape/full-screen, pause/resume, return to section | **Partial** | Pure-video default → timed prompt above frame → 60/40 companion split with X; vertical mobile simulator physically beside video; companion Wikipedia/OSM context; 43/43 CDP checks at 1280×800, 390×844, 844×390 | Real-device pass at 390×844 and 844×390 with YouTube reachable |
| 020 | Collaboration: preview, timestamp/highlight questions, owner sees all answers | **Partial** | v2 `/shares`, `/s/[token]`; article + video builder; owner inbox; persistence; article + video flows verified | Mobile sheet; YouTube fallback proof; CSV/account card |
| 021 | Backlog activity + premium monthly recap | **Partial** | Month switch, closed-month Wrapped framing, on-demand AI review with ledger fallback, rate limit, paginated reads; round suite + targeted checks at 390/320 and desktop API | Timezone-boundary + fresh-account empty-state passes; real AI call can transiently fall back |
| 022 | Clubs, Literature summaries, 6-month graph | **Partial** | Clubs stripped back to practical reading-room surfaces + signed-in live chat per club via `events` ledger; free/premium gate; send/reload verified at 390px | Reading-window/checkpoint pass; Literature questions; annotation surface |
| 023 | Admin panel; owner premium; more premium value | **Blocked** | `/admin`, `/api/admin`, audit trail, durable grant, expanded shelf | Owner email/user ID in `ADMIN_EMAILS`/`ADMIN_USER_IDS` |
| 024 | ~20 ambient tracks, PD/open-source, opt-in | **Done** | 43 supplied MP3s (30 classical, 13 jazz); `/music`; shared state; nav/footer/mobile links; M1–M10 pass | Classical files have no supplied licence statement; the row states that plainly. Jazz provenance is in `CREDITS.txt`. |
| 025 | 2026/2027 Literature set text, licence-safe notes | **Done** | *Wounds to Wings* notes, club, source URLs | — |
| 026 | Selectable highlights + margin notes | **Partial** | `ReadingAnnotations` CSS Highlight API, local persistence | Phone check; selection toolbar, reload, no DOM mutation |
| 027 | Deterministic symbolic role-play engine | **Done** | `lib/roleplay.ts`, committee + policy rooms, Node harness | — |
| 028 | Score every request; grind scope | **Done** | `docs/priority-matrix.md` | — |
| 029 | Admin growth console + feature bar | **Blocked** | Growth series, charts, flag registry/toggles, audit | Owner allowlist; deployed flag check |
| 030 | Homepage feature-video rail | **Blocked** | Hero + archive + empty state + admin attach | A real walkthrough video; no placeholder |
| 031 | Web-controlled landscape cinema | **Done** | CSS 90° stage, flip, pure-video default with timed prompt, 60/40 split, X back to video, exit, scroll lock; 43/43 checks across desktop, portrait and landscape | — |
| 032 | Real PD classical/jazz/mood library | **Done** | 43 recordings: 30 classical, 13 jazz; `/music`; M1–M10 pass | Classical licence gap is disclosed per row; no invented composer year. |
| 033 | Mirror → Live Document: artifact/prose, search, portals, provenance | **Partial** | `/live-document` serves the supplied V2 reference; title/nav/features/sitemap say “Live Document”; `/mirror` redirects; 320/390/desktop layout + settings + mock writer verified | Initial standalone V2 surface; placement across articles/sims/questions and persistence still open |
| 034 | External YouTube collaboration | **Partial** | `/share` v1; v2 video builder with timestamps/ranges and `/s/[token]` runtime; video crash fixed and re-tested | API-failure fallback proof; mobile pass |
| 035 | Two-tier pricing ₦1,500/3 mo, ₦3,000/6 mo | **Blocked** | `lib/plans.ts`, pricing, checkout/verify/webhooks, claims | Run `supabase/pricing-v2.sql`; public HTTPS; Flutterwave test/live; settle-once proof |
| 036 | USL/JEV role-play API research/integration | **Blocked** | `lib/roleplay-ranker.ts`, `/api/roleplay/rank`, docs | Provider URL/key; USL confirmation; adapter verification |
| 037 | Monthly Wrapped from Backlog | **Done** | Completed-month aggregation, `?month=`, This month/Last month switch, closed-month Wrapped framing/ribbon, on-demand AI explanation grounded in the same aggregate metrics, deterministic fallback, premium gate, 390/320 checks | Timezone-boundary check; real-device pass only |
| Latest | 2026-12-16 round: practice API, modals, cinema, Live Document, 43-MP3 music, recap AI, club chat, projectile lab | **Done (scope)** | Server `/api/practice` fixes 8-subject papers (8/8 click flows); modal scroll/X verified at 390/320; cinema 43/43; Live Document 320/390/desktop; music smoke M1–M10 43 MP3s; round suite 56/59 with 3 test-harness races passing on targeted reruns; clubs chat send/reload/premium gate | Year matrix; real-device YouTube; production blockers below |

### 2.1 Counts at this audit

- **Done:** 10 requests (REQ-004, 007, 008, 024, 025, 027, 028, 031, 032, 037).
- **Partial:** 18 requests (REQ-001, 002, 003, 005, 006, 009, 010, 013, 014,
  016, 017, 019, 020, 021, 022, 026, 033, 034).
- **Not started:** 2 requests (REQ-011, 012).
- **Blocked:** 7 requests (REQ-015, 018, 023, 029, 030, 035, 036).
- **Current wave (2026-12-16):** the practice API fix and eight-subject UI
  smoke pass (8/8 click flows, 8/8 answered papers); mobile modals scroll and
  close at 390×844 and 320×640; cinema/companion regression passes 43/43 at
  desktop, portrait and landscape; Live Document V2 serves at `/live-document`
  and `/mirror` redirects; music is now 43 supplied MP3s with M1–M10 passing;
  recap month switch/Wrapped framing/AI fallback and clubs chat/premium gate
  pass the round suite and targeted reruns; the projectile lab is rebuilt as a
  target game. Authored waves 1–4 remain live (4,462 questions, 14 subjects, no
  empty subject). Next: the per-subject year matrix and the real-device YouTube
  pass.

### 2.2 The three rules that keep this honest

1. **No fabricated content.** A missing question bank is not filled with
   placeholder questions; a missing video is not filled with a fake thumbnail;
   a missing API key is not replaced with a guessed endpoint.
2. **No silent partial.** If the feature exists only in code but the production
   path is blocked, the matrix says `Blocked`, not `Done`.
3. **No checkbox without evidence.** When a box is ticked, the line must name
   the route/file and the acceptance test that passed.

---

# 3. Share v2 — one link, many moments

**Status:** the core article and video study sets are built and browser-verified:
in-place article selection composer, video timeline hold-to-attach composer,
`/s/[token]` recipient edition, `/shares` owner inbox and `/shares/[token]`
answer sheet. Persistence uses the service-role-only `events` ledger until
`supabase/collab-v2.sql` is applied. **Update 2027-01-01:** creation now happens
in place — article selections open a popup → searchable question sheet →
highlighted block + numbered chips + dock (draft restored through sign-in);
video moments are created by holding on the timeline rail under the player
(460ms hold, pen/touch pressure, or right-click) → "Attach question" popup →
picker sheet → numbered marker, editable by clicking the marker. Manual
timestamp input and range buttons are intentionally absent from the normal
flow (manual time input is only a player-API failure fallback); single-moment
anchors are what the UI creates, while the v2 backend still accepts ranges.
Browser suites: article **25/25**, video timeline **26/26** (desktop + mobile),
club chat **26/26**; feed/step UX verified separately. Some optional slices
(CSV export, account card, shared preview component) remain.
**Supersedes:** the single-anchor behaviour of REQ-020 and the timestamp-less
external share of REQ-034. The v1 links and records stay alive; v2 is an
additive model.

## 3.1 The design rule

> A share is a **study set**, not a message. It has one owner, one source
> (article or video), many **anchors** in that source, questions attached to
> each anchor, one stable link, unlimited respondents and a persistent owner
> view.

This rule is what the old composer missed. The old object was:

```
share = one target + one moment + a flat list of questions
```

The new object is:

```
share = one target
      + anchor[1..12]
          + position (article section/quote OR video time/range)
          + label / prompt
          + question[1..5]
      + share note, recipient label, owner, token, status
```

The recipient should never have to guess which question belongs to which
passage. The owner should never have to open the source page to discover who
answered what.

## 3.2 What v1 does, and why it cannot be stretched

| Area | v1 now | Why v2 needs a different shape |
|---|---|---|
| Article anchor | One `heading` or one `quote` on the share; `ArticleView` keeps one selection at a time | A reading edition needs several anchors, ordered by the document, each with its own questions and progress |
| Article recipient UI | One excerpt and a flat question rail | Needs the article around the anchor, tap/click anchor → modal/sidebar, persistent marks and per-anchor progress |
| Video anchor | `tStart`/`tEnd` on one target, but the external composer collects no time at all | Needs many timestamps and ranges, chosen while watching, shown on a timeline |
| Video recipient player | Static YouTube iframe with `start`/`end` URL parameters | Needs `seekTo`, `getCurrentTime`, pause at an anchor, answer, resume, range-end handling and a no-API fallback |
| Questions | Flat `questionIds` array; composer caps 3, API caps 5 | Questions belong to anchors; per-anchor selection, dedupe, total caps |
| Owner view | `CollabResponses` only on the source page; external YouTube shares have no rendered owner screen | Needs `/shares` list + `/shares/[token]` detail with by-passage and by-person views |
| Persistence | JSON blobs inside the append-only `events` ledger | Needs indexed tables for share/anchor/question/respondent/answer, latest-wins revisions and owner queries |
| Recipient identity | Random `respondentKey` in localStorage, name stored locally | Keep it, but persist a respondent row per share so the owner sees a stable person across answers |
| Scale | One `like` scan per token and N+1 reads per share list | Indexed token lookup, joins, aggregate counts, pagination |

**Do not** add a `tStart` field to `ExternalShareComposer` and call it done.
That would produce one more single-anchor share and leave the actual request
(several timed questions in one link) unmet.

## 3.3 Article shares — the shared reading edition

### 3.3.1 Owner journey (desktop and phone)

1. Open an article at `/articles/[slug]`.
2. Press **Build a shared reading**. This is a mode, not a one-shot sheet. The
   page shows a tray at the bottom (phone) or a right rail (desktop) with
   `0 passages · 0 questions`.
3. Select prose (minimum 16, maximum 320 characters). A floating toolbar
   offers **Add highlight to share**. The selection is captured with a
   W3C-style quote selector and a position hint (see 3.3.2), and the nearest
   `##` heading is recorded.
4. Alternatively press the small **+** beside a section heading to add the
   whole section as an anchor.
5. Every anchor appears in the tray in document order. The tray shows the
   quote/heading, a question count and a remove button. The owner can reorder
   anchors with up/down controls; the default is document order.
6. Press **Add questions** on an anchor. A searchable list of **free-shelf
   questions from the same topic** opens. Pick 1–5. The answer key is never
   shown in this picker; the owner is choosing what to ask, not previewing the
   key. (The owner can still see keys in the results view after answers exist.)
7. Optionally add a per-anchor prompt, e.g. “Read this before Q3 — watch the
   distinction between *rigid* and *flexible*.”
8. Add a share-level note and an optional recipient label (“Mr Adeyemi”,
   “Study group B”). The label is a display string, not an email address.
9. **Preview** shows the exact recipient edition: article with numbered
   highlights, sidebar/sheet, questions and progress. The owner can go back
   without losing anchors.
10. **Create link** produces `/ask/<32-hex-token>`. Copy, native share,
    WhatsApp or open-as-recipient are offered. `Your shares` opens the new
    owner detail page.

**Rules**

- At least one anchor, and every anchor must have at least one question. A
  highlight with no question is not a share; it is a note.
- 12 anchors maximum, 5 questions per anchor, 30 questions total. The API
  enforces the same caps; the UI explains them before the limit is hit.
- Article anchors only accept prose that exists in the article body. The
  server normalises quotes (curly quotes, whitespace) and rejects a quote or
  heading it cannot find.
- Anchors are stored in document order. A quote inside a list item is valid.
- A share can mix section anchors and quote anchors. A section anchor asks
  about the whole section; a quote anchor adds the exact highlighted sentence.
- Premium articles keep the existing allowlist. A free recipient gets the
  gate, not the body and not the answer key. The owner still sees the share
  and its metadata.
- The owner may close a share (no new answers), reopen it, or delete it. The
  default is open with no expiry.

### 3.3.2 The article anchor record

The anchor must survive small edits and still find the passage. The model is
based on the W3C Web Annotation Data Model selectors (Text Quote Selector +
Text Position Selector), not on a brittle “paragraph number only” pointer.

```ts
type ArticleAnchorDraft =
  | {
      kind: "article_section";
      heading: string;              // exact ## heading text
      sectionIndex: number;         // stable for this body
      label?: string;               // owner-facing name
      prompt?: string;              // per-anchor instruction
    }
  | {
      kind: "article_quote";
      heading?: string;             // nearest ## heading above the quote
      quote: string;                // exact selected text, 16–320 chars
      prefix: string;               // up to 32 chars before the quote
      suffix: string;               // up to 32 chars after the quote
      blockIndex: number;           // index into parseArticleBlocks(body)
      startOffset?: number;         // canonical text offset (advisory)
      endOffset?: number;
      label?: string;
      prompt?: string;
    };
```

**Canonical text.** Both the client and the server must agree on what “offset”
means. Define one pure function in `lib/article-anchor.ts`:

```ts
canonicalArticleText(body: string): {
  text: string;                 // markdown markers removed, whitespace collapsed
  blockOffsets: number[];       // canonical start of each parseArticleBlocks() block
}
```

The client computes `startOffset`/`endOffset` from the rendered text nodes
using the same normalisation; the server treats offsets as advisory and uses
`quote + prefix + suffix + heading + blockIndex` as the authoritative match.
This keeps anchors valid if the article is re-rendered with different math
markup or a new font.

**Resolution order**

1. Exact normalised quote inside the expected block.
2. Exact normalised quote anywhere in the article, with prefix/suffix as a
   tie-breaker.
3. Section by exact heading, then by case-insensitive heading.
4. If none match, the anchor is marked `unresolved` for the owner. It is not
   silently moved to the top of the article.

**Rendering**

- Compute a DOM `Range` for each quote anchor from the rendered article text
  (`TreeWalker` over text nodes + `rangeFromOffsets`, reusing the technique in
  `ReadingAnnotations`). Register the range with the CSS Custom Highlight API
  (`CSS.highlights`) so the prose is not mutated.
- Browsers without the Highlight API get a block-level fallback class on the
  containing paragraph/list item. The quote is still shown in the panel.
- Each anchored block gets a numbered chip in the margin (desktop) or a small
  numbered pill above the paragraph (phone). The chip is the click target;
  the highlight itself is decorative.
- `MathText` can split text into spans. The offset mapper must walk the
  rendered text nodes, not assume a single text node. If a quote crosses a
  math boundary, fall back to the block-level highlight and show the exact
  quote in the panel.

### 3.3.3 Recipient journey

1. Open `/ask/<token>`. No account is required.
2. Header: source title, “From <display name>”, optional note/recipient label,
   `3 passages · 7 questions`, and a progress ring/bar.
3. The full article preview is rendered with the anchors marked and numbered.
   On desktop, the answer rail sits beside the prose. On phone, a sticky
   **Questions · 0/7** button opens a full-height sheet.
4. Tap a highlight, a numbered chip, or a row in the rail. The matching anchor
   opens:
   - **Desktop:** the rail scrolls to the anchor and expands its questions.
   - **Phone:** a modal sheet shows the heading/quote, the owner’s prompt and
     the questions.
5. Answer one question at a time. The option buttons grade on the server; the
   response includes `correct`, the answer label, the key and the explanation.
   The recipient sees immediate feedback and can change the answer.
6. When the last question in an anchor is answered, the panel shows
   `Passage complete` and a **Next passage** button. The article highlight
   changes state to complete.
7. If the recipient reloads, the server returns their existing answers for
   their `respondentKey` and the article restores progress. The name is
   pre-filled from `localStorage`.
8. After all anchors are complete, a completion card shows the score and
   “The sender will see your answers.” The recipient can revisit or change
   any answer.

**Recipient states**

| State | Article mark | Rail row | Action |
|---|---|---|---|
| Not started | Dashed underline | `0 of 2` | Open |
| In progress | Solid underline | `1 of 2` | Continue |
| Complete | Leaf-coloured underline + check | `2 of 2 · 1 correct` | Review / change |
| Gated | No prose, lock card | Hidden | See Premium |
| Closed | Banner “This share is closed” | Read-only answers if already submitted | None |

**Accessibility**

- The numbered chip is a real `<button>` with an accessible name that includes
  the heading and quote fragment.
- The modal traps focus, closes on Escape, restores focus to the chip, and
  announces grading with `aria-live="polite"`.
- The highlight colour is never the only signal; the chip number and the rail
  text carry the state.
- Answer options are a radiogroup per question, not a wall of buttons with no
  group semantics. Keyboard `1–4` selects an option, `Enter` submits.

## 3.4 Video shares — the timed question sequence

### 3.4.1 Two entry points

**A. A video already in the hall (`/videos/[id]`)**

1. Play to the moment. Press **Ask a question here**.
2. The v2 sheet freezes the current second and offers **Add this moment to a
   share**. The moment is captured with `tStart = floor(currentTime)`.
3. To make a range, press **Set range end** and then either:
   - press **Use current time as end** after playing to the end of the passage;
   - type `mm:ss` manually; or
   - drag the range handle on the mini timeline.
4. Pick 1–5 free-shelf questions from the video’s topic, add an optional
   prompt/label, and add the anchor to the tray. Repeat at other moments.
5. The tray is ordered by `tStart`, shows `4:12–4:48 · 2 questions`, and warns
   if two anchors overlap by less than 3 seconds.
6. Preview shows the recipient player with markers and the question sheet.
7. Create link. One link, all anchors.

**B. An arbitrary public YouTube link (`/share`)**

1. Paste the URL. The page validates the 11-character ID and loads a preview
   player through the YouTube IFrame API. If the API is blocked, show the
   thumbnail and a clear “preview unavailable; you can still author times”
   state.
2. Play/scrub to the moment. Press **Add anchor at current time**.
3. For a range, press **Mark start**, play, then **Mark end**. The two values
   become `tStart`/`tEnd`. Manual `mm:ss` editing is always available.
4. There is no topic for an arbitrary video, so the question picker searches
   the whole free shelf (same as v1 external shares). The picker displays
   subject/topic/year so the owner can choose sensibly.
5. Add more anchors, preview, create. The external share is now a v2 study
   set, not a single undifferentiated clip.

**Rules**

- 12 anchors maximum, 5 questions each, 30 total.
- `0 ≤ tStart < tEnd ≤ 6 hours` when a range is used. `tStart` alone is a
  moment. `tEnd` must be greater than `tStart`; a zero-length range is
  rejected.
- A local video anchor must point at a real `videos.id`; its `youtube_id` is
  read from the row, never trusted from the client.
- An external anchor must use a valid YouTube ID. Playlists, live streams and
  Shorts are accepted only if `youtubeIdFromUrl` returns an ID; otherwise the
  composer says so.
- Questions for local videos must match the video’s topic. Questions for
  external videos must be on the free shelf. The answer key never enters the
  share payload.
- Premium videos keep the existing `isPremiumVideo(youtubeId)` allowlist and
  gate free recipients exactly as v1 does.

### 3.4.2 Range semantics (the part that is easy to get wrong)

A range is **a passage to watch, not a loop**. The question is due when the
player reaches `tStart`.

| Situation | Behaviour |
|---|---|
| Recipient reaches `tStart`, unanswered | Pause, open the anchor sheet, show the prompt and questions |
| Recipient answers the last question in the anchor | Show `Continue` and resume on the next tap; if “auto-resume” is on, resume after 600 ms |
| Recipient closes the sheet without answering | Keep the video paused; show a floating `Continue · 2 questions` pill; do not nag every second |
| Recipient lets the range play past `tEnd`, still unanswered | Pause at `tEnd`, reopen the sheet once; the passage has ended and the question is now “after the passage” |
| Recipient already answered, rewinds into the range | Do not pause again; the marker shows complete. A **Replay passage** button seeks to `tStart` |
| Recipient opens the link after `tEnd` | Show a banner `This passage starts at 4:12` with **Jump to start**; do not auto-seek without a gesture |
| Two anchors overlap | Queue them by `tStart`; never open two sheets at once. The second is shown after the first is dismissed/answered |
| Recipient seeks across several anchors | Only the anchor containing the new position opens; do not fire every skipped anchor |
| Player API fails | Static embed cued at `tStart`; question rail remains fully answerable with **Open at 4:12** links |

### 3.4.3 Recipient player state machine

```
BOOT
  └─ player ready ──► PAUSED (poster, no autoplay)
        └─ user presses play ──► PLAYING
              ├─ currentTime >= anchor.tStart, anchor open ──► PAUSED_FOR_QUESTION
              │        └─ answer/dismiss ──► ANSWERING ──► PLAYING
              ├─ currentTime >= anchor.tEnd, anchor still open ──► PAUSED_AT_RANGE_END
              │        └─ answer/dismiss ──► ANSWERING ──► PLAYING
              └─ player ENDED ──► ENDED (show unanswered summary)
```

Implementation notes:

- Reuse the existing YouTube API loader in `VideoStage.tsx`. Move it to
  `lib/youtube.ts` so the recipient page and the owner preview share one
  loader and one polling loop.
- Poll `getCurrentTime()` at 250 ms while playing; pause polling while the tab
  is hidden (`document.visibilityState`) and on `PAUSED_FOR_QUESTION`.
- Track `handledAnchors` in a `useRef<Set<string>>` for the current page
  session. Do not re-open an anchor after the recipient answered it. Do
  re-open after a reload only if the server says it is unanswered.
- `seekTo(seconds, true)` for jumps; `playVideo()` only from a user gesture
  where the browser requires it. If `playVideo()` is rejected, show the play
  button; never pretend the video resumed.
- Do not use URL `start`/`end` as the source of truth. They are a fallback and
  a shareable deep link only.
- On mobile, the player is 16:9 at the top, the question sheet slides from the
  bottom, and the page behind is scroll-locked while the sheet is open. The
  sheet has a visible close button and a “Continue watching” action.
- Captions: enable the YouTube captions module when available; never overlay
  the question sheet on top of the caption area without a way to dismiss.

### 3.4.4 The custom timeline

A thin timeline under the player shows:

- watched progress;
- a marker for every anchor (moment = pin, range = bracket);
- marker state: open (ink), partial (zest), complete (leaf), gated (muted);
- a tooltip with the anchor label and question count;
- click/tap to seek and open the anchor.

The timeline is an enhancement, not the only control. The YouTube controls
remain available. On phone, the markers are at least 28×28 px hit targets even
if the visual pin is smaller.

## 3.5 Respondents, persistence and revisions

- `respondentKey` is a random 16-byte hex string stored in
  `localStorage("pg_collab_respondent")`. It is per browser, not per share, so
  the same person is recognised across shares on that device.
- The first time a recipient submits an answer, the server upserts a
  `collab_respondents` row for `(share_id, respondent_key)` with the display
  name. Later submissions may update the display name.
- A signed-in recipient also stores `user_id` on the respondent row. Signing
  in is never required.
- Answers are keyed by `(share_id, anchor_id, question_id, respondent_id)`.
  Submitting again updates the row, increments `revision`, and appends the
  previous pick to `collab_answer_history`. The owner sees the latest answer
  by default and can expand “history” to see revisions.
- Answer keys are read from `questions` on the server at submit time. The
  public GET never selects `answer` or `explanation` for a non-owner.
- If a question’s key is corrected after answers exist, the stored `correct`
  flag remains the historical truth; a new `graded_with` column records the
  key used. The owner can run a “re-grade” action later. Do not silently flip
  old results.
- A respondent can answer in any order. The share progress is computed from
  the number of distinct answered questions, not from the last anchor opened.
- Names are trimmed to 40 characters, stripped of control characters and
  rendered as text. They are never used as an auth identity.
- No IP address, user agent or email is stored on the response row.

## 3.6 The owner inbox

### 3.6.1 `/shares` — all shared study sets

A signed-in owner sees cards/rows:

- source title and kind (article/video/YouTube);
- anchor count, question count, respondent count, answer count;
- last activity date;
- status (open/closed) and version badge (`v1` or `v2`);
- actions: copy link, open recipient view, open results, close/reopen.

Empty state: “You have not shared a study set yet. Open an article or a video
and choose *Share*.” No fake example rows.

### 3.6.2 `/shares/[token]` — one study set

Header: title, from-name, created date, note, recipient label, status, totals.

Two views:

**By passage** (default)

- Article: the article prose with numbered anchors. Each anchor expands to
  its questions and a table of respondents: name, picked option, correct,
  last updated. Unanswered questions say “No answer yet — the link is open.”
- Video: the player with markers and the anchor list. Each anchor shows its
  timestamp/range, label, questions and response table. A **Replay passage**
  button seeks the owner’s player; it does not affect recipients.
- Summary per anchor: `4 of 6 respondents answered · 3 correct`.

**By person**

- One row per respondent, one column per question (grouped by anchor).
- Shows the latest pick and a correct/wrong chip; click a cell for the
  question stem, explanation and revision history.
- A respondent with no answers does not appear.

**Export**

- CSV of `respondent, anchor, question, picked, correct, updated_at` with the
  answer key in a separate owner-only column. The CSV is generated server-side
  after owner auth; it is not a public URL.
- This is optional for the first slice but specified now so the schema does
  not have to change later.

**Legacy v1**

- A v1 share opens in the same `/shares/[token]` shell with one synthetic
  anchor (“The shared moment”) and the existing `CollabResponses` data. The
  old `/ask/<token>` still works. No data migration is required.

## 3.7 What must not regress

- Existing `/ask/<token>` links, v1 `events` rows, tokens and owner inboxes
  keep working.
- The premium slug allowlist (`lib/premium-content.ts`) and the existing
  premium gate copy stay authoritative.
- Free/premium shelves, answer rules, settle-once payments, mobile layout and
  3D quality are untouched by this feature.
- No question is invented. If a topic has no free questions, the composer says
  so and disables creation for that anchor.
- No answer key is shipped to a recipient, embedded in HTML, put in a query
  string or logged client-side.
- The existing `MathText` renderer is used for stems/options/explanations.
- The existing `ActivityBeacon`/backlog events continue to record opens and
  answers; collaboration answers also remain visible to the Backlog as study
  activity (without duplicating the attempt ledger).
- No auto-play with sound on a shared page. A recipient presses play.

## 3.8 Edge cases and failure modes

| Case | Expected |
|---|---|
| Article edited and the quote is gone | Anchor resolves by heading or is marked `unresolved`; recipient sees the section, not a wrong passage; owner sees a warning |
| Article deleted | `/ask` returns a clear 404; owner list keeps the record with “source removed” |
| Video deleted or made private | Recipient sees “This video is no longer available”; questions remain listed but answers are disabled |
| YouTube API blocked by an extension | Static embed + question rail fallback; no crash |
| Token guessed/enumerated | 128-bit token, rate limit, 404; no owner data without auth |
| Owner shares their own link and answers | Preview mode does not submit; a separate “Answer as recipient” action is explicit |
| Two respondents use the same display name | Distinguished by `respondentKey`; owner sees both rows and can rename locally? No — names stay as entered; the key is the identity |
| Respondent clears localStorage | New key, appears as a new respondent; old answers remain. The UI warns that progress is tied to this browser |
| Owner closes the share while a sheet is open | Submit returns `409 share_closed`; the recipient keeps their already-submitted answers and sees the closed banner |
| Question removed from the bank | Share GET marks it unavailable; it is not silently replaced; owner can close the share |
| Duplicate question on two anchors | Allowed, but the composer warns. Answers are per anchor, so the owner sees both |
| Very long article | Anchors resolve by block; only the shared edition renders, not the whole site chrome; pagination is not needed |
| Very long video | Custom timeline scales; markers cluster; a list view is always available |

## 3.9 Acceptance tests

Each test names the route/action and the evidence required. A checkbox is not
ticked until the test passes against the running production build.

**Verified so far (12 Dec 2026, production build):**

- Article share created with a quote anchor and a section anchor (2 anchors,
  3 questions). `/s/<token>` rendered both anchors with numbered highlights,
  progress and question cards; a recipient answered all three, and the answers
  survived a full reload with the name and key restored from localStorage.
- `/shares/<token>` showed the respondent, 3 answers on record, 2 correct,
  67% accuracy, key/explanation rows and per-anchor answer counts.
- Closing the set disabled the recipient controls and showed “This study set is
  closed.” Reopening restored them; the existing answers stayed on record.
- Video share created from a hall video with two manual moments (2:30, 4:10)
  and one question per moment; `/s/<token>` mounted the real YouTube IFrame
  player (API and embed returned 200).
- The first video recipient test exposed a React crash when the YouTube API
  replaced its mount node (`removeChild` on a node the API had moved). The
  player host is now free of React-rendered children and the loading message
  is a sibling overlay. The post-fix re-test passed on 2026-12-12: token
  `228254c7992c12e462f993ff2074a8a1` mounted one iframe, both moments seeked,
  both answers saved and survived reload, and the owner sheet showed 2/2
  correct.

### Article

- [ ] **S2-A1** Owner creates an article share with 3 anchors (2 quotes, 1
  section), 2 questions each. `/ask/<token>` shows 3 numbered anchors and 6
  questions. A recipient answers all 6; the owner sees 6 answers grouped by
  anchor and by person. Reload preserves all answers.
- [ ] **S2-A2** A quote not present in the article is rejected with a clear
  error; a heading that does not exist is rejected.
- [ ] **S2-A3** A free recipient opening a premium article share sees the gate,
  no prose and no questions; the owner still sees the share in `/shares`.
- [ ] **S2-A4** On a 390×844 viewport, tapping a highlight opens a bottom
  sheet, focus is trapped, Escape/close restores focus, and the article does
  not scroll behind the sheet.
- [ ] **S2-A5** Changing an answer updates the latest answer, increments
  revision, keeps history, and the owner’s by-person view shows the new pick.
- [ ] **S2-A6** Two different browsers answer the same link; both appear as
  separate respondents; the owner sees both.

### Video

- [ ] **S2-V1** Local video share with 3 anchors: a moment at 0:30, a range
  1:10–1:40, a moment at 2:20. The recipient player pauses at each, the sheet
  opens, answers persist, and playback resumes only after the anchor is done.
- [ ] **S2-V2** Range end: if the recipient lets the range play without
  answering, the player pauses at `tEnd` and reopens the sheet once; after
  answering, rewinding does not re-pause.
- [ ] **S2-V3** External YouTube builder: paste a link, add two anchors (one
  range), preview, create; the recipient page uses the same timed runtime.
- [ ] **S2-V4** YouTube API unavailable: static embed fallback, questions still
  answerable, owner still sees answers.
- [ ] **S2-V5** Owner preview does not create a respondent or answer.
- [ ] **S2-V6** On phone portrait and landscape, the player, timeline, sheet
  and close/continue controls are all reachable; no control is under the
  notch or the mobile tab bar.

### Persistence and security

- [ ] **S2-S1** `GET /api/collab/shares/[token]` without owner auth contains
  no `answer`, `explanation`, `correct` or respondent names.
- [ ] **S2-S2** A non-owner calling the results endpoint gets 403; an
  unauthenticated caller gets 401.
- [ ] **S2-S3** Invalid, closed and deleted tokens return 404/410 with no
  stack trace or owner data.
- [ ] **S2-S4** Create/respond rate limits trigger under a burst and recover.
- [ ] **S2-S5** A v1 `/ask/<token>` link still opens and the old owner inbox
  still lists it after the v2 tables are added.

### Legacy and regression

- [ ] **S2-L1** Existing article/video share creation still works; the new
  composer does not break the old one-anchor flow.
- [x] **S2-L2** `npm run build` and `npx tsc --noEmit` pass with the new
  routes and components. (2027-01-01: both exit 0 on the final timeline build.)
- [ ] **S2-L3** No new console errors on `/ask`, `/shares`, `/share`,
  `/articles/[slug]` or `/videos/[id]`.

## 3.10 Build checkboxes

### Schema and shared library

- [x] `supabase/collab-v2.sql` — idempotent tables, indexes, constraints,
  comments; no destructive change to `events`. (Shipped; live database not yet
  migrated — the working store is the existing service-role `events` ledger.)
- [x] `lib/collab-v2.ts` — types, caps, token helpers, validation, view
  builders, canonical article text, selector resolution.
- [ ] `lib/youtube.ts` — one IFrame API loader, safe player wrapper, seek/pause/
  resume helpers, visibility-aware polling. (The two players each carry a local
  loader today; no shared module yet.)
- [ ] Unit tests for selector resolution, caps, token parsing, range validation
  and latest-wins grouping.

### API

- [x] `POST /api/collab/shares` — create v2; server-side target validation;
  question topic/cap validation; returns token + URL.
- [x] `GET /api/collab/shares/[token]` — recipient view; no keys; owner
  preview flag; gate handling; closed/deleted handling.
- [x] `POST /api/collab/shares/[token]/respond` — upsert respondent, grade,
  latest-wins, history, 409 on closed.
- [x] `GET /api/collab/shares?mine=1` — owner list, pagination, v1 merge.
- [x] `GET /api/collab/shares/[token]/results` — owner-only by-passage and
  by-person payload.
- [x] `PATCH/DELETE /api/collab/shares/[token]` — close/reopen/delete.
  (PATCH close/reopen is implemented; DELETE is not exposed in the UI.)
- [ ] `GET /api/collab/shares/[token]/export.csv` — owner-only CSV (optional
  first slice, but specified).
- [ ] Rate limits and request size caps on every route.
- [x] Legacy fallback: `/api/collab` checks v2 then v1; no v1 write changes.

### Owner UI

- [ ] `ArticleView` share mode: multi-select tray, section `+`, per-anchor
  question picker, prompt, reorder, preview, create. (The dedicated
  `ShareSetComposer` covers multi-anchor creation; the in-article tray is a
  selection bar + composer link, not the full mode.)
- [ ] `VideoStage` share mode: add moment, add range end, tray ordered by time,
  overlap warning, per-anchor picker, preview, create. (The video toolbar links
  to the composer; the in-player tray is not built.)
- [x] `ExternalShareComposer` v2: API player, add moment/range, manual time,
  multi-anchor tray, preview, create; keep a one-anchor fast path. (The v2 video
  builder is `ShareSetComposer`; the old external composer remains v1.)
- [ ] `SharePreview` component shared by article/video/external owner preview.
- [ ] `CollabResponses` becomes a compact summary with a link to `/shares/[token]`
  for v2; v1 still expands inline.
- [x] `/shares` page and `/shares/[token]` detail with by-passage/by-person
  tabs, close/reopen, copy link, CSV. (Poster list and per-anchor/per-person
  answer sheet exist; CSV export is absent.)
- [x] Add a `collab-v2` `FeatureDef` (group `learning`, path `/shares`,
  `defaultOn: false`, `fresh: true`), gate the new nav/routes on it, and turn
  it on only after the S2 tests pass. (Shipped with `defaultOn: true` because
  the owner asked for the surface to be live; this is an explicit deviation.)
- [ ] Account page card: shared study sets count + link.

### Recipient UI

- [x] `CollabAsk` v2 branch renders article edition with numbered anchors,
  rail/sheet, progress, completion. (Implemented as the standalone
  `ShareSetView`, not inside `CollabAsk`.)
- [x] `CollabAsk` v2 branch renders timed video player, timeline, marker sheet,
  range-end behaviour, resume. (Same: `ShareSetView` owns the video runtime.)
- [x] Static fallback when the IFrame API is unavailable.
- [x] Name/respondent persistence, revision, closed state, gated state.
- [ ] Accessibility: focus trap, keyboard options, live region, 44px targets,
  reduced motion.
- [ ] Mobile 390×844 and 844×390 visual/behaviour pass.

### Verification

- [ ] All S2-A, S2-V, S2-S and S2-L tests recorded with date, build hash and
  screenshots/short clips in `docs/verification/`.
- [x] `docs/collaboration.md` rewritten for v2 with the v1 compatibility note.
- [ ] `docs/request-log.md` and `TODO.md` updated only after the tests pass.

# 4. Share v2 — data model

**Migration file:** `supabase/collab-v2.sql` (new, additive, idempotent).
**Do not** alter or delete the existing `events` rows. v1 shares remain there
and are read by the legacy path.

## 4.1 Why dedicated tables

The `events` ledger was the right v1 shortcut: it let a share ship without a
migration. It is the wrong v2 home because the owner needs:

- a token lookup that is an index hit, not a `like` scan;
- joins from share → anchor → question → respondent → answer;
- latest-wins uniqueness enforced by the database;
- pagination and aggregate counts without loading every JSON blob;
- cascade behaviour when an article, question or account is removed.

The `events` table stays append-only for activity, admin audit and v1 collab.
The new tables are the source of truth for v2.

## 4.2 Tables

```sql
-- supabase/collab-v2.sql
-- Past Graph — multi-anchor study shares (share v2).
-- Additive only. Safe to run more than once.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- shares
create table if not exists public.collab_shares (
  id            uuid primary key default gen_random_uuid(),
  token         text not null unique
                check (token ~ '^[a-f0-9]{32}$'),
  owner_id      uuid not null references auth.users(id) on delete cascade,
  kind          text not null
                check (kind in ('article', 'video', 'youtube')),
  target_id     text not null,          -- article slug / videos.id / YouTube id
  title         text not null,
  subtitle      text,
  youtube_id    text,                   -- video and youtube only
  note          text,
  recipient     text,                   -- display label, never an email requirement
  status        text not null default 'open'
                check (status in ('open', 'closed')),
  version       integer not null default 2,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  closed_at     timestamptz,
  deleted_at    timestamptz
);

create index if not exists collab_shares_owner_idx
  on public.collab_shares (owner_id, created_at desc);

-- ---------------------------------------------------------------- anchors
create table if not exists public.collab_anchors (
  id            uuid primary key default gen_random_uuid(),
  share_id      uuid not null references public.collab_shares(id) on delete cascade,
  position      integer not null check (position >= 0),
  kind          text not null
                check (kind in (
                  'article_section',
                  'article_quote',
                  'video_moment',
                  'video_range'
                )),
  label         text,
  prompt        text,
  heading       text,
  quote         text,
  prefix        text,
  suffix        text,
  block_index   integer,
  start_offset  integer,
  end_offset    integer,
  t_start       numeric(10, 3),
  t_end         numeric(10, 3),
  created_at    timestamptz not null default now(),

  unique (share_id, position),
  unique (id, share_id),
  constraint collab_anchor_article_needs_text check (
    kind not in ('article_section', 'article_quote')
    or (heading is not null or quote is not null)
  ),
  constraint collab_anchor_video_needs_start check (
    kind not in ('video_moment', 'video_range')
    or t_start is not null
  ),
  constraint collab_anchor_range_valid check (
    t_end is null or (t_start is not null and t_end > t_start)
  )
);

create index if not exists collab_anchors_share_idx
  on public.collab_anchors (share_id, position);

-- ------------------------------------------------------- anchor questions
create table if not exists public.collab_anchor_questions (
  anchor_id     uuid not null references public.collab_anchors(id) on delete cascade,
  question_id   uuid not null references public.questions(id) on delete cascade,
  position      integer not null check (position >= 0),
  primary key (anchor_id, question_id),
  unique (anchor_id, position)
);

create index if not exists collab_anchor_questions_question_idx
  on public.collab_anchor_questions (question_id);

-- -------------------------------------------------------------- respondents
create table if not exists public.collab_respondents (
  id              uuid primary key default gen_random_uuid(),
  share_id        uuid not null references public.collab_shares(id) on delete cascade,
  respondent_key  text not null
                  check (respondent_key ~ '^[a-zA-Z0-9_-]{8,64}$'),
  display_name    text not null check (char_length(display_name) between 2 and 40),
  user_id         uuid references auth.users(id) on delete set null,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),

  unique (share_id, respondent_key),
  unique (id, share_id)
);

create index if not exists collab_respondents_share_idx
  on public.collab_respondents (share_id, last_seen_at desc);

-- ----------------------------------------------------------------- answers
create table if not exists public.collab_answers (
  id             uuid primary key default gen_random_uuid(),
  share_id       uuid not null references public.collab_shares(id) on delete cascade,
  anchor_id      uuid not null,
  question_id    uuid not null,
  respondent_id  uuid not null,
  picked         text not null check (char_length(picked) between 1 and 12),
  correct        boolean not null,
  answer_key     text not null,
  revision       integer not null default 1 check (revision >= 1),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  unique (anchor_id, question_id, respondent_id),

  -- the question must actually be attached to this anchor
  foreign key (anchor_id, question_id)
    references public.collab_anchor_questions(anchor_id, question_id)
    on delete cascade,

  -- anchor and respondent must belong to the same share
  foreign key (anchor_id, share_id)
    references public.collab_anchors(id, share_id)
    on delete cascade,
  foreign key (respondent_id, share_id)
    references public.collab_respondents(id, share_id)
    on delete cascade
);

create index if not exists collab_answers_share_idx
  on public.collab_answers (share_id, anchor_id);
create index if not exists collab_answers_respondent_idx
  on public.collab_answers (respondent_id);

-- ----------------------------------------------------- answer revision log
create table if not exists public.collab_answer_history (
  id           bigint generated always as identity primary key,
  answer_id    uuid not null references public.collab_answers(id) on delete cascade,
  picked       text not null,
  correct      boolean not null,
  answer_key   text not null,
  revision     integer not null,
  replaced_at  timestamptz not null default now()
);

create index if not exists collab_answer_history_answer_idx
  on public.collab_answer_history (answer_id, replaced_at desc);

-- ------------------------------------------------------------------- RLS
-- The public token is a capability, but every read/write is mediated by the
-- server route using the service role. No anon/authenticated policy is
-- created on purpose: a leaked anon key must not expose respondent names,
-- answer keys or another owner's shares.
alter table public.collab_shares            enable row level security;
alter table public.collab_anchors           enable row level security;
alter table public.collab_anchor_questions  enable row level security;
alter table public.collab_respondents       enable row level security;
alter table public.collab_answers           enable row level security;
alter table public.collab_answer_history    enable row level security;

revoke all on public.collab_shares           from public, anon, authenticated;
revoke all on public.collab_anchors          from public, anon, authenticated;
revoke all on public.collab_anchor_questions from public, anon, authenticated;
revoke all on public.collab_respondents      from public, anon, authenticated;
revoke all on public.collab_answers          from public, anon, authenticated;
revoke all on public.collab_answer_history   from public, anon, authenticated;
```

### Why these constraints matter

- `unique (id, share_id)` on anchors and respondents lets the composite
  foreign keys on `collab_answers` prove that the anchor, respondent and
  share all belong together. Without them, a bug could attach an answer from
  share A to an anchor from share B.
- The `collab_anchor_questions` foreign key on answers means a question cannot
  be answered on an anchor it was never attached to.
- `answer_key` is stored per answer. If the bank key is corrected later, the
  historical grade stays honest. A re-grade tool can compare and update
  deliberately.
- `deleted_at` is a soft delete so the owner can recover a link and the audit
  trail survives. A hard delete is an explicit admin action, not a tap.

## 4.3 TypeScript shapes

```ts
export type CollabShareKind = "article" | "video" | "youtube";
export type CollabAnchorKind =
  | "article_section"
  | "article_quote"
  | "video_moment"
  | "video_range";

export type CollabShareV2 = {
  id: string;
  token: string;
  ownerId: string;
  kind: CollabShareKind;
  targetId: string;
  title: string;
  subtitle?: string;
  youtubeId?: string;
  note?: string;
  recipient?: string;
  status: "open" | "closed";
  version: 2;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  deletedAt?: string;
};

export type CollabAnchorV2 = {
  id: string;
  shareId: string;
  position: number;
  kind: CollabAnchorKind;
  label?: string;
  prompt?: string;
  heading?: string;
  quote?: string;
  prefix?: string;
  suffix?: string;
  blockIndex?: number;
  startOffset?: number;
  endOffset?: number;
  tStart?: number;
  tEnd?: number;
  questions: CollabQuestion[];       // public fields only in recipient view
};

export type CollabRespondentV2 = {
  id: string;
  shareId: string;
  respondentKey: string;
  displayName: string;
  userId?: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type CollabAnswerV2 = {
  id: string;
  shareId: string;
  anchorId: string;
  questionId: string;
  respondentId: string;
  picked: string;
  correct: boolean;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type CollabShareSummary = {
  token: string;
  version: 1 | 2;
  kind: CollabShareKind;
  title: string;
  subtitle?: string;
  note?: string;
  recipient?: string;
  status: "open" | "closed";
  createdAt: string;
  lastActivityAt?: string;
  anchors: number;
  questions: number;
  respondents: number;
  answers: number;
  correct: number;
  href: string;
};
```

## 4.4 Query patterns

| Screen | Query |
|---|---|
| Recipient by token | `collab_shares` by unique token → anchors by `(share_id, position)` → anchor questions join `questions` (public columns only) |
| Recipient progress | answers for `(share_id, respondent_id)`; latest row per question |
| Respond | read share status/token; verify anchor/question mapping; read question key; upsert respondent; upsert answer + history |
| Owner list | shares by `owner_id` where `deleted_at is null`, with counts via aggregate views or grouped queries; merge v1 events |
| Owner detail by passage | anchors + anchor questions + answers + respondents; group by anchor |
| Owner detail by person | respondents + answers; pivot in the API or client |
| CSV | same as owner detail; serialise server-side after auth |

For the first slice, compute counts with separate `count` queries per share
(20 shares per page max). If that is slow, add a SQL view:

```sql
create or replace view public.collab_share_counts as
select
  s.id,
  s.token,
  count(distinct a.id)              as anchors,
  count(distinct aq.question_id)    as questions,
  count(distinct r.id)              as respondents,
  count(distinct ans.id)            as answers,
  count(distinct ans.id) filter (where ans.correct) as correct,
  max(ans.updated_at)               as last_activity_at
from public.collab_shares s
left join public.collab_anchors a on a.share_id = s.id
left join public.collab_anchor_questions aq on aq.anchor_id = a.id
left join public.collab_respondents r on r.share_id = s.id
left join public.collab_answers ans on ans.share_id = s.id
group by s.id, s.token;
```

Do not expose this view to anon; it is server-only for the same reason as the
tables.

## 4.5 Legacy v1 compatibility

- No backfill. Every v1 share stays in `events` with
  `kind = 'collab_share'`; every v1 response stays in `events` with
  `kind = 'collab_response'`.
- `GET /api/collab?token=…` keeps its current behaviour for v1 tokens.
- The new `/api/collab/shares/[token]` checks `collab_shares` first, then
  falls back to the v1 parser. If both somehow exist, v2 wins.
- `/api/collab?mine=1` returns v2 summaries plus v1 shares, each tagged
  `version`. The UI renders a v1 share with one synthetic anchor and the
  existing by-question grouping.
- The old `CollabResponses` component remains for source-page v1 inboxes;
  v2 uses `/shares/[token]`.

## 4.6 Rollout order

1. Run `supabase/collab-v2.sql` in the Supabase SQL editor. The app still
   works because nothing reads the tables yet.
2. Deploy `lib/collab-v2.ts` + API routes behind the `collab-v2` feature flag
   (default off).
3. Deploy the recipient reader. Test with a seeded draft share created by the
   owner.
4. Deploy the owner composer and `/shares`. Test all S2 tests.
5. Turn `collab-v2` on for the owner, then for everyone.
6. Keep v1 writes available until v2 has passed a full week of real use; then
   hide the old one-anchor composer, not the old links.

---

# 5. Share v2 — API design

All routes are JSON, same-origin, `dynamic = "force-dynamic"`. Owner routes
require the Supabase session cookie. Public routes accept a token. The service
role is used only after validation; it never reaches the browser.

## 5.1 Create

`POST /api/collab/shares`

```json
{
  "target": {
    "kind": "article",
    "id": "the-federal-character"
  },
  "anchors": [
    {
      "kind": "article_quote",
      "heading": "Federalism in Practice",
      "quote": "The Constitution divides power between the centre and the states.",
      "prefix": "…",
      "suffix": "…",
      "blockIndex": 4,
      "startOffset": 812,
      "endOffset": 877,
      "label": "The division of power",
      "prompt": "Read this before Q2.",
      "questionIds": ["uuid-1", "uuid-2"]
    },
    {
      "kind": "article_section",
      "heading": "Revenue Allocation",
      "questionIds": ["uuid-3"]
    }
  ],
  "note": "Read the two passages, then try the questions.",
  "recipient": "Study group B"
}
```

Video variant:

```json
{
  "target": { "kind": "video", "id": "4b1c…-uuid" },
  "anchors": [
    {
      "kind": "video_moment",
      "tStart": 30,
      "label": "The definition",
      "questionIds": ["uuid-1"]
    },
    {
      "kind": "video_range",
      "tStart": 70,
      "tEnd": 100,
      "label": "Worked example",
      "prompt": "Watch the whole example before answering.",
      "questionIds": ["uuid-2", "uuid-3"]
    }
  ]
}
```

External variant:

```json
{
  "target": {
    "kind": "youtube",
    "youtubeId": "dQw4w9WgXcQ",
    "title": "A public lecture",
    "channel": "YouTube"
  },
  "anchors": [
    { "kind": "video_range", "tStart": 412, "tEnd": 468, "questionIds": ["uuid-1"] }
  ]
}
```

**Server validation**

- Auth required; `owner_id` comes from the session, never the body.
- Target exists: article slug in `articles`; video id in `videos`; YouTube ID
  parses and is 11 characters. For a video, `youtube_id`, title, channel and
  topic come from the database, not the client.
- Anchors: 1–12, unique positions, kinds allowed for the target
  (article anchors only for articles; video anchors only for video/YouTube).
- Article quotes/headings resolve against the article body. Reject unknown
  prose with `422 anchor_not_found`.
- Video times: finite, `>= 0`, `<= 21600`; range `tEnd > tStart`; reject
  `422 range_invalid`.
- Question IDs: 1–5 per anchor, 30 total, UUIDs, no duplicates inside an
  anchor. All rows exist, are on the free shelf, and belong to the target
  topic when the target has one. External YouTube has no topic constraint but
  still requires free-shelf questions. Reject with `422 question_not_allowed`.
- Text: note ≤ 500, recipient ≤ 120, label ≤ 120, prompt ≤ 240, quote ≤ 320,
  prefix/suffix ≤ 48. Strip control characters.
- Rate limit: 10 creates per hour per user, 30 per day.

**Response**

```json
{
  "share": {
    "token": "a1b2…32 hex",
    "version": 2,
    "url": "https://past-graph.example/ask/a1b2…",
    "anchors": 2,
    "questions": 3
  }
}
```

## 5.2 Recipient read

`GET /api/collab/shares/[token]`

- No auth required.
- Returns the public view only. No `answer`, no `explanation`, no `correct`,
  no respondent names, no owner email.
- If the viewer is the owner, still return the public view; a separate
  `?preview=1` flag may add `isOwner: true` and a link to results, but never
  the keys.
- If the target is on the premium shelf and the viewer is not premium, return
  `{ gated: true }` with metadata and empty anchors.
- Closed: return `410 share_closed` with the title and a read-only banner.
- Deleted: return `404`.
- Unknown token: `404`, same body and timing as deleted to avoid enumeration.

```json
{
  "version": 2,
  "token": "…",
  "fromName": "Ramadan",
  "note": "…",
  "recipient": "Study group B",
  "status": "open",
  "createdAt": "2026-12-11T…",
  "target": {
    "kind": "article",
    "title": "The Federal Character",
    "subtitle": "government · article",
    "articleSlug": "the-federal-character"
  },
  "article": {
    "title": "The Federal Character",
    "subject": "government",
    "topicSlug": "gov-federalism",
    "body": "## …"
  },
  "anchors": [
    {
      "id": "uuid",
      "position": 0,
      "kind": "article_quote",
      "label": "The division of power",
      "prompt": "Read this before Q2.",
      "heading": "Federalism in Practice",
      "quote": "The Constitution divides power between the centre and the states.",
      "prefix": "…",
      "suffix": "…",
      "blockIndex": 4,
      "questions": [
        {
          "id": "uuid-1",
          "stem": "…",
          "options": [{ "label": "A", "text": "…" }],
          "year": 2021,
          "qnum": 12,
          "topic_slug": "gov-federalism"
        }
      ]
    }
  ],
  "progress": {
    "answered": 2,
    "total": 3,
    "completedAnchors": 1
  }
}
```

Progress is returned only when the request includes a valid
`respondentKey` (query parameter or header) so the server can look up that
respondent. The client sends it after reading localStorage. The server never
returns another respondent’s answers.

## 5.3 Respond

`POST /api/collab/shares/[token]/respond`

```json
{
  "anchorId": "uuid",
  "questionId": "uuid-1",
  "picked": "B",
  "name": "Ada",
  "respondentKey": "16-byte-hex"
}
```

- Validate token, share status, anchor→question mapping and option label.
- Upsert respondent by `(share_id, respondent_key)`; update display name and
  `last_seen_at`; attach `user_id` if a session exists.
- Grade against `questions.answer` server-side.
- Upsert answer by `(anchor_id, question_id, respondent_id)`. On change,
  append the previous row to `collab_answer_history` and increment revision.
- Return `{ ok, correct, answer, explanation, revision, respondentKey }`.
- `409 share_closed` if the owner closed it after the recipient opened.
- `404 question_not_in_anchor` if the pair is not attached.
- Rate limit: 30 submissions per 10 minutes per IP+token; a burst gets `429`
  with `Retry-After`.

## 5.4 Owner list

`GET /api/collab/shares?mine=1&limit=20&cursor=…`

- Auth required.
- Returns v2 summaries plus v1 shares (tagged `version: 1`), newest first.
- `limit` max 50; cursor is the last `created_at` + id.
- No answer keys or respondent names in the list; those belong to detail.

## 5.5 Owner results

`GET /api/collab/shares/[token]/results`

- Auth required; 403 unless `share.owner_id === user.id`.
- `?view=passage` (default) returns anchors → questions → responses.
- `?view=person` returns respondents → answers, with question stems.
- `?format=csv` returns `text/csv` with an owner-only key column.
- Includes `share`, `summary`, `anchors`, `people`, `generatedAt`.

```json
{
  "share": { "token": "…", "title": "…", "status": "open" },
  "summary": { "respondents": 4, "answers": 11, "correct": 7, "possible": 12 },
  "anchors": [
    {
      "id": "uuid",
      "position": 0,
      "kind": "video_range",
      "label": "Worked example",
      "tStart": 70,
      "tEnd": 100,
      "questions": [
        {
          "id": "uuid-1",
          "stem": "…",
          "options": [],
          "answer": "B",
          "explanation": "…",
          "responses": [
            {
              "name": "Ada",
              "respondentKey": "…",
              "picked": "B",
              "correct": true,
              "revision": 1,
              "updatedAt": "…"
            }
          ]
        }
      ]
    }
  ],
  "people": [
    {
      "respondentKey": "…",
      "name": "Ada",
      "answers": [
        { "anchorId": "uuid", "questionId": "uuid-1", "picked": "B", "correct": true }
      ]
    }
  ]
}
```

## 5.6 Close, reopen, delete

`PATCH /api/collab/shares/[token]`

```json
{ "status": "closed" }
```

or

```json
{ "note": "Updated note", "recipient": "Group C" }
```

- Owner only.
- Closing sets `status`, `closed_at`; reopening clears `closed_at`.
- Answers already submitted stay readable by the owner; recipients see a
  closed banner and cannot submit.

`DELETE /api/collab/shares/[token]`

- Owner only.
- Soft delete: `deleted_at = now()`, `status = 'closed'`.
- `/ask` returns 404; `/shares` keeps an “Archived” row for 30 days, then a
  scheduled cleanup may hard-delete. The cleanup is not part of the first
  slice.

## 5.7 Error vocabulary

| Code | HTTP | Meaning |
|---|---|---|
| `unauthorised` | 401 | No session on an owner route |
| `forbidden` | 403 | Signed in, not the owner |
| `share_not_found` | 404 | Bad/deleted token |
| `share_closed` | 410 | Owner closed the share |
| `anchor_not_found` | 422 | Quote/heading does not resolve |
| `range_invalid` | 422 | `tEnd <= tStart` or out of bounds |
| `question_not_allowed` | 422 | Wrong topic, premium, missing or over cap |
| `question_not_in_anchor` | 404 | Answer attempted for another anchor |
| `option_invalid` | 400 | Picked label is not in the question |
| `rate_limited` | 429 | Too many creates/answers/reads |
| `payload_too_large` | 413 | Body over 64 KB |

All errors return `{ error, code }`, never a stack trace, SQL fragment or
owner identity.

## 5.8 Server helpers

- `lib/collab-auth.ts` — `requireUser()`, `requireOwner(share)`,
  `isPremiumViewer()`.
- `lib/collab-v2.ts` — pure validation and view assembly, shared by tests.
- `lib/collab-queries.ts` — typed Supabase queries for share/anchor/questions/
  respondents/answers; no route contains raw SQL.
- `lib/rate-limit.ts` — reuse `rateLimit` from `lib/ai`, but with named buckets
  so collab traffic cannot starve the AI routes.
- `lib/youtube.ts` — player wrapper used by the recipient page, the external
  composer and the owner preview.

## 5.9 API build order

- [ ] Create migration and run it in a staging Supabase project.
- [ ] Pure library + tests.
- [ ] Create and recipient-read routes behind `collab-v2` flag.
- [ ] Respond route + persistence tests.
- [ ] Owner list/results routes + auth tests.
- [ ] Close/delete routes.
- [ ] CSV export.
- [ ] Rate limits and error vocabulary.
- [ ] Legacy v1 fallback tests.
- [ ] Load test: 200 respondents × 30 answers on one share; owner results
  under 1.5 s on the production database.

# 6. The Music Room — a front door for the library

**Status:** the 40-score library, the `/music` route, the shared playback
state, the navigation entries and the feature-flag wiring are built and
verified. **Verified 2026-12-12:** `npm run smoke:music` passes M1–M10 in a
fresh headless profile at 390×844 and 1280×900, including the flag-off state.

## 6.1 What exists and what is missing

| Piece | State |
|---|---|
| 43 supplied MP3 recordings in `public/music/` + `lib/music-catalog.ts` | Done: 30 classical (`Night_Study_Audio_1`–`4`) and 13 jazz (`Jazz_Night_Slow`); metadata generated from filenames, ID3 tags and `CREDITS.txt` only |
| Categories and licence/attribution metadata | Done: classical rows state the missing licence plainly; jazz rows cite `CREDITS.txt`/OpenEWLD/FluidR3 |
| Opt-in playback, pause/resume, volume, ducking under video, hidden-tab suspend | Done in `lib/ambience.ts` around one lazily created `HTMLAudioElement` |
| Floating offer and mini-player on learning routes | Done in `StudyAmbience.tsx` |
| A route where a learner can browse all 43 and choose one | Done: `app/music/page.tsx`, `MusicRoom.tsx` |
| A Music navigation button | Done: desktop pill, mobile `♪` and More sheet, footer |
| A shared state between the page and the floating player | Done: external store in `lib/ambience.ts` |
| The ambience feature flag hiding the floating player | Done: `StudyAmbience` reads `useFeatureFlags()` and stops when off |
| A mobile layout that does not bury the library in a “More” menu alone | Done: top-pill `♪` plus More entry; M6 visual pass verified |

The library is not a streaming product. It serves the supplied local MP3s
from `public/music/`; there is no third-party stream, no YouTube download and
no audio synthesis. The Music Room is a **selection and listening surface**
with honest provenance, not an invented catalogue.

> **Superseded 2026-12-16:** sections 6.3–6.5 below keep the original Web Audio
> design as history. The shipped implementation now uses one lazily created
> `HTMLAudioElement` (`preload="none"`), plays the 43 local MP3s, keeps
> `pg_ambience_track`/`pg_ambience_volume`, and shows real per-track provenance
> as described in `docs/music-library.md`.

## 6.2 Route and navigation

### Route

`app/music/page.tsx` (server component) + `components/MusicRoom.tsx` (client).

- Metadata: title `The Music Room · Past Graph`, description “Forty-three local
  MP3 recordings: 30 classical piano pieces and 13 slow jazz backings. Playback
  is always opt-in; licence notes are shown per track.”
- `robots: index` (this is a public surface); add `/music` to `sitemap.ts`.
- The page is public. No account, no premium gate. Music is part of the free
  study ritual.
- The route must render without JavaScript as a readable explanation and a
  list of track names? The player is client-only; a server-rendered intro and
  an honest “enable JavaScript to play” note are enough.

### Desktop navigation

Add to `components/FlaggedNavLinks.tsx`:

```ts
{ href: "/music", label: "Music", flag: "ambience" }
```

Place it after `Videos` or after `Articles`; do not push `Share`, `Mirror` or
`Pathfinder` out of the visible pill on a 1280 px screen without checking the
overflow. The nav already scrolls horizontally; Music must be reachable
without a hidden overflow on common laptops.

### Mobile navigation

Two entries, one visible and one in the sheet:

1. Add `{ href: "/music", label: "Music", note: "Forty study scores, generated locally", flag: "ambience" }`
   to `MobileNav`’s `moreLinks`, near the top.
2. Add a compact `♪` link to the top pill, visible below `sm`, with
   `aria-label="Open the Music Room"`, the same feature flag and a 44×44 px
   target. This is the dedicated button; the More sheet is the fallback.
3. Do not add a sixth bottom tab. The bottom bar already has four tabs plus
   More; a sixth item would squeeze labels at 390 px. The top-pill `♪` and the
   More entry satisfy “dedicated navigation” without breaking the mobile bar.

### Footer

Add `<a href="/music" className="link-muted">Music</a>` to the footer row.
This is also the honest fallback when the top pill is crowded.

### Feature flag

Extend the existing `ambience` definition rather than creating a second music
flag:

```ts
{
  id: "ambience",
  label: "Music room & ambience",
  group: "learning",
  description: "The Music Room, opt-in room scores, classical themes and jazz studies.",
  path: "/music",
  defaultOn: true,
}
```

- `FlaggedNavLinks`, `MobileNav` and the footer hide the links when the flag is
  off.
- `StudyAmbience` reads `useFeatureFlags()` and returns `null` when
  `flags?.ambience === false`. It must not show the floating offer or keep
  playing after the owner switches the flag off.
- `/music` shows the same honest feature-off notice as other flagged routes;
  do not render a dead player.
- The admin feature bar already lists `ambience`; the label/description change
  is enough. No migration.

## 6.3 Shared playback state

Today `StudyAmbience` owns `mode`, `playing`, `volume`, `expanded` in local
state. If `MusicRoom` also calls `ambienceStart`, two React trees can disagree
about what is playing. Fix this once, in `lib/ambience.ts`, with a tiny
external store:

```ts
// module-level, client-only
type AmbienceState = {
  mode: AmbienceMode;
  playing: boolean;
  volume: number;
  revision: number;
};

export function ambienceSnapshot(): AmbienceState;
export function ambienceSubscribe(listener: () => void): () => void;
```

- `ambienceStart`, `ambienceStop`, `ambienceSetMode` and `ambienceSetVolume`
  update the module state and notify subscribers.
- `useAmbienceState()` wraps `useSyncExternalStore(ambienceSubscribe,
  ambienceSnapshot, ambienceSnapshot)`.
- `StudyAmbience` and `MusicRoom` both use the hook. Selecting a track on the
  page immediately updates the floating pill; pausing the pill immediately
  updates the page. There is still one AudioContext and one engine.
- `localStorage` remains the persistence layer:
  `pg_ambience_track`, `pg_ambience_volume`.
- The hook must be SSR-safe: the server snapshot returns the default mode and
  `playing: false`, volume `0.62`; hydration then reads the stored values in an
  effect, as `StudyAmbience` does now.
- The existing “explicitly chosen track wins over page default” behaviour
  stays. The Music Room does not auto-select a different room when the route
  changes.

## 6.4 The Music Room screen

### 6.4.1 Header

```
THE MUSIC ROOM
Forty scores for deep work. Generated in your browser, never streamed.
[ Rooms ] [ Classical ] [ Jazz & ragtime ] [ Deep work ]   [ Focus ] [ Flow ] [ Energy ]
```

- Kicker in the mono face; title in the display face.
- One honest paragraph: “No recordings. Each score is a short motif or a room
  texture rendered locally by the Web Audio engine. Playback starts only when
  you press play.”
- A link to `docs/music-library.md` is not user-facing; instead a “How this
  works” disclosure explains public-domain motifs and local synthesis.

### 6.4.2 Now playing

A sticky card at the top of the list (not a second floating player):

- track label, composer/year or “Original score”, category, mood;
- a large play/pause button with a real label;
- volume slider;
- `Playing · 0:00`? Do not invent a duration. The engine is generative and
  loops; show `Looping locally` instead.
- a small “Selected” badge when the track is selected but paused;
- a “Stop” action that clears playback but keeps the selection.

If nothing is selected yet, show the contextual suggestion (e.g. “Quiet Desk
for the study hall”) with a Play button. Do **not** start it.

### 6.4.3 Filters and list

- Category tabs: All 40, Rooms 20, Classical 10, Jazz & ragtime 5, Deep work 5.
  The counts come from `ambienceTracks`, not hard-coded prose that can drift.
- Mood chips: Focus, Flow, Energy. They filter within the active category.
- A search field (optional, but 40 rows is enough to justify it): matches label,
  composer, work and context label.
- List rows, grouped by category when “All” is active:
  - label;
  - context or composer/year;
  - mood chip;
  - licence/source disclosure as a title or an expandable row;
  - a play button and a “selected” state.
- Clicking a row selects it. Clicking the play button selects and starts it.
  Keyboard: `Enter` selects; `Space` on the play button starts/pauses.
- The current track is always visible in the now-playing card even when it is
  filtered out of the list.
- Empty filter state: “No score matches that filter.” No fake rows.

### 6.4.4 Licence and attribution

- Every classical/jazz row shows composer, work and year from
  `ambienceTracks`.
- The licence text is available in an expandable “Source & licence” row, not a
  hover-only `title` (hover does not exist on touch).
- The page states: “Compositions are public domain; the audio you hear is an
  original motif transcription generated locally, not a recording.”
- Original rooms/deep-work rows say “Original procedural score — Past Graph
  studio, 2026.”
- Do not claim that a track is a full performance, a recording, or a specific
  duration.

### 6.4.5 Mobile

- Header and now-playing card stack; the card is sticky under the top pill but
  must not cover the first row.
- Category tabs scroll horizontally; mood chips wrap.
- Track rows are at least 56 px tall; the play button is 44×44 px.
- The page respects `env(safe-area-inset-bottom)` above the mobile tab bar.
- The floating mini-player and the page now-playing card must not both show a
  play button in the same viewport in a way that looks like two players. The
  page card is the primary control; when the user leaves `/music`, the floating
  pill takes over.
- No horizontal overflow at 320 px.

### 6.4.6 Accessibility and performance

- Every control has an accessible name; icons are `aria-hidden`.
- The list is a list (`ul/li`) or a grid with `role="list"`; tabs use
  `role="tablist"`/`tab`/`tabpanel` or plain filter buttons with
  `aria-pressed`. Prefer `aria-pressed` for filters; it is simpler and honest.
- The now-playing status is announced with `aria-live="polite"` when playback
  starts/stops, not on every volume tick.
- Respect `prefers-reduced-motion` for the equaliser bars; the audio itself is
  unchanged.
- No audio work starts until the user presses play. The engine must be
  suspended when the tab is hidden (already implemented; keep it).
- The page must not import the whole audio engine into the server bundle;
  `lib/ambience.ts` is `"use client"` and the page imports the client
  component lazily if needed.
- First interaction latency target: under 200 ms from press to audible tone on
  a mid-range Android; measure, do not guess.
- The page must not create a second `AudioContext` on remount. The engine is a
  singleton; the store owns state.

## 6.5 What the Music Room is not

- It is not a Spotify/YouTube player.
- It does not autoplay, not even the contextual suggestion.
- It does not download or stream audio files.
- It does not add tracks that are not in the closed 40-score library.
- It does not claim licences that have not been checked. The existing library
  documentation is the source of truth; new tracks require a licence note and
  a code transcription, not a copied recording.

## 6.6 Acceptance tests

- [x] **M1** `/music` renders for a signed-out visitor with 43 tracks and the
  30 classical / 13 jazz counts, and no autoplay. No audio element is created
  until Play.
- [x] **M2** Selecting “Gymnopédie No. 1” shows Satie without an invented year
  and states the classical licence gap; jazz rows cite `CREDITS.txt`; pressing
  Play plays the local MP3; the selected track persists after reload without
  resuming.
- [x] **M3** Pausing from the page updates the floating mini-player, and
  pausing from the mini-player updates the page. Both reuse one
  `HTMLAudioElement`; no AudioContext is created.
- [x] **M4** Volume set on `/music` persists to `pg_ambience_volume` and is
  reflected in the floating player.
- [x] **M5** `ambience` flag off: `/music` shows the feature-off notice, the
  top/mobile/footer links disappear, the floating offer is gone, and any
  playing audio stops.
- [x] **M6** 390×844: header, now-playing, tabs, list and play buttons are
  reachable; no horizontal overflow; the first row is not hidden behind the
  sticky card or mobile tabs.
- [x] **M7** Keyboard and screen reader: filters are announced, the list is
  navigable, play/pause has a name and state, and the live region announces
  track changes politely.
- [x] **M8** No console errors or warnings on `/music` after mount, track
  change, pause, volume change and route leave.
- [x] **M9** `npm run build` passes and `/music` is in the sitemap.
- [x] **M10** The Music link is visible on desktop without opening an overflow
  menu; on mobile the top-pill `♪` and the More sheet both reach `/music`.

## 6.7 Build checkboxes

### Engine and state

- [x] Add `ambienceSnapshot` / `ambienceSubscribe` / `useAmbienceState` to the
  client engine; update start/stop/setMode/setVolume to notify.
- [x] Refactor `StudyAmbience` to consume the shared state; no duplicate React
  state for mode/playing.
- [x] Make `StudyAmbience` read the `ambience` feature flag and stop/return
  null when off.
- [x] Keep `pg_ambience_track` / `pg_ambience_volume` persistence and the
  hidden-tab suspend/ducking behaviour.

### Route and UI

- [x] `app/music/page.tsx` with metadata, sitemap entry and an explicit
  no-JS note inside `MusicRoom`.
- [x] `components/MusicRoom.tsx` with now-playing, category counts, mood
  filters, search, grouped list, licence disclosure, empty state.
- [x] Responsive CSS in `app/globals.css` using the existing design tokens;
  no one-off colours that bypass the palette.
- [x] Keyboard, focus and live-region pass (M7: filter focus, Space selection,
  announced groups, polite status, track-specific play/pause names).
- [ ] 844×390 visual pass (390×844 M6 and 320 px overflow check pass;
  reduced-motion check remains open).

### Navigation

- [x] `FlaggedNavLinks`: Music entry with `ambience` flag.
- [x] `MobileNav`: Music in `moreLinks`; compact top-pill `♪` link below `sm`.
- [x] Footer Music link.
- [x] Admin feature bar copy updated; flag still works.
- [ ] No layout regression in the top pill at 1280, 1024 and 768 px.

### Docs and verification

- [x] `docs/music-library.md` updated with the route, the shared-state design
  and the “no stream / no autoplay” rule.
- [x] `docs/request-log.md` and `TODO.md` updated with the M1–M10 evidence.
- [x] M1–M10 recorded with screenshots (`docs/verification/music-*.png`)
  and the smoke script's audio-element count (one `HTMLAudioElement` per
  document, none before Play, no AudioContext).

# 7. The unfinished work, feature by feature

This section goes back through every request that is not `Done`. Each entry
has the original ask, the honest current state, the missing behaviour, the
acceptance test and checkboxes. The order is the recommended build order
within each area, not a claim that everything can ship at once.

## 7.1 Content and the catalog — REQ-001, 002, 010, 013, 022

### 7.1.1 The 2000–2025 coverage proof — REQ-001

**Asked:** a complete JAMB/UTME catalog from 2000–2025, with real questions,
connected content, 3D constructions, Pathfinder and a ranked mobile feed.

**Now:** 4,462 seeded practice questions across fourteen subjects. The six
original subjects hold 4,142 (Biology 819, Chemistry 824, Economics 106, English
780, Mathematics 814, Physics 799); the eight newer subjects hold 40 each
(Government, Literature, Accounting, Commerce, Geography, CRS, Agric and Civic).
All 83 topics have connected content; 80 have questions, while
`biology/systems`, `chemistry/acids-bases` and `physics/work-energy` still have
none. There are 336 multi-step questions and 1,064 steps. There is still no
subject × year matrix proving coverage, and the eight newer subjects each have
only a 2025 paper. Most existing rows are reconstructed practice; the wave-1 to
wave-4 papers are labelled authored practice, not a claim that every official
paper is present.

**Gap:** “complete” is currently a description, not a measured fact. The
product needs a reproducible coverage report and an honest gap list before it
can say what is missing.

**Build**

- [x] Add `scripts/coverage.mjs` (read-only) that prints, per subject:
  total questions, free/premium, multi-step, per-year counts 2000–2025, per-topic
  counts, and topics with zero questions. (Shipped as `.mjs`, not `.ts`.)
- [x] Export `docs/coverage-2026-12-11.csv` from the production database. Do not
  hand-edit the numbers.
- [ ] Add a second column for “source year present / not in the source we hold”
  so a zero is not automatically called a content bug.
- [x] Add counts for articles, videos, sims and connected topics; identify
  topics with no connection at all.
- [x] Publish an internal coverage page or doc; the public site may show a
  simplified “papers by subject/year” grid only after the numbers are real.
  (`docs/coverage-2026-12-11.md`, generated from the CSV.)
- [ ] Re-run the script after every content batch and diff it.

**Acceptance**

- The matrix reproduces the database counts exactly.
- Every zero is explained as “not authored”, “not in the source”, or “source
  paper not released”.
- No row, year or count is invented to make the grid look full.

### 7.1.2 The eight newer subjects — REQ-001, 002, 013

**Asked:** expand beyond the original sciences and economics; Literature must
be a real subject, not a stub.

**Now:** Government, Literature in English, Geography, Commerce, Financial
Accounting, Agricultural Science, CRS and Civic Education exist with five
topics each (40 topics total) via `supabase/curriculum-v2.sql`. Practice lists
all 14 subjects. All eight newer subjects now have a 40-question authored 2025
paper, so every subject meets the data condition for opening; none remains at
zero. Whether the `SOON` badges have disappeared is checked in the rebuilt UI,
not assumed from the database alone.

**Build**

- [x] Pick the first two subjects by exam demand and author a minimum viable
  paper: 40 objective questions each, spread across all five topics, with four
  options, a key, an explanation, a year, a question number and a topic.
  Government, Literature, Accounting, Commerce, Geography, CRS, Agric and Civic
  are live, 40 each, eight per topic and ten per key.
- [x] Add the same for the remaining two subjects. Agric and Civic each have 40
  authored 2025 questions, eight per topic and ten per key. Coverage now shows
  4,462 questions and no zero-question subjects.
- [x] Mark each question's provenance honestly: reconstructed practice, source
  paper, or authored. Waves 1–4 are labelled authored practice in
  `docs/authored-2025-government-literature.md`,
  `docs/authored-2025-accounting-commerce.md`,
  `docs/authored-2025-geography-crs.md` and
  `docs/authored-2025-agric-civic.md`; no official paper is claimed.
- [x] Verify every key against a second pass (see 7.1.6). Waves 1–4 passed an
  internal key/explanation read-back and a live structural check; external
  examiner sign-off is not claimed.
- [x] Add at least one free-shelf sample per topic so a free learner can meet
  the subject before paying. All 320 wave-1 to wave-4 rows are 2025 and
  therefore free.
- [ ] Add one article and one video per new subject only when the content is
  real; an empty connection shelf is better than a fake link.
- [x] Remove the `SOON` badge only when the paper opens, the count is non-zero,
  and the subject page has a working practice entry. All eight newer subjects
  meet the condition: live counts are 40 each, the production UI smoke opened
  every paper (`40` sections, answer picked, EXPLANATION shown) and the
  practice list at 390x844 shows no `SOON` badges. Evidence:
  `scripts/smoke-subjects.mjs`, `scripts/smoke-mobile.mjs` and
  `docs/verification/subject-list-390-2026-12-15.png`.
- [x] Literature: build the question bank on drama, poetry, prose, devices and
  African literature.
- [ ] Literature: connect the *Wounds to Wings* notes and club to the Literature
  subject rather than leaving them as an isolated club.
- [ ] Add a subject-level smoke test: open each of the 14 subjects, start a
  paper, answer one question, see the explanation.

**Acceptance**

- All 14 subjects have a non-zero paper or an explicit, accurate “in
  authoring” state; no subject silently opens an empty practice screen.
- The eight newer subjects have verified keys and at least one free sample.
- Literature is reachable as a subject, not only as a club.

### 7.1.3 Connected content per topic — REQ-001, 002

**Asked:** every question threaded into articles, videos and sims; the graph
should feel connected, not like four separate shelves.

**Now:** the graph exists, but coverage is uneven. Some topics have a sim, an
article and two videos; many have only a question list. The topic page can
show an empty related shelf.

**Build**

- [x] Extend the coverage script to count `articles`, `videos` and `sims` per
  topic. The schema links content by topic slug and has no separate
  `content_connections` edge table, so no edge count is possible or invented.
- [ ] For each of the six original subjects, fill the highest-traffic topics
  first (use the question counts, not guesswork).
- [ ] Add at least one real connection for every topic that has 20+ questions.
- [ ] Do not create placeholder videos, fake article bodies or a sim row that
  the schema cannot support. An honest “no video yet” is allowed.
- [ ] Add a topic-page empty state that links to the nearest real connection or
  to Practice, not a dead card.
- [ ] Verify every connection opens at the right timestamp/section; no
  “whole video” fallback for a video connection.

**Acceptance**

- The coverage report lists every topic and its connection count.
- No connection points at a missing row, a private video or a deleted article.
- A learner can go question → article/video/sim → back without a dead end.

### 7.1.4 Free-plan value and uniqueness — REQ-010

**Asked:** generated resources should feel less repetitive and more unique,
especially sims and multi-step questions; add more detail and resources; give
the free plan real value.

**Now:** 30 Stage3D families, 9 local labs, a field kit and lab cards exist.
The free shelf is real, but some sims share the same shell and some multi-step
sets rely on generic step derivations. The free plan can feel like a demo if
the best connections sit behind Premium.

**Build**

- [ ] Audit every local lab for a distinct manipulation and a real readout:
  Pythagoras (areas), Log (inverse curve), Revolution (disc vs shell),
  Titration (equivalence), Contour (gradient), Bill-to-Law (stage gates),
  Committee (votes/meters), Policy (trade-offs), Ledger (double entry).
- [ ] For each lab, add three lab-card challenges and one exam-eye note, in the
  style of the seeded sims.
- [ ] Add at least two genuine variants per lab where the mathematical object
  changes; do not reskin a chart with new labels.
- [ ] Keep at least one complete free loop per original subject: a free
  question set, a free article/video, and a free sim or field-kit card.
- [ ] Make the free/premium boundary visible and honest on every card; no
  “free” chip on a premium row.
- [ ] Remove or rewrite generated copy that repeats the same sentence across
  sims; each lab explains its own object.

**Acceptance**

- A free learner can complete a meaningful session in each original subject
  without hitting a paywall on every surface.
- No two labs are the same interaction with a different title.
- Each lab's readout is a real quantity, not a decorative number.

### 7.1.5 Answer-key verification — REQ-001, 003, 013

**Asked:** the catalog is only trustworthy if the answers are right.

**Now:** the seeded questions have keys, but not all have been re-verified
against a source. A wrong key poisons practice, the Wrapped accuracy and the
multi-step engine.

**Build**

- [ ] Add `key_verified_at`, `key_source` and `key_reviewer` columns (or a
  separate audit table) without changing existing attempts.
- [ ] Sample at least 10% per subject and every new-subject question; verify
  the key against a named source. Record the source and date.
- [ ] Fix mismatches; keep the old key in an audit note so a historical
  attempt can still be explained.
- [ ] Add a “report a wrong answer” action on the question card; store the
  report for the owner, rate-limited.
- [ ] Never state “100% verified” until the audit covers 100%.
- [ ] Add a test that a question's key is one of its option labels.

**Acceptance**

- The audit file lists question id, subject, year, current key, verified key,
  source, reviewer and date.
- Every new-subject question has a verified key before its paper opens.
- A learner can report a wrong answer without an account.

## 7.2 The learning engine — REQ-003, 004, 017

### 7.2.1 Plausible multistep transitions — REQ-003

**Asked:** multistep options must be plausible transitions from the current
state, never “jump ahead” or “force the answer”. Wrong picks stay visible with
a reason.

**Now:** `lib/step-moves.ts` and `StepScene` exist. The data shows 336
multi-step questions and 1,064 steps: 5 sets have 2 steps, 270 have 3 and 61
have 4. Step kinds are `math` 654, `text` 365 and `scene` 45. `StepScene`
already renders three-choice tiles with a true move and two traps, but the
traps are not all hand-authored per question; most still come from the generic
derivation path. Only a small authored subset (the AP set is the clearest) has
question-specific wrong moves. English has zero multi-step questions.

**Build**

- [ ] Define the authored move shape: `fromState`, `label`, `toState`,
  `reason`, `kind` (`premature`, `misapplied`, `sign`, `unit`, `concept`),
  `isCorrect`, and an optional `artifactEffect`.
- [ ] Add a validator that every move's `fromState` matches the current state
  and every wrong move is reachable now (not a future step).
- [ ] Author wrong moves for the 336 sets in priority order: highest question
  count topics first, then the free shelf.
- [ ] Stop using the generic derivation as a silent fallback. If a set has no
  authored wrongs, label it `generic` in the admin/content report and do not
  pretend it is fully authored.
- [ ] Ensure a wrong pick stays visible in the path log, cannot advance the
  state, and shows the reason in the learner's words.
- [ ] Add one English multi-step construction (essay plan/paragraph sequence)
  so “English has 0” stops being true.
- [ ] Simulate every option of a sample set and assert no option skips a step.

**Acceptance**

- For the sample, each wrong option is a valid next move from the current
  state and carries a specific reason.
- No wrong option silently advances to the answer.
- The path log shows every selected step, including wrong ones.
- The content report distinguishes authored, generic and missing.

### 7.2.2 Ledger consequences — REQ-004

**Asked:** click every control repeatedly and see each decision's effect;
wrong choices may continue, stop, or reveal only at the end with a buzz.

**Now:** `LedgerSim` is a consequence state machine over six transactions, a
year-end depreciation adjustment and final accounts. A wrong but balanced entry
posts to the ledger with a correcting entry; deferring depreciation carries the
error into the final accounts and reveals the restatement; a one-sided entry
makes the trial balance `IMBALANCED` and blocks final accounts until repaired.
Every state is visible in the live trial balance and journal, and reset works
mid-entry and mid-run.

**Build**

- [x] Model the ledger as a state machine: `accounts`, `entries`, `errors`,
  `phase` (`transaction`, `adjustment`, `final accounts`), `status`
  (`open`, `imbalanced`, `closed`).
- [x] A wrong entry must do one of three authored things:
  - **continue:** post the entry to the ledger, show the wrong balance, and let
    the learner correct it with a later entry;
  - **defer:** omit or misclassify an adjustment, keep going, and reveal the
    effect in the final accounts;
  - **terminal:** create an imbalance that stops the final accounts with a
    buzz and an explanation.
- [x] Show the effect immediately in the trial balance, not only in a sentence.
- [x] Add one deliberate deferred case (depreciation) and one terminal case
  (one-sided entry) to the six transactions.
- [x] Allow reset from any state; confirm that reset clears every account and
  error.
- [x] Add a “post anyway” path for a wrong but balanced entry so the learner
  sees the wrong ledger, not a blocked button.
- [x] Test every control twice, including reset mid-entry and mid-run.

**Test evidence (12 Dec 2026, `/sims#ledger-lab`):** posted Dr Equipment / Cr
Capital instead of Dr Bank, saw the `POSTED TO THE LEDGER` warning, the live
trial balance, and “Post the correcting entry”; the correction restored the
balance and the journal showed the correcting lines. Completed all six
transactions, chose “post only the debit side” at transaction 6, saw
`IMBALANCED`, deferred depreciation, saw final accounts stop `out by ₦10,000`,
repaired the missing credit, saw the deferred-depreciation restatement (profit
₦3,000 / assets ₦73,000 → ₦1,800 / ₦71,800), then posted the deferred charge and
the sheet reported “No uncorrected entries.” Double-clicking post, correcting
and defer never duplicated a journal line; reset mid-entry and “Try again” both
returned to entry 1 with empty selections and no stale journal. No console
errors.

**Acceptance**

- [x] A wrong entry can continue, defer or terminate as authored; each is
  visible in the ledger, not just in a hint.
- [x] The final accounts reflect the earlier errors.
- [x] Reset returns to a clean state with no stale notice.
- [x] No infinite loop or duplicated posting on repeated clicks.

### 7.2.3 The autoregressive sequence and single-step cleanup — REQ-017

**Asked:** multistep learning as an autoregressive sequence of concrete domain
moves; AI proposes candidate next moves, the learner samples one, wrong moves
block or carry to a visibly wrong artifact; show every selected step. Add
Theresa-style linear sequencers and 3D-heavy representations. Remove the
step/move portion from single-step problems; Beat My Path belongs to
multi-step only.

**Now:** the path trace and Beat My Path gating exist; single-step cleanup is
partly done; the AI proposer is not wired (REQ-018); Theresa-style linear
sequencers are not a distinct surface; 3D-heavy representations are uneven.

**Build**

- [ ] Audit every single-step question for a stray step UI or Beat My Path
  entry; remove it.
- [ ] Audit every multi-step question for a full path log, a replay and a
  visible wrong state.
- [ ] Add a linear sequencer for ordered constructions (proof steps, essay
  plan, experimental procedure): drag/click to order, immediate validation,
  no AI required.
- [ ] Use 3D only where the object is 3D (revolution, vectors, projections);
  use 2D where 2D is clearer. Do not turn every step into a rotating scene.
- [ ] Connect the optional JEV ranker only to authored, eligible moves; the
  engine remains the validator (see 7.8).
- [ ] Add a content report: multi-step sets by subject, authored vs generic,
  English count, Theresa-style coverage.

**Acceptance**

- Single-step questions never show a step/Beat My Path control.
- Multi-step questions show the full selected path and a replay.
- The linear sequencer validates order without inventing moves.
- 3D is used for a 3D object, not as decoration.

## 7.3 Pathfinder — REQ-005

**Asked:** research and correct course combinations for every course,
especially Accounting and Commerce; the JAMB brochure is the authority.

**Now:** Pathfinder uses a canonical 14-subject registry (`lib/subjects.ts`)
with brochure aliases and a conservative mapper. All names stay visible; a
combination that names more than four subjects previews exactly which four the
mock will use (English first, max four) and an unmapped name is shown as “not
yet in the hall”, never silently dropped. `jamb_combos` has additive nullable
`source_url`, `source_year` and `checked_at` columns, but the live database has
not had the brochure research or the migration applied, so the UI honestly says
the source is not recorded. `scripts/check-combos.mjs` audits all 34 rows;
four remain flagged: `History` is not in the 14-subject registry, and three
`CRS/IRS` rows are alias near-misses.

**Build**

- [ ] Research the current official JAMB brochure for every course in
  `jamb_combos`; record the source URL, the brochure year and the checked date.
- [x] Add `source_url`, `source_year` and `checked_at` to `jamb_combos` (new
  migration `supabase/jamb-combos-source.sql`, additive; mirrored in
  `supabase/schema.sql`).
- [x] Build one canonical subject registry with all 14 slugs and their brochure
  aliases; use it in Pathfinder, Practice and Mock (`lib/subjects.ts`).
- [x] Replace the six-subject `SLUG_MAP` and `COMBO_ORDER` with the registry.
- [x] Never silently drop an unmapped subject. If a name cannot be mapped,
  show it as “not yet in the hall” and explain what the mock will use.
- [x] When a combination lists more than four subjects, keep all names visible
  and show which four the mock will use; do not truncate the card.
- [ ] Add a source line under each combination: “JAMB brochure 2026/2027 ·
  checked 2026-12-11”. (The UI renders the source only when the row has one and
  otherwise says it is not recorded; no source values are invented.)
- [x] Add tests for every combo row: all names map or are explicitly flagged;
  the mock subject list is four and includes English.
  `scripts/check-combos.mjs`: 34 combinations, 0 structural problems, 4 flagged.
- [ ] Verify Accounting and Commerce specifically against the brochure; do not
  guess from memory.

**Acceptance**

- [x] Every combo row maps to known subjects or shows an honest unmapped warning.
- [x] The mock uses four subjects and tells the learner which four.
- [ ] The source and checked date are visible. (Blocked on real brochure
  research; the UI shows a not-recorded state instead of a fabricated source.)
- [x] No subject disappears without a message.

## 7.4 Video tags and mobile video — REQ-009, 019

### 7.4.1 Exam-year relevance — REQ-009

**Asked:** videos need categories/tags: filter by subject, narrow by topic,
sort, and relate videos to exam years.

**Now:** `VideosIndex` has subject chips, topic filter, search and sort. There
is no exam-year metadata and no year filter.

**Build**

- [ ] Add `exam_years integer[]` to `videos` or a `video_exam_years` join table;
  index it (GIN for the array or a composite index for the join).
- [ ] Add an admin field to attach years, with a source note. Only attach a
  year when the video explicitly covers that paper/topic; no guessing.
- [ ] Add a year filter to `VideosIndex` and to the connected-video shelf.
- [ ] Show “Covers 2019, 2021” on the card; untagged videos say “Year not
  tagged”, not a fake year.
- [ ] Add a sort by “most relevant year” only when tags exist.
- [ ] Seed tags for the videos whose descriptions actually name the year;
  leave the rest untagged.

**Acceptance**

- Filtering by 2021 returns only videos tagged 2021.
- An untagged video never appears under a year filter.
- The mobile filter row scrolls and resets cleanly.
- The tag source is visible to the owner.

### 7.4.2 Mobile video verification — REQ-019

**Asked:** mobile video in landscape and full-screen; video about 60% width and
related information 40%; pause on intercept questions and resume after
answering; let the learner return to the relevant section.

**Now:** the video/cinema surface was rebuilt on 2026-12-16. It opens on pure
video with the companion pane cleared; a timed prompt appears above the frame;
clicking opens a 60/40 split with the rich companion (real images, people,
maps, hands-on sims) and an X returns to video. In the rotated portrait stage
the split is laid out in CSS rows so the vertical simulator sits physically
beside the video; an extra wide-screen override restores desktop 60/40 columns.
The companion fetches live Wikipedia summary/image/coordinates and an
OpenStreetMap view. The 43-check CDP regression passed at 1280×800, 390×844
and 844×390. The real-device pass with YouTube reachable is still pending.

**Verified in the 2026-12-16 headless pass**

- [x] Pure-video default, no companion pane, timed prompt above the frame.
- [x] Click opens the 60/40 split (measured 0.600) with X reachable and
  returning to full video; mode toggle and exit still work.
- [x] Portrait 390×844 places the vertical simulator beside the video; 844×390
  uses landscape columns; no horizontal overflow.
- [x] Companion context resolves real live Wikipedia/OSM data and the
  projectile sim inside the pane.
- [x] Watch quiz pause/resume, reveal thread and return-to-section remain wired.

**Still to verify on real devices**

- [ ] Test on iPhone Safari and Android Chrome at 390×844 and 844×390:
  portrait stack, landscape 60/40, full-screen, rotate, safe areas.
- [ ] Verify a watch quiz pauses the video, the answer resumes it, and the
  return thread lands on the right section.
- [ ] Verify the video does not autoplay with sound on a fresh load.
- [ ] Verify captions and the companion panel do not cover each other.
- [ ] Verify the mobile tab bar and the sticky player do not overlap.
- [ ] Record the pass/fail matrix and fix every blocker before calling it done.

**Acceptance**

- All matrix cells pass with a real YouTube embed, not a mock.
- No layout shift or horizontal scroll when rotating.
- A learner can return to the exact section after a quiz.

## 7.5 Highlights and margin notes — REQ-026

**Asked:** selectable highlights and margin notes on the reading surface.

**Now:** `ReadingAnnotations` uses the CSS Custom Highlight API and
localStorage; the feature works on desktop but the phone pass and the selection
toolbar polish are pending.

**Build**

- [ ] Phone pass: long-press selection, toolbar placement above the selection,
  no overlap with the mobile tab bar.
- [ ] Overlapping highlights: decide precedence, allow delete of the top one,
  never corrupt the stored ranges.
- [ ] Reload restores highlights and notes without mutating the article DOM.
- [ ] Keyboard: create a highlight from a selection, focus the note, delete
  with confirmation.
- [ ] Clear-all action with undo.
- [ ] No console errors when switching articles or themes.
- [ ] Document that notes are device-local, not synced, until a persisted
  annotation table exists.

**Acceptance**

- Create, reload, edit and delete a highlight on phone and desktop.
- Overlapping highlights remain readable and individually removable.
- The article's text and links remain selectable and clickable.

## 7.6 Backlog, Wrapped, clubs and progress — REQ-021, 022, 037

**Asked:** a Backlog activity database for feed personalisation; a premium
monthly recap in the spirit of Spotify Wrapped, including progress and subject
improvement; book/article clubs; Literature summaries for the set text; a
post-JAMB/six-month performance graph.

**Now:** `lib/backlog.ts`, `/api/backlog`, `/recap`, the account Wrapped card,
`/clubs`, `/clubs/[slug]`, `/progress` and `ReadingAnnotations` exist. On
2026-12-16 recap gained a This month / Last month switch, month jump, closed
Wrapped framing and ribbon, an on-demand AI review grounded only in the
aggregate metrics already shown (with rate limit and deterministic ledger
fallback), and paginated reads so Supabase's 1,000-row cap cannot truncate the
window. Clubs were stripped back to the practical reading-room surfaces with a
signed-in per-club chat room from the `events` ledger (premium clubs gated).
The remaining work is verification, empty-state honesty, and the Literature
content that the clubs/progress surfaces depend on.

**Build**

- [ ] Phone and desktop pass for `/recap` and the account Wrapped card:
  completed month only, no current-month “achievement” before the month ends.
- [ ] Timezone boundary test: a session at 23:59 on the last day lands in the
  correct month for the learner's timezone; no double-count.
- [ ] Empty state: a new account sees an honest “your first Wrapped lands after
  a month”, not zeroed charts pretending to be data.
- [x] Premium gate: a free learner sees the teaser and the upgrade path, not
  the full recap payload. Verified in the round browser pass: the free account
  sees the locked heading with no `.recap-monthnav`, and
  `/api/backlog?view=recap` returns `{locked:true, premium:false, recap:null}`.
- [ ] Verify the six-month graph against the `events`/attempt rows; no invented
  trend, no smoothed line that hides missing months.
- [ ] Club reading windows and checkpoint decks: phone pass; a closed window
  shows the archive, not an empty live room.
- [ ] Literature: add the question bank and at least one real article/video so
  the club is connected to the subject (see 7.1.2).
- [ ] Data retention: state how long activity rows are kept; do not silently
  delete a learner's history.
- [ ] Feed personalisation uses the Backlog only when there is enough signal;
  otherwise fall back to the ranked catalogue, not a fabricated “for you”.

**Verified on 2026-12-16**

- [x] `/recap` at 390×844 and 320×640: month switch, closed-month Wrapped
  heading/framing, six-month bars, deterministic ledger read, no horizontal
  overflow. Clicking Last month lands on Nov 2026 Wrapped at 390px; direct
  navigation renders the same at 320px.
- [x] On-demand AI review: the button requests
  `/api/backlog?view=recap&month=...&ai=1`; a live Gemini explanation was
  returned for the current month with source label
  `gemini-3.5-flash · generated from your ledger`; when an upstream call failed
  the card kept the deterministic ledger read and showed an explicit error.
  Rate limit is 4 requests / 10 minutes per user; no key, email, name or
  attempt text is sent.
- [x] Clubs index and room at 390px: no overflow; signed-out room shows the
  sign-in state with no composer; signed-in post appears as mine, is returned
  by GET, survives reload, and was cleaned up afterwards. Free account gets
  the Premium gate and 403 `locked` / `premium_required` on the premium club
  chat API; free club remains open.

**Acceptance**

- Wrapped reports only completed months and real activity.
- The six-month graph matches a direct database query for a test account.
- A new account sees honest empty states on recap, progress and clubs.
- A free account cannot read the premium recap body.

## 7.7 Mirror → Live Document — REQ-016, 033

**Asked:** a living document where an interactive artifact and its prose stay
true to each other: semantic-zoom imports (Pulls), anchors/tethers, bidirectional
text/artifact edits, a visible and contestable AI loop (Marks), search that
changes the article's context, circle anchors that draw a line to a
Vision-Pro-style portal preview, a persistent underline that reopens, and
answers connected to the source/attention graph. Apply it to articles, sims and
questions. The 2026-12-16 request replaced Mirror with **Live Document** per
the supplied `livedoc-v1.zip` / `livedoc-v2.zip` and asked for the UI wording
“Live document”.

**Now:** `/live-document` serves the supplied V2 reference application as a
standalone surface (`public/live-document/livedoc-v2.html` via
`app/live-document/route.ts`); `/mirror` redirects there with HTTP 307. The
legacy projectile Mirror prototype is no longer the `/mirror` surface. The V2
app includes the Economics and Cell documents, a rules-engine writer offline,
model/API-key settings kept in the browser, editable prose with verification,
pins/sources/portals, history and local persistence. Placement beside the
separate article/sim/question routes is not wired yet.

**Design rule:** the artifact is the source of truth for its state; the prose is
a claim about that state. A prose edit becomes a **Claim**, which is checked,
not silently obeyed. The AI may propose a mark; the learner can contest it.

**Build slices**

### M1 — Persistence and snapshots

- [ ] Table `mirror_documents` (owner, surface kind/id, title, created/updated).
- [ ] Table `mirror_snapshots` (document, artifact state JSON, prose, anchors,
  pulls, marks, provenance, created_at).
- [ ] Autosave on change with a visible “saved” state; no silent loss.
- [ ] Reload restores the exact artifact state and prose.
- [ ] Snapshot/fork: save a named version, compare two versions, fork into a
  new document.

### M2 — Arbitrary tethers

- [ ] Draw a tether from a prose span to an artifact element/parameter; store
  both selectors and a human label.
- [ ] Bidirectional: editing the artifact updates the readout; editing the
  prose becomes a claim and is checked.
- [ ] Invalid/stale tethers are marked, not silently re-pointed.
- [ ] Keyboard alternative for drawing a tether.

### M3 — Semantic-zoom pulls

- [ ] Search/import a source with a visible provenance record.
- [ ] Zoom levels: sentence → paragraph → section → document; the imported
  context changes at each level, not just the font size.
- [ ] No fabricated citation; if the source cannot be fetched, say so.
- [ ] Pulls can be removed without breaking the document.

### M4 — Contestable AI marks

- [ ] Define a mark: claim, salience, suggested tether or suggested import.
- [ ] Every mark shows its source and a “why this?” explanation.
- [ ] Accept, reject and edit; a rejected mark stays in the provenance log but
  does not affect the readout.
- [ ] Deterministic fallback when no model key is configured; do not pretend a
  model is running.
- [ ] Cost cap, timeout and no answer-key leakage.

### M5 — Circle anchors and portals

- [ ] Circle a phrase, draw a line to a portal card, open a preview without
  leaving the document.
- [ ] The underline persists and reopens the same portal after reload.
- [ ] Portal content is a real article/sim/question; no placeholder card.
- [ ] Mobile: the portal is a sheet, not an off-screen hover.

### M6 — Apply to articles, sims and questions

- [ ] Article entry point: open a Mirror beside an article section.
- [ ] Sim entry point: the artifact is the sim state; the readout explains it.
- [ ] Question entry point: the artifact is the worked construction; the
  readout explains the step.
- [ ] Each surface has an honest empty state when no Mirror exists.

**Acceptance**

- A learner can save, reload, fork and compare a Mirror without losing state.
- A prose edit that contradicts the artifact is flagged as a claim, not applied
  silently.
- An AI mark can be contested; the provenance shows who/what proposed it.
- A portal reopens from the persisted underline on phone and desktop.
- No fabricated source, answer or metric.

### 7.7.1 Live Document V2 — shipped 2026-12-16

- [x] Serve the supplied V2 reference at `/live-document` with title
  `Live Document · Past Graph`; `/mirror` redirects 307 → `/live-document`.
- [x] Rename the surface in desktop nav, mobile More sheet, features registry
  and sitemap; keep the `mirror` feature flag id so existing owner toggles
  still work.
- [x] V2 runtime verified headlessly: Economics and Cell documents switch and
  load (`?doc=cell`), model-settings dialog fits with Close reachable, the
  offline rules writer renders prose, and `?mock=1` + Write produces a verified
  mock AI plan with 0 errors and 14 rendered prose blocks.
- [x] 390×844 and 320×640 checks: no horizontal overflow on the V2 bar, doc
  switch works, settings dialog stays inside the viewport.
- [ ] Placement beside articles, sims and questions (the old `MirrorLab`
  prototype was not embedded into those routes).
- [ ] Server-side document/snapshot persistence; V2 currently keeps document
  state and API keys in browser storage.

## 7.8 Role-play, JEV and USL — REQ-006, 018, 036

**Asked:** research Jev and serious alternatives; make role-play a deterministic
world, not an LLM toy; use JEV for feed ranking, decision selection and
role-play characters; confirm free Vercel credits and limits before wiring;
keep a fallback; investigate the USL API and provide the keys.

**Now:** the symbolic engine (`lib/roleplay.ts`) is done and is the only rules
engine. Two worlds ship (committee room, policy room). `lib/roleplay-ranker.ts`
and `/api/roleplay/rank` are built but return `{ enabled: false }` without a
provider. JEV research is in `docs/jev-research.md`; the role-play adapter
contract is in `docs/roleplay-api.md`. USL is not confirmed as a public API.
No key is present in the repository and none has been invented.

**Design rule:** the model may only **reorder already eligible authored
moves** or score a feed item; it may never invent a fact, effect, meter change,
answer key or character motive. Missing config, timeout, non-2xx or malformed
JSON falls back to the authored order.

**Build**

- [ ] Confirm the USL API question in writing: endpoint, auth, docs, pricing
  and whether it is public. If it is not, record that and do not integrate a
  guessed endpoint.
- [ ] Owner supplies `JEV_API_URL` / `JEV_API_KEY` (or the real provider
  equivalent) as deployment secrets; never commit them.
- [ ] Add a mock adapter and tests for: disabled, timeout, 500, malformed JSON,
  ineligible move, unknown scenario. All must fall back safely.
- [ ] Add a cache for ranker responses (hash of scenario + state + eligible
  moves) with a TTL and a spend cap.
- [ ] Wire the **role-play** ranker first (already closest); verify the board
  still shows the authored order when remote is false.
- [ ] Wire the **step move** ranker only for authored eligible moves; the
  validator rejects any move not in the authored set.
- [ ] Wire the **feed** ranker only as a reorder of eligible items; keep the
  deterministic fallback and a “why this?” explanation.
- [ ] Add an admin switch and a visible “AI off” state.
- [ ] Check the current Vercel plan, free-credit balance and function limits
  before wiring a paid provider; record the date and the result. Do not repeat
  the old “free credits” assumption without checking.
- [ ] Measure cost and latency; do not claim free Vercel credits without a
  current check.

**Acceptance**

- With no key, every surface works in deterministic mode.
- With a mock key, the ranker reorders but never adds an ineligible move.
- A timeout or bad response is invisible to the learner except for the order
  falling back.
- No secret appears in the client bundle or the repository.
- The USL status is documented honestly.

## 7.9 The economics macro world — REQ-011

**Asked:** an economics macro world: goods market → IS curve, money market →
LM curve, capital market, transitions, circular flow of income and small
walking agents.

**Now:** `market-equilibrium` and the policy room exist, but they are not the
IS–LM world. The feature is not started.

**Learning goal:** the learner should see that the goods market and the money
market jointly determine output and the interest rate, and that a policy or
confidence shock moves the curves, the equilibrium and the circular flow.

**Model (deterministic, textbook-checked)**

- Consumption: `C = a + b(Y − T)`, `0 < b < 1`.
- Investment: `I = I₀ − d·r`, `d > 0`.
- Goods equilibrium: `Y = C + I + G + NX`.
- IS curve: `Y = (a − bT + I₀ + G + NX − d·r) / (1 − b)`.
- Money demand: `Mᵈ/P = kY − h·r`; money supply: `Mˢ/P = M₀`.
- LM curve: `r = (kY − M₀/P) / h`.
- Joint equilibrium:
  `Y* = [h(a − bT + I₀ + G + NX) + d(M₀/P)] / [d·k + h(1 − b)]`,
  `r* = (kY* − M₀/P) / h`.
- Multiplier: `1 / (1 − b)` for a closed goods market; the IS–LM multiplier is
  smaller because `r` rises.
- Capital market: saving and investment reconcile through the interest rate;
  a loanable-funds view is shown beside the IS–LM view, not as a competing
  answer.

**Build**

- [ ] A pure `lib/economics/is-lm.ts` with the equations, parameter validation,
  equilibrium solver and curve samplers; unit tests against hand-computed
  examples.
- [ ] A scenario model: `G`, `T`, `M₀`, `P`, `b`, `d`, `k`, `h`, confidence and
  external demand; every value bounded and explained.
- [ ] A 2D IS–LM chart with draggable/shiftable curves, equilibrium readout and
  a table of `Y`, `r`, `C`, `I`, `G`, `NX`.
- [ ] A circular-flow view: households, firms, government, foreign and
  financial sectors; walking agents move between nodes and their paths show
  spending, saving, taxes and imports.
- [ ] Transitions: a shock animates from the old equilibrium to the new one;
  the learner can pause and inspect the intermediate state.
- [ ] Missions: close a recessionary gap, reduce an inflation gap, hit an
  interest-rate target, finance a spending programme, choose tax vs spend.
  Each mission has a deterministic success condition and an explanation.
- [ ] Wrong moves stay visible: overshooting `G` causes inflation; over-tight
  money causes output loss; the world does not “fix” the learner's choice.
- [ ] 3D is optional and only if it clarifies the circular flow; the 2D chart
  remains the source of truth. Target 60 fps on a mid-range phone or degrade
  to 2D.
- [ ] Mobile layout: chart on top, controls in a sheet, readout sticky.
- [ ] Persistence: save a scenario run, replay it, compare two policies.
- [ ] No LLM in the model. An optional explanation layer may rephrase the
  deterministic result; it may not compute it.

**Acceptance**

- The equilibrium solver matches hand-computed values for at least six
  scenarios.
- A change in `G`, `T`, `M₀` or confidence moves the correct curve in the
  correct direction.
- The circular-flow agents are deterministic for the same seed.
- Every mission can be completed and failed; failure explains the mechanism.
- No console errors; 60 fps target measured, not assumed.

## 7.10 The premium whiteboard — REQ-012

**Asked:** a premium iPad-first whiteboard with an AI assistant: stylus/finger
writing, sticky notes, placed problems, pin/thread connections and a
video-to-video popup. Queue after the economics world.

**Now:** no canvas surface exists. **Research is required before build.**

**Research questions (must be answered first)**

- Canvas technology: a custom `<canvas>`/WebGL surface, an existing
  open-source board, or a DOM/SVG hybrid? Compare stylus pressure, palm
  rejection, undo, persistence and bundle size.
- iPad Safari/Apple Pencil behaviour: pointer events, pressure, tilt, latency,
  safe areas, split view.
- Persistence: stroke format, object model, autosave, offline, Supabase RLS,
  file size per board.
- AI contract: what may the assistant do? Suggested steps, placed problem
  cards, explanations, or free drawing? It must not fabricate an answer key.
- Video-to-video popup: how two videos stay in sync, which player API, and what
  happens on a phone.
- Premium gate and fair-use cost cap.

**Build outline (after research)**

- [ ] Board surface: pan/zoom, pen, highlighter, eraser, lasso, undo/redo.
- [ ] Sticky notes with editable text and colour; notes survive reload.
- [ ] Placed problem cards from the question bank; a card opens the question,
  not a static screenshot.
- [ ] Pins and threads: connect a note to a problem, a problem to a video
  moment, a thread to another board region.
- [ ] AI assistant panel: suggests a step or a note; the learner places it;
  every suggestion is labelled and removable.
- [ ] Video-to-video popup: open a second video at a timestamp beside the
  first; pause/resume both from one control; no audio doubling.
- [ ] Premium gate and an owner feature flag.
- [ ] Persistence and recovery after a dropped connection.
- [ ] iPad 11" and 12.9" pass, Apple Pencil and finger, 60 fps target or a
  documented degradation.
- [ ] Export a board as an image/PDF (optional, but specified so the data model
  supports it).

**Acceptance**

- A learner can write, place a note, place a problem, connect a thread, reload
  and recover the board.
- The AI never invents a question or an answer; every suggestion is marked.
- Two videos can be opened and controlled without audio collision.
- The board is usable with a finger, not only a Pencil.
- The premium gate works for a free account.

## 7.11 Visual mathematics — REQ-014

**Asked:** research the maths topics that genuinely need visualisation, then
add the missing visual labs: target up to 20 visual kinds/sets with at least
10 question variations, reusing a mechanic only when the maths visibly changes.

**Now:** research is complete in `docs/visual-maths-research.md`; four labs
ship (Pythagoras, logarithms, disc/shell revolution, projectile motion with
variants). The projectile lab was rebuilt on 2026-12-16 as a target game after
reviewing the researched designs: draggable cannon and target, angle/speed/
height/target sliders, Earth/Mars/Moon gravity, air-resistance toggle,
predicted arc, last-shot trail, apex marker, impact and velocity vectors, and
hit/short/long scoring. The brief, four challenges, challenge note and hint copy
were rewritten to match the new interaction. The research ranks 20 families
and explicitly says which need a new authored topic.

**Projectile rebuild — 2026-12-16**

- [x] Rebuilt `components/sims/ProjectileSim.tsx` and the projectile lab card
  copy in `lib/sim-labs.ts` / `components/Sim.tsx`; 0 fabricated metrics.
- [ ] Run a focused `/sims#projectile` browser check (drag/slider, gravity
  presets, air resistance, predicted vs last-shot trail, scoring) at desktop
  and 390×844; also confirm the known `/sims` Three.js console error state.

**Build order (from the research, not a new guess)**

| # | Family | Status | Next action |
|---:|---|---|---|
| 1 | Pythagoras and the area proof | Shipped | Add variants, keep the area readout |
| 2 | Circle theorems | Next | Angles/chords/tangents; drag the arc |
| 3 | Coordinate geometry / straight lines | Next | Gradient, intercept, intersection |
| 4 | Trigonometric ratios and the unit circle | Next | Projection, not table lookup |
| 5 | Sine and cosine graphs | Next | Amplitude, period, phase |
| 6 | Bearings and vectors | Next | Direction and resultant |
| 7 | Transformations and matrices | Later | Needs an authored topic; do not fake a row |
| 8 | Quadratic parabola and discriminant | Next | Roots, vertex, sign |
| 9 | Inequalities regions | Later | Feasible region |
| 10 | Function transformations | Later | Shifts and stretches |
| 11 | Exponential and logarithmic curves | Shipped | Keep as the inverse-reflection lab |
| 12 | Sequences and series on a number line | Next | Step vs accumulated length |
| 13 | Limits and the tangent | Next | Secant becoming a tangent |
| 14 | Area under a curve (Riemann) | Next | Rectangles converging |
| 15 | Disc method | Shipped | Keep the slice comparison |
| 16 | Shell method | Shipped | Keep the same-volume comparison |
| 17 | Mensuration and nets | Later | Flat net vs solid |
| 18 | Probability trees | Later | Paths multiply, branches add |
| 19 | Venn diagrams and sets | Later | Overlap as area |
| 20 | Projectile motion | Shipped | Add variants, not a new board |

**Build rules**

- [ ] Each lab is direct manipulation: drag the object, not a play button.
- [ ] The readout is a real mathematical quantity.
- [ ] Wrong states stay visible and explain the misconception.
- [ ] Each lab gets three lab-card challenges and an exam-eye note.
- [ ] Free labs live on `/sims` through `LocalLabs` until the `sims_kind_check`
  constraint is widened; never fake a DB row.
- [ ] Do not invent a topic row just to host a lab.
- [ ] Licence-safe references only: GeoGebra, PhET, OpenStax, Khan Academy,
  CK-12 and the official JAMB syllabus.
- [ ] Add at least 10 genuine variants across the next families before adding
  another family.

**Acceptance**

- Each of the nine families marked **Next** changes the mathematical object,
  not just the label.
- At least 10 variants are reachable across the first next families.
- Every lab works on a phone and does not block the main thread.
- The lab index shows what is shipped and what is honestly “later”.

## 7.12 Admin, auth, payments and deployment — REQ-015, 023, 029, 035

### 7.12.1 Sign-up and confirmation — REQ-015

**Asked:** sign-up is missing or effectively unusable; make account creation a
first-class, discoverable flow; make the confirmation state actionable.

**Now:** the sign-up UI, `/api/auth/signup` bridge, resend copy and login flow
exist. Production auth is blocked because Supabase Auth still points at
localhost and requires email confirmation; the bridge is gated by
`AUTH_AUTO_CONFIRM=1`.

**Build**

- [ ] Set the Supabase Auth Site URL and redirect allow-list to the public
  HTTPS origin.
- [ ] Configure SMTP (or a supported auth email provider) and verify a real
  confirmation email arrives.
- [ ] Turn `AUTH_AUTO_CONFIRM` off once confirmation works; keep the bridge as
  a fallback only.
- [ ] Add an actionable “check your email / resend” state with a cooldown.
- [ ] Handle expired/invalid confirmation links with a route back to sign-in.
- [ ] Rate-limit sign-up and resend; avoid account enumeration in the copy.
- [ ] Production smoke: create an account, confirm, sign in, sign out, reset
  password, sign in again.
- [ ] Document the exact dashboard settings in `README.md`.

**Acceptance**

- A new learner can create an account and sign in on the public origin without
  the auto-confirm bridge.
- The confirmation email link lands on the app, not localhost.
- Resend works once and shows a cooldown.
- No secret or service-role key is exposed.

### 7.12.2 Admin panel and feature bar — REQ-023, 029

**Asked:** an admin panel; make the owner's admin account premium with full
access; increase premium value by moving more content/features behind premium;
a growth console with every user metric, charts and a feature bar that toggles
every feature on/off.

**Now:** `/admin`, `/api/admin`, the audit trail, durable self-grant, growth
charts and the feature registry/toggles exist. Access is the
`ADMIN_EMAILS` / `ADMIN_USER_IDS` allowlist. The owner's email/user ID has not
been added, so the panel is effectively locked.

**Build**

- [ ] Owner adds their exact email and/or user ID to `ADMIN_EMAILS` /
  `ADMIN_USER_IDS` in the deployment environment; never commit the values.
- [ ] Redeploy/restart and verify `/admin` opens; a non-admin gets 403.
- [ ] Verify the owner account is premium with full access, using the durable
  self-grant, not a silent write that disappears on reload.
- [ ] Reconcile the growth charts against direct database queries for a test
  date range: signups, active, attempts, accuracy, revenue.
- [ ] Verify every feature flag hides its route/link and shows the feature-off
  notice; verify the floating ambience player honours the flag.
- [ ] Verify the audit trail records grant/revoke/flag/video actions with actor,
  target and timestamp.
- [ ] Check the premium shelf expansion is intentional and documented; do not
  lock a free surface that the free-plan promise depends on.
- [ ] Add a “last verified” line to the admin dashboard, not a fake “live”.

**Acceptance**

- Owner can open `/admin` on production; a normal user cannot.
- The owner account has premium access after reload.
- Each chart matches the database for the same range.
- Every flag toggle has a visible effect within one navigation.
- No admin secret is in the client bundle.

### 7.12.3 Two-tier pricing and settle-once payments — REQ-035

**Asked:** ₦1,500 for 3 months and ₦3,000 for 6 months. Not ₦750 and not five
months.

**Now:** `lib/plans.ts`, pricing UI, checkout/verify routes, webhook, manual
transfer claims and the plan-aware grant logic are built. `supabase/pricing-v2.sql`
still needs to be run. Live payments need a public HTTPS origin, Flutterwave
test/live credentials, `FLW_SECRET_HASH`, and a verified callback/webhook.

**Build**

- [ ] Run `supabase/pricing-v2.sql` in the production project; confirm the
  `transfer_claims.amount` constraint accepts 750/1500/3000 and the `plan_id`
  column exists.
- [ ] Set `NEXT_PUBLIC_APP_URL` to the public HTTPS origin.
- [ ] Set `FLW_SECRET_KEY` (test first), `FLW_SECRET_HASH` and the public key
  in the deployment environment; never commit them.
- [ ] Register the webhook URL in Flutterwave and verify the hash.
- [ ] Test the full matrix: term (₦1,500/3), season (₦3,000/6), legacy ₦750
  receipt, failed payment, cancelled checkout, duplicate webhook, replayed
  webhook, verify-before-webhook and webhook-before-verify.
- [ ] Prove settle-once: one payment produces one premium grant, one receipt
  and one `premium_until` extension; a replay does not double-extend.
- [ ] Verify manual transfer claims: amount determines months; a wrong amount
  is rejected with a clear message; the old ₦750 receipt remains settleable
  during the transition.
- [ ] Verify the premium slug allowlist is unchanged and the free shelf still
  works.
- [ ] Add an owner-visible payments/claims audit row; no card data is stored.
- [ ] Test on a real phone with a real test card; record the result.

**Acceptance**

- Both plans charge the correct amount and grant the correct months.
- A duplicate webhook and a replayed verify cannot double-grant.
- A failed/cancelled payment grants nothing and says so.
- The live origin, callback and webhook are all HTTPS and reachable.
- Existing payments and `premium_until` values are untouched.

### 7.12.4 Deploy and secrets

- [ ] Deploy to the chosen host (Cloudflare or equivalent) with a public HTTPS
  origin; no localhost callback.
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, Flutterwave keys,
  `FLW_SECRET_HASH`, admin allowlist and SMTP. Keep the service role server-only.
- [ ] Verify the production build, the service worker/manifest and the offline
  route on the deployed origin.
- [ ] Verify the Supabase RLS posture: public content readable, writes
  server-mediated, collab tables service-role-only, profiles owner-only.
- [ ] Add a backup/restore note for Supabase; do not claim a backup exists until
  it is configured.
- [ ] Add uptime/error monitoring and a rollback path.
- [ ] Remove `.temp/` from any deploy artifact; confirm `.gitignore`.

**Acceptance**

- The app loads over HTTPS with no localhost links.
- Auth, checkout, webhook and admin all work on the deployed origin.
- No secret is present in the repository, the client bundle or a public log.
- A rollback to the previous build is documented.

## 7.13 The homepage feature-video rail — REQ-030

**Asked:** the latest feature walkthrough plays at the top; older feature videos
scroll horizontally; leave a real slot now so a video can be attached later.

**Now:** the hero, archive and empty state exist; admin can attach a video. No
real walkthrough video has been recorded, so the rail is honestly empty.

**Build**

- [ ] Record a real 60–120 second walkthrough of one shipped feature (not a
  placeholder, not a stock clip). Show the actual product.
- [ ] Attach it through the admin; verify the latest slot plays and the archive
  scrolls horizontally.
- [ ] Add captions and a transcript link; do not autoplay with sound.
- [ ] Verify the empty state remains honest before a video exists.
- [ ] Mobile: the rail is swipeable, the video does not cover the hero copy,
  and the page does not jump when the player loads.
- [ ] Do not use a fake thumbnail, fake duration or a video that shows a
  feature that is not shipped.

**Acceptance**

- A real video plays in the latest slot and older videos are reachable.
- The empty state is correct when no video is attached.
- Captions exist; no autoplay with sound.

## 7.14 Runtime quality and verification debt

### 7.14.1 `/sims` Three.js console error

**Known:** `TypeError: Cannot read properties of undefined (reading 'x')` on
`/sims`, non-blocking. It must not be left in a “finished” build.

- [ ] Reproduce with the production build, capture the stack and the component
  that owns the undefined vector.
- [ ] Fix the root cause; add a guard at the boundary rather than swallowing
  the error.
- [ ] Add an error boundary around the local labs so one bad lab cannot blank
  the page.
- [ ] Re-test every lab on `/sims` and a topic page; no console errors.
- [ ] Add a smoke script that visits `/sims`, opens each lab and fails on a
  page error.

### 7.14.2 Account load time

**Known:** the account page can take a few seconds on first load.

- [ ] Measure with the production build and a cold cache; record TTFB and
  hydration time.
- [ ] Profile the `/api/me` + profile + backlog + wrapped calls; remove
  duplicate round trips and add a skeleton.
- [ ] Target: meaningful content under 2 s on a mid-range phone on 4G, or an
  honest skeleton with progressive sections.
- [ ] Do not hide a slow call behind a fake “all caught up” state.

### 7.14.3 Mobile, accessibility and performance matrix

- [ ] 390×844 and 844×390 for: practice, feed, video, article, share composer,
  `/ask` article, `/ask` video, music, recap, progress, clubs, annotations,
  admin (owner), pricing.
- [x] 2026-12-16 core fit pass: `/`, `/practice`, `/music`, `/pathfinder`,
  `/pricing`, `/sims`, `/videos`, `/ask`, `/login`, `/signup` have no
  horizontal overflow at 390×844 and 320×640 (`scripts/smoke-mobile.mjs`,
  20/20). ContentPreview, CollabComposer and the mobile More sheet fit the
  viewport with reachable 40–44 px close controls and scrollable bodies at
  both sizes. Live Document and `/recap` fit 390 and 320 (320px Live Document
  measured a 1px rounding tolerance).
- [ ] Keyboard-only pass for the same surfaces.
- [ ] Reduced-motion pass for cinema, sims, celebrate and the equaliser.
- [ ] Contrast check on the new share/music surfaces.
- [x] No horizontal overflow at 320 px on the ten core routes above and on
  ContentPreview/CollabComposer/More sheet; the wider surface list remains
  open.
- [ ] Lighthouse or equivalent on `/`, `/practice`, `/videos/[id]`,
  `/articles/[slug]`, `/music`, `/ask/[token]`; record scores, do not invent
  them.
- [ ] Fix any layout shift caused by images, players or late fonts.

### 7.14.4 Security and data hygiene

- [ ] Audit every API route for auth, rate limit, body size and error leakage.
- [ ] Confirm the service-role key is only imported in server modules.
- [ ] Confirm the collab tables are not readable with the anon key.
- [ ] Confirm no answer key is returned by a public share GET.
- [ ] Confirm no PII (email/IP) is stored in collab responses.
- [ ] Add a `Referrer-Policy` and a sensible CSP/report-only pass; do not break
  YouTube or Supabase.
- [ ] Confirm cookies are `Secure`, `HttpOnly` where applicable, `SameSite`.
- [ ] Confirm admin/feature-flag writes are audited.

## 7.15 Documentation, ledger and release discipline

- [ ] Every shipped item updates `docs/request-log.md` with what changed, the
  routes/files and the verification evidence.
- [ ] Every open item stays in `TODO.md` with a checkbox and a link to this
  master document.
- [ ] Every new prompt is saved verbatim under `docs/prompts/` before work
  starts.
- [ ] Every claim in the product copy (“complete”, “verified”, “free”) is
  backed by a query or a test, not by memory.
- [ ] Commit in coherent slices; do not leave a week of work uncommitted.
- [ ] Tag a release only after the build, typecheck and the smoke matrix pass.
- [ ] Keep `.temp/` untracked.
- [ ] At the end of a cycle, write a short handoff with what changed, what
  broke, what is blocked and the next three moves.

# 8. Quality gates — what “done” is allowed to mean

A checkbox is not a release note. Each item below is a gate that must pass
before a feature is called finished. The gates are deliberately stricter than
“it renders on my machine”.

## 8.1 Content truth

- [ ] Every question has a key that is one of its options.
- [ ] Every new-subject question has a verified key and a source note.
- [ ] No placeholder question, fake video, fake article, fake sim row or
  invented metric is shipped to make a surface look complete.
- [ ] “Complete”, “verified”, “free” and “live” are backed by a query or a test.
- [ ] A missing surface shows an honest empty state with a next action.

## 8.2 Persistence

- [ ] Interactive answers survive reload and a new browser session for the
  same respondent key.
- [ ] Owner views read from the database, not from client memory.
- [ ] The answer key never travels to a recipient.
- [ ] A duplicate submit cannot double-count or double-grant.
- [ ] A closed/deleted share behaves predictably and does not lose already
  submitted answers.

## 8.3 Mobile

- [ ] 390×844 and 844×390 pass for the feature.
- [ ] 320 px has no horizontal overflow.
- [ ] Touch targets are at least 44×44 px.
- [ ] Safe areas (notch, home indicator, mobile tab bar) are respected.
- [ ] Keyboard opening does not cover the active input or the submit button.
- [ ] Orientation change does not lose state.

## 8.4 Accessibility

- [ ] Keyboard-only path exists for every action.
- [ ] Focus is visible and trapped/restored in modals.
- [ ] Form controls have labels; errors are announced.
- [ ] Colour is not the only state signal.
- [ ] Reduced motion is respected.
- [ ] Contrast meets WCAG AA on the new surfaces.

## 8.5 Security

- [ ] Owner routes verify the session and ownership server-side.
- [ ] Public routes reveal only public data.
- [ ] Rate limits and body-size caps exist.
- [ ] No secret in the client bundle, repo or log.
- [ ] RLS is enabled and the anon key cannot read private tables.
- [ ] Error responses do not leak SQL, stack traces or identities.

## 8.6 Performance

- [ ] The feature does not block the main thread for more than 50 ms in a
  normal interaction.
- [ ] Video/music does not autoplay with sound.
- [ ] Images/players have reserved dimensions; no layout shift.
- [ ] A slow API call has a skeleton or an honest loading state.
- [ ] The page works on a mid-range phone on 4G, not only on a desktop.

## 8.7 Compatibility

- [ ] The old `/ask` links still work.
- [ ] The premium slug allowlist and settle-once payment logic are unchanged.
- [ ] The feature flag can hide the feature without a deploy.
- [ ] The 3D quality of existing sims is not reduced to make a new feature fit.
- [ ] The service worker/offline route does not cache a private share payload.

## 8.8 Documentation

- [ ] The route, data model, API and acceptance tests are documented.
- [ ] `docs/request-log.md` and `TODO.md` are updated.
- [ ] The verification evidence (date, build hash, screenshots/clips) is saved.
- [ ] The handoff names what is blocked and the next three moves.

## 8.9 Definition of done

A feature is **Done** only when all of the following are true:

1. The user-facing flow works on desktop and phone.
2. The data persists and the owner can see it.
3. The security gate passes.
4. The acceptance tests are recorded, not just run once.
5. The docs and ledger are updated.
6. No known console error or dead link was introduced.

If any of those is false, the item is **Partial** or **Blocked**, not Done.

---

# 9. Recommended phased plan

The plan is ordered by **visible value per unit of risk**, not by how exciting
the feature is. Music is first because it is small, independent and makes an
existing library visible. Share v2 is second because it is the largest direct
request and it needs a schema/player foundation that nothing else should
block. Trust repairs come before new worlds because a wrong key or a dropped
subject damages the product more than a missing lab.

## Phase 1 — The Music Room (size S)

**Scope:** shared ambience state, `/music`, nav/footer/mobile entry, feature
flag, mobile and accessibility pass.

**Why first:** it reuses the existing front door and player, touches few files,
has no database migration and is immediately visible. (2026-12-16: the audio
library is now 43 supplied MP3s rather than browser synthesis.)

**Exit:** M1–M10 pass; no autoplay; page and mini-player stay in sync; flag
off hides everything.

## Phase 2 — Share v2 foundation (size L)

**Scope:** `collab-v2` schema, pure library and tests, create/read/respond
API, recipient article edition.

**Why second:** the schema and API are the long pole. Building the article
reader first proves the anchor/selector model before the video runtime adds
player complexity.

**Exit:** S2-A1–A6, S2-S1–S5, S2-L1–L3 pass for article shares; v1 links still
work; no answer key in a public payload.

## Phase 3 — Share v2 video runtime (size L)

**Scope:** timed player wrapper, range semantics, timeline, question sheet,
external YouTube builder, mobile pass.

**Why third:** it depends on the same anchors/answers API and is the riskiest
browser behaviour. Do it after the persistence model is proven.

**Exit:** S2-V1–V6 pass; API fallback works; no autoplay with sound; owner
results show every anchor.

## Phase 4 — Share v2 owner inbox (size M)

**Scope:** `/shares`, `/shares/[token]`, by-passage/by-person, close/reopen,
CSV, legacy v1 shell.

**Why fourth:** the recipient loop must exist before the owner dashboard is
useful. The API already returns the data; this is the reading surface.

**Exit:** owner sees respondents, revisions, per-anchor progress; CSV is
owner-only; v1 shares open in the same shell.

## Phase 5 — Trust repairs (size M)

**Scope:** Pathfinder all-subject mapping + brochure source, coverage matrix,
answer-key sample audit, Ledger consequences, step-move authored audit,
Three.js error, account load, mobile verification debt.

**Why now:** these are the “not done right” items that undermine trust. They
are smaller than a new world and they protect the content the rest of the
product depends on.

**Exit:** no subject silently dropped; coverage matrix published internally;
sample keys verified; Ledger can continue/defer/terminate; `/sims` console is
clean; the mobile matrix is recorded.

## Phase 6 — Production readiness (size M, blocked on owner)

**Scope:** Supabase Site URL/SMTP, `AUTH_AUTO_CONFIRM` off, `pricing-v2.sql`,
Flutterwave test/live, webhook, public HTTPS, admin allowlist, deploy, secrets,
backups, monitoring.

**Why now:** the product can be used locally without this, but it cannot take
real accounts or money. Do not claim launch readiness before this phase.

**Exit:** a real account can sign up, confirm and sign in on the public origin;
a real test payment grants the right months once; admin opens for the owner;
the webhook is verified; no secret leaks.

## Phase 7 — Content expansion (size XL, continuous)

**Scope:** eight new subjects, Literature questions, connected content,
answer keys, free samples, catalog coverage.

**Why continuous:** this is the long pole and cannot be finished in a single
sprint. It should run in parallel with later build phases once the authoring
format and verification process are fixed.

**Exit:** every subject has a real paper; coverage is measured; no `SOON`
subject is empty without an accurate authoring state.

## Phase 8 — Big worlds and research-gated work (size XL)

**Scope:** economics IS–LM world, whiteboard, next visual-maths families,
Mirror full system, JEV/USL adapters, feature rail video.

**Why last:** each is large, and several are blocked on research or owner
inputs. Building them before the trust/production work would create more surface
area with the same underlying gaps.

**Exit:** each feature passes its own acceptance tests and the quality gates;
no model invents content; no premium promise is broken.

## 9.1 Dependency graph

```
Music Room ─────────────► ship
Share v2 schema/API ────► article reader ──► video runtime ──► owner inbox
                                   │
Trust repairs ─────────────────────┘ (can run in parallel after schema)
Production readiness ──────────────► launch gate
Content expansion ─────────────────► continuous, parallel
Economics/Whiteboard/Visual maths/Mirror/JEV ─► after trust + production
```

## 9.2 What not to do

- Do not build the economics world before the Ledger/step audit; the same
  “wrong state must stay visible” rule applies.
- Do not wire an LLM into share grading, role-play facts or answer keys.
- Do not add a fake feature video, fake questions or a fake coverage grid to
  make a phase look complete.
- Do not rewrite v1 share records in place; additive tables and fallback reads
  are safer.
- Do not put the service-role key in a client component to “make it work”.

---

# 10. Open decisions for the owner

These are the choices that change the build. Recommended defaults are listed
first; the owner can override any of them before “start”.

| # | Decision | Recommendation | Why |
|---:|---|---|---|
| D1 | Can a v2 share attach premium questions? | **No — free-shelf questions only**, matching v1 | The recipient may be signed out; the answer key and premium content must not leak. Premium source articles/videos can still be shared and gated. |
| D2 | Caps | **12 anchors, 5 questions per anchor, 30 total** | Enough for a real reading/lecture, small enough to keep the composer and owner view readable. |
| D3 | Can an owner edit a published share? | **No — create a new share; allow close/reopen and note edits** | Editing anchors after answers exist complicates grading and consent. A duplicate action can come later. |
| D4 | Video resume behaviour | **Explicit “Continue watching” after the last answer**, with an optional auto-resume preference later | The explanation appears after answering; auto-resume would yank the learner away before they read it. |
| D5 | Recipient name | **Required once per share**, stored locally; no account | The owner needs to know who answered; the name is not an identity. |
| D6 | Owner notifications | **In-app inbox only for now** | SMTP is not configured; do not promise email digests that cannot send. |
| D7 | Music navigation | **Desktop text link + mobile top-pill ♪ + More entry + footer** | Dedicated enough without a sixth bottom tab that squeezes labels. |
| D8 | Music persistence | **Device-local (`localStorage`)**, same as today | Cross-device sync is not requested and would need a profile preference table. |
| D9 | PDF | **Markdown is the master; export a PDF snapshot after approval** | Checkboxes and specs stay editable; the PDF is for reading/sharing. |
| D10 | Economics scope | **IS–LM + circular flow + missions first; capital market as a simplified loanable-funds panel** | Keeps the first world teachable and testable; a full financial sector is a later phase. |
| D11 | Whiteboard canvas | **Research first**; do not pick a library from a hunch | Stylus/persistence/AI/popup requirements are unusual; the wrong choice is expensive. |
| D12 | JEV/USL | **Provider-gated, optional, never authoritative** | The symbolic engine is the rules engine; a missing key must not break a lesson. |
| D13 | Content sourcing | **Owner supplies official papers or approves reconstructed practice** | The product must not label reconstructed questions as official. |
| D14 | Launch order | **Music → Share v2 → trust repairs → production → content/worlds** | See phase rationale. |

## 10.1 What I need from the owner before or during the build

1. A clear **“start”** (build) or **“start and research”** (research first,
   then build).
2. The owner email and/or user ID for `ADMIN_EMAILS` / `ADMIN_USER_IDS`.
3. A public HTTPS origin and Flutterwave test credentials + `FLW_SECRET_HASH`
   for the payment phase.
4. The official JAMB brochure / papers the owner wants treated as sources, or
   explicit approval to keep reconstructed practice labelled as such.
5. A real feature walkthrough video for the homepage rail (or approval to
   leave the honest empty state).
6. JEV/USL provider URL and key, if the owner wants the optional ranker live.
7. Confirmation of D1–D4 if the recommended defaults are not what the owner
   wants.

No key, endpoint or source will be invented while waiting.

---

# 11. How to use this backlog

- **Status legend:** `[ ]` not started, `[x]` done with evidence, `[~]` in
  progress (write the owner/date in the line), `[!]` blocked (write the blocker).
- A checkbox may only be ticked when the acceptance test in the same section
  passes and the evidence is linked.
- When a request is re-scoped, edit this document first, then the code. Do not
  let the ledger drift.
- When a session is compacted, re-read this document from the top. The prompt
  recap and the status matrix are the memory.
- The Markdown file is the source of truth. A PDF, if exported, is a snapshot
  and must say so on its first page.

## 11.1 Top-level release checklist

- [x] Music Room shipped and verified (Phase 1): 43 supplied MP3s, M1–M10,
  no autoplay, flag-off and navigation checks pass.
- [ ] Share v2 article flow shipped and verified (Phase 2).
- [ ] Share v2 video flow shipped and verified (Phase 3).
- [ ] Share v2 owner inbox shipped and verified (Phase 4).
- [ ] Pathfinder, coverage, keys, Ledger, steps and `/sims` repaired
  (Phase 5).
- [ ] Production auth, payments, admin, deploy and secrets verified
  (Phase 6).
- [ ] All 14 subjects have a real paper or an accurate authoring state
  (Phase 7, continuous).
- [ ] Economics world, whiteboard, visual maths, Mirror full system and JEV
  adapters delivered or explicitly deferred with a reason (Phase 8).
- [ ] No known console error, dead link, fake placeholder or unverified claim
  remains.
- [ ] The build, typecheck and mobile matrix pass; the handoff is written.

## 11.2 The three sentences to remember

1. **A share is a study set, not a message.**
2. **The Music Room is a front door, not a new streaming product.**
3. **A checkbox without evidence is a lie.**

---

# 12. Appendix — research notes, evidence and references

## 12.1 What was researched for this document

| Question | Finding | Consequence |
|---|---|---|
| How should an article anchor survive edits and math rendering? | W3C Web Annotation Data Model selectors: Text Quote Selector (exact quote + prefix/suffix) and Text Position Selector (start/end). | Store quote + prefix + suffix + heading + block index + advisory offsets; resolve quote first, section second. |
| How do we highlight the exact quote without breaking React/MathText? | CSS Custom Highlight API registers `Range`s without mutating the DOM; fall back to a block class. | Reuse the `TreeWalker`/`Range` technique from `ReadingAnnotations`; no `innerHTML` surgery. |
| How do we pause a YouTube video at a timestamp and resume? | YouTube IFrame Player API: `seekTo`, `getCurrentTime`, `playVideo`, `pauseVideo`, `onStateChange`; URL `start`/`end` are only a fallback. | A dedicated `SharedVideoPlayer` with a poll/state machine; static embed fallback. |
| How do we persist many respondents and revisions? | Dedicated indexed tables with a unique `(anchor, question, respondent)` row and a history table; service-role-only reads. | `supabase/collab-v2.sql`; no JSON blob scanning for v2. |
| Does the music library need streaming or licences? | The 2026-12-16 replacement uses 43 supplied local MP3s: 30 classical files carry composer/work in filenames/ID3 but no licence statement, and 13 jazz files carry provenance in `CREDITS.txt` (OpenEWLD lead sheets, songs ≤1930, FluidR3 MIT). | Serve local files only, state the missing classical licence plainly, never invent a licence, and keep playback opt-in. |
| Is USL a public API? | Not confirmed in the available material; no endpoint or key is present. | Do not integrate a guessed endpoint; ask the owner and document the status. |
| What is the current JAMB brochure for Pathfinder? | Not verified in this pass; the existing rows have no source/checked date. | Research before changing combinations; add source fields. |
| What canvas technology for the whiteboard? | Not decided; stylus/persistence/AI/popup requirements need a comparison. | Research first; no library choice by hunch. |

## 12.2 References

- W3C Web Annotation Data Model: <https://www.w3.org/TR/annotation-model/>
- W3C selectors (quote/position): <https://www.w3.org/TR/annotation-model/#selectors>
- YouTube IFrame Player API: <https://developers.google.com/youtube/iframe_api_reference>
- YouTube player parameters (`start`, `end`, `origin`): <https://developers.google.com/youtube/player_parameters>
- MDN CSS Custom Highlight API: <https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API>
- Supabase RLS: <https://supabase.com/docs/guides/database/postgres/row-level-security>
- Existing repo research: `docs/jev-research.md`, `docs/roleplay-api.md`,
  `docs/mirror-research.md`, `docs/visual-maths-research.md`,
  `docs/music-library.md`, `docs/collaboration.md`, `docs/priority-matrix.md`.

These references are patterns, not claims that the current code already
implements them. The implementation must be tested in this repo.

## 12.3 Evidence read for the audit

- `docs/request-log.md` (REQ-001–REQ-037) and `TODO.md`.
- `docs/prompts/2026-12-11-share-v2-music-audit.md` (verbatim latest prompt).
- `docs/session-compact-2026-12-11.md` (handoff).
- `lib/collab.ts`, `app/api/collab/route.ts`, `components/CollabComposer.tsx`,
  `components/CollabAsk.tsx`, `components/CollabResponses.tsx`,
  `components/ExternalShareComposer.tsx`, `components/ArticleView.tsx`,
  `components/VideoStage.tsx`, `components/ReadingAnnotations.tsx`.
- `lib/connections.ts`, `lib/ambience.ts`, `components/StudyAmbience.tsx`,
  `components/MobileNav.tsx`, `components/FlaggedNavLinks.tsx`,
  `app/layout.tsx`, `lib/features.ts`.
- `components/PathfinderApp.tsx`, `components/sims/LedgerSim.tsx`,
  `components/SimsLab.tsx`, `components/LocalLabs.tsx`.
- `supabase/schema.sql`, `supabase/curriculum-v2.sql`,
  `supabase/connections.sql`, `supabase/pricing-v2.sql`.
- `lib/plans.ts`, `lib/entitlements.ts`, `lib/admin.ts`,
  `app/api/admin/route.ts`, `app/api/backlog/route.ts`.
- `docs/visual-maths-research.md`, `docs/mirror-research.md`,
  `docs/roleplay-engine.md`, `docs/roleplay-api.md`, `docs/jev-research.md`.

## 12.4 What this audit could not verify

- Official JAMB brochure combinations for the current year.
- Every answer key against an official paper.
- A real Flutterwave test payment on a public HTTPS origin.
- The owner’s admin identity in the deployment environment.
- USL as a public API.
- A real feature walkthrough video.
- Real-device YouTube playback on iOS/Android in this session.
- The `/sims` Three.js stack in the production build (reproduced as a known
  console error, not root-caused here).

These are listed as blockers or research items above; none is filled with a
guess.

## 12.5 PDF export

The Markdown file is the working master. When a PDF is wanted:

1. Approve the Markdown content.
2. Export with a Markdown→PDF tool that preserves headings, tables and
   checkboxes (Pandoc + a print stylesheet, or the browser's print-to-PDF).
3. Put the export date and the commit hash on the first page.
4. Keep the Markdown as the editable source; do not edit the PDF by hand.

A PDF is a snapshot. It is not the ledger.

---

# 13. Verification log

## 2026-12-16 - Bug batch: practice API, mobile modals, cinema, Live Document, MP3 music, recap AI, club chat, projectile lab

Run against the production build (`next start`, port 3000) with headless
Chrome. Evidence screenshots were copied to `docs/verification/` with the
`-2026-12-16` suffix; helper scripts live in `.temp/` and are not committed.

- **Practice on the eight newer subjects.** Root cause: the subject papers were
  being loaded in the browser directly from Supabase, where query shape/row
  limits and missing client handling could leave counts at zero so the entry
  fell back to the list. Added `app/api/practice/route.ts` (paginated reads,
  explicit errors/timeouts) and rewired `components/PracticeApp.tsx` to boot
  from `/api/practice?counts=1` with a Supabase fallback and visible retry
  state. Live checks: `/api/practice?counts=1` 200 with 14 subjects and counts;
  2025 paper reads 40 questions each for all eight newer subjects; missing
  params 400; mock 71 questions. `scripts/smoke-subjects.mjs` passes 8/8
  click-through papers, 8/8 deep-link answered questions with explanations, and
  320/390 fit.
- **Mobile modals.** `app/globals.css` updated for `.preview-body` scroll,
  backdrop z-index, `.mobile-more-sheet`/`.mobile-more-list`, `.feature-player`
  dvh/safe areas, `.quiz-overlay` and `.mirror-portal-modal`. Measured at
  390×844 and 320×640: ContentPreview from `/feed` fits with a reachable 44 px
  X, scrollable body and close (6/6); CollabComposer, the More sheet and the
  Live Document settings dialog all fit with reachable close controls.
  `scripts/smoke-mobile.mjs` passes 20/20 route/size checks.
- **Cinema and companion.** `components/VideoStage.tsx` +
  `components/CompanionContext.tsx`: pure-video default, timed prompt above the
  frame, click opens a 60/40 split (measured 0.600) with rich companion
  (live Wikipedia/OSM context, hands-on sim), X returns to full video; rotated
  portrait uses CSS rows so the vertical simulator sits beside the video;
  landscape columns restored. `.temp/verify-cinema.mjs` passes 43/43 at
  1280×800, 390×844 and 844×390.
- **Projectile lab.** `components/sims/ProjectileSim.tsx` rebuilt as a target
  game (draggable cannon/target, angle/speed/height/target sliders,
  Earth/Mars/Moon gravity, air resistance, predicted arc, last-shot trail, apex
  marker, impact/velocity vectors, hit/short/long scoring). Brief, challenges,
  note and hint updated in `lib/sim-labs.ts` and `components/Sim.tsx`. No
  dedicated browser check of `/sims#projectile` was run in this round; the
  known `/sims` Three.js console issue is still open.
- **Live Document.** Supplied V2 reference served standalone at
  `/live-document` (`public/live-document/livedoc-v2.html` via
  `app/live-document/route.ts`); title `Live Document · Past Graph`, no
  “Mirror” wording in the live surface; `/mirror` returns 307 to
  `/live-document`; nav, mobile More sheet, features registry and sitemap
  renamed while the `mirror` flag id is preserved. Verified at 390 and 320 px
  (no horizontal overflow, doc switch econ→cell, settings dialog fits/Close
  reachable) and desktop; `?mock=1` + Write produced a verified mock AI plan
  with 14 prose blocks and 0 errors.
- **Music library.** Replaced the synthesized catalogue with the 43 supplied
  local MP3s (30 classical from `Night_Study_Audio_1`–`4`, 13 jazz from
  `Jazz_Night_Slow`), generated `lib/music-catalog.ts`, and moved
  `lib/ambience.ts` to one lazily created `HTMLAudioElement`. Metadata and
  licence text come only from filenames/ID3/`CREDITS.txt`; classical rows state
  the missing licence plainly. `docs/music-library.md` and
  `docs/ambience-tracks.md` rewritten. `scripts/smoke-music.mjs` passes all
  M1–M10: 43 SSR rows, 30/13 badges, opt-in playback with no audio before Play,
  one audio element, no console errors/warnings, settings keys, sitemap and
  MP3 HEAD responses.
- **Recap.** `lib/backlog.ts`, `app/api/backlog/route.ts`,
  `components/RecapApp.tsx`: This month/Last month switch, month jump, closed
  Wrapped framing, paginated reads, on-demand AI review (`?ai=1`) fed only the
  aggregate metrics already shown, 4 requests/10-minute rate limit, and
  deterministic ledger fallback. On 2026-12-16 the default is Dec 2026; Last
  month lands on Nov 2026 Wrapped at 390 px (direct navigation also verified at
  320 px); a live Gemini explanation was returned with source label
  `gemini-3.5-flash · generated from your ledger`; a transient upstream failure
  showed the fallback plus explicit error; free account sees the locked surface
  and `/api/backlog?view=recap` returns `{locked:true, premium:false,
  recap:null}`; signed-out sees the sign-in surface.
- **Clubs.** Stripped the notebook clutter; added `components/ClubChat.tsx` and
  `app/api/clubs/chat/route.ts` backed by the `events` ledger with kind
  `club_message:<slug>`, signed-in only, premium gate for premium clubs, 500
  char plain text, 10 posts/min. Verified at 390 px: signed-out sign-in state
  and no composer; signed-in message appears as mine, is returned by GET and
  survives reload (test row removed afterwards); premium account can open the
  premium room; free account sees gate and API returns 403 `locked` /
  `premium_required`; free club stays open; signed-out API returns
  `signedIn:false`, unknown club 404 and anon POST 401.
- **Round suite.** `.temp/verify-round.mjs` ran 56/59; the three failures were
  test-side (two selectors looking for copy that did not exist on signed-out
  `/feed`, one race before the silent month switch settled). Targeted rerun
  confirmed the ContentPreview flow (6/6) and the November Wrapped switch + AI
  request (`month=2026-11`, 200). The last recap assertion expected the words
  gemini/ledger in the source label during a fallback, where the product
  correctly shows `built only from the numbers on this page`; the success-path
  label was verified separately. `npx tsc --noEmit` and `npm run build`
  passed earlier in the round (36/36 static pages, two CSS pseudo-element
  warnings).

**Still open after this round**

- Real-device iPhone Safari / Android Chrome pass with YouTube reachable.
- Focused browser check of the rebuilt `/sims#projectile` lab; `/sims` known
  Three.js console error not root-caused.
- Live Document placement beside articles/sims/questions and server-side
  persistence.
- Per-subject 2000–2025 year matrix (eight newer subjects still have only 2025).
- Recap timezone-boundary and fresh-account empty-state passes.
- Production blockers unchanged: `supabase/collab-v2.sql`, owner admin identity,
  public HTTPS + Flutterwave keys/hash + Supabase Site URL/SMTP +
  `pricing-v2.sql`, Cloudflare deploy/static-output check for Live Document,
  USL/JEV provider, real feature walkthrough video, brochure provenance rows.

---

## 2026-12-21 — Coverage, year flow, Step feed and role-play, native LiveDoc

### Delivered

- **Coverage to 20 topics per subject.** 197 authored, JAMB-relevant topics and
  788 original practice questions across the 14 subjects (`scripts/topics/*.mjs`
  packs, `scripts/topics/_kit.mjs`, `scripts/apply-topics.mjs`), written to
  Supabase and read back through the REST API. The bank now holds 280 topics,
  5,263 questions (1,992 free; 349 multi-step with 1,113 steps), 31 articles,
  51 videos and 6 sims; every topic has at least one question and connected
  content. Snapshot `supabase/topics-expansion-2026-12-20.sql`; coverage export
  regenerated (`docs/coverage-2026-12-11.md` / `.csv`, 658 data rows).
- **Multi-step expansion, Government first.** 13 further `kind='multi'`
  questions across 10 subjects (`scripts/multistep/*.mjs`,
  `scripts/apply-multistep.mjs`), with Government +4 (institutions, elections,
  federalism, constitution). Each has 3–4 steps, two explained wrong
  transitions per step and a rotated key. Snapshot
  `supabase/multistep-expansion-2026-12-21.sql`. Every subject now has at least
  one multi-step question in the bank.
- **Year flow fixed without inventing papers.** `/api/practice?counts=1` now
  returns `yearsBySubject` alongside the counts. `components/PracticeApp.tsx`
  filters the paper and mock year rails to years that actually hold checked
  questions, keeps a still-valid selected year and clears an invalid one when
  the subject changes. A deep link to an unavailable year shows an explicit
  `NO PAPER FOR {year}` slip with "Practise {subject} by topic →" and
  "Sit the {latest} paper →" actions instead of bouncing to the picker or
  showing a blank stream. The mock rail is the union of the chosen subjects'
  available years. Real coverage is 5 core subjects × 26 years + Economics × 5
  + 8 newer subjects × 1 = **143 subject×year combinations**; the earlier
  "138" figure was a miscount and the audit now derives the expected total from
  the API.
- **Native `/steps` Step feed.** Nine locked-order slides in
  `app/steps/page.tsx`, `components/steps/StepsFeedApp.tsx`,
  `TrailSlide.tsx`, `RoleplaySlide.tsx`, `lib/step-feed.ts` and
  `lib/step-feed-data.ts`: complete-the-square equation trail, bumper-harvest
  role-play, bill-to-law timeline, tax-incidence role-play, cash-account ledger
  (rows fill in step with a live balance), essay integrity phases, veto-override
  role-play, national-income working rows and a max-of-three algorithm. Only
  completed and current slides render; wrong moves are explained, cost points
  and are removed; each item ends with a score and finale; the wrap slide lists
  per-item scores and the full path log with copy, `.txt` download and restart.
  Styling is appended to `app/globals.css` in the paper/ink/zest system; nav and
  mobile More links sit behind the existing `feed` flag.
- **Branching role-play with a 3D stage.** `lib/roleplay-feed.ts`,
  `lib/roleplay-feed-scenarios.ts` and `components/RoleplayStage3D.tsx`
  (Three.js) put the protagonist at the centre with small background characters
  and three other parties who own rules, agendas, moods and meters. Every step
  is a choice; prompts quote live state, the world and parties react, effects
  are itemised, and a target outcome is stated. Scenarios: Economics bumper
  harvest (subsidy / minimum price / maximum price → price range), Economics
  tax incidence (absorb / pass on / survey elasticity → perfectly elastic
  market changes the next options) and Government veto override (campaign /
  whip / talks / hearing → override or signed amendment). Offscreen stage
  WebGL loops now pause via `IntersectionObserver` so completed slides do not
  burn frames.
- **Desktop tab-bar overlap fixed.** The Playwright `/steps` audit found the
  phone tab bar still visible at desktop widths because the unlayered
  `.mobile-tabs { display: grid }` rule outranked Tailwind's layered
  `sm:hidden`; it intercepted clicks on lower page chrome. `app/globals.css`
  now restates `display: none` for `.mobile-tabs` and `.mobile-more-backdrop`
  at ≥640 px. The audit checks the bar is hidden at 1280 px and visible at
  390/320 px.
- **Native LiveDoc programme.** The raw `public/live-document/livedoc-v2.html`
  and its route are deleted; `/live-document` and `/live-document/[slug]` serve
  50 genuine teaching documents across the 14 subjects
  (`lib/livedoc/docs/*.ts`). The planner, deterministic rules oracle, typed
  edit interpreter (`set` / `claim` / `note`), witness search, live slots,
  claims-as-experiments, prediction gates, pins, marks, absorbed sources and
  attachments are native (`lib/livedoc/*`, `components/live-document/*`); the
  optional AI wording/edit endpoint is validated and clamped server-side
  (`app/api/live-document/ai/route.ts`). The 50-doc validator passes 50/50;
  guide in `docs/live-document-guide.md`.
- **Annotation question type recorded for later.** `docs/prompt-2026-12-20.md`
  §6 writes down the drag-hooks/tags-onto-image-sim-3D question type, the
  earlier-spec search result (none exists; reader highlights and LiveDoc marks
  are not assessed questions), the schema/authoring/judging/accessibility
  questions to settle, and the live `questions_kind_check` gate that blocks a
  new kind today.

### Verification

- `npx tsc --noEmit` exits 0; the production `npm run build` compiles the app
  including `/steps` (230 kB page / 333 kB first load) and the 50 LiveDoc
  static paths. Only the two pre-existing `::highlight()` CSS warnings remain.
- Playwright `.temp/audit-steps.mjs`: **132 pass, 0 fail**. It covers the locked
  order, all nine trails (all four bumper-harvest branches, all tax-incidence
  branches including absorb-first, all four veto-override routes, every ledger
  posting and live balance, essay phases, national-income rows and the
  max-of-three algorithm), the wrap scorecard (9/9, average 98/100, per-item
  scores matching the runs, path log, `.txt` download, clipboard copy, restart
  clearing results and relocking dots), the 3D canvases, desktop hiding of the
  phone tab bar, 390/320 fit and zero page/console errors. An offscreen
  `IntersectionObserver` now pauses completed slides' WebGL loops.
- Paper-bank resilience found by the year-flow run: a 143-paper sequential
  probe against the upstream REST API found 140 OK and 3 transient
  `TypeError: fetch failed` responses (one stall ran 79s). `/api/practice` now
  wraps every Supabase read in up to three 9s-capped attempts with short
  backoff inside the GET error handler; the practice client's request budget
  rose from 15s to 35s to cover the worst case. Normal reads stay ~0.3–2s.
- Playwright `.temp/audit-year-flow.mjs`: **62 pass, 0 fail**. Every one of the
  **143 subject×year combinations** opened its paper (5,263 question sections
  rendered — the whole question bank), each showing its `NO {year}-FULL` slip
  and exiting cleanly. The unavailable-year deep link shows the explicit
  `NO PAPER FOR 2015` slip with both actions; the latest-paper action opens
  2025; the mock rail unions to 2021–2025 for Government+Economics and
  2000–2025 with +Biology; `/practice` fits 390 px and 320 px. Zero upstream
  retries, zero 500s, zero page or console errors in this run. (An earlier run
  during an upstream outage saw 132/143 with 15 Try-again recoveries; a
  one-off test-side click timeout on Mathematics 2014 in another run was
  rechecked cleanly on a focused pass before this final run.)
- Screenshots live in `docs/verification/` (`steps-feed-*-2026-12-21.png`,
  `year-flow-*-2026-12-21.png`).
- Honest limits: the bank holds checked practice material, not every official
  JAMB paper; the eight newer subjects still hold 2025 only, Economics
  2021–2025, and nothing was invented to fill the other years. Real-device
  YouTube, LiveDoc placement/persistence, the annotation question build and the
  production blockers below remain open.

**Still open after this round**

- LiveDoc placement beside articles/sims/questions and server-side persistence.
- Build the deferred annotation question type (blocked by the live
  `questions_kind_check` constraint).
- Real official papers/source-year provenance for the newer subjects and
  Economics pre-2021 (not fabricated).
- Real-device iPhone Safari / Android Chrome pass with YouTube reachable.
- Production blockers unchanged: `supabase/collab-v2.sql`, owner admin identity,
  public HTTPS + Flutterwave keys/hash + Supabase Site URL/SMTP +
  `pricing-v2.sql`, Cloudflare deploy/static-output check for LiveDoc,
  USL/JEV provider, real feature walkthrough video, brochure provenance rows.

---

## 2026-12-22 — Cinema layout and popup fix

- **Bug:** portrait should put the video companion below; landscape / 90°
  cinema should place it beside the video at 60/40. Instead the normal video
  frame was collapsed and the landscape companion never sat beside the video.
- **Cause:** `[data-cinema]` matched `data-cinema="off"`, so cinema-only rules
  (100%-frame sizing, hidden `.watch-side` in video mode, row/column
  overrides) leaked into the normal page.
- **Fix:** scoped all 14 selectors in `app/globals.css` to
  `[data-cinema]:not([data-cinema="off"])`; added a stale-fetch guard in
  `components/VideoStage.tsx` and routed the cinema 100% video control through
  it so closing the pane or switching to 100% video drops the companion and
  cannot be undone by a late sim/article lookup.
- **Verified:** `npx tsc --noEmit` exits 0; Playwright
  `.temp/audit-cinema-fix.mjs` **18 pass / 0 fail** (portrait below, dynamic
  rotate to 60/40, fresh landscape 60/40, rotated portrait cinema 60/40,
  landscape cinema 60/40, 100% video drops companion and 60/40 restores it, no
  overflow/page errors); hardened `.temp/verify-cinema.mjs` **43/43** with no
  console errors. Screenshots
  `docs/verification/cinema-fix-*-2026-12-22.png`.

---

## 2026-12-26/28 — Literature, Clubs workspace, fit and Flutterwave payments

- **Literature:** `/literature` shelf and reader (`/literature/[slug]`),
  chapter notes, checkpoint questions and reading circles. Current 2027 set
  text *Wounds to Wings* and archive *The Life Changer* (2022–2025) rendered
  and live-tested; `lib/literature-data.ts` snapshot cache with fallback.
  Nothing fabricated for years without an official text or paper.
- **Clubs:** `/clubs` prompt→club home, 280 topic rooms / 5,277 questions
  directory, literature cards. `/api/clubs/create` mints stateless
  `goal--<words>--<hash>` slugs (400 `prompt_too_generic`, 422 `no_match`,
  optional best-effort `prompt_clubs`). Goal and topic rooms share one
  `ClubWorkspace` with Club Feed (regular snap-scroll question walk) and
  WhatsApp-style Club Chat on a Chat ↔ Feed tab (`?tab=chat`, `?q=`/`?x=`
  deep links). Signed-out chat explains sign-in first and sends zero POSTs.
  Chat: replies, notes, voice notes, question/simulation/role-play/walk-through/
  3D attachments (4 max), tagging, leaderboard, video links and feed→chat
  sharing. `/api/feed` cache/hydration/completeness filtering retained.
- **Fit/layout:** multi-step desktop ≥900px splits stage/visual left and
  choices/earned options right; compact built/locked state folds to a 48px
  outline strip; mobile stacks with short-phone density and outer-scroller
  fallback, no tiny scaling or inner scrolling.
- **Payments/auth:** Term ₦1,500/3 months and Season ₦3,000/6 months (legacy
  ₦750/6 months stays settleable); Flutterwave hosted checkout requests
  `banktransfer` or `card,banktransfer`; webhook verifies `verif-hash`
  constant-time and settles `pending→success` once before `grantPremium`
  (stacking, rollback on grant failure); verify route checks ownership;
  `/pricing/success` polls/retries; `/auth/callback` handles PKCE `?code=` and
  `?token_hash=&type=` with sanitised `next`. Operator guide
  `docs/payments-auth-dashboard-setup.md`.
- **Verified (build11, local production server):** build exit 0; premium
  settle-once unit test 28/28; payments/auth/webhook route checks 22 pass /
  0 warn / 0 fail; Clubs home harness 24/24; signed-in chat harness 50/50;
  workspace inspect (goal/topic/steps desktop/390/320) all fit, rail/caption
  no overlap, 0 console errors, guest 0 POSTs; multi-step click-through clean;
  static extras audit 0 issues; `verify-app` feed/docs/rest 264 pass / 0 fail
  (22 visits clean, LiveDocs 50/50, `/steps` 307 → `/feed`, `/api/feed` 21
  mixed items with 4/4 complete questions). Fresh screenshots
  `docs/verification/clubs-*-2026-12-27.png`,
  `docs/verification/chat-*-2026-12-28.png`.
- **Live audit after Cloudflare deploy of `0d36f1d`:** `/clubs`, goal/topic
  rooms, `/feed` (20 snap sections with trail + reaction), `/steps` → `/feed`,
  `/literature` + both readers, `/pricing` (₦1,500/₦3,000 + Bank transfer),
  `/auth/callback`, LiveDocs 50/50, `livedoc-v2.html` 404, `/api/feed` 21
  mixed items (4/4 complete questions), `/api/clubs/groups` 280/5,277 db,
  `/api/clubs/group` complete, `/api/clubs/create` 400/422/200 stable slug,
  mobile 390/320 fit and 0 page/console errors all passed. Desktop/API sweep
  43/43 non-mobile checks; separate mobile sweep 8/8 (two mobile gates hit a
  local connection drop during the desktop run). Degraded until Worker
  secrets are added: checkout/webhook/verify return 503 `not_configured` and
  chat explains "Live chat isn't connected on this deployment yet"
  (`socialUnavailable: true`; missing `SUPABASE_SERVICE_ROLE_KEY` plus
  Flutterwave keys/hash). Evidence
  `docs/verification/live-audit-*-2026-12-28.json`, `live-*-2026-12-28.png`.
- **Owner-blocked live:** Supabase URL Configuration/SMTP and removing
  `AUTH_AUTO_CONFIRM`; `supabase/upgrade.sql` + `pricing-v2.sql` (+ optional
  `prompt-clubs.sql`); Worker secrets `SUPABASE_SERVICE_ROLE_KEY`,
  `FLW_SECRET_KEY`, `FLW_SECRET_HASH` and build var `NEXT_PUBLIC_APP_URL`;
  Flutterwave webhook registration and live test payment verification.

---

*End of the master backlog. The next action is the owner's: say **“start”** to
build in the recommended order, or **“start and research”** to complete the
research-marked items first.*

---

## 2026-12-29 - Auth callback session fix + direct email/password sign-in

- **Auth callback:** `/auth/callback` collects Supabase's outgoing cookies and
  applies them directly to the redirect response. Middleware forwards a bare
  Site URL fallback (`/?code=...`, `?token_hash=&type=...`, `?error_code=...`)
  to `/auth/callback?next=/account`; `/login?error=auth` shows an expired-link
  message.
- **Account page:** `/api/me` returns the signed-in email; `AccountView` renders
  from `/api/me` first and loads practice stats + monthly recap independently
  with timeouts, so a slow Supabase REST query cannot leave `/account` stuck on
  "Loading...".
- **Direct email/password:** `/api/auth/signup` no longer uses
  `AUTH_AUTO_CONFIRM`; with the service-role key it creates confirmed users and
  confirms legacy unconfirmed accounts. `LoginForm` removes magic-link,
  confirmation and resend UI; the `signUp` fallback signs in directly when
  Supabase Confirm email is off, and first sign-in confirms a legacy
  unconfirmed account before retrying.
- **Verified locally:** `npx tsc --noEmit` exit 0; `npm run build` exit 0
  (build13); `.temp/verify-auth-fix.mjs` **6 pass / 0 fail**.
- **Owner step on live:** Worker still lacks `SUPABASE_SERVICE_ROLE_KEY`; turn
  Confirm email OFF in Supabase -> Authentication -> Providers -> Email (or add
  the Worker secret) so fallback direct signup works.
