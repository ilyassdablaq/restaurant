-- ============================================================
-- 0003 — RESERVATION PII ANONYMIZATION (DSGVO retention)
--
-- Reservations contain personal data (name, email, free-text notes). The
-- yearly statistics chart only needs date / time / guests, so we do NOT need
-- to keep the personal data around.
--
-- Two-stage retention:
--   • After  7 days → strip the PII (name, email, notes), keeping only the
--                     anonymous fields the chart aggregates (date, time, guests).
--   • After 365 days → delete the row entirely.
--
-- Both run automatically via pg_cron (one daily job each). Idempotent and
-- re-runnable.
-- ============================================================

-- pg_cron lets Postgres run scheduled jobs. On Supabase it can also be enabled
-- via Dashboard → Database → Extensions.
create extension if not exists pg_cron;


-- ─── 1. Anonymize PII older than 7 days ──────────────────────
-- name / email are NOT NULL, so they get a sentinel value; notes is cleared.
-- Returns the number of rows anonymized (handy for logging / manual runs).
create or replace function public.anonymize_old_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  update public."Reservierung"
     set name  = 'Anonymisiert',
         email = 'anonymized@deleted.invalid',
         notes = null
   where created_at < now() - interval '7 days'
     and email <> 'anonymized@deleted.invalid';   -- skip already-anonymized rows
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 2. Purge reservations entirely after 365 days ───────────
-- Keeps the stats history for a full year, then removes the row completely.
create or replace function public.purge_expired_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  delete from public."Reservierung"
   where created_at < now() - interval '365 days';
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 3. Schedule the daily jobs ──────────────────────────────
-- Unschedule first so re-running the migration doesn't create duplicates.
do $$ begin
  perform cron.unschedule('anonymize-old-reservations');
exception when others then null; end $$;

select cron.schedule(
  'anonymize-old-reservations',
  '15 3 * * *',                                   -- every day at 03:15 UTC
  $$ select public.anonymize_old_reservations(); $$
);

do $$ begin
  perform cron.unschedule('purge-expired-reservations');
exception when others then null; end $$;

select cron.schedule(
  'purge-expired-reservations',
  '45 3 * * *',                                   -- every day at 03:45 UTC
  $$ select public.purge_expired_reservations(); $$
);
