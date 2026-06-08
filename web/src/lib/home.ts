import { getRepository } from "./store/repository";
import { syntheticSeries } from "./spark";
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
