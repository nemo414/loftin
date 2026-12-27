-- Loftin Pre-Production Supabase Schema (PostgreSQL + RLS + Economy RPCs)
-- Safe to re-run (idempotent) in Supabase SQL Editor for Staging / Production.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default 'Learner',
  role text not null default 'user' check (role in ('user', 'admin')),
  coins integer not null default 50 check (coins >= 0),
  active_room_id text not null default 'starter_room',
  unlocked_rooms text[] not null default array['starter_room']::text[],
  starter_room_tier smallint not null default 0 check (starter_room_tier between 0 and 2),
  active_character_id text not null default 'anime_girl',
  character_style jsonb not null default '{}'::jsonb,
  room_preset text not null default 'starter' check (room_preset in ('starter', 'showcase')),
  room_level smallint not null default 1 check (room_level between 1 and 5),
  study_arc text not null default 'exam',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  source text not null default 'shop_coins',
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.room_layouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null,
  placed_items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, room_id)
);

create table if not exists public.study_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  method text not null check (method in ('pomodoro', 'flowtime', 'feynman', 'active_recall', 'interleaving', 'sq3r', 'spaced_repetition')),
  duration_minutes integer not null check (duration_minutes >= 10 and duration_minutes <= 180),
  completed_full_cycle boolean not null default true,
  focus_rating smallint not null check (focus_rating between 1 and 5),
  reflection_note text,
  coins_earned integer not null check (coins_earned >= 0),
  completed_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  rewarded_at timestamptz
);

create table if not exists public.review_topics (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  stage_index smallint not null default 0 check (stage_index between 0 and 4),
  next_review_at timestamptz,
  last_reviewed_at timestamptz,
  completed_reviews integer not null default 0 check (completed_reviews >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monthly_catalog (
  month_key text primary key, -- e.g. '2027-01'
  item_id text not null,
  name text not null,
  price integer not null check (price >= 0),
  active_from timestamptz not null,
  active_until timestamptz not null
);

-- Idempotent column & constraint migrations for existing databases
alter table public.profiles
  add column if not exists unlocked_rooms text[] not null default array['starter_room']::text[];

alter table public.profiles
  add column if not exists starter_room_tier smallint not null default 0;

alter table public.profiles
  add column if not exists settings jsonb not null default '{}'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_starter_room_tier_check;

alter table public.profiles
  add constraint profiles_starter_room_tier_check check (starter_room_tier between 0 and 2);

alter table public.study_sessions
  drop constraint if exists study_sessions_method_check;

alter table public.study_sessions
  add constraint study_sessions_method_check
  check (method in ('pomodoro', 'flowtime', 'feynman', 'active_recall', 'interleaving', 'sq3r', 'spaced_repetition'));

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.user_inventory enable row level security;
alter table public.room_layouts enable row level security;
alter table public.study_sessions enable row level security;
alter table public.tasks enable row level security;
alter table public.review_topics enable row level security;
alter table public.monthly_catalog enable row level security;

-- Policies: Idempotent drop + recreate so re-running never fails with ERROR 42710
drop policy if exists "profiles_own_select" on public.profiles;
create policy "profiles_own_select" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_own_insert" on public.profiles;
create policy "profiles_own_insert" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_own_update" on public.profiles;
create policy "profiles_own_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "inventory_own_select" on public.user_inventory;
create policy "inventory_own_select" on public.user_inventory
  for select using (auth.uid() = user_id);

drop policy if exists "layouts_own_all" on public.room_layouts;
create policy "layouts_own_all" on public.room_layouts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sessions_own_select" on public.study_sessions;
create policy "sessions_own_select" on public.study_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "tasks_own_all" on public.tasks;
create policy "tasks_own_all" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "review_topics_own_all" on public.review_topics;
create policy "review_topics_own_all" on public.review_topics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "monthly_catalog_public_read" on public.monthly_catalog;
create policy "monthly_catalog_public_read" on public.monthly_catalog
  for select using (true);

-- Server-Validated Economy RPC: Complete Study Session
create or replace function public.rpc_complete_session(
  p_session_id text,
  p_method text,
  p_duration_minutes integer,
  p_completed_full_cycle boolean,
  p_focus_rating smallint,
  p_task_bonus_count integer default 0,
  p_reflection_note text default null
) returns integer
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_base integer;
  v_task_bonus integer;
  v_reflection_bonus integer;
  v_total integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_duration_minutes < 10 then
    return 0;
  end if;

  v_base := floor(p_duration_minutes / 2.0);
  v_task_bonus := least(greatest(p_task_bonus_count, 0), 3) * 10;
  v_reflection_bonus := case
    when p_completed_full_cycle
      and p_method in ('feynman', 'active_recall', 'sq3r')
      and coalesce(length(trim(p_reflection_note)), 0) >= 50
    then 15
    else 0
  end;
  v_total := v_base + v_task_bonus + v_reflection_bonus;

  insert into public.study_sessions (
    id, user_id, method, duration_minutes, completed_full_cycle,
    focus_rating, reflection_note, coins_earned
  ) values (
    p_session_id, v_uid, p_method, p_duration_minutes, p_completed_full_cycle,
    p_focus_rating, p_reflection_note, v_total
  ) on conflict (id) do nothing;

  if found then
    update public.profiles
      set coins = coins + v_total, updated_at = now()
      where id = v_uid;
  end if;

  return v_total;
end;
$$;

-- Server-Validated Economy RPC: Atomic Item Purchase
create or replace function public.rpc_buy_item(
  p_item_id text,
  p_price integer
) returns boolean
language plpgsql
security definer
as $$
declare
  v_uid uuid := auth.uid();
  v_coins integer;
begin
  if v_uid is null or p_price < 0 then
    return false;
  end if;

  if exists (
    select 1 from public.user_inventory where user_id = v_uid and item_id = p_item_id
  ) then
    return false;
  end if;

  select coins into v_coins from public.profiles where id = v_uid for update;
  if v_coins is null or v_coins < p_price then
    return false;
  end if;

  update public.profiles set coins = coins - p_price, updated_at = now() where id = v_uid;
  insert into public.user_inventory (user_id, item_id) values (v_uid, p_item_id);
  return true;
end;
$$;

-- Beta Feedback table (anyone signed in or guest can submit feedback)
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('bug', 'idea', 'general')),
  message text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;
drop policy if exists "feedback_insert_any" on public.feedback;
create policy "feedback_insert_any" on public.feedback
  for insert with check (true);
