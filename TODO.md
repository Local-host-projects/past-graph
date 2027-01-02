# Past Graph — task ledger

Keep this list current. Only add work relevant to the app and its curriculum
questions; don't invent unrelated scenes. User-added work stays queued; don't
let it pull you off finishing what's already started. "Extra work", not
blockers.

> **Deep audit (2026-12-11):** `docs/master-backlog-2026-12-11.md` has the full
> prompt recap, status matrix, share-v2/music specs and every open checkbox.
> This file remains the short working ledger; the master document is the source
> of truth for the long tail.

## 2027-01-02 — Product wave: stories, Share v2, daily feed, LiveDoc Premium, cinema, article-share split

- [x] **Animated stories replace role-play (REQ-039).** Bundled the supplied
      story engine (`lib/story-engine/core`, `library`, `player.js`, `types.ts`)
      with React wrappers `StoryPlayer`, `StorySlide`, `StoryRunner`; no
      copyrighted audio is bundled and voice narration is a later pass.
      Authored 150 original stories / 295 questions across all 14 subjects
      (`lib/story-data/*.json`, `lib/story-index.ts`); summary API
      `/api/stories`, body API `/api/stories/[id]`.
      `node scripts/validate-stories.mjs` passes 150 stories / 295 questions /
      0 failures. Practice has a Stories mode, feed reels and Club Feed render
      story slides. Deleted old role-play API/ranker/scenarios, 3D stages,
      role-play sims/slides/feed extras and dead `.rps-*`/`.rp-*`/`.committee-*`
      CSS.
- [x] **Share v2 perspectives and privacy (REQ-040).** Additive over the
      `events` ledger (`collab_v2_share`, `collab_v2_state`,
      `collab_v2_answer`); v1 `/ask/<token>` remains compatible. Multi-anchor
      share builder for article passages and video timestamps, `shared` or
      `private` visibility (private loads/answers only for the signed-in
      owner), recipients jump to the timestamp/section with questions and the
      full perspective wall beside them, and may reuse an existing answer,
      write their own perspective, or both (`picked`/`text`/`basedOn`). Many
      respondents; owner inbox and `/shares/<token>` show every answer with no
      grading; Resend owner alerts fire on the first answer per respondent on
      shared shares.
- [x] **Daily Gemini feed brief (REQ-041).** `lib/feed-daily.ts` asks Gemini
      once per UTC day (in-memory cache, short timeout, failure cooldown,
      validated 3 distinct subject/format suggestions + headline/note) with a
      deterministic date-rotated fallback (`source: "daily"`; `"gemini"` when
      AI succeeds). `/api/feed` boosts matching subject/type candidates, labels
      the first match per suggestion and returns `daily`; the welcome slide
      shows clickable daily picks that scroll to matching feed sections.
- [x] **Live Documents are Premium + faster AI (REQ-042).**
      `lib/livedoc/access.ts` gates library and document pages with
      `LiveDocumentGate` for non-Premium visitors; `/api/live-document/ai`
      re-checks every request and returns `403` with `error:"premium_required"`,
      `fallback:"rules"`. Speed pass: 6.5s write / 9s interpret route timeouts,
      450/1000 token caps, client 12s write / 8s interpretation aborts, ~850ms
      trailing throttle with minimum 1.4s spacing, request-key dedupe and
      stale-response guards.
- [x] **Cinema simplified (REQ-043).** Removed split-pane behavior, modes,
      divider, companion and timed prompt; video is one full-frame stage.
      Clock-icon timestamp sheet plus prev/next stepping (wraps); clicking a
      timestamp seeks and opens its popup immediately; fullscreen portals the
      sheet/popup into the player shell; upright desktop modal and mobile
      bottom sheet with 44px controls; live note pill stays on the video.
      Dead split/prompt/companion CSS removed.
- [x] **Article shares separate from the article page (REQ-044).**
      `/articles/[slug]` is reading-only with `?section=`/`?quote=` deep links
      and a `Build a share` link; `/articles/[slug]/share` renders
      `ArticleShareBuilder`. Legacy `/shares/new?article=…` and
      `/articles/[slug]?study=1` redirect to the builder carrying quote,
      section and heading.
- [x] **Ask-question pill under the selection (REQ-044).** The builder pill is
      placed at `rect.bottom + 10` (viewport-clamped, scrolls slightly when
      room below is tight), never above the selected passage, and works on
      desktop and 390px mobile. Removed the old above-placement CSS path.
- [x] **Verification.** `npx tsc --noEmit` exit 0; production `npm run build`
      exit 0 (37/37 static pages); `node scripts/validate-stories.mjs` passes
      150 stories / 295 questions / 0 failures; local production Playwright
      `.temp/check-wave-final.mjs` **50/50** (desktop + mobile cinema,
      timestamp icon/prev-next, immediate timestamp popup + seek, clean
      article vs share builder, Ask pill below selection desktop/mobile,
      stories API 150, daily feed 3 suggestions, LiveDoc gate + AI 403, 0 page
      errors). Fullscreen overlay portal is wired in code (`OverlayLayer`); a
      native fullscreen paint pass is not automated in headless. Local feed
      returned the deterministic `daily` fallback because Gemini was
      unreachable at test time.

## 2027-01-02 — Transactional email via Resend (REQ-038)

- [x] **Resend transport + templates.** `lib/email.ts` sends branded HTML/text
      through `POST https://api.resend.com/emails` (send-only key, 15s timeout,
      idempotency keys, escaping, safe URLs, graceful skip when unset).
      `lib/email-notifications.ts` carries welcome, share-answer alert and
      Premium receipt copy.
- [x] **Wired events + `after()`.** Welcome on new signup
      (`/api/auth/signup`); owner alert on the first perspective per respondent
      on shared shares (`/api/collab/shares/[token]/respond`); Premium receipt
      when `settlePayment` first returns `granted` (Paystack/Flutterwave verify
      + webhooks). Errors never block the product action.
- [x] **Secret handling.** `RESEND_API_KEY` lives only in gitignored
      `.env.local`; `.env.example`, `README.md`, `wrangler.jsonc`,
      `docs/cloudflare-setup.md` document the name (never the value). Key is
      send-only and confirmed live against Resend's API.
- [ ] **Owner actions for production mail.** Add `RESEND_API_KEY` as a
      Cloudflare Worker secret (and redeploy). Verify a sending domain in
      Resend and set `EMAIL_FROM` (default `onboarding@resend.dev` only
      delivers to the Resend account owner). For Supabase Auth rescue/
      confirmation mail, configure custom SMTP `smtp.resend.com:465`, user
      `resend`, password = the API key.

## 2027-01-01 — Authored 2000–2020 backfill, 2026 sets, full question audit

- [x] **Original authored practice modules.** `scripts/authored-years/*.mjs`
      hold 5,850 original items: 8 newer subjects get 2000–2019 + 2026 (630
      each), Economics gets 2000–2020 + 2026 (660), core five get 2026 (30
      each). All are original Past Graph practice — not verbatim JAMB papers —
      built from the existing single-step seed bank as definitions,
      contextualised stems and learner matching drills. Canonical topics:
      `scripts/authored-years/canonical-topics.json` (20/subject, 280 total).
      `scripts/validate-authored-years.mjs` passes all 14 (30/year, ≥11
      topics/year, ≥6 per answer letter, ≥5 per difficulty, unique stems).
      Provenance, samples and limits: `docs/authored-2000-2026.md`.
- [x] **Live import (non-2026) and importer fixes.**
      `scripts/apply-authored-years.mjs` is idempotent (validates topics and
      module shape, skips stems already live, continues qnums, REST retries,
      deterministic pagination, `--skip-year=YYYY` deferral). Imported 5,430
      rows (Accounting 600 + 4,830 other backfill); removed 2 duplicate rows
      found by the audit from unstable pagination; live bank now **12,070**
      questions / 280 topics. Rerun dry-run shows only the 420 2026 rows to
      insert and 5,430 skipped.
- [x] **App/UI 2026 rails and honest copy.** `PracticeApp.tsx`, `app/page.tsx`,
      `app/layout.tsx`, `app/pricing/page.tsx`, `app/api/ai/chat/route.ts`,
      `public/manifest.webmanifest`, `README.md` and `scripts/coverage.mjs`
      cover 2000–2026. Practice copy labels back-filled years and the 2026 set
      as original practice prepared for the 2027 UTME cycle, not recovered
      JAMB papers; 2021–2026 is the free band.
