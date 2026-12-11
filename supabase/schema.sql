-- Merux — Supabase Postgres Schema & Row Level Security (RLS)
-- Run this in your Supabase SQL Editor before enabling cloud sync in production.

create table if not exists public.workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  chat_history jsonb not null default '[]'::jsonb,
  lang text not null default 'ru',
  plan text not null default 'free',
  updated_at timestamptz not null default now()
);

-- Automatically refresh updated_at on every update
create or replace function public.set_workspace_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row
  execute function public.set_workspace_updated_at();

-- Enable Row Level Security
alter table public.workspaces enable row level security;

-- Authenticated users can only read, insert, and update their own workspace row
drop policy if exists "Users can view own workspace" on public.workspaces;
create policy "Users can view own workspace"
  on public.workspaces
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own workspace" on public.workspaces;
create policy "Users can create own workspace"
  on public.workspaces
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace" on public.workspaces;
create policy "Users can update own workspace"
  on public.workspaces
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
