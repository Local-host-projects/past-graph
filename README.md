# Past Graph

Every JAMB/UTME year 2000–2026 — past questions plus clearly-labelled original Past Graph
practice sets — threaded into articles, live simulations and timestamped YouTube pop-ups.
Full-screen reel practice, constructive multi-step questions, a 400-mark era-accurate
assessment, and a Pathfinder advisor.

## Stack

Next.js 15 (App Router) · Cloudflare Workers via OpenNext · Tailwind v4 · Supabase (Postgres + Auth + RLS) · Flutterwave (Paystack fallback) · Gemini (Google Generative Language API) · KaTeX · canvas sims

## Run locally

Node **22.12+** is required for the Cloudflare toolchain.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

Deploy/preview in the Workers runtime:

```bash
npm run preview # build + serve on http://localhost:8787
npm run deploy  # build + deploy (WSL/Linux recommended on Windows)
```

Full deploy runbook: [`docs/cloudflare-setup.md`](docs/cloudflare-setup.md).

## Supabase setup (SQL editor, in this order)

1. `supabase/schema.sql` — tables, RLS, `questions.is_free` (generated: `year >= 2021`)
2. `supabase/seed.sql` — subjects, topics, sims, articles, videos, annotations, JAMB combos
3. `supabase/curriculum-v2.sql` — the eight extra subjects and 40 topics (upsert, safe to rerun)
4. `supabase/seed_questions.sql` — the question bank (30 per year per subject, era-marked)
5. `supabase/upgrade.sql` — payments ledger, transfer claims, blanks + new sim kinds
6. `supabase/pricing-v2.sql` — two-tier pricing and widened manual-claim amounts
7. `supabase/connections.sql` — connected-content edges and article/quote anchors

Never edit `is_free` by hand — it is a generated column derived from the year.

## Environment

`.env.production` commits the **public** build-time values (Supabase URL,
publishable key, payment provider) because they ship to browsers anyway.
`.env.local` holds local overrides and all secrets; it is gitignored.

| Key | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | everything | from Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | everything | publishable (anon) key |
| `SUPABASE_SERVICE_ROLE_KEY` | payments, claims | **server-only**, never `NEXT_PUBLIC_*` |
| `GEMINI_API_KEY` *or* `AI_API_KEY` | Pathfinder AI chat, question hints | server-only |
| `GEMINI_MODEL` | optional | default `gemini-3.5-flash` |
| `RESEND_API_KEY` | transactional email (welcome, share-answer alerts, Premium receipt) | **server-only** send-only key from resend.com |
| `EMAIL_FROM` | optional | default `Past Graph <onboarding@resend.dev>`; use a verified-domain sender in production |
| `FLW_SECRET_KEY` | Flutterwave virtual accounts, verify, webhook | `FLWSECK_TEST-…` first, then live |
| `FLW_SECRET_HASH` | Flutterwave webhook authenticity | must match the dashboard webhook secret hash |
| `NEXT_PUBLIC_PAYMENT_PROVIDER` | legacy provider label | `flutterwave` |
| `PAYSTACK_SECRET_KEY` | legacy Paystack endpoints | `sk_test_…` first |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | legacy Paystack popup | `pk_test_…` |
| `NEXT_PUBLIC_APP_URL` | public origin (sitemap, API bases) | e.g. `https://past-graph.<account>.workers.dev` |
| `NEXT_PUBLIC_BANK_ACCOUNT_NUMBER` | legacy manual-claim env | no longer shown on `/pricing` |
| `NEXT_PUBLIC_BANK_NAME`, `NEXT_PUBLIC_BANK_ACCOUNT_NAME` | legacy manual-claim env | no longer shown on `/pricing` |

### Email (Resend)

Transactional email goes through `lib/email.ts` with `RESEND_API_KEY` (server-only;
a send-only key is enough). Wired events:

- welcome email for a new email/password account (`/api/auth/signup`);
- share-answer alert to the owner on the first perspective from each respondent
  (`/api/collab/shares/[token]/respond`);
- Premium receipt when a payment first settles (`/api/checkout/verify`,
  `/api/checkout/flutterwave/verify`, Paystack/Flutterwave webhooks).

Sending is best-effort and runs after the response (`after()`); a missing key or a
Resend error never blocks sign-up, answering a share or a payment. The default
sender `Past Graph <onboarding@resend.dev>` only delivers to the Resend account
owner's address: verify a domain in Resend, set `EMAIL_FROM` (for example
`Past Graph <hello@yourdomain.com>`) and add `RESEND_API_KEY` as a Worker secret
for production. If Supabase Auth ever needs its own confirmation emails again,
point custom SMTP at `smtp.resend.com:465` (username `resend`, password = the
Resend API key) with a verified sender.

