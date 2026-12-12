-- Provenance for the JAMB combination map.
--
-- The rows in `jamb_combos` predate a recorded source. These columns are
-- additive and nullable on purpose: an empty value is an honest "not checked
-- yet", not a licence to invent a brochure URL, year or date.
--
-- Apply after `schema.sql` on an existing database:
--   psql "$SUPABASE_DB_URL" -f supabase/jamb-combos-source.sql

alter table public.jamb_combos
  add column if not exists source_url  text,
  add column if not exists source_year text,
  add column if not exists checked_at  date;

comment on column public.jamb_combos.source_url is
  'The official JAMB brochure page or PDF this row was checked against. Null until researched.';
comment on column public.jamb_combos.source_year is
  'Brochure session, e.g. 2026/2027. Null until researched.';
comment on column public.jamb_combos.checked_at is
  'Date the row was last checked against the source. Null until researched.';

-- Do not backfill. A guessed URL, session or date is worse than an empty field.
-- Pathfinder shows "Source not recorded in this database yet" for null rows.
