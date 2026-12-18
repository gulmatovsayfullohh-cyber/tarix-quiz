alter table public.questions
  add column if not exists language text not null default 'uz',
  add column if not exists status text not null default 'published',
  add column if not exists deleted_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.questions
  drop constraint if exists questions_language_check,
  add constraint questions_language_check check (language in ('uz', 'ru')),
  drop constraint if exists questions_status_check,
  add constraint questions_status_check check (status in ('draft', 'published'));

create table if not exists public.admin_question_idempotency (
  idempotency_key uuid primary key,
  question_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_question_audit (
  id bigint generated always as identity primary key,
  question_id text not null,
  action text not null check (action in ('created', 'updated', 'deleted')),
  actor text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_question_idempotency enable row level security;
alter table public.admin_question_audit enable row level security;
revoke all on public.admin_question_idempotency, public.admin_question_audit from anon, authenticated;
grant select, insert, update, delete on public.admin_question_idempotency, public.admin_question_audit to service_role;

create or replace function public.save_admin_question(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key uuid := (p_payload ->> 'idempotencyKey')::uuid;
  v_question_id text;
  v_question jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(v_key::text, 0));

  select question_id into v_question_id
  from public.admin_question_idempotency
  where idempotency_key = v_key;

  if found then
    select to_jsonb(q) into v_question
    from public.questions q
    where q.id::text = v_question_id;
    return v_question;
  end if;

  insert into public.questions as inserted (
    fan, mavzu, savol, variantlar, javob, izoh, sinf, language, status,
    created_at, updated_at, deleted_at
  ) values (
    p_payload ->> 'fan',
    p_payload ->> 'mavzu',
    p_payload ->> 'savol',
    array(
      select jsonb_array_elements_text(p_payload -> 'variantlar')
    ),
    (p_payload ->> 'javob')::integer,
    p_payload ->> 'izoh',
    (p_payload ->> 'sinf')::integer,
    p_payload ->> 'language',
    p_payload ->> 'status',
    now(),
    now(),
    null
  )
  returning inserted.id::text, to_jsonb(inserted)
  into v_question_id, v_question;

  insert into public.admin_question_idempotency (idempotency_key, question_id)
  values (v_key, v_question_id);

  insert into public.admin_question_audit (question_id, action, actor)
  values (v_question_id, 'created', 'admin');

  return v_question;
end;
$$;

revoke all on function public.save_admin_question(jsonb) from public, anon, authenticated;
grant execute on function public.save_admin_question(jsonb) to service_role;
