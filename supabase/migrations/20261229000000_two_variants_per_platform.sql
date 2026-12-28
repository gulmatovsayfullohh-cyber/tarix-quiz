-- Replace per-difficulty links with two platform variants.
-- Keep the two most useful existing URLs per topic/platform, preferring easy,
-- then medium, then hard links. Bamboozle's existing 1/2 variants stay first.
alter table public.topic_links
  drop constraint if exists topic_links_topic_id_platform_difficulty_variant_key;

drop index if exists public.topic_links_topic_id_platform_difficulty_variant_idx;
drop index if exists public.idx_topic_links_topic_platform;

with ranked_links as (
  select
    id,
    row_number() over (
      partition by topic_id, platform
      order by
        case difficulty when 'easy' then 0 when 'medium' then 1 else 2 end,
        variant,
        updated_at desc,
        id
    ) as slot
  from public.topic_links
)
delete from public.topic_links as links
using ranked_links as ranked
where links.id = ranked.id
  and ranked.slot > 2;

with ranked_links as (
  select
    id,
    row_number() over (
      partition by topic_id, platform
      order by
        case difficulty when 'easy' then 0 when 'medium' then 1 else 2 end,
        variant,
        updated_at desc,
        id
    ) as slot
  from public.topic_links
)
update public.topic_links as links
set difficulty = 'easy',
    variant = ranked.slot::smallint,
    updated_at = now()
from ranked_links as ranked
where links.id = ranked.id;

alter table public.topic_links
  drop constraint if exists topic_links_variant_check;

alter table public.topic_links
  add constraint topic_links_variant_check check (variant between 1 and 2);

alter table public.topic_links
  add constraint topic_links_topic_platform_variant_key
  unique (topic_id, platform, variant);

create index if not exists topic_links_topic_platform_variant_idx
  on public.topic_links (topic_id, platform, variant);
