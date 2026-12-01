-- Past Graph — connected-content anchors (run in Supabase SQL editor)
-- Idempotent. Adds:
--   1. article/sim anchor columns on video_annotations
--   2. a generic content_connections edge table
--
-- The rule the schema enforces: a connection to a VIDEO is always a timed
-- section (t_start required), never "the whole video". Articles may point at
-- a section, a quote, or the full piece; sims at a named board or full board.

-- ============================================================ VIDEO ANNOTATIONS
alter table public.video_annotations
  add column if not exists article_anchor_kind text,
  add column if not exists article_anchor text,
  add column if not exists sim_anchor text;

alter table public.video_annotations drop constraint if exists video_annotations_article_anchor_check;
alter table public.video_annotations add constraint video_annotations_article_anchor_check
  check (article_anchor_kind is null or article_anchor_kind in ('full','section','quote'));

-- ============================================================ CONNECTIONS
create table if not exists public.content_connections (
  id                  uuid primary key default gen_random_uuid(),
  source_kind         text not null check (source_kind in ('video','article','sim','question')),
  source_id           text not null,
  target_kind         text not null check (target_kind in ('video','article','sim','question')),
  target_id           text not null,
  target_anchor_type  text not null default 'full' check (target_anchor_type in ('section','quote','full')),
  target_t_start      integer,
  target_t_end        integer,
  target_heading      text,
  target_quote        text,
  label               text not null,
  note                text,
  position            integer not null default 0,
  created_at          timestamptz not null default now(),

  -- video connections are sections, full stop
  constraint content_connections_video_section check (
    target_kind <> 'video' or (target_anchor_type = 'section' and target_t_start is not null)
  ),
  -- a section anchor names its heading; a quote anchor carries the quote
  constraint content_connections_section_heading check (
    target_anchor_type <> 'section' or target_kind = 'video' or target_heading is not null
  ),
  constraint content_connections_quote_body check (
    target_anchor_type <> 'quote' or target_quote is not null
  )
);

create index if not exists connections_source_idx
  on public.content_connections (source_kind, source_id, position);
create index if not exists connections_target_idx
  on public.content_connections (target_kind, target_id);

alter table public.content_connections enable row level security;

drop policy if exists "read connections" on public.content_connections;
create policy "read connections"
  on public.content_connections for select
  to anon, authenticated
  using (true);

-- Writes stay server-side (service role / SQL editor). No public insert policy.

-- ============================================================ EXAMPLES
-- Video section → article section:
-- insert into public.content_connections
--   (source_kind, source_id, target_kind, target_id, target_anchor_type,
--    target_heading, label, note, position)
-- values
--   ('video', '<video-uuid>', 'article', 'mitosis-bookkeeping', 'section',
--    'Why the bookkeeping matters', 'Where mitosis fits',
--    'The section after the 5:00 mark', 0);
--
-- Video section → a quote:
-- insert into public.content_connections
--   (source_kind, source_id, target_kind, target_id, target_anchor_type,
--    target_quote, label, position)
-- values
--   ('video', '<video-uuid>', 'article', 'mitosis-bookkeeping', 'quote',
--    'Every division is also an act of bookkeeping.', 'The bookkeeping line', 1);
--
-- Question → video SECTION (t_start is mandatory):
-- insert into public.content_connections
--   (source_kind, source_id, target_kind, target_id, target_anchor_type,
--    target_t_start, target_t_end, target_heading, label, position)
-- values
--   ('question', '<question-uuid>', 'video', '<video-uuid>', 'section',
--    312, 418, 'Projectiles, frame by frame', 'Watch the launch', 0);
