-- Merux — Migration 0002: Persistent Atomic Quotas & Privacy-Safe Funnel Analytics
-- Backward-compatible: preserves all existing workspaces rows.

-- 1. Persistent daily usage counters (survives container restarts & multi-instance deploys)
create table if not exists public.usage_counters (
  key text primary key,
  chat_count int not null default 0,
  upload_count int not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_usage_counters_updated_at
  on public.usage_counters (updated_at);

alter table public.usage_counters enable row level security;

drop policy if exists "Users can read own usage counter" on public.usage_counters;
create policy "Users can read own usage counter"
  on public.usage_counters
  for select
  to authenticated
  using (key like ('%:user:' || auth.uid()::text));

-- Atomic concurrency-safe increment function (callable strictly by service_role)
create or replace function public.increment_usage_counter(
  p_key text,
  p_kind text,
  p_limit int
)
returns table(allowed boolean, chat_count int, upload_count int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chat int;
  v_upload int;
begin
  if p_kind not in ('chat', 'upload') then
    raise exception 'Invalid usage kind: %', p_kind;
  end if;

  insert into public.usage_counters as uc (key, chat_count, upload_count, updated_at)
  values (p_key, 0, 0, now())
  on conflict (key) do nothing;

  select uc.chat_count, uc.upload_count
    into v_chat, v_upload
    from public.usage_counters uc
   where uc.key = p_key
   for update;

  if p_kind = 'chat' then
    if v_chat >= p_limit then
      return query select false, v_chat, v_upload;
      return;
    end if;
    v_chat := v_chat + 1;
    update public.usage_counters
       set chat_count = v_chat, updated_at = now()
     where key = p_key;
    return query select true, v_chat, v_upload;
    return;
  else
    if v_upload >= p_limit then
      return query select false, v_chat, v_upload;
      return;
    end if;
    v_upload := v_upload + 1;
    update public.usage_counters
       set upload_count = v_upload, updated_at = now()
     where key = p_key;
    return query select true, v_chat, v_upload;
    return;
  end if;
end;
$$;

revoke all on function public.increment_usage_counter(text, text, int) from public, anon, authenticated;
grant execute on function public.increment_usage_counter(text, text, int) to service_role;

-- 3. Privacy-first funnel events (strictly no PII, no financial values, no emails/IPs)
create table if not exists public.funnel_events (
  id bigint generated always as identity primary key,
  event_day date not null default (now() at time zone 'Asia/Almaty')::date,
  event_name text not null,
  lang text not null default 'RU',
  tier text not null default 'guest',
  created_at timestamptz not null default now()
);

create index if not exists idx_funnel_events_day_name
  on public.funnel_events (event_day, event_name);

alter table public.funnel_events enable row level security;
