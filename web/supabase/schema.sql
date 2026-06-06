-- =====================================================================
-- CS SkinCharts — schéma Supabase (Phase 4)
-- À exécuter dans Supabase Studio > SQL Editor (une fois).
-- Voir context.md §4 (modèle de données) et §8 (activation).
-- =====================================================================

-- ---------- profiles (1 ligne par utilisateur, porte le tier d'abo) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tier text not null default 'free' check (tier in ('free', 'tier1', 'tier2')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update using (auth.uid() = id);

-- Crée automatiquement un profil à l'inscription.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- catalogue browsable (Phase 2) ----------
create table if not exists public.skins_catalog (
  slug text primary key,
  market_hash_name text not null,
  weapon text not null,
  name text not null,
  exterior text not null,
  category text not null,
  is_special boolean not null default false,
  price double precision,
  low double precision,
  quantity integer,
  updated_at timestamptz not null default now()
);
create index if not exists skins_catalog_weapon_idx on public.skins_catalog (weapon);
create index if not exists skins_catalog_mhn_idx on public.skins_catalog (market_hash_name);
alter table public.skins_catalog enable row level security;
drop policy if exists "catalog public read" on public.skins_catalog;
create policy "catalog public read" on public.skins_catalog for select using (true);

-- RPC : liste des armes distinctes (facette de filtre /markets).
create or replace function public.catalog_weapons()
returns table (weapon text) language sql stable as $$
  select distinct weapon from public.skins_catalog order by weapon;
$$;

-- ---------- bougies OHLC ----------
create table if not exists public.candles (
  skin_slug text not null,
  source text not null,
  timeframe text not null,
  ts bigint not null,
  open double precision not null,
  high double precision not null,
  low double precision not null,
  close double precision not null,
  volume double precision,
  synthetic boolean not null default false,
  primary key (skin_slug, source, timeframe, ts)
);
alter table public.candles enable row level security;
drop policy if exists "candles public read" on public.candles;
create policy "candles public read" on public.candles for select using (true);

-- ---------- snapshots bruts (réservés au service role) ----------
create table if not exists public.price_snapshots (
  id bigint generated always as identity primary key,
  skin_slug text not null,
  source text not null,
  currency text not null,
  price double precision not null,
  low double precision,
  volume double precision,
  quantity integer,
  captured_at timestamptz not null
);
create index if not exists snapshots_skin_idx on public.price_snapshots (skin_slug, captured_at);
alter table public.price_snapshots enable row level security; -- aucune policy => seul le service role accède

-- ---------- watchlists (par utilisateur) ----------
create table if not exists public.watchlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  skin_slug text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, skin_slug)
);
alter table public.watchlists enable row level security;
drop policy if exists "watchlist self all" on public.watchlists;
create policy "watchlist self all" on public.watchlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- alertes (prêt pour la Phase 5) ----------
create table if not exists public.alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  skin_slug text not null,
  source text not null default 'steam',
  comparator text not null check (comparator in ('above', 'below')),
  threshold double precision not null,
  active boolean not null default true,
  last_triggered_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.alerts enable row level security;
drop policy if exists "alerts self all" on public.alerts;
create policy "alerts self all" on public.alerts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
