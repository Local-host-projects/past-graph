# Flutterwave setup - one-time account numbers, webhook and verification

This is the operator walkthrough for Past Graph's bank-transfer payment flow.
The code is already wired; everything below is dashboard + secret
configuration. Test with test keys where possible, then switch to live.

## Exact URLs for the live Worker

Base URL: `https://past-graph.salaudeenramadan8.workers.dev`

| Purpose | URL |
|---|---|
| **Flutterwave webhook** (paste this in Flutterwave → Settings → Webhooks) | `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave` |
| Pricing / checkout page | `https://past-graph.salaudeenramadan8.workers.dev/pricing` |
| Payment status page (for old references / re-check) | `https://past-graph.salaudeenramadan8.workers.dev/pricing/success` |
| Supabase auth callback | `https://past-graph.salaudeenramadan8.workers.dev/auth/callback` |

The Supabase dashboard steps are in
[`payments-auth-dashboard-setup.md`](payments-auth-dashboard-setup.md).

## How the code behaves

| Piece | Path | What it does |
|---|---|---|
| Create account | `POST /api/checkout/flutterwave` | Signs the user in, mints `pgva-<uuid>`, seeds a `payments` row (`method: "transfer"`, plan amount, `pending`), then asks Flutterwave for a **dynamic virtual account** for that exact amount: `POST /v3/virtual-account-numbers` with `is_permanent: false`, `amount: 1500` or `3000`, `currency: "NGN"`, unique `tx_ref`, `expires: "3600"` (1 hour). If Virtual Accounts is not enabled on the merchant, it automatically falls back to `POST /v3/charges?type=bank_transfer` (Pay with Bank Transfer), which also returns a one-time account for the same `tx_ref`. |
| Checkout UI | `/pricing` (`components/CheckoutSection.tsx`) | Displays the returned account number, bank, exact amount, reference and expiry on the page itself. No hosted page, no card/PayPal option. The shopper transfers from their bank app and keeps the page open. |
| Browser polling | `POST /api/checkout/flutterwave/verify` | While the account is active, `/pricing` re-checks with `GET /v3/transactions/verify_by_reference?tx_ref=...` every ~5s (then slower). Only a Flutterwave-confirmed `successful` NGN transaction matching the ledger row amount settles the payment. |
| Webhook | `POST /api/webhooks/flutterwave` | Primary confirmation path. Checks the `verif-hash` header against `FLW_SECRET_HASH`, then **does not trust the payload for money facts**: it loads the server-seeded `payments` row by `tx_ref` and calls Flutterwave's verification API. Only when Flutterwave confirms `status: "successful"`, `currency: "NGN"` and the row amount does it settle. Transient verification failures return a 5xx so Flutterwave retries. |
| Entitlement | `lib/premium.ts` | Atomically flips `payments.status` `pending → success`, then sets `profiles.is_premium = true` and `premium_until = later(now, existing) + the plan's months` (3 for ₦1,500, 6 for ₦3,000; legacy ₦750 gets 6). Verify + webhook hitting the same payment grants only once. |

Only the **secret key** (`FLW_SECRET_KEY`) and **webhook secret hash**
(`FLW_SECRET_HASH`) are needed. The public key and encryption key are not used.

## Account requirements and limits

- NGN virtual accounts are available by default to **Nigerian merchants**; other
  merchants must request access from Flutterwave (`hi@flutterwavego.com`). If
  Virtual Accounts is unavailable, the code falls back to Pay with Bank Transfer.
