-- ============================================================
-- 0004 — SUPER-ADMIN CUSTOM DOMAINS + AUTO-DISCONNECT ON DOWNGRADE
--
-- Part A — restores super-admin custom-domain management.
--   After 0002, custom_domains writes are owner-scoped. But the super-admin
--   dashboard adds/removes domains for arbitrary restaurants directly via the
--   client (not via an edge function), so it would now be blocked. We allow
--   super admins to write custom_domains in addition to the owner.
--
-- Part B — custom domains are a Pro feature, so a restaurant that is no longer
--   on the 'pro' plan must lose its custom domain. The Stripe/PayPal webhooks
--   already delete the domain on cancellation, but a plan change via the
--   super-admin dashboard or manual SQL would not. A trigger on restaurants
--   enforces it at the database level for ALL paths.
--
-- Idempotent and re-runnable.
-- ============================================================


-- ─── Part A. Super-admin write access to custom_domains ──────

-- True when the current user is listed in super_admins. SECURITY DEFINER so it
-- can read super_admins regardless of that table's own RLS.
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.super_admins where user_id = (select auth.uid())
  );
$$;

drop policy if exists "custom_domains_owner_insert" on public.custom_domains;
create policy "custom_domains_owner_insert" on public.custom_domains
  for insert to authenticated
  with check (public.user_owns_restaurant(restaurant_id) or public.is_super_admin());

drop policy if exists "custom_domains_owner_update" on public.custom_domains;
create policy "custom_domains_owner_update" on public.custom_domains
  for update to authenticated
  using (public.user_owns_restaurant(restaurant_id) or public.is_super_admin())
  with check (public.user_owns_restaurant(restaurant_id) or public.is_super_admin());

drop policy if exists "custom_domains_owner_delete" on public.custom_domains;
create policy "custom_domains_owner_delete" on public.custom_domains
  for delete to authenticated
  using (public.user_owns_restaurant(restaurant_id) or public.is_super_admin());


-- ─── Part B. Disconnect custom domains when plan leaves 'pro' ─

-- Ensure the plan column exists. Older databases created the restaurants table
-- before `plan` was introduced and 0001 only does `create table if not exists`,
-- so it may be missing. No-op where it already exists.
alter table public.restaurants add column if not exists plan text not null default 'free';

create or replace function public.disconnect_domains_on_downgrade()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The restaurant is no longer Pro → its custom domain(s) must stop resolving.
  delete from public.custom_domains where restaurant_id = new.id;
  return new;
end;
$$;

drop trigger if exists trg_disconnect_domains_on_downgrade on public.restaurants;
create trigger trg_disconnect_domains_on_downgrade
  after update of plan on public.restaurants
  for each row
  when (old.plan is distinct from new.plan and new.plan is distinct from 'pro')
  execute function public.disconnect_domains_on_downgrade();
