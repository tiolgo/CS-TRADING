-- =====================================================================
-- Deal scanner v1 — a executer dans Supabase SQL Editor.
-- Un "deal" = prix actuel nettement sous la mediane 7 jours, avec liquidite.
-- =====================================================================

create or replace function public.market_deals(p_limit int default 50)
returns table (
  slug text,
  last_price double precision,
  median7 double precision,
  discount_pct double precision,
  quantity int
)
language sql
stable
as $$
  with med as (
    select c.skin_slug,
           percentile_cont(0.5) within group (order by c.close) as median7,
           count(*) as n
    from public.candles c
    where c.source = 'skinport'
      and c.timeframe = '1d'
      and c.ts >= extract(epoch from now() - interval '8 days')::bigint
      and c.synthetic = false
      and c.skin_slug not like 'idx-%'
    group by c.skin_slug
  )
  select s.skin_slug,
         s.last_price,
         m.median7,
         (s.last_price - m.median7) / m.median7 * 100 as discount_pct,
         coalesce(k.quantity, 0)::int
  from public.price_state s
  join med m on m.skin_slug = s.skin_slug
  join public.skins_catalog k on k.slug = s.skin_slug
  where m.n >= 4
    and m.median7 > 0
    and s.last_price is not null
    and s.last_price >= 1
    and coalesce(k.quantity, 0) >= 5
    and s.last_price <= m.median7 * 0.92
  order by discount_pct asc
  limit p_limit;
$$;
