# Flutterwave setup - test mode first, then live

This is the operator walkthrough for Past Graph's payment flow. The code is
already wired; everything below is dashboard + secret configuration. Start in
**Test Mode** even though a live key exists. A live key cannot process test
cards, and test keys cannot move real money.

## Exact URLs for the live Worker

Base URL: `https://past-graph.salaudeenramadan8.workers.dev`

| Purpose | URL |
|---|---|
| Flutterwave webhook (bank transfer + card) | `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave` |
| Payment return / verify page | `https://past-graph.salaudeenramadan8.workers.dev/pricing/success` |
| Supabase auth callback | `https://past-graph.salaudeenramadan8.workers.dev/auth/callback` |

The Supabase dashboard steps are in
[`payments-auth-dashboard-setup.md`](payments-auth-dashboard-setup.md).

## How the code behaves

| Piece | Path | What it does |
|---|---|---|
| Checkout | `POST /api/checkout/flutterwave` | Signs the user in, mints `pgflw-<uuid>`, creates a hosted `/v3/payments` link for the chosen plan (₦1,500 / 3 months or ₦3,000 / 6 months), seeds a `payments` row as `pending` |
| Hosted page | Flutterwave | Bank transfer (`payment_options: "banktransfer"`) or card + transfer (`"card,banktransfer"`), depending on the button pressed |
| Return | `/pricing/success?tx_ref=pgflw-...` | Calls `POST /api/checkout/flutterwave/verify`, which re-checks status/amount/currency with Flutterwave; pending transfers poll for two minutes |
| Webhook | `POST /api/webhooks/flutterwave` | Verifies the `verif-hash` header, then flips premium for `charge.completed` + `successful` — the primary confirmation path for bank transfers |
| Entitlement | `lib/premium.ts` | Sets `profiles.is_premium = true` and `premium_until = now + the plan's months` (3 or 6, stacking from any future date) |

Only the **secret key** and **webhook secret hash** are needed. The public key
and encryption key are not used because checkout is hosted and created
server-side.

## 1. Get the test keys

1. Log in at <https://dashboard.flutterwave.com>.
2. Turn **Test Mode** on (toggle in the dashboard header).
3. Go to **Settings -> API Keys**.
4. Copy:
   - **Secret key** - starts with `FLWSECK_TEST-`.
   - **Public key** - not needed by this app, but useful to confirm you are in
     test mode.
5. Keep the dashboard in Test Mode for every test below.

Put the test secret in `.env.local` and `.dev.vars`:

```dotenv
FLW_SECRET_KEY=FLWSECK_TEST-...
FLW_SECRET_HASH=<generate a long random string>
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

`FLW_SECRET_HASH` can be any long random string (32+ bytes of entropy). Generate
one, then paste the **same** value into the Flutterwave dashboard and the Worker
secret. Never commit the real value.

Restart the dev server after changing `.env.local`.

## 2. Register the webhook

Flutterwave must be able to reach the URL over the public internet. `localhost`
will not work.

### Production Worker

1. Dashboard -> **Settings -> Webhooks**.
2. **URL:** `https://<worker-domain>/api/webhooks/flutterwave`
3. **Secret hash:** the exact `FLW_SECRET_HASH` value.
4. Tick the events, at minimum **charge.completed** (selecting all is fine).
5. Enable **webhook retries** if the dashboard offers it.
6. Save.

The endpoint returns `200` within the 60-second limit, and retries (if enabled)
arrive 3 times at 30-minute intervals.

### Local testing

Expose the local server with a tunnel, then use the tunnel URL as the webhook:

```bash
# Option A - Cloudflare Tunnel
cloudflared tunnel --url http://localhost:3001

# Option B - ngrok
ngrok http 3001
```

Webhook URL: `https://<tunnel-host>/api/webhooks/flutterwave`

Flutterwave redirects the browser back to
`NEXT_PUBLIC_APP_URL/pricing/success`, so keep `NEXT_PUBLIC_APP_URL` on
`http://localhost:3001` while testing locally. Use `localhost`, not
`127.0.0.1` - Flutterwave's docs call out that IP origins fail checkout.

## 3. Test cards and accounts

These only work in Test Mode.

### Successful card

| Field | Value |
|---|---|
| Card number | `5531886652142950` |
| Expiry | `09/32` |
| CVV | `564` |
| PIN | `3310` |
| OTP | `12345` |

Other success cards (same PIN/OTP unless noted):

| Network | Number | Expiry | CVV |
|---|---|---|---|
| Mastercard 3DS | `5438898014560229` | `10/31` | `564` |
| Visa 3DS | `4187427415564246` | `09/32` | `828` |
| Verve PIN | `5061460410120223210` | `10/31` | `780` |
| Verve NoAuth | `5061460166976054667` | `10/29` | `564` |

