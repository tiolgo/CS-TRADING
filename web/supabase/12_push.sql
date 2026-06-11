-- =====================================================================
-- Web Push (PWA) — a executer dans Supabase SQL Editor.
-- Abonnements push par utilisateur (plusieurs appareils possibles).
-- =====================================================================

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
drop policy if exists "push owner all" on public.push_subscriptions;
create policy "push owner all" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
