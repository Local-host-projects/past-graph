# Collaboration — shared questions on a moment

> **Status:** v1 single-anchor shares are still live at `/ask/<token>`. The
> multi-anchor **v2** study set is built at `/shares`, `/shares/new` and
> `/s/<token>`; its full specification lives in
> `docs/master-backlog-2026-12-11.md` §3–5. V2 is additive: v1 records and
> links keep working. As of 2027-01-01, creation happens **in place** on the
> article and on the video timeline (see below); legacy `/shares/new` links
> redirect to the in-place composers.

## V2 in one paragraph

A v2 **study set** has one owner, one source (article or video) and up to 12
anchors. An article anchor is a quote, section or heading; a video anchor is a
timestamp or a range. Each anchor carries up to five free-shelf questions, with
30 questions across the set. The owner sends one `/s/<token>` link; a recipient
without an account enters a display name, answers in place and can revise. The
owner answer sheet at `/shares/<token>` groups answers by anchor and by person,
and can close or reopen collection. The working store is the existing
service-role `events` ledger; `supabase/collab-v2.sql` is ready for a later
indexed migration.

## In-place creation (2027-01-01)

**Article.** Open `/articles/<slug>` and select prose. A small "Ask a question"
popup appears over the selection; choosing it opens the searchable free-shelf
question picker for that article's topic (1–5 per highlight, up to the v2
limits). Attached questions render as a highlight on the passage with a
numbered edit chip; the bottom `.study-dock` shows totals and Save & share.
Repeat over several passages. Signed-out drafts are kept in
`localStorage` under `pg_study_draft_<slug>` and restored after signing in via
`?next=`. Saving creates the same `/s/<token>` link as before; recipients see
the highlighted prose and answer per anchor, and the owner sees answers and
respondents at `/shares/<token>`.

**Video.** Open `/shares/new?video=<id>` (free videos). Under the player is a
timeline rail: drag to scrub/seek; press and hold (460ms mouse/touch, pen or
touch pressure ≥0.85, or right-click) to open the "＋ Attach question" popup
under that spot; pick questions in the sheet to create a numbered marker at
that timestamp. Click a marker to edit its questions. No manual timestamp box
or range buttons are needed in the normal flow; if the YouTube player API is
unavailable a manual time field appears as a fallback so a set can still be
built. Sharing creates `/s/<token>`; recipients get the same video player with
the moments and questions alongside.

## V1 — what still ships

REQ-020 turns any free video moment or article passage into a small,
answerable question set.

## What the learner sees

1. On a video, **Ask a question here** freezes the current second and opens the
   share sheet. On an article, **Ask about this article** uses the current
   section; selecting prose shows **Ask about this highlight** and anchors the
   share to that exact quote.
2. The sheet previews the source, timestamp/section, note and recipient before
   anything is created. Up to three free-shelf questions from the same topic can
   be attached.
3. The created link is stable: `/ask/<token>`. It opens the YouTube player at
   the section start, or the article excerpt around the highlight, with the
   questions beside it.
4. A recipient needs no account. They enter a display name and answer; each
   answer is graded server-side and explained. They can revise an answer.
5. Back on the source page, the owner sees **Your shared questions**, grouped
   first by question and then by respondent. Questions nobody answered say
   exactly that; they are never rendered as if answered.

## Storage without a migration

Shares and responses live in the existing append-only `events` ledger:

| kind | `ref` |
|------|-------|
| `collab_share` | JSON `CollabShare` (token, owner, source, anchor, question ids) |
| `collab_response` | JSON `CollabResponse` (token, question, picked, correct, name, respondent key) |

Why: the live schema is managed through the Supabase SQL editor, and the app
must not depend on a DDL step that has not run. `events` already models
"who did what, when"; the share/response payload is self-describing JSON.
Token lookups use a 32-hex token plus a PostgREST `like` filter. Reads for a
token go through the service role; recipients never receive the answer key with
the share. Grading reads `questions.answer` on the server only.

If the ledger is later promoted to a dedicated table, the wire types in
`lib/collab.ts` stay the contract.

## Privacy and entitlements

- A share stores a display name derived from the owner's email local part, not
  the email address.
- Respondents are grouped by a random browser key, so one person revising an
  answer replaces their earlier row in the owner's view.
- Only free-shelf questions can be attached. The share sheet is hidden on
  premium videos/articles, and `/api/collab?token=` still gates a premium
  source for a free viewer.
- No answer is marked correct or wrong on the recipient page until the server
  has stored it.