### Failed card - for the error path

| Scenario | Number | Expiry | CVV | PIN | OTP |
|---|---|---|---|---|---|
| Insufficient funds | `5258585922666506` | `09/31` | `883` | `3310` | `12345` |
| Do not honour | `5143010522339965` | `08/32` | `276` | `3310` | `12345` |
| Incorrect PIN | `5399834697894723` | `09/31` | `883` | `3310` | `12345` |

Special OTPs: `5548` = wrong OTP, `6648` = insufficient funds.

### Bank transfer

On the hosted page choose **Bank Transfer**. Flutterwave shows a one-time
account number. Test accounts accept any amount and use OTP `12345`:

| Bank | Account number |
|---|---|
| Access Bank (044) | `0690000031` |
| Access Bank (044) | `0690000032` |
| Access Bank (044) | `0690000033` |
| Access Bank (044) | `0690000034` |

You can increment the last digit up to `0690000041`. `0690000036` is
blacklisted and should fail.

## 4. Walk the flow

1. Sign in as the test user:
   `tester@pastgraph.dev` / `TestHall2026!`
2. Open `/pricing`.
3. **Pay with card** -> test card -> PIN `3310` -> OTP `12345`.
4. Flutterwave redirects to `/pricing/success?tx_ref=pgflw-...`; the page
   shows "The archive is yours." when the verify route confirms.
5. Repeat with **Bank transfer**; the webhook is the primary confirmation path
   because there is no reliable browser callback.
6. Confirm the database:

```sql
select reference, method, amount, status, paid_at
from public.payments
order by created_at desc
limit 10;

select id, email, is_premium, premium_until
from public.profiles
where email = 'tester@pastgraph.dev';
```

Expected: `payments.status = 'success'` and `premium_until` roughly 3 months out
for the ₦1,500 plan (6 months for ₦3,000). Calling verify twice or receiving
both verify and webhook must not add a second period.

## 5. Deploy the secrets to the Worker

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put FLW_SECRET_KEY
npx wrangler secret put FLW_SECRET_HASH
npx wrangler secret put AI_API_KEY
```

Or use the dashboard: **Worker -> Settings -> Variables and Secrets**. Add each
as an encrypted **Secret**, then redeploy the Worker so the new values are
live. Set `NEXT_PUBLIC_APP_URL` as a **Build variable** (it is inlined at build
time), not a runtime secret.

## 6. Switch to live

Only after test mode passes end to end:

1. Turn off Test Mode in Flutterwave.
2. Copy the live secret key (`FLWSECK-...`).
3. Update the Worker secret `FLW_SECRET_KEY` to the live key.
4. Set `FLW_SECRET_HASH` and the dashboard webhook secret to the same value.
   Keep using the same hash unless it has leaked.
5. Set `NEXT_PUBLIC_APP_URL` to the production origin and redeploy.
6. Update the Flutterwave webhook URL to the production Worker.
7. Make one small real payment and refund it from the dashboard.
8. Watch **Flutterwave -> Transactions** and the `payments` table agree.

## 7. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `not_configured` (503) | `FLW_SECRET_KEY` missing in that runtime | Add it to `.env.local` (dev) or Worker secrets (prod), then restart/redeploy |
| `bad_signature` (401) | `verif-hash` does not match `FLW_SECRET_HASH` | Copy the same value into dashboard and Worker secret; no trailing spaces |
| `amount_mismatch` | Currency is not NGN or the paid amount does not match the plan row | Checkout must send `amount: 1500` (Term pass) or `3000` (Season pass) with `currency: "NGN"`; plan amounts live in `lib/plans.ts` |
| Checkout opens then errors | Test card used with a live key, or live card with test key | Match the key mode to the card |
| Webhook never arrives | URL not public, or wrong path | Use the tunnel/Worker URL ending in `/api/webhooks/flutterwave` |
| Redirect lands on `localhost` in production | `NEXT_PUBLIC_APP_URL` was not set at build time | Set the Build variable and trigger a new build, not just a retry |
| Premium not granted after transfer | Webhook rejected or delayed | Check Worker logs for the endpoint; re-run verify from the success page |

## 8. Security

- Never commit `FLW_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `AI_API_KEY`.
  `.env.local` and `.dev.vars` are gitignored.
- Rotate any key that was pasted into chat or a ticket.
- The webhook secret hash is not a password, but treat it as sensitive: anyone
  who knows it can forge a signed-looking payload.
- Keep the Test Mode and Live Mode secret hashes distinct if you want separate
  environments.
