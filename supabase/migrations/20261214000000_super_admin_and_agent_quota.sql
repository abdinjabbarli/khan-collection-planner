-- KHAN Collection Planner: protected super_admin role + Agent Console request limits.
-- Run once in the Supabase SQL Editor of project scosqqqfvdyloqlaodpm, AFTER
-- 20261107000000_create_profiles.sql. Idempotent; safe to re-run. Contains no secrets.
--
-- Backward compatible:
--   * existing profiles rows keep every column and value; they gain role = 'user';
--   * existing grants are unchanged: clients still may only write display_name / brand_name,
--     so `role` cannot be set or changed through the API by anyone (not even a super_admin);
--   * the signup trigger (handle_new_user) is untouched and new users get role = 'user'.
-- Nothing here deletes or rewrites user data.

-- 1. Role column ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists role text not null default 'user';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'super_admin'));

comment on column public.profiles.role is
  'user | super_admin. Not writable by API clients (column grants + trigger). Change only in the SQL Editor.';

-- Re-assert the column grants from the first migration (role is deliberately absent).
revoke insert, update on table public.profiles from anon, authenticated;
grant insert (id, display_name, brand_name) on table public.profiles to authenticated;
grant update (display_name, brand_name) on table public.profiles to authenticated;

-- 2. Defence in depth: even if a future grant is too broad, API roles cannot set or change `role`.
create or replace function public.guard_profiles_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' and new.role is distinct from 'user' then
      raise exception 'role is not client-writable' using errcode = '42501';
    elsif tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'role is not client-writable' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before insert or update on public.profiles
  for each row execute function public.guard_profiles_role();

-- 3. Role helper used by the Agent Console functions.
--    SECURITY INVOKER: it runs as the caller and reads only the caller's own row through the
--    existing profiles_select_own policy, so it does not depend on the owner bypassing RLS.
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'super_admin' from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- 4. Server-side request log for Agent Console rate limits (timestamps only, no content) -----
create table if not exists public.agent_request_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('chat', 'propose', 'approve')),
  created_at timestamptz not null default now()
);

create index if not exists agent_request_log_user_kind_time
  on public.agent_request_log (user_id, kind, created_at desc);

comment on table public.agent_request_log is
  'Agent Console request timestamps for rate limiting. No message content. Rows older than 2 days are removed on the next Console request.';

alter table public.agent_request_log enable row level security;
alter table public.agent_request_log force row level security;

-- A super admin may add and read only their own rows, and delete only their own rows older than
-- 2 days (those no longer count toward any limit). No update. Adding rows only throttles yourself.
revoke all on table public.agent_request_log from anon, authenticated;
grant select, delete on table public.agent_request_log to authenticated;
grant insert (user_id, kind) on table public.agent_request_log to authenticated;

drop policy if exists "agent_log_select_own" on public.agent_request_log;
create policy "agent_log_select_own" on public.agent_request_log
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "agent_log_insert_own_admin" on public.agent_request_log;
create policy "agent_log_insert_own_admin" on public.agent_request_log
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_super_admin()));

drop policy if exists "agent_log_delete_own_old" on public.agent_request_log;
create policy "agent_log_delete_own_old" on public.agent_request_log
  for delete to authenticated
  using (user_id = (select auth.uid()) and created_at < now() - interval '2 days');

-- 5. Atomic quota check. Limits are fixed here, not supplied by the caller.
--    SECURITY INVOKER (runs as the caller under the policies above).
--    Returns true (allowed, and records the request) or false (limit reached).
--    Raises 42501 for anyone who is not a super_admin.
create or replace function public.consume_agent_quota(p_kind text)
returns boolean
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_window_limit int;
  v_window interval := interval '10 minutes';
  v_daily_limit int := 150;
  v_recent int;
  v_daily int;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not public.is_super_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_window_limit := case p_kind
    when 'chat' then 20
    when 'propose' then 6
    when 'approve' then 6
    else null
  end;
  if v_window_limit is null then
    raise exception 'unknown request kind' using errcode = '22023';
  end if;

  -- Serialise concurrent requests from the same user so the count cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  delete from public.agent_request_log
   where user_id = v_uid and created_at < now() - interval '2 days';

  select count(*) into v_recent from public.agent_request_log
   where user_id = v_uid and kind = p_kind and created_at > now() - v_window;
  select count(*) into v_daily from public.agent_request_log
   where user_id = v_uid and created_at > now() - interval '1 day';

  if v_recent >= v_window_limit or v_daily >= v_daily_limit then
    return false;
  end if;

  insert into public.agent_request_log (user_id, kind) values (v_uid, p_kind);
  return true;
end;
$$;

revoke all on function public.consume_agent_quota(text) from public, anon;
grant execute on function public.consume_agent_quota(text) to authenticated;

-- 6. Promote exactly one account (run separately, by hand, after checking the email) ----------
-- update public.profiles set role = 'super_admin'
--  where id = (select id from auth.users where email = 'YOUR-ADMIN-EMAIL' limit 1);
-- Verify:  select id, role from public.profiles where role = 'super_admin';
-- Revoke:  update public.profiles set role = 'user' where id = '<uuid>';