- [x] **Full question audit.** `scripts/audit-questions.mjs` (read-only REST;
      schema, options/keys, kinds, topics, years, authored module→live
      equality, duplicates, key balance, multi-step shape) writes
      `docs/authored-backfill-audit-2027-01-01.md`. Snapshot: 12,070 live;
      0 hard schema failures; 5,430/5,850 authored matched; 420 pending (all
      2026); 0 authored duplicate stems; 53 pre-existing duplicate-stem groups;
      6 pre-existing key-balance warnings; 1 pre-existing duplicate-option
      warning (Biology 2007 #13). Deterministic 51-item spot review across all
      14 subjects/families found no key/explanation mismatch.
- [ ] **Live 2026 blocker (owner action).** Run
      `supabase/upgrade-year-2026.sql` against the `.env.local` project
      (`odzeuyonqwjwvjnglghz`). Its `questions_year_check` still rejects 2026
      with Postgres 23514 despite the earlier attempt. After it is active:
      `node scripts/apply-authored-years.mjs --go` inserts the 420 rows; rerun
      `node scripts/audit-questions.mjs --out docs/authored-backfill-audit-2027-01-01.md --json .temp/audit.json`
      and expect 12,490 live, 5,850 matched, 0 missing subject-years.
- [x] **Build verification.** `npx tsc --noEmit` exit 0; production
      `npm run build` exit 0 with the updated 2026 rails/copy and manifest.
      The existing browser suites (study-flow, video-timeline, club-chat,
      feed-steps) were last verified on the previous build; only copy/metadata
      changed here.

## 2027-01-01 — In-place study sets, timeline moments, club chat paper redesign, step UX

- [x] **Article study set works on the article itself.** Select prose in
      `ArticleView.tsx` → floating "Ask a question" popup → searchable
      `QuestionPickerSheet` (same-topic free-shelf questions, pick 1–5) →
      block-level highlight + numbered `.study-chip` edit buttons + bottom
      `.study-dock` tray. Repeat over several highlights. Signed-out Save &
      share keeps a draft in `localStorage` (`pg_study_draft_<slug>`) and
      returns through `/login?next=` with the draft restored. Saving creates
      `/s/<token>`; recipients read the highlighted article and answer in
      place; the owner sees answers at `/shares/<token>`. Legacy
      `/shares/new?article=…&quote=…` redirects to `/articles/<slug>?study=1`.
      Old highlight bar / `CollabComposer` / `CollabResponses` removed.
      Browser-verified `.temp/check-study-flow.mjs` **25 pass / 0 fail**
      (selection popup, search, multi-select, draft, sign-in return, second
      highlight, link creation, recipient answers, owner sheet, inbox, legacy
      redirect, 0 errors).
- [x] **YouTube study set works on the player timeline.** `ShareSetComposer.tsx`
      adds a `TimelineTrack` rail under the player: drag scrubs/seeks, holding
      still for 460ms (or pen/touch pressure ≥0.85 over baseline, or right-click
      for mouse) opens a popup under the held spot with "＋ Attach question";
      that opens `VideoQuestionSheet` (reuses the study sheet) and commits a
      numbered marker at the rounded 0.1s timestamp. Markers reopen the picker
      to edit; quick drags only scrub; Escape/outside closes. No manual
      timestamp box, "Add moment at" input or range buttons in the normal flow;
      a manual time input is shown only as fallback when the player API fails.
      `BuilderPlayer` exposes seek/pause with retry-confirmed seeks and a 9s
      API fallback that recovers if YouTube's API loads late. Verified
      `.temp/check-video-timeline.mjs` **26 pass / 0 fail** on desktop + mobile
      (marker position, edit without duplicating, recipient page shows the
      moment + questions, touch press-and-hold works after scrolling the rail
      clear of the mobile tab bar, no overflow/errors).
- [x] **Club chat paper/ink/zest redesign** (`ClubChat.tsx`,
      `app/clubs/workspace.css`): search toolbar + All/Questions/Notes/Voice
      filters with counts; draft persistence (`pg:club-draft:<slug>`);
      Show more/less for long messages; reactions stored as
      `club_group:<slug>:react` events keyed by `{group,messageId,emoji}`,
      aggregated by GET with `mine`; POST `action:"react"` validates the message
      and `CLUB_REACTIONS` and toggles after a 60/min rate limit; quote jump
      with highlight flash; jump-to-latest chip; YouTube thumbnail previews on
      video attachments. Verified live
      `.temp/check-club-chat-live.mjs` **26 pass / 0 fail** (draft round-trip,
      long message, reaction persistence across reload, reply/quote-jump,
      YouTube thumbnail, search/filter counts, jump-to-latest, mobile 390px no
      overflow, 0 errors).
- [x] **Step UX terminal rule.** 3D `StepScene` no longer renders
      `.step-terminal`; terminal-style work belongs only to no-3D trails, now
      styled like Theresa's `feed.html` log inside `.ts-term` with `.ts-*`
      selectors kept for audits. `TrailSlide.tsx` + `app/feed-fit.css` +
      `components/StepScene.tsx`. Verified `.temp/check-feed-steps.mjs`: 3
      trails / 3 `.ts-term` / 0 `.step-terminal`, all 8 3D step scenes have no
      terminal, wrong-move red styling, trail completion, mobile no overflow,
      0 errors.
- [x] **Committed `e6a291b` — 2020–2024 coverage, Wrangler vars, authored step
      moves.** `scripts/apply-resource-2020-2024.mjs` imported 1,362 rows
      (1,200 single + 162 multi; 834 steps) across the 8 newer subjects;
      database totals now 6,640 questions / 280 topics (idempotent re-run skips
      all). `wrangler.jsonc` + `docs/cloudflare-setup.md` document runtime/config
      vars without secrets. `lib/step-moves.ts` holds authored transition moves.
      No source data exists for 2000–2019 in the newer subjects.
- [x] **Verification/build.** `npx tsc --noEmit` exit 0; production build
      (`next build`) exit 0 with the final timeline changes. Re-ran article,
      timeline, club-chat and feed-step browser suites on the built server — all
      passing.
- [ ] **Owner/live actions still open.** Complete a real Google OAuth consent;
      paste the Flutterwave webhook URL + matching `FLW_SECRET_HASH` and run one
      real transfer to confirm settlement/premium unlock. Local Wrangler CLI
      still needs Node ≥22.12 (machine has v21.1.0).

## 2026-12-30 — Dynamic account-number checkout + auth callback diagnostics

- [x] **One-time bank-transfer checkout.** `/pricing` (`CheckoutSection.tsx`)
      shows Term (₦1,500 / 3 months) and Season (₦3,000 / 6 months). Paying
      calls `POST /api/checkout/flutterwave`, which mints `pgva-<uuid>`, seeds
      the pending `payments` row (`method: "transfer"`), then requests a
      dynamic NGN virtual account (`POST /v3/virtual-account-numbers`,
      `is_permanent: false`, exact plan amount, `expires: "3600"`), falling
      back to `POST /v3/charges?type=bank_transfer` (PWBT). The account number,
      bank, exact amount, reference and 60-minute expiry render on `/pricing`;
      no hosted/PayPal/card checkout. `POST /api/checkout/flutterwave/verify`
      polls with Flutterwave while the shopper transfers.
- [x] **Signed webhook + exactly-once premium.** `POST /api/webhooks/flutterwave`
      checks `verif-hash` constant-time against `FLW_SECRET_HASH`, looks up our
      ledger row by `tx_ref`, re-verifies with Flutterwave (never trusts the
      body), requires `successful`, NGN and the exact plan amount, then
      `settlePayment` flips `pending → success` atomically and `grantPremium`
      extends from `max(now, premium_until)`. Webhook and polling share the
      same settlement; transient provider/ledger errors return retryable 5xx
      (`ledger_unavailable`, `settle_failed`, `verify_failed`, `verify_pending`)
      and checkout/verify responses are `no-store`. Optional server-only
      `FLUTTERWAVE_API_BASE` is only for local mock tests.
- [x] **Operator docs.** Exact webhook URL
      `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`
      plus dashboard steps (Settings → Webhooks, matching secret hash, tick
      `charge.completed`, retries) are in `docs/flutterwave-setup.md` and
      `docs/payments-auth-dashboard-setup.md`; README, `.env.example` and
      `docs/cloudflare-setup.md` updated. `.env.local` holds a live-mode
      `FLWSECK-…` key, so real transfers are real charges.
- [x] **Auth callback diagnostics + fragment fallback.** `/auth/callback` now
      reports `reason` (`access_denied`, `provider_error`, `missing_code`,
      `verifier_missing`, `expired`, `unavailable`, `code_exchange_failed`) and
      sanitized `detail` on `/login?error=auth`, falls back to per-flow
      `flowId` PKCE verifier slots when the legacy cookie is absent, and
      `AuthFragmentHandler` completes implicit `#access_token` /
      `#error` returns on `/login`. `LoginForm` shows reason-specific messages.
- [x] **Verification.** Latest production build exit 0. Local suites on port
      3100 with mock Flutterwave (never the live key):
      `.temp/verify-payments.mjs` **23 pass / 0 fail**;
      `.temp/verify-auth-diagnostics.mjs` **7 pass / 0 fail**;
      `.temp/verify-auth-hardening.mjs` **10 pass / 0 fail**;
      `.temp/verify-auth-fix.mjs` **6 pass / 0 fail**. Real Google consent and
      a live transfer still need a human; production live probes recorded
      after deploy.
- [ ] **Owner actions on live.** Paste the webhook URL + matching
      `FLW_SECRET_HASH` in Flutterwave → Settings → Webhooks, tick
      `charge.completed`, save; add/redeploy Worker secret
      `SUPABASE_SERVICE_ROLE_KEY` (or turn Supabase Confirm email OFF) so direct
      signup stops returning `503 admin_unavailable`; test one real transfer
      and click through Google consent once to confirm the final production
      path.

## 2026-12-30 — Auth hardening (redirect, cache, timeouts, rate limiting)

- [x] **Callback open-redirect + cache hardening.** `safeNext` parses `next`
      against the request origin and rejects backslash, protocol-relative and
      absolute targets (falling back to `/account`); callback responses are
      `Cache-Control: no-store`.
- [x] **Session/account reliability.** Middleware skips `/auth/callback` and
      `/api/auth/signup` so it cannot race the callback cookie or block the
      public bridge. `/api/me` is `no-store`, caps the profile lookup at 4s and
      returns the signed-in identity even if the profile query stalls.
      `AuthProvider` falls back to `/api/me` on non-missing auth errors;
      `AccountView` sign-out falls back to local sign-out after 4s.
- [x] **Signup bridge hardening.** `createUser`/profile upserts have timeouts,
      errors map to explicit codes (`signup_failed`, `signup_timeout`,
      `weak_password`, `rate_limited`), `LoginForm` handles each outcome
      without sticking; rate limiting uses `CF-Connecting-IP` (then
      `x-real-ip`/`x-forwarded-for`). `AUTH_AUTO_CONFIRM` removed from
      `.env.example` and code.
- [x] **Verification (local production build14, `next start -p 3000`).**
      `.temp/verify-auth-fix.mjs` **6 pass / 0 fail**;
      `.temp/verify-auth-hardening.mjs` **10 pass / 0 fail** (unsafe `next`
      targets rejected, safe `next` preserved, invalid PKCE `?code=` fails
      cleanly with no session cookie and `no-store`, token_hash callback →
      `/account` shows email and header hides Join free, sign-out clears
      session, signed-out `/api/me`, confirmed direct signup + duplicate 409,
      legacy unconfirmed confirm, email/password validation, CF-Connecting-IP
      rate-limit isolation). Real Google consent and a successful PKCE `?code=`
      exchange still need a human Google account; OAuth start + PKCE verifier
      and callback mechanics are covered.
- [ ] **Owner step for direct signup on live.** Supabase `/auth/v1/settings`
      reports `mailer_autoconfirm=false` (Confirm email still ON). Production
      direct email signup needs Worker secret `SUPABASE_SERVICE_ROLE_KEY` added
      and redeployed, or Confirm email turned OFF in Supabase Dashboard →
      Authentication → Providers → Email. Until then `/api/auth/signup` returns
      503 `admin_unavailable` on the Worker.

## 2026-12-30 — Theme, design & visual system guide

- [x] **Design/theme documentation.** Wrote `docs/theme-design-guide.md`
      (14 sections, ~1,240 lines) covering the paper/ink theme, tokens,
      typography, layout and chrome, core components, every current surface
      (home, auth, practice/construct, feed, videos/cinema, music, Mirror,
      study sets/share, LiveDoc, Clubs/Literature, progress/recap/admin,
      pricing, search/pathfinder/sims/beat), motion/sound, responsive and
      accessibility rules, copy voice, known inconsistencies, an
      implementation brief and a 60s/30s/15s/6s video brief. Values were read
      from `globals.css`, scoped stylesheets and components; proposed items are
      labelled separately.

## 2026-12-29 — Auth callback session fix + direct email/password sign-in

- [x] **Auth callback session.** `/auth/callback` now collects Supabase's
      outgoing cookies and sets them directly on the redirect response so the
      session is guaranteed on the next request. Middleware forwards a bare
      Site URL fallback (`/?code=...`, `?token_hash=&type=...`,
      `?error_code=...`) to `/auth/callback?next=/account`, so a Google/email
      redirect that lands on `/` still exchanges the code. `/login?error=auth`
      shows a clear expired-link message.
- [x] **Account page no longer hangs after login.** `/api/me` returns the
      signed-in email; `AccountView` renders the account from `/api/me` first
      and loads practice stats + monthly recap independently with timeouts, so
      a slow Supabase REST query cannot leave `/account` stuck on "Loading…".
- [x] **Email/password direct sign-in, no email code.** `/api/auth/signup` no
      longer depends on `AUTH_AUTO_CONFIRM`; it creates already-confirmed users
      with the service-role key and confirms legacy unconfirmed accounts so
      sign-in can retry immediately. `LoginForm` removes the magic-link /
      confirmation / resend UI; the `signUp` fallback signs in directly when
      Supabase "Confirm email" is off, and first password sign-in also confirms
      a legacy unconfirmed account before retrying.
- [x] **Verification.** `npx tsc --noEmit` exit 0; `npm run build` exit 0
      (build13); local production harness `.temp/verify-auth-fix.mjs` **6/6**:
      no email-code UI, direct signup + `/account` email shown, existing
      unconfirmed account confirmed + signed in, token_hash callback to
      `/account` shows email, root `/?code=` -> `/auth/callback` ->
      `/login?error=auth`, Google OAuth start has PKCE verifier +
      `/auth/callback?next=/account`.
- [ ] **Owner step for direct signup on live.** Live Worker still lacks
      `SUPABASE_SERVICE_ROLE_KEY`; until it is added, turn **Confirm email OFF**
      in Supabase Dashboard -> Authentication -> Providers (labelled
      Sign In / Providers in newer builds) -> Email -> Save so the fallback
      signs users in directly.

## 2026-12-26/28 — Literature, Clubs workspace, fit and Flutterwave payments

- [x] **Literature book of the year.** `/literature` shelf plus reader
      (`/literature/[slug]`), chapter notes, checkpoint questions and reading
      circles backed by `lib/literature-data.ts` snapshot cache with fallback.
      Current 2027 set text *Wounds to Wings* and archive *The Life Changer*
      (2022–2025) render live-tested. No later-year text or papers are invented
      where no official source exists.
- [x] **Clubs redesign.** `/clubs` prompt→club home (8 examples, 280 topic
      rooms / 5,277 questions directory with search/show-all, literature cards).
      Stateless goal slugs `goal--<words>--<hash>` via `/api/clubs/create`
      (400 `prompt_too_generic`, 422 `no_match`, optional best-effort
      `prompt_clubs`). Goal and topic rooms share one two-sided workspace
      (`ClubWorkspace`): regular snap-scroll `ClubFeed` + WhatsApp-style
      `ClubChat`, Chat ↔ Feed tab (`?tab=chat`, `?q=`/`?x=` deep links). Guest
      chat explains sign-in/sign-up before auth with no doomed POSTs (401/403);
      no answer leak from public/tag responses. Chat covers replies, notes,
      voice notes, question/simulation/role-play/walk-through/3D attachments
      (4 max), tagging, leaderboard, video links and feed→chat sharing.
- [x] **Feed/API hardening.** `/api/feed` cache/hydration/completeness
      filtering; `/api/clubs/group` GET goal+topic hydration via
      `getCompleteQuestions`, POST rebuild/message/extras validation and caps
      (`MAX_PAYLOAD=700_000` → 413). Static extras audit: 12 trails/49
      stages/147 options, 5 role-plays/32 nodes/18 outcomes, 2 reactions/10
      stages, 6 sim labs, 0 issues
      (`docs/verification/static-extras-audit-2026-12-27.*`). Question kinds
      vary across single, fill-in blanks and multi-step.
- [x] **Fit + layout.** Desktop ≥900px multi-step splits stage/visual left and
      step choices/earned options right (`QuestionView compact`); built/locked
      compact state folds the stage to a 48px outline strip; ≤899px stacked
      with short-phone density rules in `app/feed-fit.css`. Multi-step
      click-through m390/s320/d1280: open→built→answered bodyScroll 0,
      cardBottomInView true, no rail/caption hit. `measure-fit`: all 13 goal
      slides fit at 390/320/1280 with overflowX 0 and no inner scrolling; 320
      blanks card 415px vs body 419px.
- [x] **Flutterwave bank-transfer payments + auth callback.** `lib/plans.ts`
      Term ₦1,500/3 months and Season ₦3,000/6 months (legacy ₦750/6 months
      still settleable). `POST /api/checkout/flutterwave` creates a pending
      ledger row and Flutterwave hosted payment (`payment_options`
      `banktransfer` or `card,banktransfer`); verify route checks ownership +
      Flutterwave verify; `POST /api/webhooks/flutterwave` checks `verif-hash`
      constant-time, handles `charge.completed` + successful in NGN for known
      amounts, settles once (`pending→success`) then `grantPremium` (stacks
      from later of now/existing `premium_until`, releases claim on failure).
      `/pricing/success` polls and retries transient errors. `/auth/callback`
      supports PKCE `?code=` and `?token_hash=&type=`, sanitises `next`,
      redirects `/account` or `/login?error=auth`. Operator guide
      `docs/payments-auth-dashboard-setup.md`; stale ₦750 copy fixed in
      docs/README/comments.
- [x] **Verification (build11, local production server).** Build exit 0;
      premium settle-once unit test 28/28 (amounts, months, legacy, stacking,
      missing row, profile-write failure rollback + retry, concurrent settle,
      hash cases, unconfigured env); payments/auth/webhook route checks 22
      pass / 0 warn / 0 fail; Clubs home harness 24/24; signed-in chat harness
      50/50 (messages, replies, notes, voice, attachments/cap, tags, share,
      errors, mobile, deep links); workspace inspect goal/topic desktop/390/320
      all fit, rail/caption no overlap, 0 console errors, guest 0 POSTs.
      Regression `verify-app` feed/docs/rest: **264 pass / 0 fail**, 22 route
      visits clean, LiveDocs **50/50**, `/steps` 307 → `/feed`, `/api/feed` 21
      mixed items (4/4 complete questions + trails, role-plays, reactions,
      sims, videos, articles).
- [x] **Live audit after Cloudflare deploy (`0d36f1d`, 2026-12-28).** New
      `/clubs` home (8 examples, 24 of 280 rooms, 5,277 questions, 2027
      *Wounds to Wings* + *The Life Changer* cards); goal room feed (13 slides,
      10 questions) and topic room (25 slides) render; guest chat disabled with
      zero POSTs; `/feed` 20 snap sections incl. trail + reaction; `/steps` →
      `/feed`; `/literature` shelf + both readers; `/pricing` shows ₦1,500 /
      ₦3,000 + Bank transfer; `/auth/callback` → `/login?error=auth`; LiveDocs
      50/50; `livedoc-v2.html` 404; `/api/feed` 21 mixed items (4/4 complete
      questions); `/api/clubs/groups` 280/5,277 db; `/api/clubs/group` goal +
      topic complete; `/api/clubs/create` 400 generic / 422 nonsense / 200 same
      slug; mobile 390 + 320 fit clean; 0 page/console errors. Desktop/API
      sweep 43/43 non-mobile checks (two mobile gates hit a local connection
      drop in that run) + separate mobile sweep 8/8. Degraded until owner
      secrets: checkout + webhook return 503 `not_configured`, verify 503, chat
      shows "Live chat isn't connected on this deployment yet"
      (`socialUnavailable: true`) because the Worker lacks
      `SUPABASE_SERVICE_ROLE_KEY` and Flutterwave keys/hash. Evidence:
      `docs/verification/live-audit-desktop-api-2026-12-28.json`,
      `live-audit-mobile-2026-12-28.json`, `live-livedocs-2026-12-28.json`,
      `live-*-2026-12-28.png`.
- [ ] **Owner side, still blocked live.** Set Supabase Auth Site URL +
      Redirect URLs + SMTP and remove `AUTH_AUTO_CONFIRM`; run
      `supabase/upgrade.sql` + `pricing-v2.sql` (+ optional
      `prompt-clubs.sql`); add Worker secrets `SUPABASE_SERVICE_ROLE_KEY`,
      `FLW_SECRET_KEY`, `FLW_SECRET_HASH` and build variable
      `NEXT_PUBLIC_APP_URL`; register the Flutterwave webhook, then verify a
      live test payment. `.env.local` holds a live-mode Flutterwave key, so
      test-mode checkout cannot be validated locally.

## 2026-12-22 — cinema layout and popup fix

- [x] **Cinema-only CSS scoped to active cinema.** `[data-cinema]` also matched
      `data-cinema="off"`, leaking cinema rules into the normal video page:
      the video frame collapsed, the companion stayed hidden, and the landscape
      split could not sit beside the video. All 14 selectors in
      `app/globals.css` now use `[data-cinema]:not([data-cinema="off"])`.
- [x] **Stale companion fetch guard.** `components/VideoStage.tsx` now
      invalidates pending sim/article fetches and drops the pane on close,
      100% video, enter and exit, so a late lookup cannot reopen a closed
      companion. The cinema segmented control routes through that helper.
- [x] **Verification.** `npx tsc --noEmit` exits 0. Playwright
      `.temp/audit-cinema-fix.mjs` **18 pass / 0 fail**: portrait normal video
      renders (336×189 frame) with companion below; rotating with the popup
      open and fresh landscape normal both switch to 60/40 beside (ratio
      0.600); rotated portrait and landscape cinema stay 60/40; 100% video
      drops the companion and 60/40 brings it back; no horizontal overflow or
      page errors. Hardened `.temp/verify-cinema.mjs` **43/43** (desktop,
      rotated portrait, landscape; no console errors). Screenshots:
      `docs/verification/cinema-fix-*-2026-12-22.png`. Production rebuilt and
      restarted.

## 2026-12-20/21 round — coverage, year flow, step feed & role-play, LiveDoc

- [x] **20 topics for every subject (no filler).** Authored 197 JAMB-relevant
      topics and 788 questions across all 14 subjects (`scripts/topics/*.mjs`,
      `scripts/apply-topics.mjs`) and read them back from Supabase. Live totals
      now 14 subjects, 280 topics, 5,263 questions (1,992 free; 349 multi-step,
      1,113 steps), 0 topics with zero questions. Snapshot:
      `supabase/topics-expansion-2026-12-20.sql`.
- [x] **Multi-step expansion, Government first.** Added 13 authored
      constructive questions (3–4 steps, two explained wrongs per step, keys
      rotated A–D) through `scripts/multistep/*.mjs` and
      `scripts/apply-multistep.mjs`: Government +4 (institutions, elections,
      federalism, constitution); English, Accounting, Economics, Geography,
      Civic, Commerce, CRS, Agric and Literature +1 each. Snapshot:
      `supabase/multistep-expansion-2026-12-21.sql`.
- [x] **Coverage proof refreshed.** `docs/coverage-2026-12-11.md` and
      `docs/coverage-2026-12-11.csv` (658 rows) regenerated from the live
      database at `2026-12-21T20:16:25Z`: 280 topics, 5,263 Qs, 1,992 free,
      349 multi, 1,113 steps, 31 articles, 51 videos, 6 sims, 0 empty topics.
      Years: core five 2000–2025 (26 each), Economics 2021–2025, eight newer
      subjects 2025 → 143 real subject×year combinations; nothing invented.
- [x] **Year → subject → start no longer bounces.** `/api/practice?counts=1`
      returns `yearsBySubject`; `components/PracticeApp.tsx` filters paper and
      mock year rails to years that actually hold questions, keeps or clears
      the selected year sensibly on subject switch, and an unavailable year
      shows an explicit `NO PAPER FOR {year}` slip with "Practise {subject} by
      topic →" and "Sit the {latest} paper →" actions. Mock rail is the union
      of chosen subjects' available years.
- [x] **`/steps` native Step feed (Theresa `feed.html` mechanics).**
      `lib/step-feed.ts`, `lib/step-feed-data.ts`, `components/steps/*`,
      `app/steps/page.tsx`: nine locked-order slides — complete-the-square
      equation trail, bumper-harvest role-play, bill-to-law timeline,
      tax-incidence role-play, cash-account ledger (rows fill with a live
      balance), essay integrity phases, veto-override role-play, national-income
      working rows, max-of-three algorithm. Wrong moves are explained and
      removed; only completed + current slides render; each slide has a score
      and finale; the wrap slide shows per-item scores, full trace log, copy,
      `.txt` download and restart. Native paper/ink/zest CSS appended to
      `app/globals.css`; nav + mobile More links under the `feed` flag.
- [x] **Role-play worlds with 3D stage.** `lib/roleplay-feed.ts`,
      `lib/roleplay-feed-scenarios.ts`, `components/steps/RoleplaySlide.tsx`,
      `components/RoleplayStage3D.tsx` (Three.js scene): protagonist centred,
      small background characters, other parties with own rules, agendas and
      meters, state-reactive prompts, protagonist/world reactions, per-party
      effects and a stated target outcome. Economics bumper harvest (subsidy /
      minimum price / maximum price → price range) and tax incidence (absorb /
      pass on / check elasticity → perfectly elastic market changes the next
      options), plus Government veto override (whip count, campaign, talks).
- [x] **Desktop phone-tab overlap fixed.** The phone tab bar was still showing
      at ≥640 px because the unlayered `.mobile-tabs { display: grid }` rule
      outranked Tailwind's layered `sm:hidden`, covering lower page chrome (the
      Playwright `/steps` audit caught it intercepting `.steps-next`). Restated
      `display: none` for `.mobile-tabs` and `.mobile-more-backdrop` at
      ≥640 px in `app/globals.css`.
