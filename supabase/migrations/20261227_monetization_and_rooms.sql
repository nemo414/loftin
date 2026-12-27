-- Loftin Monetization & Multi-Room Slots Migration (2026-12-27)
-- Append-only coin ledger, user entitlements, and per-user room slots with RLS.

create table if not exists public.coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  delta integer not null,
  source text not null check (source in ('study', 'purchase', 'pro_stipend', 'spend')),
  external_tx_id text unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_coin_ledger_user_created
  on public.coin_ledger (user_id, created_at desc);

alter table public.coin_ledger enable row level security;

drop policy if exists "Users can view own coin ledger" on public.coin_ledger;
create policy "Users can view own coin ledger"
  on public.coin_ledger
  for select
  using (auth.uid() = user_id);

-- Purchase and pro_stipend entries are written exclusively by service_role Edge Functions after webhook verification.
drop policy if exists "Users can record study and spend ledger entries" on public.coin_ledger;
create policy "Users can record study and spend ledger entries"
  on public.coin_ledger
  for insert
  with check (
    auth.uid() = user_id
    and source in ('study', 'spend')
  );

create table if not exists public.user_entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_pro boolean not null default false,
  pro_expires_at timestamptz,
  extra_room_slots integer not null default 0 check (extra_room_slots >= 0 and extra_room_slots <= 10),
  max_unlocked_grid_size integer not null default 8 check (max_unlocked_grid_size in (8, 10, 12, 16, 20, 24, 30, 40, 50)),
  owned_pet_coats text[] not null default array['cream_calico']::text[],
  updated_at timestamptz not null default now()
);

alter table public.user_entitlements enable row level security;

drop policy if exists "Users can view own entitlements" on public.user_entitlements;
create policy "Users can view own entitlements"
  on public.user_entitlements
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can update own non-pro entitlements" on public.user_entitlements;
create policy "Users can update own non-pro entitlements"
  on public.user_entitlements
  for insert
  with check (auth.uid() = user_id and is_pro = false);

create table if not exists public.room_slots (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'My Study Room',
  grid_size integer not null default 8 check (grid_size in (8, 10, 12, 16, 20, 24, 30, 40, 50)),
  floor_finish_id text not null default 'floor_oak_default',
  wall_finish_id text not null default 'wall_plaster_default',
  time_atmosphere_override text check (time_atmosphere_override is null or time_atmosphere_override in ('morning', 'noon', 'afternoon', 'night')),
  placed_items jsonb not null default '[]'::jsonb,
  pet_config jsonb not null default '{"enabled": false, "name": "Mochi", "coatId": "cream_calico"}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.room_slots enable row level security;

drop policy if exists "Users manage own room slots" on public.room_slots;
create policy "Users manage own room slots"
  on public.room_slots
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
