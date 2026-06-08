-- =====================================================================
-- Migration « maintien marché 1h/1d » — à exécuter dans Supabase SQL Editor.
-- État par skin pour l'écriture "changes-only" (on n'écrit une bougie que si le prix bouge).
-- =====================================================================

create table if not exists public.price_state (
  skin_slug text primary key,
  last_price double precision,
  day_ts bigint,
  day_open double precision,
  day_high double precision,
  day_low double precision,
  updated_at timestamptz not null default now()
);

alter table public.price_state enable row level security;
-- Aucune policy : table interne, accès via service role uniquement.
