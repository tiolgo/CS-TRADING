-- =====================================================================
-- Portfolio (positions par utilisateur) — à exécuter dans Supabase SQL Editor.
-- =====================================================================

create table if not exists public.portfolio (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  skin_slug text not null,
  quantity double precision not null default 1,
  buy_price double precision, -- prix d'achat unitaire (cost basis), nullable
  note text,
  created_at timestamptz not null default now()
);

alter table public.portfolio enable row level security;

drop policy if exists "portfolio owner read" on public.portfolio;
create policy "portfolio owner read" on public.portfolio for select using (auth.uid() = user_id);

drop policy if exists "portfolio owner insert" on public.portfolio;
create policy "portfolio owner insert" on public.portfolio for insert with check (auth.uid() = user_id);

drop policy if exists "portfolio owner update" on public.portfolio;
create policy "portfolio owner update" on public.portfolio for update using (auth.uid() = user_id);

drop policy if exists "portfolio owner delete" on public.portfolio;
create policy "portfolio owner delete" on public.portfolio for delete using (auth.uid() = user_id);

create index if not exists portfolio_user_idx on public.portfolio(user_id);
