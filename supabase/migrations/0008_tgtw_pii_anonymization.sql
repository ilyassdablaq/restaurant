-- ============================================================
-- 0008 — TOO GOOD TO WASTE PII ANONYMIZATION (DSGVO retention)
--
-- tgtw_reservations contain personal data (name, email, phone). Statistics and
-- pickup handling only need them briefly, so we strip the PII early and keep the
-- anonymous fields (created_at, quantity, total) for any reporting.
--
-- Two-stage retention (mirrors 0006 for deliveries):
--   • After   7 days → strip the PII (name, email, phone, pickup_code).
--   • After 365 days → delete the row entirely.
--
-- Both run automatically via pg_cron (one daily job each). Idempotent and
-- re-runnable.
-- ============================================================

create extension if not exists pg_cron;


-- ─── 1. Anonymize PII older than 7 days ──────────────────────
create or replace function public.anonymize_old_tgtw_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  update public.tgtw_reservations
     set name        = 'Anonymisiert',
         email       = 'anonymized@deleted.invalid',
         phone       = '—',
         pickup_code = ''
   where created_at < now() - interval '7 days'
     and email <> 'anonymized@deleted.invalid';   -- skip already-anonymized rows
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 2. Purge reservations entirely after 365 days ───────────
create or replace function public.purge_expired_tgtw_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  delete from public.tgtw_reservations
   where created_at < now() - interval '365 days';
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 3. Schedule the daily jobs ──────────────────────────────
do $$ begin
  perform cron.unschedule('anonymize-old-tgtw-reservations');
exception when others then null; end $$;

select cron.schedule(
  'anonymize-old-tgtw-reservations',
  '25 3 * * *',                                   -- every day at 03:25 UTC
  $$ select public.anonymize_old_tgtw_reservations(); $$
);

do $$ begin
  perform cron.unschedule('purge-expired-tgtw-reservations');
exception when others then null; end $$;

select cron.schedule(
  'purge-expired-tgtw-reservations',
  '55 3 * * *',                                   -- every day at 03:55 UTC
  $$ select public.purge_expired_tgtw_reservations(); $$
);
