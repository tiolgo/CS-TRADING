-- =====================================================================
-- Migration « paiements Stripe » (Phase 6) — à exécuter dans Supabase SQL Editor.
-- Lie un profil à son client/abonnement Stripe. Idempotent.
-- =====================================================================

alter table public.profiles
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text;

create index if not exists profiles_stripe_customer_idx on public.profiles (stripe_customer_id);