## Payments

- **Flutterwave dynamic virtual accounts (current):** `/pricing` calls
  `/api/checkout/flutterwave`, which seeds a pending `payments` row with
  `tx_ref = pgva-<uuid>` and asks Flutterwave for a one-time NGN virtual account
  for the exact plan amount (₦1,500 / 3 months or ₦3,000 / 6 months) via
  `POST /v3/virtual-account-numbers` (`is_permanent: false`, `expires: "3600"`),
  falling back to `POST /v3/charges?type=bank_transfer`. The account number,
  bank and expiry render on `/pricing` itself; there is no hosted checkout page
  and no card/PayPal option. The page polls `/api/checkout/flutterwave/verify`
  while the shopper transfers, and the `charge.completed` webhook settles in
  parallel — both verify with Flutterwave and settle the same payment exactly
  once, so premium is never granted twice. Dashboard steps for Supabase +
  Flutterwave are in
  [`docs/payments-auth-dashboard-setup.md`](docs/payments-auth-dashboard-setup.md).
- **Webhook:** `/api/webhooks/flutterwave` checks the `verif-hash` header against
  `FLW_SECRET_HASH`, then re-verifies the transaction with Flutterwave's API
  against the `payments` row (status, NGN, exact amount) before settling.
  Register `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`
  in Flutterwave Dashboard → Settings → Webhooks with the same secret hash and
  tick `charge.completed`. The full walkthrough is in
  [`docs/flutterwave-setup.md`](docs/flutterwave-setup.md).
- **Legacy Paystack/claims:** `/api/checkout` (Paystack) and `/api/claims`
  (manual transfer claims) still exist server-side for old references, but the
  `/pricing` UI uses the Flutterwave virtual-account flow only. An operator
  approving an old manual claim in Supabase Studio (`transfer_claims.status =
  'approved'`) can run:
  ```sql
  -- In Supabase Studio: flip the claim, then grant premium server-style
  -- (stacks onto any existing premium_until rather than overwriting it;
  -- ₦3,000 and legacy ₦750 receipts get 6 months, ₦1,500 gets 3 months):
  update public.profiles p
     set is_premium = true,
         premium_until = greatest(coalesce(p.premium_until, now()), now())
           + make_interval(months => case when c.amount in (3000, 750) then 6 else 3 end)
    from public.transfer_claims c
   where c.user_id = p.id and c.status = 'approved';
  update public.transfer_claims set status = 'done' where status = 'approved';
  ```
- Premium flips are **always server-side** (`lib/premium.ts` stamps `premium_until` =
  later of now / existing + 6 months). No negative marking in assessment; no client trust.

## Gemini features

| Endpoint | Does |
|---|---|
| `POST /api/ai/chat` | Pathfinder advisor: subject combinations, alternatives, study plan (≤220 words) |
| `POST /api/ai/hint` | one nudge for a question without revealing the answer |

Both are signed-in-only, rate-limited per IP (12 and 20 per 10 min), hard-cap token sizes, and
degrade to explicit `no_key` states instead of erroring the UI.

## Content model

- All 14 subjects cover every year 2000–2026. The core five and original science/economics
  banks carry their past-question sets; back-filled years (2000–2019 for the eight newer
  subjects, 2000–2020 for Economics) and every 2026 set are **30 original authored practice
  questions per subject** — not recovered JAMB papers. Sources and limits live in `docs/`.
- Era markers inside explanations: paper era 2000–2014 (100-Q English / ~250 total),
  CBT-250 2015–2016, CBT-180 + 2h + 400 marks from 2017 (official JAMB manual wording).
- Novel lineage (English): Forcados 2015–16 → In Dependence 2017–18 → Sweet Sixteen 2019–21 →
  The Life Changer 2022–25 (Lekki Headmaster flagged for 2026).
- `kind = 'multi'` rows carry a JSONB `steps` array — the constructive step player
  (`{title, kind: text|math|scene, content, note}`).

## Assessment (400 marks)

Era-accurate scoring: electives 2.5 marks/question (40 → 100), English scaled proportionally
(60 → 100), no negative marking, cut-off context per year from the researched tables.

## Production checklist

- [x] Error boundary (`app/error.tsx`), 404 (`app/not-found.tsx`), sitemap, robots
- [x] Service-role client isolated (`utils/supabase/admin.ts`), RLS verified
- [x] Rate limiting on AI endpoints (in-memory; swap for Redis at multi-region scale)
- [x] Webhook HMAC verification, idempotent premium grants
- [ ] Set real env keys; register the Flutterwave webhook URL; switch keys test → live
- [ ] `NEXT_PUBLIC_APP_URL` on the deploy host
- [ ] Worker deployed — see `docs/cloudflare-setup.md`