- [x] **LiveDoc programme (REQ-016/033).** Native `/live-document` +
      `/live-document/[slug]` replace the raw `livedoc-v2.html` (deleted, never
      served); 50 genuine teaching docs across the 14 subjects
      (`lib/livedoc/docs/*.ts`); planner + deterministic rules oracle
      (`lib/livedoc/engine.ts`, `edits.ts`) with validated optional AI wording /
      typed edit interpretation (`app/api/live-document/ai/route.ts`);
      forward live numbers, settled structure, wet ink, ghosts, claim witnesses
      and prediction gates, pins, marks, absorbed sources and attachments.
      Validator passes 50/50; guide in `docs/live-document-guide.md`.
- [x] **Annotation question type deferred with a written spec.**
      `docs/prompt-2026-12-20.md` §6 records the drag hooks/tags onto an
      image/simulation/3D artifact question type (judged placement), confirms
      no earlier spec exists in the docs, and lists the open design items; not
      shipped because the live `questions_kind_check` constraint still gates
      new kinds.
- [x] **Desktop phone-tab regression check.** Added to `.temp/audit-steps.mjs`:
      tab bar hidden at 1280 px, visible at 390/320 px.
- [x] **Audit evidence + paper-bank resilience.** Playwright
      `.temp/audit-steps.mjs` 132 pass / 0 fail; Playwright
      `.temp/audit-year-flow.mjs` 62 pass / 0 fail with all 143/143
      subject×year papers opened (5,263 question sections rendered — the whole
      bank), the unavailable-year deep link and fallback actions, mock union
      rail and 390/320 fit, zero upstream retries, 500s, page or console
      errors. A 143-paper API probe found 140 OK and 3 transient upstream
      `fetch failed` responses (one 79s stall); `/api/practice` now wraps each
      Supabase read in up to three 9s-capped attempts with short backoff and
      the practice client waits up to 35s. Screenshots:
      `docs/verification/steps-feed-*-2026-12-21.png`,
      `year-flow-*-2026-12-21.png`.

