-- =====================================================================
-- Market pulse (dashboard) — a executer dans Supabase SQL Editor.
-- Breadth du jour (hausses vs baisses depuis l'ouverture) + annonces actives.
-- =====================================================================

create or replace function public.market_pulse()
returns table (up_count bigint, down_count bigint, flat_count bigint, total_listings bigint)
language sql
stable
as $$
  select
    count(*) filter (where s.last_price > s.day_open),
    count(*) filter (where s.last_price < s.day_open),
    count(*) filter (where s.last_price = s.day_open),
    (select coalesce(sum(quantity), 0)::bigint from public.skins_catalog)
  from public.price_state s
  where s.day_open is not null
    and s.last_price is not null
    and s.skin_slug not like 'idx-%';
$$;
