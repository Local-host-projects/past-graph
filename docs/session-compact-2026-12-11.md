# Session compact / resume brief — 2026-12-11

This is the durable handoff for the current Past Graph session. If the chat is
compacted or resumed in a new cycle, read this file first, then the saved prompt
at `docs/prompts/2026-12-11-share-v2-music-audit.md`, then the master audit.

## User's current instruction

The previous "what's left" list was incomplete. The user wants:

1. A full recap of every prompt they have given.
2. A deeply detailed document (Markdown preferred) of everything **not** done.
3. Checkboxes to tick off as items are completed.
4. The share feature redesigned:
   - **Articles:** highlight passages, attach questions to each highlight/section,
     share a special article link. Recipients answer by tapping a section/highlight
     (modal) or in a sidebar. Answers persist and the owner can see them.
   - **Videos:** paste a video link, attach questions to timestamps or timestamp
     ranges, share the link. Recipients answer at those moments; any number of
     recipients; owner sees all answers; everything persists.
5. A dedicated **Music** navigation button and music section for selecting music.
6. Deep research first for requests marked research; build only after the user says
   "start". If the user says "start and research", do the research first.

The user explicitly said: **if this session is ever compacted, start the task
from the beginning again.**

## Repo and runtime

- Repo: `C:\Users\Ramadan\Desktop\past-graph`
- Branch: `main`, all changes uncommitted. Last commit: `72183a9`.
- Production server: `http://localhost:3000`, started detached with `npm start`;
  it may need restarting after a session/environment restart.
- Latest build: succeeds, 32 static pages. `npx tsc --noEmit` passes.
- `.temp/` is untracked and must not be committed.
- Test premium account: `tester@pastgraph.dev` / `TestHall2026!`
  (user id `819ed919-fe4c-4557-bda0-661bb1a88b86`).
- Free test account: `tester+mirror1206@pastgraph.dev` / `MirrorCheck2026!`

## Product state (verified)

- REQ-028–037 built: scoring ledger, symbolic role-play, two-tier pricing,
  admin growth/toggles, feature flags/rail, monthly Wrapped, cinema, music,
  Mirror, external YouTube share, optional role-play ranker.
- Practice now shows all 14 subjects. The eight extra subjects and their 40
  topics were seeded into Supabase via `supabase/curriculum-v2.sql`; they have
  **zero questions**, are marked "soon", and show an in-authoring card.
- Existing question counts: biology 819, chemistry 824, economics 106,
  English 780, mathematics 814, physics 799. These are existing seeded practice
  questions, not official papers; not all keys were re-verified.
- Article passage collaboration (REQ-020) already exists; external YouTube share
  (REQ-034) exists but the user rejects its UX and wants the redesign above.
- Music library exists (40 local Web Audio scores) but has no dedicated nav page.

## Known blockers

- Public HTTPS deployment/payment callback unfinished; Flutterwave webhook/test
  card and Cloudflare deploy not certified.
- `supabase/pricing-v2.sql` still needs running in Supabase.
- Admin needs owner `ADMIN_EMAILS`/`ADMIN_USER_IDS`.
- Role-play ranker needs provider URL/key; USL is not a confirmed public API.
- No real feature walkthrough video attached, so the homepage rail is empty.
- Three.js console error on `/sims` is non-blocking.
- Account initial load can take a few seconds.

## Immediate work (this cycle)

Research and documentation only:

1. Reconstruct every prompt/REQ from `docs/request-log.md` and `TODO.md`.
2. Audit each against code/verification; classify Done / Partial / Not done /
   Blocked / Research.
3. Research the share v2 patterns (article anchors, share links, timestamped
   video questions) and persistence/security.
4. Draft `docs/master-backlog-2026-12-11.md` with deep specifications,
   checkboxes, acceptance criteria, data models, API design, phased plan and
   open decisions.
5. Report findings and wait for the user's "start".
