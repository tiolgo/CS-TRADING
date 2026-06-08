import { getRepository } from "./store/repository";
import type { Candle } from "./types";

export interface SkinStats {
  price: number | null;
  change24h: number | null; // %
  change7d: number | null;
  change30d: number | null;
  high: number | null; // plus haut sur l'historique disponible
  low: number | null; // plus bas sur l'historique disponible
  points: number; // nb de vraies bougies (profondeur de données)
}

const DAY = 86400;

/** Variation % sur `days` jours, en cherchant la bougie de référence la plus proche (≤ cible). */
function pctOver(daily: Candle[], days: number): number | null {
  if (daily.length < 2) return null;
  const last = daily[daily.length - 1];
  const targetTs = last.ts - days * DAY;
  let ref: Candle | null = null;
  for (const c of daily) {
    if (c.ts <= targetTs) ref = c;
  }
  if (!ref || ref.close === 0) return null;
  return ((last.close - ref.close) / ref.close) * 100;
}

/**
 * Stats marché d'un skin à partir des vraies bougies 1d (Skinport, repli Steam).
 * Tant que l'historique est court, les variations renvoient null (affiché « — »).
 */
export async function getSkinStats(slug: string, fallbackPrice?: number | null): Promise<SkinStats> {
  const repo = getRepository();
  let daily = (await repo.getCandles(slug, "skinport", "1d")).filter((c) => !c.synthetic);
  if (daily.length < 2) {
    const steam = (await repo.getCandles(slug, "steam", "1d")).filter((c) => !c.synthetic);
    if (steam.length > daily.length) daily = steam;
  }

  if (daily.length === 0) {
    return {
      price: fallbackPrice ?? null,
      change24h: null,
      change7d: null,
      change30d: null,
      high: null,
      low: null,
      points: 0,
    };
  }

  const last = daily[daily.length - 1];
  return {
    price: last.close ?? fallbackPrice ?? null,
    change24h: pctOver(daily, 1),
    change7d: pctOver(daily, 7),
    change30d: pctOver(daily, 30),
    high: Math.max(...daily.map((c) => c.high)),
    low: Math.min(...daily.map((c) => c.low)),
    points: daily.length,
  };
}