- Dynamic accounts are one-time, single-use and expire. This app requests
  `expires: 3600` (1 hour, Flutterwave's default).
- The shopper must send the exact amount. Underpayments are automatically
  reversed; overpayments have the extra amount reversed after processing.
- Transfers can take a few minutes to land. The webhook is the main settlement
  path; browser polling is a convenience re-check.

## 1. Get the keys

1. Log in at <https://dashboard.flutterwave.com>.
2. For testing, turn **Test Mode** on and go to **Settings -> API Keys**.
3. Copy the **Secret key** (`FLWSECK_TEST-...`).
4. Put it in `.env.local` (and `.dev.vars` if using local Workers preview):

```dotenv
FLW_SECRET_KEY=FLWSECK_TEST-...
FLW_SECRET_HASH=<long random string>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`FLW_SECRET_HASH` can be any long random string (32+ bytes of entropy).
Generate one, then paste the **same** value into the Flutterwave dashboard
webhook settings and the Worker secret. Never commit the real value.

> **Live key warning:** if `.env.local` already has a `FLWSECK-...` (no
> `_TEST-`) key, test payments are **real charges**. Use a test key or small
> live amounts.

## 2. Register the webhook

Flutterwave must reach the URL over the public internet. `localhost` will not
work.

### Production Worker

1. Dashboard -> **Settings -> Webhooks**.
2. **URL:** `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`
3. **Secret hash:** the exact `FLW_SECRET_HASH` value.
4. Tick **charge.completed** (the event used for bank-transfer settlement).
5. Enable **webhook retries** if the dashboard offers it.
6. Save.

The endpoint returns `200` for handled events, `401` for a bad `verif-hash`,
`400` for verified amount/currency mismatches, and `5xx` when Flutterwave
verification is temporarily unavailable so the webhook can be retried.

### Local testing

Expose the local server with a tunnel, then use the tunnel URL as the webhook:

```bash
# Option A - Cloudflare Tunnel
cloudflared tunnel --url http://localhost:3000

# Option B - ngrok
ngrok http 3000
```

Webhook URL: `https://<tunnel-host>/api/webhooks/flutterwave`

Use `localhost` in `NEXT_PUBLIC_APP_URL` during local testing (not `127.0.0.1`).

## 3. Walk the flow

1. Sign in as an admin/test user.
2. Open `/pricing`.
3. Choose **Term pass** (₦1,500 / 3 months) or **Season pass** (₦3,000 / 6
   months).
4. Click **Pay ₦… by bank transfer**. The page shows a one-time account
   number, bank, exact amount, reference and a 60-minute countdown.
5. In Test Mode, complete the transfer as Flutterwave's test docs direct for
   your account (bank-transfer charges auto-pay after a few seconds in Test
   Mode; `/v3/mock/pwbt` is documented for **static** virtual accounts only).
6. Flutterwave sends `charge.completed` with `data.payment_type:
   "bank_transfer"` to `/api/webhooks/flutterwave`. The Worker verifies it with
   Flutterwave and settles the row; the pricing page flips to the paid panel.
7. Confirm the database:

```sql
select reference, method, amount, status, paid_at
from public.payments
order by created_at desc
limit 10;

select id, email, is_premium, premium_until
from public.profiles
where email = 'tester@pastgraph.dev';
```

Expected: `payments.method = 'transfer'`, `payments.status = 'success'`, and
`premium_until` roughly 3 months out for ₦1,500 (6 months for ₦3,000). Polling
and the webhook together must not extend `premium_until` a second time.

## 4. Deploy the secrets to the Worker

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put FLW_SECRET_KEY
npx wrangler secret put FLW_SECRET_HASH
npx wrangler secret put GEMINI_API_KEY
```

Or use the dashboard: **Worker -> Settings -> Variables and Secrets**. Add each
as an encrypted **Secret**, then redeploy the Worker so the new values are
live. Set `NEXT_PUBLIC_APP_URL` as a **Build variable** (it is inlined at build
time), not a runtime secret.

## 5. Switch to live

Only after test mode passes end to end:

1. Turn off Test Mode in Flutterwave.
2. Copy the live secret key (`FLWSECK-...`).
3. Update the Worker secret `FLW_SECRET_KEY` to the live key and redeploy.
4. Set `FLW_SECRET_HASH` and the dashboard webhook secret to the same value.
   Keep using the same hash unless it has leaked.
5. Set `NEXT_PUBLIC_APP_URL` to the production origin and redeploy.
6. Confirm the Flutterwave webhook URL is
   `https://past-graph.salaudeenramadan8.workers.dev/api/webhooks/flutterwave`.
7. Make one small real payment (e.g. ₦1,500) and confirm the account number
   appears on `/pricing`, the transfer lands, and premium flips once. Refund it
   from the dashboard if desired.
8. Watch **Flutterwave -> Transactions** and the `payments` table agree.

## 6. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `not_configured` (503) | `FLW_SECRET_KEY` or `FLW_SECRET_HASH` missing in that runtime | Add to `.env.local` (dev) or Worker secrets (prod), then restart/redeploy |
| Checkout shows "couldn't create your account number" | Flutterwave rejected both the dynamic virtual account and PWBT requests (wrong key mode, merchant not enabled, or input rejected) | Check Worker logs for the provider message; confirm the key is valid and the merchant can create NGN accounts. A failed attempt leaves the ledger row `failed` |
| `bad_signature` (401) | `verif-hash` does not match `FLW_SECRET_HASH` | Copy the same value into dashboard and Worker secret; no trailing spaces |
| `verify_failed` (502) or `verify_pending` (503) | Worker could not reach Flutterwave verification or Flutterwave had not indexed the transfer yet | Flutterwave retries the webhook if enabled; the browser polling also re-checks. Check Worker logs/outbound network |
| `amount_mismatch` (400) | Verified currency is not NGN or paid amount differs from the seeded plan amount | The plan row amount must match `1500` / `3000`; under/over-payments are auto-reversed by Flutterwave. Inspect the payment in Flutterwave → Transactions |
| `ledger_error` (500) | `payments` table/insert failed | Run the Supabase migrations from `payments-auth-dashboard-setup.md` and check `SUPABASE_SERVICE_ROLE_KEY` |
| Webhook never arrives | URL not public, wrong path, or event not ticked | Use the exact URL ending in `/api/webhooks/flutterwave`; tick `charge.completed` |
| Premium not granted after transfer | Webhook rejected/delayed or verification disagreed | Check Worker logs for `/api/webhooks/flutterwave`; the shopper can press **I've sent the transfer — check now** on `/pricing`; inspect the `payments` row |
| Account number works for one payment only / expires | Dynamic virtual accounts are single-use and expire after ~1 hour | Ask the shopper to get a fresh account number from `/pricing` |

## 7. Security

- Never commit `FLW_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or
  `GEMINI_API_KEY`. `.env.local` and `.dev.vars` are gitignored.
- Rotate any key that was pasted into chat or a ticket.
- The webhook secret hash is not a password, but treat it as sensitive: anyone
  who knows it can forge a signed-looking payload. Even then, the Worker
  re-verifies every transaction with Flutterwave before granting anything.
- Keep the Test Mode and Live Mode secret hashes distinct if you want separate
  environments.
