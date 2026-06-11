-- =====================================================================
-- Social (moat reseau) + multi-marches — a executer dans Supabase SQL Editor.
-- 1. Profils publics + leaderboard ; 2. cache des prix externes (Steam...).
-- =====================================================================

-- ---------- 1. Profils publics ----------
alter table public.profiles
  add column if not exists username text,
  add column if not exists public_portfolio boolean not null default false;

create unique index if not exists profiles_username_key on public.profiles (lower(username));

-- Classement : portfolios publics, derniere valeur connue + variation ~30 j.
create or replace function public.leaderboard(p_limit int default 50)
returns table (username text, user_id uuid, value double precision, change_pct double precision)
language sql
stable
as $$
  with latest as (
    select distinct on (user_id) user_id, value
    from public.portfolio_snapshots
    order by user_id, day desc
  ),
  past as (
    select distinct on (user_id) user_id, value
    from public.portfolio_snapshots
    where day <= current_date - 25
    order by user_id, day desc
  )
  select p.username, p.id, l.value,
         case when pa.value > 0 then (l.value - pa.value) / pa.value * 100 end
  from public.profiles p
  join latest l on l.user_id = p.id
  left join past pa on pa.user_id = p.id
  where p.public_portfolio = true
    and p.username is not null
    and l.value > 0
  order by l.value desc
  limit p_limit;
$$;

-- ---------- 2. Cache des prix externes (multi-marches) ----------
create table if not exists public.ext_prices (
  slug text not null,
  source text not null,
  price double precision not null,
  volume int,
  updated_at timestamptz not null default now(),
  primary key (slug, source)
);
-- table technique ecrite par le serveur (service role) ; lecture publique inoffensive
alter table public.ext_prices enable row level security;
drop policy if exists "ext prices read" on public.ext_prices;
create policy "ext prices read" on public.ext_prices for select using (true);
