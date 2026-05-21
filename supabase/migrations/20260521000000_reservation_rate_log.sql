-- reservation_rate_log: IP-based rate limiting for the /reserve Edge Function.
-- Rows older than 2 hours are deleted by the Edge Function itself (DSGVO/GDPR).

create table if not exists public.reservation_rate_log (
  id         bigserial primary key,
  ip         text        not null,
  created_at timestamptz not null default now()
);

-- Index for the window query: WHERE ip = $1 AND created_at >= $2
create index if not exists reservation_rate_log_ip_created_at
  on public.reservation_rate_log (ip, created_at desc);

-- RLS: Edge Function uses service_role key → bypasses RLS.
-- No direct client access needed, so deny everything for anon/authenticated.
alter table public.reservation_rate_log enable row level security;

-- Explicit deny policies (belt-and-suspenders).
-- Use DO blocks so re-running the migration is idempotent.
do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'reservation_rate_log'
      and policyname = 'no_select'
  ) then
    execute 'create policy "no_select" on public.reservation_rate_log for select using (false)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'reservation_rate_log'
      and policyname = 'no_insert'
  ) then
    execute 'create policy "no_insert" on public.reservation_rate_log for insert with check (false)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'reservation_rate_log'
      and policyname = 'no_update'
  ) then
    execute 'create policy "no_update" on public.reservation_rate_log for update using (false)';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'reservation_rate_log'
      and policyname = 'no_delete'
  ) then
    execute 'create policy "no_delete" on public.reservation_rate_log for delete using (false)';
  end if;
end $$;
