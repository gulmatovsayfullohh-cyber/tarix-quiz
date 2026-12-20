create table if not exists public.external_link_clicks (
  link_id text primary key,
  count bigint not null default 0
);

create or replace function public.increment_external_link_click(p_link_id text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.external_link_clicks (link_id, count)
  values (p_link_id, 1)
  on conflict (link_id)
  do update set count = public.external_link_clicks.count + 1;
$$;

revoke all on public.external_link_clicks from anon, authenticated;
revoke all on function public.increment_external_link_click(text) from public, anon, authenticated;
