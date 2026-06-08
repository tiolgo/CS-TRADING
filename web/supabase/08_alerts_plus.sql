-- =====================================================================
-- Alertes avancees + canaux de notification — a executer dans Supabase SQL Editor.
-- =====================================================================

-- Alertes en pourcentage (monte/baisse de X% depuis la creation).
alter table public.alerts add column if not exists ref_price double precision;
alter table public.alerts drop constraint if exists alerts_comparator_check;
alter table public.alerts
  add constraint alerts_comparator_check
  check (comparator in ('above', 'below', 'pct_up', 'pct_down'));

-- Canaux de notification par utilisateur (Discord webhook, Telegram chat id).
create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  discord_webhook text,
  telegram_chat_id text,
  updated_at timestamptz not null default now()
);

alter table public.notification_settings enable row level security;

drop policy if exists "notif owner read" on public.notification_settings;
create policy "notif owner read" on public.notification_settings for select using (auth.uid() = user_id);

drop policy if exists "notif owner insert" on public.notification_settings;
create policy "notif owner insert" on public.notification_settings for insert with check (auth.uid() = user_id);

drop policy if exists "notif owner update" on public.notification_settings;
create policy "notif owner update" on public.notification_settings for update using (auth.uid() = user_id);
