-- ============================================================
-- 0006 — DELIVERY PII ANONYMIZATION (DSGVO retention)
--
-- Delivery orders contain personal data (name, email, phone, delivery address,
-- free-text notes). The statistics only need created_at, ordered items, fee and
-- total — never the personal fields — so we strip the PII early and keep the
-- anonymous fields for the yearly charts.
--
-- Two-stage retention (mirrors 0003 for reservations):
--   • After   7 days → strip the PII (name, email, phone, address, notes),
--                      keeping the anonymous fields (created_at, items, fee,
--                      total) the charts aggregate.
--   • After 365 days → delete the row entirely.
--
-- Both run automatically via pg_cron (one daily job each). Idempotent and
-- re-runnable.
-- ============================================================

create extension if not exists pg_cron;


-- ─── 1. Anonymize PII older than 7 days ──────────────────────
-- name / email / phone / address are NOT NULL, so they get a sentinel value;
-- notes is cleared. items / fee / total / created_at stay for the statistics.
create or replace function public.anonymize_old_deliveries()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  update public."Lieferung"
     set name    = 'Anonymisiert',
         email   = 'anonymized@deleted.invalid',
         phone   = '—',
         address = '—',
         notes   = null
   where created_at < now() - interval '7 days'
     and email <> 'anonymized@deleted.invalid';   -- skip already-anonymized rows
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 2. Purge deliveries entirely after 365 days ─────────────
-- Keeps the anonymized stats history for a full year, then removes the row.
create or replace function public.purge_expired_deliveries()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  delete from public."Lieferung"
   where created_at < now() - interval '365 days';
  get diagnostics affected = row_count;
  return affected;
end;
$$;


-- ─── 3. Schedule the daily jobs ──────────────────────────────
-- Unschedule first so re-running the migration doesn't create duplicates.
do $$ begin
  perform cron.unschedule('anonymize-old-deliveries');
exception when others then null; end $$;

select cron.schedule(
  'anonymize-old-deliveries',
  '20 3 * * *',                                   -- every day at 03:20 UTC
  $$ select public.anonymize_old_deliveries(); $$
);

do $$ begin
  perform cron.unschedule('purge-expired-deliveries');
exception when others then null; end $$;

select cron.schedule(
  'purge-expired-deliveries',
  '50 3 * * *',                                   -- every day at 03:50 UTC
  $$ select public.purge_expired_deliveries(); $$
);
