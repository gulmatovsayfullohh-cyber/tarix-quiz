create table if not exists public.topic_links (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  platform text not null check (platform in ('solo', 'kahoot', 'blooket', 'gimkit', 'bamboozle')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  variant smallint not null default 1 check (variant between 1 and 3),
  url text not null check (url ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (topic_id, platform, difficulty, variant)
);

create index if not exists idx_topic_links_topic_platform
  on public.topic_links (topic_id, platform, difficulty, variant);

alter table public.topic_links enable row level security;

drop policy if exists "Public read topic links" on public.topic_links;
create policy "Public read topic links"
  on public.topic_links for select
  using (true);

grant select on public.topic_links to anon, authenticated;
grant select, insert, update, delete on public.topics, public.topic_links, public.questions to service_role;

insert into public.topic_links (topic_id, platform, difficulty, variant, url)
select id, 'kahoot', 'medium', 1, kahoot_url
from public.topics
where kahoot_url ~* '^https?://'
on conflict (topic_id, platform, difficulty, variant)
do update set url = excluded.url;

insert into public.topic_links (topic_id, platform, difficulty, variant, url)
select id, 'blooket', 'medium', 1, blooket_url
from public.topics
where blooket_url ~* '^https?://'
on conflict (topic_id, platform, difficulty, variant)
do update set url = excluded.url;

insert into public.topic_links (topic_id, platform, difficulty, variant, url)
select id, 'gimkit', 'medium', 1, gimkit_url
from public.topics
where gimkit_url ~* '^https?://'
on conflict (topic_id, platform, difficulty, variant)
do update set url = excluded.url;

insert into public.topic_links (topic_id, platform, difficulty, variant, url)
select id, 'bamboozle', 'medium', 1, bamboozle_url
from public.topics
where bamboozle_url ~* '^https?://'
on conflict (topic_id, platform, difficulty, variant)
do update set url = excluded.url;

update public.topics
set kahoot_url = '',
    blooket_url = '',
    gimkit_url = '',
    bamboozle_url = '';

delete from public.questions;
