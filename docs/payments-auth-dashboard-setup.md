# Payments + Auth dashboard setup (Supabase and Flutterwave)

Everything on the code side is already implemented. This page gives the exact
callback URLs and the dashboard clicks.

## 1. Callback URLs (copy these)

Production origin: `https://past-graph.salaudeenramadan8.workers.dev`
Local development origin: `http://localhost:3000`

| What | Production URL | Local URL |
|---|---|---|
| Supabase auth callback (OAuth, email confirmation, magic link, password reset) | `https://past-graph.salaudeenramadan8.workers.dev/auth/callback` | `http://localhost:3000/auth/callback` |
| Flutterwave webhook (bank transfer + card confirmation) | `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave` | needs a public tunnel, e.g. `https://<tunnel-host>/api/webhooks/flutterwave` |
| Flutterwave return page (browser redirect after checkout) | `https://past-graph.salaudeenramadan8.workers.dev/pricing/success` | `http://localhost:3000/pricing/success` |

The auth callback accepts `?code=...` (OAuth / PKCE email links) and
`?token_hash=...&type=...` (custom email templates), then redirects to
`/account` (or a safe relative `?next=/...`). The Flutterwave webhook verifies
the `verif-hash` header against `FLW_SECRET_HASH` and settles the `payments`
row exactly once.

## 2. Add the auth callback in the Supabase dashboard

1. Open <https://supabase.com/dashboard> and select the Past Graph project
   (`odzeuyonqwjwvjnglghz`).
2. Left sidebar: **Authentication → URL Configuration**.
3. **Site URL**: set it to the production origin:
   `https://past-graph.salaudeenramadan8.workers.dev`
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
   - Keep **Confirm email** on if you want confirmation links (the login page
     handles both cases; the confirmation link uses `/auth/callback`).
   - Set up **Custom SMTP** (Authentication → Emails → SMTP Settings) before
     relying on production emails; the built-in sender is rate-limited.
6. Left sidebar: **Authentication → Emails** (templates): the default
   **Confirm signup**, **Magic Link** and **Reset Password** templates use
   `{{ .ConfirmationURL }}`, which already forwards to your `redirectTo` URL.
   No change is needed for the built-in flow. (Optional: if you prefer a
   token-hash link, point it to
   `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/account`.)
7. Optional — Google sign-in: **Authentication → Providers → Google** → enable
   and paste your Google OAuth Client ID/Secret. In Google Cloud Console add
   this Authorized redirect URI:
   `https://odzeuyonqwjwvjnglghz.supabase.co/auth/v1/callback`.
8. Optional — password resets: **Authentication → URL Configuration** already
   allows `/auth/callback`; the login page requests
   `${origin}/auth/callback?next=/account`.

### Turn off the temporary sign-up bridge after the above is saved

`.env.local` and the Worker currently set `AUTH_AUTO_CONFIRM=1`, which lets
`/api/auth/signup` create already-confirmed users while email delivery is not
configured. Once Supabase SMTP + URL Configuration are live, remove
`AUTH_AUTO_CONFIRM` (or set it to `0`) from `.env.local` and the Worker
secrets/variables and redeploy.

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
5. When you are ready to go live: turn off Test Mode, copy the live secret key
   (`FLWSECK-...`), update the Worker secret `FLW_SECRET_KEY`, keep the same
   `FLW_SECRET_HASH` in both dashboards, and set the Cloudflare build variable
   `NEXT_PUBLIC_APP_URL=https://past-graph.salaudeenramadan8.workers.dev`.

## 5. Worker / Cloudflare environment values

In **Cloudflare dashboard → Workers & Pages → past-graph → Settings →
Variables and Secrets**:

| Variable | Type | Value |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Build variable (plain text, set before build) | `https://past-graph.salaudeenramadan8.workers.dev` |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret | Supabase → Project Settings → API → `service_role` key |
| `FLW_SECRET_KEY` | Secret | Flutterwave secret key (test first, then live) |
| `FLW_SECRET_HASH` | Secret | Same string as the Flutterwave webhook Secret hash |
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
| Checkout returns `unauthenticated` | Sign in first; premium is tied to the Supabase user |
| Checkout returns `ledger_error` | Run `supabase/upgrade.sql` to create `public.payments` |
| Checkout returns `flutterwave_error` | Secret key wrong or in the wrong mode (test card with live key, etc.) |
| Webhook returns `bad_signature` | `FLW_SECRET_HASH` in Worker secrets differs from the Flutterwave dashboard Secret hash |
| Webhook returns `not_configured` | `FLW_SECRET_HASH` is missing in the Worker runtime; add the secret and redeploy |
