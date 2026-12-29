# Payments + Auth dashboard setup (Supabase and Flutterwave)

Everything on the code side is already implemented. This page gives the exact
callback URLs and the dashboard clicks.

## 1. Every URL, labeled — what it is and where it goes

Production origin: `https://past-graph.salaudeenramadan8.workers.dev`
Local development origin: `http://localhost:3000`

Nothing below is interchangeable. The auth callback and the payment webhook
are two different endpoints on different dashboards, and `/pricing/success`
is not typed into any dashboard at all.

### A. Authentication URLs — configure in Supabase

| URL | What it actually does | Where it goes |
|---|---|---|
| `https://past-graph.salaudeenramadan8.workers.dev/auth/callback` | **Login/auth callback.** Where a user's browser lands after Google sign-in, email confirmation, magic link or password reset. The route reads `?code=...` (OAuth / PKCE) or `?token_hash=...&type=...` (custom templates), turns it into a session, ensures the `profiles` row, and redirects to `/account` (or a safe `?next=...`). An expired or wrong-browser link lands on `/login?error=auth`. | Supabase → **Authentication → URL Configuration → Redirect URLs** |
| `https://past-graph.salaudeenramadan8.workers.dev/auth/callback?next=/account` | Exact URL the login form sends as `redirectTo` / `emailRedirectTo`, so the user lands on `/account` after auth. Adding it explicitly keeps the allowlist match exact. | Supabase → **Authentication → URL Configuration → Redirect URLs** |
| `https://past-graph.salaudeenramadan8.workers.dev/auth/callback**` | Wildcard allowlist entry covering `/auth/callback` plus any query string (`?code=...&next=...`, `?token_hash=...&type=signup&next=/account`). This is what lets PKCE, email and OAuth links through generally. | Supabase → **Authentication → URL Configuration → Redirect URLs** |
| `http://localhost:3000/auth/callback` | Same login/auth callback for local `npm run dev` on port 3000. (If Next picks 3001 because 3000 is busy, add that port too.) | Supabase → **Authentication → URL Configuration → Redirect URLs** |
| `http://localhost:3000/auth/callback**` | Wildcard allowlist entry for local query strings. | Supabase → **Authentication → URL Configuration → Redirect URLs** |
| `https://past-graph.salaudeenramadan8.workers.dev` (bare origin) | **Site URL.** Base/fallback origin Supabase uses in auth emails and links when a link has no explicit redirect. It is not a route — do **not** append `/auth/callback` here. | Supabase → **Authentication → URL Configuration → Site URL** |
| `https://odzeuyonqwjwvjnglghz.supabase.co/auth/v1/callback` | **Google OAuth handoff.** Where Google sends the user back to Supabase after “Continue with Google”; Supabase then redirects to the app's `/auth/callback` above. Only needed if Google sign-in is enabled. | Google Cloud Console → **APIs & Services → Credentials → OAuth 2.0 Client ID → Authorized redirect URIs** |

### B. Payment URLs — configure in Flutterwave (and Cloudflare)

| URL | What it actually does | Where it goes |
|---|---|---|
| `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave` | **Flutterwave payment webhook.** Flutterwave's servers POST here after a card or bank-transfer payment (`charge.completed`). The Worker compares the `verif-hash` header against `FLW_SECRET_HASH`, then marks the pending `payments` row `success` and grants premium exactly once. This is the main confirmation path for bank transfers because the shopper often never returns to the browser. It is an API endpoint, not a page to open. | Flutterwave → **Settings → Webhooks → URL**. In the same screen tick **charge.completed**; the **Secret hash** field beside it must equal the Worker secret `FLW_SECRET_HASH`. |
| `https://past-graph.salaudeenramadan8.workers.dev/pricing/success` | **Payment return page.** Where the shopper's browser lands after Flutterwave's hosted checkout (`?tx_ref=pgflw-...` appended by Flutterwave). It asks the Worker to verify and polls for about two minutes, showing pending or confirmed; premium is still granted server-side, never by opening this page alone. | **No dashboard field for Flutterwave v3 hosted checkout.** The checkout route sends it automatically as `redirect_url: ${NEXT_PUBLIC_APP_URL}/pricing/success`, so its origin is controlled by the Cloudflare build variable `NEXT_PUBLIC_APP_URL`. Do **not** put it in Supabase Redirect URLs or in the Flutterwave webhook URL field. |

### C. Things that are not dashboard entries

- `https://odzeuyonqwjwvjnglghz.supabase.co` — Supabase API base, already
  committed in `.env.production` as `NEXT_PUBLIC_SUPABASE_URL`.
- `/api/checkout/flutterwave` — called by the `/pricing` page to create the
  pending payment row and return Flutterwave's hosted checkout link.