## 2026-12-16 bug/feature round

- [x] **Practice papers on the eight newer subjects.** Added server route
      `app/api/practice/route.ts` (paginated reads, timeouts, explicit
      errors); `components/PracticeApp.tsx` boots from `/api/practice?counts=1`
      with Supabase fallback and retry. `scripts/smoke-subjects.mjs` passes 8/8
      UI click-through papers, 8/8 deep-link answered questions and 320/390 fit.
- [x] **Mobile modals.** Scrollable `.preview-body`, reachable X/cancel, fixed
      sheet/overlay CSS for ContentPreview, CollabComposer, More sheet, quiz
      overlay, feature player and Live Document settings. Verified 6/6
      ContentPreview checks and 20/20 `smoke-mobile` checks at 390/320.
- [x] **Cinema/companion rework.** Pure-video default → timed prompt above the
      frame → click opens 60/40 split with rich companion and X close; vertical
      mobile simulator beside video; landscape columns restored. 43/43 CDP
      checks at 1280×800, 390×844, 844×390.
- [x] **Projectile simulation rebuilt** as a target game with draggable cannon,
      sliders, Earth/Mars/Moon gravity, air resistance, predicted arc, trail,
      apex, vectors and hit/short/long scoring. (Focused browser check still
      open.)
- [x] **Live Document.** Supplied V2 reference served at `/live-document`;
      `/mirror` 307 redirects; nav/features/sitemap renamed. Verified 390/320/
      desktop, settings dialog and `?mock=1` writer. (Placement beside content
      and server persistence open.)
