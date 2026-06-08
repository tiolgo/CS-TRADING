import { getRepository } from "./store/repository";
import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { syntheticSeries } from "./spark";
import { INDICES, INDEX_SOURCE } from "./indices";
import type { CatalogSkin } from "./types";

export interface TopItem {
  skin: CatalogSkin;
  series: number[];
  change: number; // % sur la fenêtre de la série
}

/**
 * Top N skins selon un critère :
 *  - "liquidity" = plus d'annonces en vente (proxy "les plus échangés")
 *  - "price_desc" = les plus chers
 * Série : vraies bougies 1d (Skinport puis Steam) dès qu'on en a assez, sinon aperçu synthétique.
 */
export async function getTop(sort: "liquidity" | "price_desc", limit = 5): Promise<TopItem[]> {
  const repo = getRepository();
  const { items } = await repo.listCatalog({ sort, limit });

  const out: TopItem[] = [];
  for (const skin of items) {
    // 1h se remplit en heures (le 1d en jours) → on le privilégie pour l'aperçu récent.
    const h = await repo.getCandles(skin.slug, "skinport", "1h");
    const d = h.length >= 2 ? h : await repo.getCandles(skin.slug, "skinport", "1d");
    const series =
      d.length >= 2
        ? d.slice(-32).map((c) => c.close)
        : syntheticSeries(skin.slug, skin.price ?? 1, 32);

    const change = ((series[series.length - 1] - series[0]) / series[0]) * 100;
    out.push({ skin, series, change });
  }
  return out;
}

/**
 * Top hausses / baisses du jour (variation intraday via la fonction SQL `top_movers`).
 * Supabase requis (sinon liste vide → la section est masquée).
 */
export async function getMovers(dir: "up" | "down", limit = 5): Promise<TopItem[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const db = createSupabaseAdmin();
  const { data, error } = await db.rpc("top_movers", { p_dir: dir, p_limit: limit });
  if (error || !data) return [];

  const repo = getRepository();
  const out: TopItem[] = [];
  for (const row of data as { slug: string; change_pct: number }[]) {
    const skin = await repo.getCatalogSkin(row.slug);
    if (!skin) continue;
    const h = await repo.getCandles(skin.slug, "skinport", "1h");
    const series =
      h.length >= 2 ? h.slice(-32).map((c) => c.close) : syntheticSeries(skin.slug, skin.price ?? 1, 32);
    out.push({ skin, series, change: row.change_pct });
  }
  return out;
}

export interface IndexItem {
  id: string;
  name: string;
  level: number;
  change: number; // % du jour (ouverture vs maintenant)
  series: number[];
}

/** Indices du marché (pseudo-symboles source "index") : niveau, variation du jour, sparkline. */
export async function getIndices(): Promise<IndexItem[]> {
  const repo = getRepository();
  const out: IndexItem[] = [];
  for (const def of INDICES) {
    const d = await repo.getCandles(def.id, INDEX_SOURCE, "1d");
    if (d.length === 0) continue;
    const last = d[d.length - 1];
    const change = last.open ? ((last.close - last.open) / last.open) * 100 : 0;
    const h = await repo.getCandles(def.id, INDEX_SOURCE, "1h");
    const src = h.length >= 2 ? h : d;
    out.push({ id: def.id, name: def.name, level: last.close, change, series: src.slice(-32).map((c) => c.close) });
  }
  return out;
}
