-- ============================================================
-- 0009 — SUPER-ADMIN CONTENT EDITING FOR ANY RESTAURANT
--
-- Lets a super admin help out on a restaurant's website content (settings,
-- menu, career listings, translations, locations, gallery/hero images)
-- through the normal Admin Dashboard, even when they don't own it — e.g. a
-- real customer asked for support, or the super admin wants to show a
-- prospect a polished example before that prospect even has an account.
--
-- (Super admins can also OWN restaurants directly — multiple, if they want
-- several ready-made templates — which already works via the normal
-- owner-scoped policies with no schema change needed. This migration only
-- covers the *other* case: editing a restaurant they don't own.)
--
-- Mirrors the existing custom_domains_owner_* pattern from migration 0004
-- (`user_owns_restaurant(...) or is_super_admin()`), extended to the same
-- content_tables list introduced in 0002. Public read access is unchanged.
--
-- Idempotent and re-runnable.
-- ============================================================

do $$
declare
  t   text;
  content_tables text[] := array[
    'restaurant_settings', 'menu_categories', 'menu_items', 'career_jobs',
    'restaurant_translations', 'restaurant_locations', 'gallery_images',
    'hero_images'
  ];
begin
  foreach t in array content_tables loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_insert', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated '
      || 'with check (public.user_owns_restaurant(restaurant_id) or public.is_super_admin())',
      t || '_owner_insert', t);

    execute format('drop policy if exists %I on public.%I', t || '_owner_update', t);
    execute format(
      'create policy %I on public.%I for update to authenticated '
      || 'using (public.user_owns_restaurant(restaurant_id) or public.is_super_admin()) '
      || 'with check (public.user_owns_restaurant(restaurant_id) or public.is_super_admin())',
      t || '_owner_update', t);

    execute format('drop policy if exists %I on public.%I', t || '_owner_delete', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated '
      || 'using (public.user_owns_restaurant(restaurant_id) or public.is_super_admin())',
      t || '_owner_delete', t);
  end loop;
end $$;
