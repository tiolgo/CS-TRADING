import { getRepository } from "./store/repository";
import { getSkinBySlug } from "./skins";
import { syntheticSeries } from "./spark";
import type { CatalogSkin } from "./types";

export interface TopItem {
  skin: CatalogSkin;
  series: number[];
  change: number; // % sur la fenêtre de la série
}

/**
 * Top N skins par liquidité (nombre d'annonces en vente) = proxy "les plus échangés".
 * Série : vraies bougies si le skin est suivi, sinon aperçu synthétique déterministe.
 * Se met à jour avec le catalogue (cron / npm run catalog).
 */
export async function getTopTraded(limit = 5): Promise<TopItem[]> {
  const repo = getRepository();
  const { items } = await repo.listCatalog({ sort: "liquidity", limit });

  const out: TopItem[] = [];
  for (const skin of items) {
    let series: number[] = [];
    if (getSkinBySlug(skin.slug)) {
      const steam = await repo.getCandles(skin.slug, "steam", "1d");
      const src = steam.length ? steam : await repo.getCandles(skin.slug, "skinport", "1d");
      series = src.slice(-32).map((c) => c.close);
    }
    if (series.length < 2) series = syntheticSeries(skin.slug, skin.price ?? 1, 32);

    const change = ((series[series.length - 1] - series[0]) / series[0]) * 100;
    out.push({ skin: skin as CatalogSkin, series, change });
  }
  return out;
}