- `/api/checkout/flutterwave/verify` — called by `/pricing/success` while the
  shopper waits on the return page.
- `/account` and `/login?error=auth` — internal redirects produced by the auth
  callback.

**One-line rule:** a browser *logging in* → `/auth/callback` (Supabase
Redirect URLs); Flutterwave's server *confirming a payment* →
`/api/webhooks/flutterwave` (Flutterwave Webhooks); a shopper's browser
*returning from checkout* → `/pricing/success` (produced by code via
`NEXT_PUBLIC_APP_URL`, not pasted in any dashboard); Google *handing off OAuth*
→ `https://odzeuyonqwjwvjnglghz.supabase.co/auth/v1/callback` (Google Cloud).

## 2. Add the auth callback in the Supabase dashboard

1. Open <https://supabase.com/dashboard> and select the Past Graph project
   (`odzeuyonqwjwvjnglghz`).
2. Left sidebar: **Authentication → URL Configuration**.
3. **Site URL**: set it to the bare production origin (no `/auth/callback`,
   no trailing slash): `https://past-graph.salaudeenramadan8.workers.dev`
4. **Redirect URLs**: click **Add URL** and add each of these, then **Save**:
   - `https://past-graph.salaudeenramadan8.workers.dev/auth/callback`
   - `https://past-graph.salaudeenramadan8.workers.dev/auth/callback?next=/account`
   - `https://past-graph.salaudeenramadan8.workers.dev/auth/callback**`
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/callback**`

   The `**` entries allow the `?next=...` and `?code=...` query strings. If your
   Supabase project only accepts exact URLs, add the exact `/auth/callback` and
   `/auth/callback?next=/account` entries above.
5. Left sidebar: **Authentication → Providers → Email**:
   - Enable **Email**.
   - Turn **Confirm email** **OFF** for direct email/password sign-up: new
     accounts get a session immediately, with no email code step.
   - `/api/auth/signup` also creates already-confirmed users via
     `SUPABASE_SERVICE_ROLE_KEY`, so direct sign-up works even if Confirm email
     is left on — but turning it off keeps the fallback and dashboard aligned.
   - Custom SMTP (Authentication → Emails → SMTP Settings) is now optional for
     sign-in; configure it only if you later want password-reset emails, which
     still route through `/auth/callback`.
6. Left sidebar: **Authentication → Emails** (templates): sign-up no longer
   sends a confirmation mail. Password-reset emails use `/auth/callback`
   through the URL Configuration above; optional token-hash template:
   `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/account`.
7. Optional — Google sign-in: **Authentication → Providers → Google** → enable
   and paste your Google OAuth Client ID/Secret. In Google Cloud Console add
   this Authorized redirect URI:
   `https://odzeuyonqwjwvjnglghz.supabase.co/auth/v1/callback`.
8. Optional — password resets: **Authentication → URL Configuration** already
   allows `/auth/callback`; the login page requests
   `${origin}/auth/callback?next=/account`.

### AUTH_AUTO_CONFIRM is no longer used

`/api/auth/signup` now always creates an already-confirmed user when
`SUPABASE_SERVICE_ROLE_KEY` is present, and the login page signs in
immediately; no email code is sent. If an older unconfirmed account exists for
that email, the route confirms it so the user can sign in with their password.
`AUTH_AUTO_CONFIRM` is deprecated — remove it from `.env.local` and the Worker
variables if present.

## 3. Run the payment database migrations in Supabase

In the Supabase dashboard: **SQL Editor → New query**, paste the file contents
from this repo, and click **Run**:

1. `supabase/schema.sql` — base tables + RLS (already applied if the site has
   been used).
2. `supabase/upgrade.sql` — creates `public.payments` (the Flutterwave ledger)
   and `public.transfer_claims` (manual fallback). It is idempotent for tables,
   indexes and policies it creates; if policies already exist, skip duplicate
   policy errors.
3. `supabase/pricing-v2.sql` — widens `transfer_claims.amount` to accept
   `750`, `1500`, `3000` and adds `plan_id`.

Without `payments`, checkout returns `ledger_error` (500) and the webhook has
nothing to settle. Without `pricing-v2.sql`, the manual claim form rejects the
new plan prices.

## 4. Add the Flutterwave webhook in the Flutterwave dashboard

1. Open <https://dashboard.flutterwave.com> → **Settings → API Keys**.
2. Start in **Test Mode**; copy the **Secret key** (`FLWSECK_TEST-...`).
3. Open **Settings → Webhooks**:
   - **URL**: `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`
   - **Secret hash**: the exact same string you put in `FLW_SECRET_HASH`
     (generate once with a password manager or `openssl rand -hex 24`; never
     commit it).
   - Tick at least **charge.completed**.
   - Save.
