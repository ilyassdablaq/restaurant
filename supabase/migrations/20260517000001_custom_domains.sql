create table if not exists public.custom_domains (
  id           uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  domain       text not null unique,
  verified     boolean not null default false,
  txt_token    text not null default '',
  created_at   timestamptz not null default now()
);

alter table public.custom_domains enable row level security;

create policy "owner_manage_custom_domain"
  on public.custom_domains
  for all
  to authenticated
  using (
    restaurant_id in (
      select id from public.restaurants where owner_user_id = auth.uid()
    )
  )
  with check (
    restaurant_id in (
      select id from public.restaurants where owner_user_id = auth.uid()
    )
  );

create unique index if not exists custom_domains_restaurant_id_idx
  on public.custom_domains (restaurant_id);
