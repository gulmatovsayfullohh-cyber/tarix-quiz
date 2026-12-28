-- Keep separate URL sets for Solo test and League while sharing the same games.
alter table public.topic_links
  add column if not exists flow text not null default 'league';

alter table public.topic_links
  drop constraint if exists topic_links_flow_check;

alter table public.topic_links
  add constraint topic_links_flow_check check (flow in ('solo', 'league'));

update public.topic_links
set flow = 'solo'
where platform = 'solo';

alter table public.topic_links
  drop constraint if exists topic_links_topic_platform_variant_key;

drop index if exists public.topic_links_topic_platform_variant_idx;

alter table public.topic_links
  add constraint topic_links_topic_flow_platform_variant_key
  unique (topic_id, flow, platform, variant);

create index if not exists topic_links_topic_flow_platform_variant_idx
  on public.topic_links (topic_id, flow, platform, variant);