4. Bank transfer is requested with Flutterwave's v3 token `banktransfer` (no
   underscore) — the checkout route sends `payment_options: "banktransfer"`
   for the Bank transfer button and `"card,banktransfer"` for the card button.
   The browser return page `/pricing/success` is **not** entered in the
   Flutterwave dashboard: the checkout route sends it as `redirect_url`
   (`${NEXT_PUBLIC_APP_URL}/pricing/success`) on every payment request.
5. When you are ready to go live: turn off Test Mode, copy the live secret key
   (`FLWSECK-...`), update the Worker secret `FLW_SECRET_KEY`, keep the same
   `FLW_SECRET_HASH` in both dashboards, and set the Cloudflare build variable
   `NEXT_PUBLIC_APP_URL=https://past-graph.salaudeenramadan8.workers.dev`.

## 5. Worker / Cloudflare environment values

In **Cloudflare dashboard → Workers & Pages → past-graph → Settings →
Variables and Secrets**:

| Variable | Type | Value |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Build variable (plain text, set before build) | `https://past-graph.salaudeenramadan8.workers.dev` — decides the origin of the Flutterwave `redirect_url` (`/pricing/success`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | Supabase → Project Settings → API → `service_role` key — server-only writes for the payments ledger, premium grants and chat persistence |
| `FLW_SECRET_KEY` | Secret | Flutterwave **secret** key (test first, then live) — server calls to create and verify hosted payments |
| `FLW_SECRET_HASH` | Secret | Same string as the Flutterwave Webhooks → Secret hash — authenticates the `verif-hash` header on `/api/webhooks/flutterwave` |
| `NEXT_PUBLIC_SUPABASE_URL` | Plain / already in `.env.production` | `https://odzeuyonqwjwvjnglghz.supabase.co` |
| `NEXT_PUBLIC_PAYMENT_PROVIDER` | Plain / already in `.env.production` | `flutterwave` |

`NEXT_PUBLIC_APP_URL` is inlined at build time — after changing it, trigger a
new deployment (not just a retry). Redeploy after adding/changing Worker
secrets as well.

## 6. Two-minute verification

1. Sign in at `/login` with Google or email; you should land on `/account`
   after passing through `/auth/callback`.
2. Open `/pricing`, choose **Term pass** or **Season pass**, click **Bank
   transfer — pay to account number**. You land on Flutterwave's hosted page
   showing a transfer account.
3. In test mode use any test transfer account from Flutterwave's test docs, or
   pay a small live amount after switching keys. Flutterwave sends
   `charge.completed` to `/api/webhooks/flutterwave`.
4. Confirm in Supabase **Table Editor → payments** (`status = success`) and
   **profiles** (`is_premium = true`, `premium_until` = now + 3 or 6 months).
5. Reload `/pricing/success?tx_ref=...` while signed in as the payer; it must
   show “The archive is yours.” without extending `premium_until` a second
   time.

## Quick troubleshooting

| Symptom | Fix |
|---|---|
| Auth link redirects to `localhost` or shows `redirect_uri mismatch` | Add the production `/auth/callback` URLs in Supabase → Authentication → URL Configuration and set Site URL to the Worker origin |
| `/auth/callback` lands on `/login?error=auth` | The link expired or was opened in a different browser than the one that requested it; request a fresh link. Also confirm the Supabase project URL/key in the environment match |
| `/account` stays on “Loading…” or does not show the signed-in email | Fixed: `/account` now reads `/api/me` first and loads practice stats/recap with timeouts, so it shows the account immediately once the callback cookie is set |
| Auth redirect lands on `/` with `?code=...` instead of `/auth/callback` | Middleware now forwards `/` auth params to `/auth/callback`, but still add the `/auth/callback` Redirect URLs above so Supabase targets the route directly |
| Email/password sign-up still asks for a confirmation code | Ensure `SUPABASE_SERVICE_ROLE_KEY` is set on the Worker (direct confirmed signup) and **Confirm email** is OFF in Supabase → Authentication → Providers → Email |
| Checkout returns `unauthenticated` | Sign in first; premium is tied to the Supabase user |
| Checkout returns `ledger_error` | Run `supabase/upgrade.sql` to create `public.payments` |
| Checkout returns `flutterwave_error` | Secret key wrong or in the wrong mode (test card with live key, etc.) |
| Webhook returns `bad_signature` | `FLW_SECRET_HASH` in Worker secrets differs from the Flutterwave dashboard Secret hash |
| Webhook returns `not_configured` | `FLW_SECRET_HASH` is missing in the Worker runtime; add the secret and redeploy |
