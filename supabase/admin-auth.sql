-- Real admin login + private day counters.
-- Safe to re-run. Run in the Supabase SQL editor BEFORE deploying the matching site code.
--
-- 1. Dashboard -> Authentication -> Users -> Add user (email + a NEW password, auto-confirm).
-- 2. Run this whole file.
-- 3. Make that user the admin (do not commit your email to this public repo):
--      insert into public.admin_users (user_id)
--      select id from auth.users where email = 'YOUR_EMAIL'
--      on conflict do nothing;
-- 4. Dashboard -> Authentication -> Sign In / Providers -> turn off "Allow new users to sign up".

begin;

-- Who is an admin. RLS with no policies: the browser can never read or change this list.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Site content: anyone reads, only the admin writes.
-- Every older policy is dropped, because policies are OR-ed and one open policy would undo the rest.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array['about', 'experience', 'projects', 'blogs', 'hero_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format(
      'create policy "public read" on public.%I for select to anon, authenticated using (%s)',
      t, case when t = 'blogs' then 'published or (select public.is_admin())' else 'true' end);
    execute format(
      'create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Uploaded files. The restrictive policies block non-admin writes to this bucket even if an
-- older, looser policy is still there. Other buckets are unaffected.
drop policy if exists "portfolio-assets read" on storage.objects;
drop policy if exists "portfolio-assets admin write" on storage.objects;
drop policy if exists "portfolio-assets block insert" on storage.objects;
drop policy if exists "portfolio-assets block update" on storage.objects;
drop policy if exists "portfolio-assets block delete" on storage.objects;
create policy "portfolio-assets read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'portfolio-assets');
create policy "portfolio-assets admin write" on storage.objects
  for all to authenticated
  using (bucket_id = 'portfolio-assets' and (select public.is_admin()))
  with check (bucket_id = 'portfolio-assets' and (select public.is_admin()));
create policy "portfolio-assets block insert" on storage.objects
  as restrictive for insert to public
  with check (bucket_id <> 'portfolio-assets' or (select public.is_admin()));
create policy "portfolio-assets block update" on storage.objects
  as restrictive for update to public
  using (bucket_id <> 'portfolio-assets' or (select public.is_admin()))
  with check (bucket_id <> 'portfolio-assets' or (select public.is_admin()));
create policy "portfolio-assets block delete" on storage.objects
  as restrictive for delete to public
  using (bucket_id <> 'portfolio-assets' or (select public.is_admin()));

-- Private day counters. Labels, limits and dates live only here, never in the repo.
create table if not exists public.day_counters (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  label       text not null check (length(trim(label)) between 1 and 80),
  limit_days  integer not null check (limit_days between 1 and 3660),
  created_at  timestamptz not null default now()
);
create table if not exists public.day_counter_periods (
  id          uuid primary key default gen_random_uuid(),
  counter_id  uuid not null references public.day_counters (id) on delete cascade,
  start_date  date not null,
  end_date    date,  -- last counted day; null = still running
  note        text,
  created_at  timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index if not exists day_counter_periods_counter_idx on public.day_counter_periods (counter_id);

alter table public.day_counters enable row level security;
alter table public.day_counter_periods enable row level security;
revoke all on public.day_counters, public.day_counter_periods from anon;
grant select, insert, update, delete on public.day_counters, public.day_counter_periods to authenticated;

drop policy if exists "owner only" on public.day_counters;
create policy "owner only" on public.day_counters for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_admin()))
  with check (user_id = (select auth.uid()) and (select public.is_admin()));
drop policy if exists "owner only" on public.day_counter_periods;
create policy "owner only" on public.day_counter_periods for all to authenticated
  using (exists (select 1 from public.day_counters c where c.id = counter_id))
  with check (exists (select 1 from public.day_counters c where c.id = counter_id));

commit;
