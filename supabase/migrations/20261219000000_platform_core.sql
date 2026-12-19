create table if not exists public.grades (
  id smallint primary key,
  title text not null,
  is_single_subject boolean not null default false
);

insert into public.grades (id, title, is_single_subject)
values
  (5, '5-sinf', true),
  (6, '6-sinf', true),
  (7, '7-sinf', false),
  (8, '8-sinf', false),
  (9, '9-sinf', false),
  (10, '10-sinf', false),
  (11, '11-sinf', false)
on conflict (id) do update set
  title = excluded.title,
  is_single_subject = excluded.is_single_subject;

alter table public.topics
  add column if not exists deleted_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.questions
  add column if not exists status text not null default 'published',
  add column if not exists deleted_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'questions_status_check'
      and conrelid = 'public.questions'::regclass
  ) then
    alter table public.questions
      add constraint questions_status_check check (status in ('draft', 'published'));
  end if;
end $$;

create table if not exists public.login_tokens (
  token text primary key,
  language text not null default 'uz' check (language in ('uz', 'ru', 'en')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'used', 'expired')),
  expires_at timestamptz not null,
  telegram_id text,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_telegram_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.users
  add column if not exists language text not null default 'uz',
  add column if not exists updated_at timestamptz not null default now();

alter table public.results
  add column if not exists question_answers jsonb not null default '[]'::jsonb,
  add column if not exists created_at timestamptz not null default now();

create index if not exists idx_topics_grade_subject_title
  on public.topics (grade, subject, title);
create index if not exists idx_topics_deleted_at
  on public.topics (deleted_at);
create index if not exists idx_questions_topic_status
  on public.questions (topic_id, status, deleted_at);
create index if not exists idx_questions_filter
  on public.questions (sinf, fan, mavzu, lang, status, deleted_at);
create index if not exists idx_questions_created_at
  on public.questions (created_at desc);
create index if not exists idx_results_user_taken
  on public.results (user_id, taken_at desc);
create index if not exists idx_login_tokens_status_expiry
  on public.login_tokens (status, expires_at);

alter table public.grades enable row level security;
alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.users enable row level security;
alter table public.results enable row level security;
alter table public.login_tokens enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "Public read topics" on public.topics;
create policy "Public read topics"
  on public.topics for select
  using (deleted_at is null);

drop policy if exists "Public read questions" on public.questions;
create policy "Public read published questions"
  on public.questions for select
  using (status = 'published' and deleted_at is null);

drop policy if exists "Public read grades" on public.grades;
create policy "Public read grades"
  on public.grades for select
  using (true);

revoke all on public.login_tokens, public.audit_log, public.users, public.results
  from anon, authenticated;
grant select on public.grades, public.topics to anon, authenticated;
grant select on public.questions to anon, authenticated;
