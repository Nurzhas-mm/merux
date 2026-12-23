-- Merux — Migration 0003: Prevent Client-Side Plan Self-Escalation via Direct PostgREST
-- Defense-in-depth alongside server-enforced auth.users.app_metadata.merux_plan.

create or replace function public.prevent_client_plan_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role text := coalesce(pg_catalog.current_setting('request.jwt.claim.role', true), '');
begin
  -- Allow privileged backend / admin SQL sessions (service_role / postgres) to manage plans freely
  if v_role = 'service_role' or current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  -- Direct client calls using SUPABASE_ANON_KEY + user JWT ('authenticated') can NEVER self-assign Standart/Pro
  if tg_op = 'INSERT' then
    new.plan := 'pending';
  elsif tg_op = 'UPDATE' then
    new.plan := old.plan;
  end if;
  return new;
end;
$$;

alter function public.touch_workspace_updated_at() set search_path = '';

drop trigger if exists trg_prevent_client_plan_escalation on public.workspaces;
create trigger trg_prevent_client_plan_escalation
  before insert or update on public.workspaces
  for each row
  execute function public.prevent_client_plan_escalation();

-- Lock down direct client writes on operational counters and funnel telemetry
revoke insert, update, delete on public.usage_counters from public, anon, authenticated;
revoke all on public.funnel_events from public, anon, authenticated;
