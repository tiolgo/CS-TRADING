-- =====================================================================
-- Top hausses / baisses du jour (dashboard home) — à exécuter dans Supabase SQL Editor.
-- Variation intraday = (last_price - day_open) / day_open, depuis price_state.
-- =====================================================================

create or replace function public.top_movers(p_dir text, p_limit int default 5)
returns table (slug text, change_pct double precision)
language sql
stable
as $$
  select
    s.skin_slug as slug,
    ((s.last_price - s.day_open) / s.day_open) * 100 as change_pct
  from public.price_state s
  where s.day_open is not null
    and s.day_open > 0
    and s.last_price is not null
    and s.last_price <> s.day_open
  order by
    case
      when p_dir = 'up' then ((s.last_price - s.day_open) / s.day_open)
      else -((s.last_price - s.day_open) / s.day_open)
    end desc
  limit p_limit;
$$;
