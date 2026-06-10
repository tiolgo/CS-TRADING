-- =====================================================================
-- Dashboard v2 — a executer dans Supabase SQL Editor.
-- Suivi de visite ("since your last visit"), brief quotidien Discord,
-- historique de valeur du portfolio.
-- =====================================================================

-- Suivi de visite (banniere "while you were away")
alter table public.profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists prev_visit_at timestamptz;

-- Opt-in brief matinal Discord
alter table public.notification_settings
  add column if not exists daily_brief boolean not null default false;

-- Snapshot quotidien de la valeur du portfolio (ecrit par le cron, lecture par l'owner)
create table if not exists public.portfolio_snapshots (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  value double precision not null,
  primary key (user_id, day)
);

alter table public.portfolio_snapshots enable row level security;
drop policy if exists "snapshots owner read" on public.portfolio_snapshots;
create policy "snapshots owner read" on public.portfolio_snapshots for select using (auth.uid() = user_id);