- [x] **Music catalogue replaced.** 43 supplied MP3s (30 classical, 13 jazz) in
      `public/music/`, `lib/music-catalog.ts`, single lazy `HTMLAudioElement`
      player, honest provenance docs. `scripts/smoke-music.mjs` M1–M10 passes.
- [x] **Recap AI + month switch.** Last month Wrapped framing, on-demand AI
      review grounded in aggregate metrics, rate limit, ledger fallback;
      premium/free/signed-out states verified. (Timezone boundary and
      fresh-account empty state still open.)
- [x] **Clubs simplified + chat.** Notebook clutter removed; signed-in chat per
      club via `events` ledger, premium gate, 500-char/10-per-min limits;
      send/reload and gate verified. (Reading windows/Literature content open.)
- [x] **Docs/evidence refreshed.** Master backlog status matrix, sections,
      verification log; `docs/request-log.md` entry; six screenshots in
      `docs/verification/`.

## Content wave - eight newer subjects (2026-12-13)

- [x] **Government (REQ-001/002).** 40 authored 2025 questions, eight on each
      of the five topics, ten per key, all free. Live read-back: 40 rows,
      topics 8/8/8/8/8, keys A/B/C/D 10 each. Provenance:
      `docs/authored-2025-government-literature.md`.
- [x] **Literature in English (REQ-013).** 40 authored 2025 questions across
      drama, poetry, prose, devices and African/oral literature. Live read-back:
      40 rows, topics 8/8/8/8/8, keys A/B/C/D 10 each. The notes and club are
      still not linked from the subject page.
- [x] **Accounting + Commerce (REQ-001/002).** 40 authored 2025 questions each,
      eight per topic, ten per key, all free. Live read-back: 40/40 rows, topic
      splits 8/8/8/8/8, key splits 10/10/10/10, no structural problems.
      Provenance: `docs/authored-2025-accounting-commerce.md`.
- [x] **Geography + CRS (REQ-001/002).** 40 authored 2025 questions each, eight
      per topic, ten per key, all free. Live read-back: 40/40 rows, topic splits
      8/8/8/8/8, key splits 10/10/10/10, no structural problems. Provenance:
      `docs/authored-2025-geography-crs.md`.
- [x] **Agric + Civic (REQ-001/002).** 40 authored 2025 questions each, eight
      per topic, ten per key, all free. Live read-back: 40/40 rows, topic splits
      8/8/8/8/8, key splits 10/10/10/10, no structural problems. Provenance:
      `docs/authored-2025-agric-civic.md`.
- [x] **Subject UI smoke.** Opened all eight new papers at 390x844 on the
      production build: 40 sections each, four options, an answer picked and
      the EXAMINER'S NOTE explanation shown. Practice list at 390x844 has no
      `SOON` badges and names all 14 subjects; `/` and `/practice` fit 320px.
      Script: `scripts/smoke-subjects.mjs`; screenshots:
      `docs/verification/subject-list-390-2026-12-15.png` and
      `docs/verification/subject-paper-government-390-2026-12-15.png`.
- [x] **Mobile horizontal overflow.** Removed horizontal overflow at 390x844
      and 320x640 on all ten core routes: footer links wrap
      (`app/layout.tsx`), the homepage equation scrolls inside its card
      (`app/page.tsx`) and the Advisor input has `min-w-0`
      (`components/AdvisorChat.tsx`). Reusable check:
      `scripts/smoke-mobile.mjs`.
- [x] **Coverage refresh.** Re-ran `scripts/coverage.mjs` after wave 4. The CSV
      and readable snapshot now show 4,462 questions, 1,191 free, 336
      multi-step and 1,064 steps across 14 subjects and 83 topics. No subject is
      empty. Three science topics still have no questions but do have connected
      content: `biology/systems`, `chemistry/acids-bases`, `physics/work-energy`.

## Curriculum scope (measured, not guessed)

