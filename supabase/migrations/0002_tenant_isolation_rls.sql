-- ============================================================
-- 0002 — TENANT ISOLATION (RLS HARDENING)
--
-- Fixes a critical broken-access-control issue: the initial schema granted
-- `for all to authenticated using (true) with check (true)` on every tenant
-- data table, so ANY logged-in restaurant owner could read, modify and delete
-- ANY other restaurant's data — including customer reservations (PII).
--
-- This migration replaces those permissive policies with the same owner-scoped
-- model the billing tables already use:
--   • Public website content (settings, menu, career, gallery, hero,
--     translations, locations, custom domains, ratings, restaurants) stays
--     publicly READABLE (anon + authenticated), but is WRITABLE only by the
--     owning restaurant.
--   • Reservations (Reservierung) are PII: anyone may submit one (public form),
--     but only the owning restaurant may read / update / delete them.
--   • super_admins is no longer enumerable — a user can only see their own row.
--
-- Idempotent and re-runnable: existing policies are dropped before recreate.
-- Edge functions use the service-role key and bypass RLS, so they are
-- unaffected.
-- ============================================================


-- ─── 1. Ownership helper functions ───────────────────────────
-- SECURITY DEFINER so the ownership lookup can read public.restaurants without
-- being constrained by its own RLS. Overloaded for the uuid restaurant_id
-- columns and the legacy text columns on gallery_images / hero_images.

create or replace function public.user_owns_restaurant(rid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.restaurants
    where id = rid and owner_user_id = (select auth.uid())
  );
$$;

create or replace function public.user_owns_restaurant(rid text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.restaurants
    where id::text = rid and owner_user_id = (select auth.uid())
  );
$$;


-- ─── 2. Public-content tables ────────────────────────────────
-- Public read (all roles); insert / update / delete restricted to the owner.
-- The owner check resolves to the uuid or text overload automatically based on
-- each table's restaurant_id column type.

do $$
declare
  t   text;
  pol record;
  content_tables text[] := array[
    'restaurant_settings', 'menu_categories', 'menu_items', 'career_jobs',
    'restaurant_translations', 'restaurant_locations', 'custom_domains',
    'gallery_images', 'hero_images'
  ];
begin
  foreach t in array content_tables loop
    -- Drop every existing policy so the final state is known-good.
    for pol in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = t
    loop
      execute format('drop policy if exists %I on public.%I', pol.policyname, t);
    end loop;

    execute format(
      'create policy %I on public.%I for select using (true)',
      t || '_public_read', t);

    execute format(
      'create policy %I on public.%I for insert to authenticated '
      || 'with check (public.user_owns_restaurant(restaurant_id))',
      t || '_owner_insert', t);

    execute format(
      'create policy %I on public.%I for update to authenticated '
      || 'using (public.user_owns_restaurant(restaurant_id)) '
      || 'with check (public.user_owns_restaurant(restaurant_id))',
      t || '_owner_update', t);

    execute format(
      'create policy %I on public.%I for delete to authenticated '
      || 'using (public.user_owns_restaurant(restaurant_id))',
      t || '_owner_delete', t);
  end loop;
end $$;


-- ─── 3. restaurants ──────────────────────────────────────────
-- Public read (slug → restaurant resolution); owner-only writes. New tenants
-- are created by the register-restaurant edge function (service role), which
-- bypasses RLS.

do $$
declare pol record;
begin
  for pol in select policyname from pg_policies
             where schemaname = 'public' and tablename = 'restaurants'
  loop
    execute format('drop policy if exists %I on public.restaurants', pol.policyname);
  end loop;
end $$;

create policy "restaurants_public_read" on public.restaurants
  for select using (true);
create policy "restaurants_owner_insert" on public.restaurants
  for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy "restaurants_owner_update" on public.restaurants
  for update to authenticated
  using (owner_user_id = (select auth.uid()))
  with check (owner_user_id = (select auth.uid()));
create policy "restaurants_owner_delete" on public.restaurants
  for delete to authenticated using (owner_user_id = (select auth.uid()));


-- ─── 4. ratings ──────────────────────────────────────────────
-- Reviews are public. Anyone may submit; only the owning restaurant may
-- moderate (update / delete).

do $$
declare pol record;
begin
  for pol in select policyname from pg_policies
             where schemaname = 'public' and tablename = 'ratings'
  loop
    execute format('drop policy if exists %I on public.ratings', pol.policyname);
  end loop;
end $$;

create policy "ratings_public_read" on public.ratings
  for select using (true);
create policy "ratings_anon_insert" on public.ratings
  for insert to anon with check (true);
create policy "ratings_auth_insert" on public.ratings
  for insert to authenticated with check (true);
create policy "ratings_owner_update" on public.ratings
  for update to authenticated
  using (public.user_owns_restaurant(restaurant_id))
  with check (public.user_owns_restaurant(restaurant_id));
create policy "ratings_owner_delete" on public.ratings
  for delete to authenticated using (public.user_owns_restaurant(restaurant_id));


-- ─── 5. Reservierung (PII) ───────────────────────────────────
-- Anyone may submit a reservation (public booking form). Reading, updating and
-- deleting are restricted to the owning restaurant. NO public read.

do $$
declare pol record;
begin
  for pol in select policyname from pg_policies
             where schemaname = 'public' and tablename = 'Reservierung'
  loop
    execute format('drop policy if exists %I on public."Reservierung"', pol.policyname);
  end loop;
end $$;

create policy "reservierung_anon_insert" on public."Reservierung"
  for insert to anon with check (true);
create policy "reservierung_auth_insert" on public."Reservierung"
  for insert to authenticated with check (true);
create policy "reservierung_owner_read" on public."Reservierung"
  for select to authenticated using (public.user_owns_restaurant(restaurant_id));
create policy "reservierung_owner_update" on public."Reservierung"
  for update to authenticated
  using (public.user_owns_restaurant(restaurant_id))
  with check (public.user_owns_restaurant(restaurant_id));
create policy "reservierung_owner_delete" on public."Reservierung"
  for delete to authenticated using (public.user_owns_restaurant(restaurant_id));


-- ─── 6. super_admins ─────────────────────────────────────────
-- A user may only check their own super-admin status, not enumerate the list.

do $$
declare pol record;
begin
  for pol in select policyname from pg_policies
             where schemaname = 'public' and tablename = 'super_admins'
  loop
    execute format('drop policy if exists %I on public.super_admins', pol.policyname);
  end loop;
end $$;

create policy "super_admins_self_read" on public.super_admins
  for select to authenticated using (user_id = (select auth.uid()));
