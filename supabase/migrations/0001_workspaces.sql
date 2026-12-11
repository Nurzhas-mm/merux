-- Merux Migration 0001: Workspaces table with Row Level Security + Optimistic Locking
-- Apply via Supabase CLI (`supabase db push`) or Supabase SQL Editor.

create table if not exists public.workspaces (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  data         jsonb not null default '{}'::jsonb,
  chat_history jsonb not null default '[]'::jsonb,
  lang         text not null default 'ru' check (lang in ('ru', 'kz', 'en')),
  plan         text not null default 'free',
  version      integer not null default 1 check (version >= 1),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_workspaces_updated_at on public.workspaces(updated_at desc);

create or replace function public.touch_workspace_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.touch_workspace_updated_at();

alter table public.workspaces enable row level security;

drop policy if exists own_select on public.workspaces;
create policy own_select on public.workspaces
  for select using (auth.uid() = user_id);

drop policy if exists own_insert on public.workspaces;
create policy own_insert on public.workspaces
  for insert with check (auth.uid() = user_id);

drop policy if exists own_update on public.workspaces;
create policy own_update on public.workspaces
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists own_delete on public.workspaces;
create policy own_delete on public.workspaces
  for delete using (auth.uid() = user_id);
