-- =====================================================================
-- Migration Phase « enrichissement catalogue » — à exécuter dans Supabase SQL Editor
-- (après schema.sql). Ajoute image / rareté / collection + facettes.
-- =====================================================================

alter table public.skins_catalog
  add column if not exists rarity text,
  add column if not exists rarity_color text,
  add column if not exists collection text,
  add column if not exists image_url text;

create index if not exists skins_catalog_rarity_idx on public.skins_catalog (rarity);
create index if not exists skins_catalog_collection_idx on public.skins_catalog (collection);

-- Facettes de filtres /markets
create or replace function public.catalog_collections()
returns table (collection text) language sql stable as $$
  select distinct collection from public.skins_catalog where collection is not null order by collection;
$$;

create or replace function public.catalog_rarities()
returns table (rarity text) language sql stable as $$
  select distinct rarity from public.skins_catalog where rarity is not null order by rarity;
$$;
