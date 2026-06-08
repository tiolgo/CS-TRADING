import { getRepository } from "./store/repository";
import { getSkinStats } from "./stats";
import { syntheticSeries } from "./spark";

export interface WatchItem {
  slug: string;
  name: string;
  exterior: string;
  imageUrl: string | null;
  rarityColor: string | null;
  price: number | null;
  change24h: number | null;
  change7d: number | null;
  series: number[];
}

/** Assemble les lignes enrichies d'une watchlist (prix, variations, mini-courbe). */
export async function getWatchItems(slugs: string[]): Promise<WatchItem[]> {
  const repo = getRepository();
  const out: WatchItem[] = [];
  for (const slug of slugs) {
    const skin = await repo.getCatalogSkin(slug);
    if (!skin) continue;
    const stats = await getSkinStats(slug, skin.price);
    const h = await repo.getCandles(slug, "skinport", "1h");
    const series =
      h.length >= 2 ? h.slice(-32).map((c) => c.close) : syntheticSeries(slug, skin.price ?? 1, 32);
    out.push({
      slug,
      name: `${skin.isSpecial ? "★ " : ""}${skin.weapon} | ${skin.name}`,
      exterior: skin.exterior,
      imageUrl: skin.imageUrl ?? null,
      rarityColor: skin.rarityColor ?? null,
      price: skin.price ?? null,
      change24h: stats.change24h,
      change7d: stats.change7d,
      series,
    });
  }
  return out;
}
