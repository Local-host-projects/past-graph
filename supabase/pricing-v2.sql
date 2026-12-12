-- Past Graph — two-tier pricing migration (REQ-035)
--
-- Run in Supabase SQL Editor after deploying the plan-aware checkout code.
-- The live schema was created with `transfer_claims.amount = 750`; the manual
-- transfer fallback now offers ₦1,500 (3 months) and ₦3,000 (6 months), while
-- keeping the old ₦750 receipt amount settleable during the transition.
--
-- This does not touch `payments` rows, premium_until values, routes or the
-- premium slug allowlist.

alter table public.transfer_claims
  drop constraint if exists transfer_claims_amount_check;

alter table public.transfer_claims
  add constraint transfer_claims_amount_check
  check (amount in (750, 1500, 3000));

-- Optional: record which plan a manual claim belongs to. The amount already
-- determines the month count, so the column is informational only.
alter table public.transfer_claims
  add column if not exists plan_id text;

comment on column public.transfer_claims.plan_id is
  'term = 3 months / ₦1,500; season = 6 months / ₦3,000; legacy = old ₦750 receipts.';
