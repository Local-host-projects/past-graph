# Cloudflare Workers setup — Past Graph

The app runs on **Cloudflare Workers** through
[`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare). It is a normal
Next.js App Router server (Route Handlers, middleware, Supabase SSR cookies,
`node:crypto`) running on Workers' Node.js runtime.

> **Why not Cloudflare Pages?** Pages only runs static exports or the deprecated
> `@cloudflare/next-on-pages` adapter, which is Edge-runtime only. This app needs
> the Node runtime (`node:crypto`, service-role Supabase, raw webhook bodies,
> `@supabase/ssr`), so Pages cannot host it without a rewrite. Cloudflare's own
> Next.js guidance now points at Workers + OpenNext.

## What is in the repo

| File | Purpose |
|---|---|
| `wrangler.jsonc` | Worker name, `nodejs_compat`, static assets, self-reference, shared `vars` + `secrets.required` names |
| `open-next.config.ts` | OpenNext adapter config (default cache; no R2 yet) |
| `next.config.ts` | Tracing root, cache headers, `images.unoptimized` |
| `.dev.vars` | `NEXTJS_ENV=development` for local Wrangler runs (gitignored) |
| `public/_headers` | Cache headers for `/_next/static/*`, `sw.js`, manifest |
| `.nvmrc` | Node 22.12 (Wrangler 4.148+ requires Node 22) |
| `package.json` | `preview` / `deploy` / `upload` / `cf-typegen` scripts |

`next` is pinned to **15.5.29**. OpenNext 1.20.x requires
`next >=15.5.29 <16` (or `>=16.4.5`); do not downgrade.

## 1. Prerequisites

- Node.js **22.12 or newer** (`node -v`). Node 21 will install but Wrangler will
  refuse to run.
- A Cloudflare account with Workers enabled.
- The repo pushed to GitHub (`Local-host-projects/past-graph`, branch `main`).
- The live Supabase database already contains the catalogue. Do **not** re-run
  `supabase/schema.sql` on it. Apply only the additive `supabase/connections.sql`
  if that file has not been run yet.

## 2. Run locally

```bash
npm install
npm run dev          # http://localhost:3000 (Next picks 3001 if 3000 is busy)
```

`.env.local` is still the local source of truth for `next dev`.

To run the **actual Worker runtime** locally:

```bash
npm run preview      # builds, then serves on http://localhost:8787
```

Local preview reads `.env.local`/`.env.development` through the
`NEXTJS_ENV=development` value in `.dev.vars`. Windows is not fully supported by
OpenNext — if `preview` fails with path/module errors, use WSL2 or let Workers
Builds (Linux) run the build.

## 3. Environment variables

`NEXT_PUBLIC_*` values are **inlined at build time**. Everything else is read at
runtime from the Worker environment.

The repo commits `.env.production` with the **public** Supabase URL, publishable
key, and payment provider. Those values ship to browsers anyway, so this keeps
every build (local or Workers Builds) from depending on dashboard-only config.

`wrangler.jsonc` now carries the non-secret runtime config directly in `vars`
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`NEXT_PUBLIC_PAYMENT_PROVIDER`, `NEXT_PUBLIC_APP_URL`, `GEMINI_MODEL`), so
deploys no longer depend on dashboard variables being re-entered. `secrets.required`
lists the five secret **names** so Wrangler warns/fails early when one is missing;
it never contains values. Secret values are still provisioned by the owner with
`wrangler secret put <NAME>` or the dashboard. Keep the project vars in
`wrangler.jsonc` in sync with the Workers Builds build variable
`NEXT_PUBLIC_APP_URL` when the Worker domain changes.

| Name | Build | Runtime | Where it lives |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | ✅ | `.env.production` + `wrangler.jsonc` `vars` (public) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | ✅ | `.env.production` + `wrangler.jsonc` `vars` (publishable) |
| `NEXT_PUBLIC_PAYMENT_PROVIDER` | ✅ | ✅ | `.env.production` + `wrangler.jsonc` `vars` (`flutterwave`) |
| `NEXT_PUBLIC_APP_URL` | ✅ | ✅ | `wrangler.jsonc` `vars`; add the same value as a Workers Builds build variable (`https://past-graph.salaudeenramadan8.workers.dev` or custom domain) |
| `GEMINI_MODEL` | — | ✅ | `wrangler.jsonc` `vars` (default `gemini-3.5-flash`; not a secret) |
| `NEXT_PUBLIC_BANK_NAME` / `_ACCOUNT_NAME` / `_ACCOUNT_NUMBER` | ✅ | — | legacy manual-claim env (no longer shown on `/pricing`) |
| `SUPABASE_SERVICE_ROLE_KEY` | — | ✅ | **secret** (listed in `secrets.required`) — premium flips/webhooks fail without it |
| `FLW_SECRET_KEY` | — | ✅ | **secret** (`secrets.required`) — `FLWSECK_TEST-…` first, then live `FLWSECK-…` |
| `FLW_SECRET_HASH` | — | ✅ | **secret** (`secrets.required`) — must match the Flutterwave webhook setting |
| `GEMINI_API_KEY` (or legacy `AI_API_KEY`) | — | ✅ | **secret** (`secrets.required`) — Pathfinder/hints |
| `RESEND_API_KEY` | - | yes | **secret** (`secrets.required`) - transactional email via Resend (welcome, share-answer alerts, Premium receipts); sending is skipped when unset |
| `EMAIL_FROM` | - | optional | sender for Resend; defaults to `Past Graph <onboarding@resend.dev>` (owner-only until a domain is verified) |

Add `NEXT_PUBLIC_APP_URL` under Workers Builds → **Build variables and secrets**
(it is baked into the client bundle at build time). Provision the five secret
values under Worker → **Settings → Variables and Secrets** as encrypted secrets
(or `wrangler secret put`); they are runtime-only, never needed by `next build`
and never committed.

> **Rotating the webhook secret hash:** update the same value in three places —
> Flutterwave → Settings → Webhooks → Secret hash, the Worker secret
> `FLW_SECRET_HASH`, and (for local testing) `.env.local` / `.dev.vars`. Deploys
> from `wrangler.jsonc` only manage `vars`; secret values persist on the Worker.
> Sending a test webhook after the change should no longer return
> `401 bad_signature`.

> Flutterwave's **encryption key is not used**. Checkout creates a one-time NGN
> virtual account server-side (`POST /v3/virtual-account-numbers`, with a PWBT
> fallback) and renders it on `/pricing`; only the secret key and webhook secret
> hash are needed. The webhook URL to register in Flutterwave is
> `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`.

## 4. First deploy — Workers Builds (recommended)

This is the path that works from any OS, including Windows.

1. Push this setup to `main`.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Worker** →
   **Connect to Git** (Workers Builds).
3. Select `Local-host-projects/past-graph`, production branch `main`.
4. Build settings:
   - **Build command:** `npx opennextjs-cloudflare build`
   - **Deploy command:** `npx wrangler deploy --keep-vars`
   - **Root directory:** `/` (repo root)
   - **Node version:** 22 (set `NODE_VERSION=22.12.0` if asked)

   Do **not** leave the dashboard default `npm run build` in the build field.
   That only runs `next build`; it never writes `.open-next/`, so the deploy
   step fails with `Could not find compiled Open Next config`.
5. Add `NEXT_PUBLIC_APP_URL` from §3 as a **Build variable**. The public
   Supabase values already come from the committed `.env.production`. The
   Worker URL is deterministic:
   `https://past-graph.<your-account-subdomain>.workers.dev` (visible in the
   dashboard; the subdomain is also used by any other Worker you own).
6. Save and deploy. The first build takes a few minutes.
7. Open the Worker → **Settings → Variables and Secrets**, add the runtime
   secrets from §3, and deploy the new version.

If the Worker URL was not known before the first build, set
`NEXT_PUBLIC_APP_URL` now and trigger a new build/redeploy — a retry alone only
works if it re-runs the build with the updated variable.

### Alternative: deploy from the CLI

Use WSL2 or Linux (Windows builds are not fully supported by OpenNext):

```bash
npx wrangler login
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put FLW_SECRET_KEY
npx wrangler secret put FLW_SECRET_HASH
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put RESEND_API_KEY
npm run deploy
```

Production `NEXT_PUBLIC_*` values come from the committed `.env.production`;
only `NEXT_PUBLIC_APP_URL` needs to be supplied in the shell. If you set vars in
the dashboard instead, deploy with
`npx opennextjs-cloudflare deploy -- --keep-vars` so Wrangler does not remove
them.

## 5. Wire up the deployed URL

Once the Worker responds:

1. **Supabase → Authentication → URL Configuration**
   - **Site URL:** `https://<worker-domain>`
   - **Redirect URLs:** `https://<worker-domain>/auth/callback`,
     `https://<worker-domain>/auth/callback**`, `http://localhost:3000/auth/callback`,
     `http://localhost:3000/auth/callback**`. (Full clicks in
     [`payments-auth-dashboard-setup.md`](payments-auth-dashboard-setup.md).)
2. **Flutterwave → Settings → Webhooks**
   - **URL:** `https://<worker-domain>/api/webhooks/flutterwave`
   - **Secret hash:** the exact same string as `FLW_SECRET_HASH`
   - Enable at least `charge.completed` (tick all events is fine).
3. **Custom domain (optional):** Worker → Settings → Domains & Routes → Add
   custom domain, then update `NEXT_PUBLIC_APP_URL`, redeploy, and update the
   Supabase and Flutterwave URLs.
4. **Checkout sanity:** `/pricing` shows a one-time bank account number, bank,
   exact amount and expiry right on the page (no hosted redirect). The signed
   `charge.completed` webhook is the primary confirmation; `/pricing` also
   polls `/api/checkout/flutterwave/verify` while the account is active, and
   `/pricing/success?tx_ref=...` remains for old references/re-checks.

## 6. Payments: test mode first

The code reads whichever key is in `FLW_SECRET_KEY`.

- Test: use a `FLWSECK_TEST-…` key from the dashboard's test-mode toggle. The
  webhook is publicly reachable on the Worker. In Test Mode, Pay-with-Bank-
  Transfer charges settle after a few seconds; `/v3/mock/pwbt` is documented
  for static virtual accounts only, not dynamic ones.
- Live: swap to `FLWSECK-…` and repeat one low-value live transfer.
- Never commit `.env.local`, `.dev.vars`, or keys. Rotate immediately if a key
  leaks into git history.

The step-by-step walkthrough — webhook registration URL, secret hash, expected
database rows, and the test-to-live switch — lives in
[`docs/flutterwave-setup.md`](flutterwave-setup.md).

## 7. Limits, cost, and caching

- **Workers Free:** 100k requests/day, **10 ms CPU per request**, 3 MiB
  compressed Worker. A Next.js SSR app regularly exceeds 10 ms CPU.
- **Workers Paid ($5/month):** 10 MiB Worker, 30M CPU-ms included, up to 30 s
  CPU per request. Budget for Paid for real traffic.
- The build prints the Worker size; if deploy fails on size, the paid plan is
  the straightforward fix.
- No persistent ISR cache is configured. The app has no `revalidate`/ISR pages;
  all user/session routes are dynamic. To enable ISR later, add an R2 bucket,
  bind it as `NEXT_INC_CACHE_R2_BUCKET`, and use `r2IncrementalCache` in
  `open-next.config.ts`.
- `next/image` optimization is disabled (`images.unoptimized`). The app renders
  plain `<img>` tags for YouTube thumbnails. To enable it later, add an
  `images.binding: "IMAGES"` entry and a Cloudflare Images plan.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `EBADENGINE` / Wrangler refuses to start | Upgrade to Node 22.12+ (`.nvmrc`) |
| Build error about Next peer range | Keep Next `15.5.29` (or upgrade to `16.4.5+`) |
| `No such module "node:crypto"` | `nodejs_compat` flag missing, or compatibility date before `2024-09-23` |
| `ComponentMod.handler is not a function` / raw `C:\` path errors | Windows build issue — build in WSL2 or Workers Builds |
| `Could not find compiled Open Next config, did you run the build command?` | The build command was `npm run build`, so `.open-next/` was never produced | Set **Build command** to `npx opennextjs-cloudflare build` and **Deploy command** to `npx wrangler deploy --keep-vars`, then retry |
| Build cannot find `wrangler` / `opennextjs-cloudflare` | Add `NPM_CONFIG_PRODUCTION=false` as a build variable so devDependencies install |
| Webhook returns `bad_signature` | `FLW_SECRET_HASH` is empty or differs from the dashboard secret hash |
| Premium never flips after a transfer | Webhook URL wrong, secret mismatch, or missing `SUPABASE_SERVICE_ROLE_KEY` |
| `@supabase/ssr: Your project's URL and API key are required` during build | Fixed by the committed `.env.production` plus dynamic `/account` + `/login`. If it returns, the build is on an old commit. |
| `NEXT_PUBLIC_APP_URL` change had no effect | It is build-time — trigger a new build, not just a restart |
| Dashboard vars disappear after CLI deploy | Deploy with `--keep-vars` or use Workers Builds |

## 9. Go-live checklist

- [ ] `next` is `15.5.29+`; `npm run build` passes
- [ ] Worker deployed at `https://<worker-domain>`
- [ ] `NEXT_PUBLIC_APP_URL` = Worker/custom domain, and a build ran after setting it
- [ ] All runtime secrets set on the Worker
- [ ] Supabase Site URL + redirect URLs updated
- [ ] Flutterwave webhook URL + secret hash set
- [ ] `/pricing` test payment shows a one-time account number and flips premium on
- [ ] Transfer webhook flips premium (check Worker logs → Observability)
- [ ] `/practice`, `/videos`, `/sims`, `/beat` render in production
- [ ] `supabase/connections.sql` has been run (article/quote anchors + custom edges; safe/additive)
- [ ] **Do not re-run `supabase/schema.sql`** — the production database is populated
- [ ] `content_connections` has at least one hand-authored edge per key topic (optional; topic fallbacks work without it)
