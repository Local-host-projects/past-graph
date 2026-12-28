-- Prompt-created goal clubs (optional persistence).
--
-- Goal clubs are stateless by design: the slug `goal--<words>--<hash>` carries
-- the prompt words, and topics/questions are re-derived from the live topic
-- catalogue + question bank on every read. Applying this migration simply
-- records created prompts (for analytics or a "recent clubs" list later).
-- The app works WITHOUT this table: inserts are best-effort and failures are
-- ignored. Question stem/options/answer/explanation/steps are never copied
-- here; one source of truth stays in `questions`.

create table if not exists public.prompt_clubs (
  slug text primary key,
  prompt text not null,
  title text not null,
  tokens text[] not null default '{}',
  topics text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.prompt_clubs enable row level security;

-- Written only by the server (service role). Public reads, if ever needed,
-- go through /api/clubs/group so answers are not exposed by table access.
revoke all on public.prompt_clubs from anon, authenticated;