Pulled live from Supabase (REST, 4,142 questions at the 2026-12-11 audit; the
live total is now 4,462 after waves 1-4):

- **Original subjects (6):** `physics`, `chemistry`, `biology`, `mathematics`,
  `english`, `economics`. Wave 1 added `government` (40) and `literature` (40);
  wave 2 added `accounting` (40) and `commerce` (40); wave 3 added `geography`
  (40) and `crs` (40); wave 4 added `agric` (40) and `civic` (40). All fourteen
  subjects are now non-empty; each newer subject has one 2025 paper.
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

## Expansion — content, worlds and study surfaces

- [x] Transition-based step moves: authored `step.wrong` then concrete
      derivations; no meta traps. `tsc` 0 after wiring `StepChoice`.
- [x] `lib/celebrate.ts`: reduced-motion-aware paper/ink burst, used by the
      bill-to-law and ledger worlds.
- [x] **Study ambience is opt-in, never autoplay.** A quiet offer appears on
      study/article/video/sim/pathfinder surfaces after the page settles; Play
      is the only way audio starts. Pause keeps the small player; “Not now” and
      close dismiss it for the session. The score is original procedural audio
      (no Spotify, no licensed track), varies by surface, remembers volume,
      ducks under an unmuted video, and suspends while the tab is hidden.
- [ ] Verify the ambience offer and player at 390×844 and desktop; check that
      it clears the mobile tab bar and does not cover a builder.
- [ ] `MomentLab` popup (Try/See/Why, artifacts, source strips) in
      `VideoStage` + `ContentPreview`, with landscape layouts.
- [ ] New subjects/topics: seed curriculum, questions, articles; wire the four
      new sims by slug; widen or work around `sims_kind_check`.
      - [x] Seed the eight extra subjects and their 40 topics into Supabase
            (`supabase/curriculum-v2.sql`); Practice now lists all 14 subjects
            and marks the eight without questions as "soon".
      - [ ] Author and verify past-paper questions for the eight new subjects;
            articles, sims and Stage3D families still follow.
- [ ] New Stage3D families for government, geography, accounting, agric, CRS
      and civic topics.
- [ ] Deterministic role-play engine (courtroom, market, constitution) and the
      ledger scenario with immediate/deferred/terminal feedback.
- [ ] Pathfinder course-combination verification, especially Accounting and
      Commerce.
- [ ] Ambient-music source/licence note stays in docs: this score is original
      browser synthesis, so no attribution is required.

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

## Incoming requests — newest at the bottom

The full trail (including standing briefs and past prompts) lives in
`docs/request-log.md`. Add each new prompt here and there before starting it.

- [ ] **REQ-009 — Video categories, tags and filters.** Group videos by subject
      (e.g. Economics), tag each with its topic, and let students filter/sort by
      topic and by exam-year relevance. Keep free/premium shelves and locked
      cards intact; add search and a topic filter that follows the subject.
      Detail: `docs/request-log.md` → REQ-009.
      - [x] Subject chips, topic tags on every card, topic filter that follows
            the subject, search, and curated/newest/A–Z/topic sort.
      - [x] `next build` passes with the filter UI (production build verified).
      - [ ] Exam-year relevance tags (needs authored or derived metadata; do
            not infer a year from a title).

- [ ] **REQ-010 — More uniqueness, detail and free-plan resources.** Stop the
      same sim/step pattern recurring across topics. Each authored world should
      have a distinct manipulation, readout and failure state; each multistep
      should use transitions native to its own subject, not one generic tile
      grammar. Add a richer free layer: more connected detail, related
      questions/sources and access to the authored labs that currently sit
      outside the seeded six. Detail: `docs/request-log.md` → REQ-010.
      - [x] Audit the 336 generated step-choice sets for repeated titles,
            repeated explanations and fallback tiles. Latest gate: 336
            questions / 1,064 steps, 1,063 unique choice sets, 0 fallbacks,
            0 duplicate title sets, 0 truncated tiles.
      - [ ] Give sims per-lab affordances/readouts instead of one shared shell.
      - [ ] Surface the four new sims (titration, contour, bill-to-law, ledger)
            in the free lab without waiting on the DB kind constraint.
      - [x] Add a free “go deeper” dossier to a question: topic rule, trap,
            drill, earned method, live sim/external lab and exact-topic videos.
      - [x] Per-sim lab card with three challenges, an exam-eye note and a
            completion state that survives the route.
      - [x] Video links accept `?subject=&topic=` so field-kit links land on the
            exact cut of the index.
      - [x] Pricing free-tier copy now names the field kit and lab cards.

- [ ] **REQ-011 — Economics macro world.** Goods market → IS, money market → LM,
      capital market, the transitions between them, circular flow of income,
      and small deterministic walking characters. Queue after REQ-010. Detail:
      `docs/request-log.md` → REQ-011.

- [ ] **REQ-012 — Premium iPad whiteboard + AI assistant.** Stylus/finger
      writing, sticky notes, placed problems, pin/thread connections, and a
      video-to-video popup. Last request; queue after REQ-011 and keep it away
      from deploy/payment verification. Detail: `docs/request-log.md` → REQ-012.

- [ ] **REQ-013 — Literature as a seeded subject.** Drama, poetry, prose,
      devices and African/oral tradition are already in `lib/curriculum.ts`;
      seed the rows and author questions/articles before wiring labs. If the
      word only meant “whiteboard for Literature”, fold it into REQ-012.
      - [x] Literature row and its five topics are seeded via
            `supabase/curriculum-v2.sql`; Practice lists it with a "soon" badge.
      - [ ] Author/verify Literature questions and articles before opening a
            paper. No placeholder questions are shipped.

- [ ] **REQ-014 — Visual maths labs (research-led).** The topics that cannot be
      understood from a static formula need visible constructions: Pythagoras,
      circle geometry, disc/shell integration, logarithms, projectile motion,
      and the other families the research identifies. Target up to 20 visual
      families and at least 10 concrete variants inside the first ones. Detail:
      `docs/request-log.md` → REQ-014.
      - [x] Research the JAMB/UTME visual-mathematics canon and rank the
            families by exam frequency × visual necessity.
            `docs/visual-maths-research.md`.
      - [x] First slice shipped: Pythagoras, logarithms, projectile variants,
            and disc vs shell as a matched pair.
      - [x] Reuse a lab only when the mathematical object visibly changes;
            no reskins with new labels.
      - [x] Add each lab to the free lab surface through `lib/local-labs.ts`
            while the live `sims_kind_check` blocks new kinds.
      - [ ] Next slice: circle theorems, coordinate geometry, unit
            circle/trig graphs, quadratic/discriminant, sequences, and
            Riemann sums/tangents — only where the object visibly changes.

- [ ] **REQ-015 — Make account creation a real, discoverable flow.** The
      signed-out product only leads with sign-in; the create-account action is
      a muted link below the form. Add a visible sign-in/create-account pair,
      a dedicated `/signup` route, a Create account action on the signed-out
      account page, and an actionable confirmation/resend state. Detail:
      `docs/request-log.md` → REQ-015.
      - [x] Add mode tabs to `LoginForm` and accept an initial mode.
      - [x] Add `app/signup/page.tsx` and link it from the account/feed/pricing
            entry points.
      - [x] Add resend-confirmation and clear "check your inbox" copy.
      - [x] Add the interim confirmed-signup bridge (`/api/auth/signup`) gated by
            `AUTH_AUTO_CONFIRM=1`, because Supabase Auth Site URL still points at
            localhost and the confirmation link cannot reach the deployment.
      - [ ] Set `AUTH_AUTO_CONFIRM=1` in Cloudflare secrets for the interim, then
            configure Supabase Site URL / redirect allow-list / SMTP and remove it.
      - [x] Smoke-test a fresh sign-up through the interim bridge → immediate
            session → `/account` (2026-12-06; account page showed the new email,
            Free plan and Sign out, no console errors). Sign-in with the new
            account, sign-out, and the signed-in/signed-out More menu also pass.
      - [x] Hide the signed-out "Join free" / "Create account" chrome after
            sign-in (`AuthProvider` + `AuthLinks`, mobile More menu included).

