-- =====================================================================
-- Migration « temps réel » (Phase 8) — à exécuter dans Supabase SQL Editor.
-- Active Supabase Realtime sur la table candles (push des nouvelles bougies).
-- Idempotent.
-- =====================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'candles'
  ) then
    alter publication supabase_realtime add table public.candles;
  end if;
end $$;
