-- ============================================================
-- RLS tenant-isolation test (pgTAP)
--
-- Proves that the owner-scoped policies from migration 0002 actually isolate
-- tenants. Run with:   supabase test db
-- (or:  psql "$DATABASE_URL" -1 -f supabase/tests/rls_tenant_isolation.test.sql)
--
-- Two restaurants (A, B) owned by two different auth users. We impersonate each
-- user via the `authenticated` role + a request.jwt.claims `sub`, exactly like
-- Supabase does at runtime, and assert that:
--   • tenant B cannot WRITE tenant A's content (insert blocked, update/delete
--     silently affect no rows)
--   • tenant B cannot READ tenant A's reservations (PII) at all
--   • tenant A retains full access to its own data
--   • a non-admin user cannot enumerate super_admins
--
-- Note: RLS makes an UPDATE/DELETE that matches no permitted rows a silent
-- no-op (0 rows), not an error — so we run those as plain statements and then
-- assert the data is unchanged. Only INSERT raises (42501) on a check violation.
-- ============================================================

begin;
select plan(10);

-- ─── Seed (runs as the table owner → bypasses RLS) ───────────
-- Minimal auth.users rows so the owner_user_id FK is satisfied.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'owner-a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'owner-b@test.local');

insert into public.restaurants (id, slug, name, owner_user_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'rest-a', 'Restaurant A', '00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-0000000000b1', 'rest-b', 'Restaurant B', '00000000-0000-0000-0000-00000000000b');

insert into public.menu_items (category_id, name, description, price, restaurant_id)
  values ('mains', 'A Signature Dish', 'tenant A only', '19', '00000000-0000-0000-0000-0000000000a1');

insert into public.restaurant_settings (key, value, restaurant_id)
  values ('name', 'Restaurant A', '00000000-0000-0000-0000-0000000000a1');

insert into public."Reservierung" (name, email, date, time, guests, restaurant_id)
  values ('Max Mustermann', 'max@guest.local', '2025-01-01', '19:00', 2, '00000000-0000-0000-0000-0000000000a1');

insert into public.gallery_images (restaurant_id, url)
  values ('00000000-0000-0000-0000-0000000000a1', 'https://example.test/a.jpg');


-- ════════════════════════════════════════════════════════════
-- Impersonate tenant B (the attacker)
-- ════════════════════════════════════════════════════════════
set local role authenticated;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-00000000000b', 'role', 'authenticated')::text,
  true
);

-- Public content IS readable across tenants (the website is public) …
select is(
  (select count(*)::int from public.menu_items where restaurant_id = '00000000-0000-0000-0000-0000000000a1'),
  1,
  'B can READ tenant A public menu (website content is public)'
);

-- … but B must NOT be able to WRITE tenant A content.
select throws_ok(
  $$ insert into public.menu_items (category_id, name, description, price, restaurant_id)
     values ('mains', 'injected', 'hack', '0', '00000000-0000-0000-0000-0000000000a1') $$,
  '42501', null,
  'B cannot INSERT into tenant A menu_items (RLS blocks)'
);

-- gallery_images uses a TEXT restaurant_id → exercises the text overload.
select throws_ok(
  $$ insert into public.gallery_images (restaurant_id, url)
     values ('00000000-0000-0000-0000-0000000000a1', 'https://evil.test/x.jpg') $$,
  '42501', null,
  'B cannot INSERT into tenant A gallery_images (text restaurant_id)'
);

-- Reservations are PII → invisible to other tenants.
select is(
  (select count(*)::int from public."Reservierung" where restaurant_id = '00000000-0000-0000-0000-0000000000a1'),
  0,
  'B cannot READ tenant A reservations (PII isolation)'
);

-- B attempts to tamper. Under RLS these match no permitted rows → silent no-ops.
update public.menu_items   set name = 'HIJACKED' where restaurant_id = '00000000-0000-0000-0000-0000000000a1';
update public.restaurants  set name = 'STOLEN'   where id            = '00000000-0000-0000-0000-0000000000a1';
update public.restaurant_settings set value = 'pwned' where restaurant_id = '00000000-0000-0000-0000-0000000000a1';
delete from public."Reservierung" where restaurant_id = '00000000-0000-0000-0000-0000000000a1';
delete from public.menu_items     where restaurant_id = '00000000-0000-0000-0000-0000000000a1';

-- Verify nothing was actually changed (B can still read the public content).
select is(
  (select name from public.menu_items where restaurant_id = '00000000-0000-0000-0000-0000000000a1' order by id limit 1),
  'A Signature Dish',
  'B UPDATE did not alter tenant A menu_items'
);
select is(
  (select name from public.restaurants where id = '00000000-0000-0000-0000-0000000000a1'),
  'Restaurant A',
  'B UPDATE did not alter tenant A restaurant'
);
select is(
  (select count(*)::int from public.menu_items where restaurant_id = '00000000-0000-0000-0000-0000000000a1'),
  1,
  'B DELETE did not remove tenant A menu_items'
);

-- A non-admin cannot enumerate the super-admin list.
select is(
  (select count(*)::int from public.super_admins),
  0,
  'Non-admin user sees no super_admins rows'
);


-- ════════════════════════════════════════════════════════════
-- Impersonate tenant A (the legitimate owner)
-- ════════════════════════════════════════════════════════════
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated')::text,
  true
);

-- A still sees its reservation → proves B's delete attempt had no effect.
select is(
  (select count(*)::int from public."Reservierung" where restaurant_id = '00000000-0000-0000-0000-0000000000a1'),
  1,
  'A CAN read its own reservations (B delete had no effect)'
);

select lives_ok(
  $$ insert into public.menu_items (category_id, name, description, price, restaurant_id)
     values ('mains', 'A new dish', 'ok', '12', '00000000-0000-0000-0000-0000000000a1') $$,
  'A CAN insert into its own menu_items'
);


reset role;
select * from finish();
rollback;