- [ ] **REQ-016 — Mirror (working name): a living document where text and
      artifact stay true.** Four surfaces: semantic-zoom imports (Pulls),
      user-drawn anchors (Tethers), an artifact ↔ prose loop (Subject/Readout),
      and an AI emphasis/salience loop (Marks). Editing the artifact rewrites
      the prose; editing the prose is a claim the artifact checks, not a silent
      command. Applied to Past Graph: article ↔ sim, question-term tethers to
      sim parts/video moments, and student marks feeding targeted help. Detail:
      `docs/request-log.md` → REQ-016.
      - [x] Research the learning-science evidence and interaction precedents;
            `docs/mirror-research.md` now maps 18 evidence claims, the precise
            sync rules and a four-condition prototype plan.
      - [ ] Prototype the loop on one JAMB sim (recommended: projectile) before
            anchors, imports or the AI layer.
      - [ ] Add predict-then-edit so the rewrite cannot create an illusion of
            understanding.
      - [ ] Treat prose edits as claims with an explicit pass/fail state; settle
            rewrites after the interaction pauses.
      - [ ] Add Tethers only after the loop is proven; then Pulls; then Marks.
      - [ ] Keep AI marks sparse, phrased as guesses, and contestable by a
            quick check; never show raw attention weights as explanations.

- [ ] **REQ-017 — Multi-step learning + Theresa-style linear sequencer.** Treat
      each problem as an autoregressive sequence of concrete domain moves: the
      AI proposes candidate moves, the learner samples one per step, and a
      wrong move blocks progress or carries them to a visibly wrong artifact.
      Show every selected step. Favour 3D, keep 2D where clearer. Add more
      linear step systems in the style of
      `C:\Users\Ramadan\Desktop\Theresa\ui\feed.html`. Remove the Beat My Path
      challenge card from single-step questions (the step/move portion has no
      meaning there). Detail: `docs/request-log.md` → REQ-017.
      - [x] Gate the Beat My Path share card to multi-step questions and make
            the challenge count wrong step moves as well as wrong final picks.
      - [x] Theresa-style path trace shipped in `StepScene`: the solved card
            lists every selected step in order, with its artifact and working,
            instead of showing only the final answer. Applies to every
            multi-step construction.
      - [x] First authored-move audit: the 2025 AP construction now carries six
            concrete wrong transitions in `questions.steps` (two per step),
            documented in `supabase/req017-authored-wrongs.sql`.
      - [ ] Continue the audit across the other 335 step sets; author one essay
            construction (English currently has zero multi-step questions) and
            reduce the remaining generic derivations.

