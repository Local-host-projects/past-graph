-- Collaboration v2 — multi-anchor study sets.
--
-- This is the dedicated-table version of the v2 model. The live app currently
-- stores the same JSON shapes in the service-role-only `events` ledger so it
-- works without a migration. Run this file when the owner is ready to move the
-- store; the public API and UI do not change.
--
-- Additive and idempotent. No v1 `events` rows are touched.

create table if not exists public.collab_shares (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  owner uuid not null references auth.users(id) on delete cascade,
  from_name text not null,
  kind text not null check (kind in ('article', 'video', 'youtube')),
  target jsonb not null,
  note text,
  recipient text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collab_anchors (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.collab_shares(id) on delete cascade,
  kind text not null check (kind in ('article', 'video')),
  label text not null,
  selector jsonb not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.collab_anchor_questions (
  anchor_id uuid not null references public.collab_anchors(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  position integer not null default 0,
  primary key (anchor_id, question_id)
);

create table if not exists public.collab_respondents (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.collab_shares(id) on delete cascade,
  respondent_key text not null,
  name text not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (share_id, respondent_key)
);

create table if not exists public.collab_answers (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.collab_shares(id) on delete cascade,
  anchor_id uuid not null references public.collab_anchors(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  respondent_id uuid not null references public.collab_respondents(id) on delete cascade,
  picked text not null,
  correct boolean not null,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  unique (anchor_id, question_id, respondent_id)
);

create table if not exists public.collab_answer_history (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references public.collab_answers(id) on delete cascade,
  picked text not null,
  correct boolean not null,
  revision integer not null,
  created_at timestamptz not null default now()
);

create index if not exists collab_shares_owner_created_idx
  on public.collab_shares (owner, created_at desc);
create index if not exists collab_anchors_share_position_idx
  on public.collab_anchors (share_id, position);
create index if not exists collab_answers_share_idx
  on public.collab_answers (share_id);
create index if not exists collab_answers_anchor_question_idx
  on public.collab_answers (anchor_id, question_id);

-- Service-role only: the public recipient and owner views are mediated by the
-- Next.js API, which strips answer keys from recipient payloads.
alter table public.collab_shares enable row level security;
alter table public.collab_anchors enable row level security;
alter table public.collab_anchor_questions enable row level security;
alter table public.collab_respondents enable row level security;
alter table public.collab_answers enable row level security;
alter table public.collab_answer_history enable row level security;

revoke all on public.collab_shares from public, anon, authenticated;
revoke all on public.collab_anchors from public, anon, authenticated;
revoke all on public.collab_anchor_questions from public, anon, authenticated;
revoke all on public.collab_respondents from public, anon, authenticated;
revoke all on public.collab_answers from public, anon, authenticated;
revoke all on public.collab_answer_history from public, anon, authenticated;

grant all on public.collab_shares to service_role;
grant all on public.collab_anchors to service_role;
grant all on public.collab_anchor_questions to service_role;
grant all on public.collab_respondents to service_role;
grant all on public.collab_answers to service_role;
grant all on public.collab_answer_history to service_role;
