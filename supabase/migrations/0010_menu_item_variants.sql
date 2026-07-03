-- ============================================================
-- 0010 — MENU ITEM SIZE VARIANTS (Klein / Medium / Groß …)
--
-- Some dishes are sold in several sizes — classically pizza (26/30/40 cm),
-- but also drinks (0,3 l / 0,5 l) or portions (klein / normal / groß).
-- Each size has its own price.
--
-- We add an optional `variants` jsonb column that holds an ordered array of
-- { "label": "<size name>", "price": "<price>" } objects. When it is null or
-- an empty array the dish behaves exactly as before and the single `price`
-- column is shown. When it has entries the website renders one price per size.
--
-- Storing this as jsonb (rather than a separate table) keeps the existing
-- single-query menu fetch untouched and needs no extra RLS — the column rides
-- along on the already-secured menu_items row.
--
-- Idempotent and re-runnable.
-- ============================================================

alter table public.menu_items
  add column if not exists variants jsonb null;
