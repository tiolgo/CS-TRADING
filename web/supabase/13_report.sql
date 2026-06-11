-- =====================================================================
-- Rapport de marche — a executer dans Supabase SQL Editor.
-- Movers sur une fenetre de N jours (bougies 1d), pour le market report.
-- =====================================================================

create or replace function public.window_movers(p_days int default 30, p_dir text default 'up', p_limit int default 10)
returns table (slug text, first_close double precision, last_close double precision, change_pct double precision)
language sql
stable
as $$
  with w as (
    select c.skin_slug,
           (array_agg(c.close order by c.ts asc))[1]  as first_close,
           (array_agg(c.close order by c.ts desc))[1] as last_close,
           count(*) as n
    from public.candles c
    where c.source = 'skinport'
      and c.timeframe = '1d'
      and c.synthetic = false
      and c.skin_slug not like 'idx-%'
      and c.ts >= extract(epoch from now() - (p_days || ' days')::interval)::bigint
    group by c.skin_slug
  )
  select w.skin_slug,
         w.first_close,
         w.last_close,
         (w.last_close - w.first_close) / w.first_close * 100 as change_pct
  from w
  join public.skins_catalog k on k.slug = w.skin_slug
  where w.n >= 5
    and w.first_close > 0
    and w.last_close >= 0.5
    and coalesce(k.quantity, 0) >= 5
  order by
    case when p_dir = 'up'   then (w.last_close - w.first_close) / w.first_close end desc nulls last,
    case when p_dir = 'down' then (w.last_close - w.first_close) / w.first_close end asc  nulls last
  limit p_limit;
$$;
