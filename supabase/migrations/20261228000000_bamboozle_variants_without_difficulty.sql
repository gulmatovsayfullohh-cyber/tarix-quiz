with ranked_bamboozle_links as (
  select
    id,
    row_number() over (
      partition by topic_id, variant
      order by
        case difficulty when 'easy' then 0 when 'medium' then 1 else 2 end,
        updated_at desc,
        id
    ) as position
  from public.topic_links
  where platform = 'bamboozle'
)
delete from public.topic_links as links
using ranked_bamboozle_links as ranked
where links.id = ranked.id
  and ranked.position > 1;

update public.topic_links
set difficulty = 'easy',
    updated_at = now()
where platform = 'bamboozle'
  and difficulty <> 'easy';