- [ ] **REQ-018 - JEV research and integration.** Research JEV documentation
      (name is intentional), confirm free Vercel-credit limits, then use it for
      feed ranking, decision selection, and deterministic role-play/simulation
      characters. Keep a no-JEV fallback. Detail: `docs/request-log.md` →
      REQ-018.
      - [x] Research done: JEV is TypeSafe AI's System One model (`POST
            /v1/systemone`), $0.042/Mtok input with free output, no documented
            free tier and no Vercel-credit bridge. Written up in
            `docs/jev-research.md` with a pinned model, cache, seeded sampling
            and fallback plan.
      - [ ] Add the server adapter + response cache, then wire feed ranking
            behind `JEV_ENABLED=1` (needs an API key and spend cap).

- [ ] **REQ-019 - Mobile video 60/40 + landscape.** Landscape/full-screen
      playback; video ~60% width with related information ~40%; pause on
      intercept questions, resume after answering, and return to the exact
      section/timestamp. Detail: `docs/request-log.md` → REQ-019.
      - [x] Watcher default split is now 60/40; portrait still stacks the
            companion below the player.
      - [x] Intercept quizzes pause the player and resume only after an answer
            is followed by "Back to the video"/"Keep watching"; both verdicts
            offer a review jump to the section timestamp.
      - [x] Full-screen shell keeps the route, overlays and current second;
            an explicit exit control stays visible inside full screen.
      - [ ] Verify on a rotated phone at 390×844 / 844×390 once the dev server
            and YouTube embed are reachable.

- [ ] **REQ-020 — Collaboration with timestamp/highlight questions.** Preview
      an article or YouTube link, attach questions to a timestamp or
      highlighted section, share with a teacher/peer, and aggregate every
      respondent's answers on return. Detail: `docs/request-log.md` → REQ-020.
      - [x] Stable `/ask/<token>` links open the exact video second or article
            highlight, with the attached questions beside it.
      - [x] Share sheet previews source, anchor, note, recipient and questions
            before creating the link; up to three same-topic free questions.
      - [x] Anonymous recipients answer by display name; grading happens on the
            server and the answer key never ships with the share.
      - [x] Owner inbox groups answers by question and respondent, and marks
            unanswered questions honestly. Data lives in `events` for now;
            `docs/collaboration.md`.
      - [ ] Browser-check the share sheet, `/ask` recipient flow and owner inbox
            at 390×844 and desktop.

- [ ] **REQ-021 — Backlog activity + premium monthly recap.** Record attempts,
      step choices, sims, videos, articles, time and outcomes; use the Backlog
      for feed personalization; build a Wrapped-style premium recap from real
      activity, including subject improvement. Detail: `docs/request-log.md` →
      REQ-021.
      - [x] Activity ledger, client beacon, feed affinity signals and
            `/api/backlog` recap/progress payloads.
      - [x] Premium `RecapApp` at `/recap`, recap card on the account page.
      - [ ] Browser-check the recap at 390×844 and desktop.

- [ ] **REQ-022 — Clubs, Literature summaries, 6-month graph.** Book/article
      clubs with shared reading windows and section questions; licence-checked
      summaries for the current Literature set text; post-JAMB/6-month
      performance graph. Detail: `docs/request-log.md` → REQ-022.
      - [x] `lib/clubs.ts` catalogue (5 clubs, windows, prompts, checkpoints),
            `/clubs` and `/clubs/[slug]` surfaces.
      - [x] Preview-aware article/literature reader, saved reading progress and
            checkpoint deck.
      - [x] `ProgressApp` and `/progress`: overall accuracy line, subject
            selector, six-month subject movement, April JAMB marker and honest
            gaps.
      - [x] Annotations (REQ-026): select-to-highlight and margin notes stored
            on device.
      - [x] Current 2027 set text published: *Wounds to Wings* notes and a
            seven-checkpoint reading circle; *The Life Changer* kept as a
            2022–2025 archive.
      - [x] TypeScript and live-route pass: `/clubs`, both literature circles,
            `/progress` and `/recap` return 200; the 2027 club payload carries
            all seven checkpoints. A phone layout pass is still worth doing.
      - [ ] Seed/verify the live Literature rows if the subject is promoted
            beyond the club surface.

- [x] **REQ-025 — Literature summary for the 2026/2027 JAMB set text.**
      Confirmed the 2027 prescribed text as *Wounds to Wings: A Journey of
      Reclamation and Rise* by Samuel Adekoya, then updated the licence-safe
      notes and club copy together. Detail: `docs/request-log.md` → REQ-025.
      - [x] Set text confirmed for 2027; The Lekki Headmaster is the outgoing
            2025–2026 text and The Life Changer remains the 2022–2025 archive.
      - [x] Updated `lib/literature.ts` + `lib/clubs.ts` season labels, notes,
            eleven-chapter study sections and the exam-fact list.
      - [x] Recorded the source URLs and date checked in the request log; the
            page also tells learners to match the printed CBT-centre copy.

- [x] **REQ-027 — Symbolic role-play engine (JS/TS).** Deterministic world
      facts, meters, actor agendas, preconditions/effects and utility-scored
      decisions with visible reasons; no LLM dependency. Two integrations:
      a committee room (Government) and a policy room (Economics) on the civic
      shelf. Detail: `docs/request-log.md` → REQ-027,
      `docs/roleplay-engine.md`.
      - [x] `lib/roleplay.ts`: pure engine with conditions, effects, scored
            actions, vetoes, deterministic hash tie-breaks, typed traces and a
            shared `takeTurn` with scenario-owned `npcOrder`.
      - [x] `lib/roleplay-scenarios/committee-room.ts` and
            `lib/roleplay-scenarios/policy-room.ts`: authored worlds with
            player and NPC moves, gates and vetoes.
      - [x] `components/sims/RoleplayRoom.tsx` with thin committee/policy
            wrappers: meters, action table, room response, path log, replay.
      - [x] Register both labs and verify determinism, replay and TypeScript.
      - [x] Node harness passes both worlds: winning paths, blocked decision,
            day-limit loss, vetoes and replay equality.
      - [x] `node_modules\typescript\bin\tsc --noEmit -p tsconfig.json` exits 0.

- [ ] **REQ-026 — Reading annotations.** Select any sentence in a club or
      Literature reading surface to highlight it or leave a margin note; list,
      jump and remove from a device-local margin-notes panel. Detail:
      `docs/request-log.md` → REQ-026.
      - [x] `components/ReadingAnnotations.tsx` with CSS Custom Highlight API,
            offset/prefix re-anchoring and device-local storage.
      - [x] Wired into the club/literature reader; club notebook retained.
      - [ ] Verify on a phone: selection toolbar stays on-screen, notes survive
            reload, no DOM/text mutation.

- [ ] **REQ-023 — Admin panel + premium expansion.** Build the admin surface,
      promote the user's admin account to premium/full access, and move more
      content/features behind premium without breaking free access, Flutterwave
      settle-once, or the slug allowlist. Detail: `docs/request-log.md` → REQ-023.
      - [x] `app/admin/page.tsx`, `components/AdminApp.tsx` and `/api/admin`:
            archive counts, user lookup, grant/revoke premium, one-question
            shelf move and recent audit rows.
      - [x] Every admin write appends `events.kind = "admin_action"`; no
            migration and no client-side service key.
      - [x] Admin accounts inherit premium from the environment allowlist; the
            panel also writes a durable ten-year premium row on demand.
      - [x] Premium shelf expanded with four articles, eight videos and the
            market-equilibrium sim; pricing names clubs, recap and progress.
      - [x] Admin CSS appended and `npx tsc --noEmit` passes. The live database
            contains all four articles, eight videos and both advanced sims.
      - [x] Unauthenticated `/admin` redirects to sign-in and `/api/admin`
            returns 401; no archive data leaks before the allowlist check.
      - [ ] Add the owner's actual email/user ID to `ADMIN_EMAILS` /
            `ADMIN_USER_IDS` in the running environment, then confirm `/admin`
            opens and the self-grant writes a `profiles` row.

- [ ] **REQ-024 - Ambient library (~20 tracks).** Focus/flow/energy tags;
      open-source/public-domain scores converted to code or synthesized
      locally; no unlicensed YouTube audio; playback stays strictly opt-in.
      Detail: `docs/request-log.md` → REQ-024.
      - [x] Twenty original procedural room scores tagged focus/flow/energy,
            with a scan-friendly library picker and persisted choice.
      - [x] Licence record in `docs/ambience-tracks.md`: no streamed/sampled
            audio, so there is no third-party track licence to clear.
      - [ ] Spot-check the picker on a phone and confirm the engine still ducks
            under unmuted video and stops while the tab is hidden.

## Current batch — REQ-028+ (2026-12-10)

The scored order and grind contract live in `docs/priority-matrix.md`.

- [x] **REQ-028 — scored priority + grind scope.** Every remaining request is
      scored on demand, launch value and executability; each has an acceptance
      test and a stop condition.
- [x] **REQ-035 — two-tier pricing.** ₦1,500 / 3 months and ₦3,000 / 6 months
      from one plan catalogue across pricing, checkout, verify, webhooks,
      grants and claims.
      - [x] Plan catalogue, pricing UI, checkout/verify, webhooks, claims and
            grants all derive amount and months from `lib/plans.ts`.
      - [ ] Run `supabase/pricing-v2.sql` so manual transfer claims accept the
            widened amounts, then verify a live Flutterwave payment.
- [x] **REQ-029 — admin growth + feature bar.** Real signup/active/attempt/
      accuracy/revenue series, charts, and a toggle for every feature with an
      append-only audit record.
      - [x] `/admin` growth console, 30-day series, funnel, event mix and recent
            activity; revenue and pending counts read real payment rows.
      - [x] Feature registry with grouped toggles; `feature_flag` events are
            append-only and the latest record wins.
      - [ ] Add the owner's email/user ID to `ADMIN_EMAILS` / `ADMIN_USER_IDS`
            in the deployed environment to open `/admin` outside the database
            premium flag.
- [x] **REQ-030 — homepage feature-video rail.** Latest walkthrough, horizontal
      archive, honest empty state, admin attach form.
      - [x] Hero + horizontal archive with in-page modal and honest empty
            state; admin attach/remove writes `feature_video` events.
      - [ ] Attach the first real walkthrough once one exists; no placeholder
            thumbnail or fabricated embed is shipped.
- [x] **REQ-031 — web-controlled cinema.** CSS 90° landscape stage, flip,
      100% video, 60/40 companion, exit and scroll-lock; no orientation API.
      - [x] Fixed rotated stage, flip side, Esc/F controls, scroll lock and
            exact inline-style restore; 100% and 60/40 modes.
- [x] **REQ-032 — real music library.** Public-domain classical themes,
      jazz/ragtime studies and deep-work moods with licence metadata.
      - [x] 40 locally synthesized tracks: 20 rooms, 10 public-domain
            classical themes, 5 ragtime/early-jazz studies and 5 deep-work
            moods, grouped picker and persisted choice.
- [x] **REQ-033 — Mirror core.** Artifact ↔ readout, claim check, prediction
      gate, Wikipedia pull that changes context, circle anchors with a portal
      line and persistent underline, provenance graph.
      - [x] `/mirror` prototype with deterministic readout, changed-word
            highlighting, claim checking, live Wikipedia pulls, persistent
            circle anchors/portals, connector line and provenance graph.
- [x] **REQ-034 — external YouTube collaboration.** Paste link, preview,
      attach questions, send, recipient answers, owner inbox.
      - [x] `/share` composer validates YouTube hosts/ids, previews the embed,
            attaches free-shelf questions and returns a stable `/ask/<token>`
            link; recipient answers stay anonymous.
- [x] **REQ-036 — USL/JEV role-play adapter.** Research the real API, wire a
      key-gated ranker with deterministic fallback; do not invent keys.
      - [x] Server-only adapter with generic/JEV/USL env resolution, timeout,
            response normalisation and authored-order fallback; `/api/roleplay/rank`
            returns `enabled:false` with no keys and the board keeps working.
      - [ ] Provider keys/adapter URL remain owner-supplied; JEV/USL could not
            be confirmed and no key was invented.
- [x] **REQ-037 — monthly Wrapped moment.** Reuse the existing backlog recap,
      surface the completed month on the account/home, keep the data honest and
      the full card premium. Score 4.40; do this before the lower-ranked labs.
      - [x] Completed-month totals, top subject, delta and active days in
            `/api/backlog`; `/recap?month=YYYY-MM` opens the same six-month
            window and account card stamps a fresh month.
      - [x] Free learners see the card and a truthful premium note; the full
            Wrapped remains gated.

## Wave — trust repairs, Music Room and Share v2 (2026-12-12)

- [x] **Ledger consequences (REQ-004).** `LedgerSim` now has continue, defer and
      terminal paths, live trial balance, correcting entries, deferred
      depreciation restatement and reset from any state. Browser-verified all
      three paths plus double-click and mid-entry reset; no console errors.
- [x] **Pathfinder registry + audit (REQ-005).** Canonical 14-subject registry,
      conservative aliases, unmapped-name warnings, four-subject mock preview
      and source status. `scripts/check-combos.mjs`: 34 rows, 0 structural
      problems, 4 honestly flagged. Official brochure provenance still pending.
- [x] **Coverage export (REQ-001).** `scripts/coverage.mjs` and
      `docs/coverage-2026-12-11.csv` (461 data rows) plus readable
      `docs/coverage-2026-12-11.md`; reports zero-question subjects and
      40 topics with no connected content.
- [x] **`/sims` stability.** `OhmSim` non-finite/out-of-range `getPointAt`
      crash fixed; every local lab wrapped in `LabBoundary`;
      `npm run smoke:sims` passes 15 cards (9 local) with no page error.
- [x] **Music Room (REQ-024/032).** `/music`, 40 tracks, shared Web Audio store,
      shared player state, feature flag, footer/nav/mobile links, sitemap entry
      and a no-JS note. `npm run smoke:music` passes M1–M10 in a fresh headless
      profile at 390×844 and 1280×900, including flag-off link removal,
      keyboard filters, one AudioContext and no console warnings. Screenshots
      in `docs/verification/music-*.png`.
- [x] **Share v2 (REQ-020/034).** `/shares`, `/shares/new`, `/s/[token]`,
      `/shares/[token]`, multi-anchor article/video composer, recipient answers,
      owner inbox and close/reopen. Article and video create + recipient +
      persistence + owner sheet verified on the production build. YouTube mount
      crash fixed (`removeChild` from API-replaced host) and re-tested: 2/2
      answers survived reload; owner sheet showed 2/2 correct. Completed in the
      2027-01-02 product wave (perspective wall, shared/private visibility,
      multi-respondent answers, dedicated article builder; see top section).
      Remaining nice-to-haves: CSV export, account card and rate limits.

## Later — video-to-video sections

- [ ] Wire the existing `content_connections` video→video section through
      `/api/connections` into `ContentPreview`/`VideoStage`. This is now part
      of REQ-012, not a disconnected nice-to-have.
