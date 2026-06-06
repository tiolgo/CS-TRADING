import type { Candle, SourceId, Timeframe } from "./types";
import { TIMEFRAME_SECONDS } from "./types";

/** Début du bucket (en secondes epoch) contenant `epochSec` pour un timeframe donné. */
export function bucketStart(epochSec: number, tf: Timeframe): number {
  const size = TIMEFRAME_SECONDS[tf];
  return Math.floor(epochSec / size) * size;
}

/**
 * Agrégation "streaming" : intègre un prix observé dans la bougie courante.
 * Si `existing` correspond au même bucket, on met à jour high/low/close.
 * Sinon on crée une nouvelle bougie (open = high = low = close = price).
 * Retourne la bougie à upserter.
 */
export function applyTick(
  existing: Candle | undefined,
  params: {
    skinSlug: string;
    source: SourceId;
    timeframe: Timeframe;
    epochSec: number;
    price: number;
    volume?: number;
  },
): Candle {
  const ts = bucketStart(params.epochSec, params.timeframe);

  if (existing && existing.ts === ts) {
    return {
      ...existing,
      high: Math.max(existing.high, params.price),
      low: Math.min(existing.low, params.price),
      close: params.price,
      volume: params.volume ?? existing.volume,
      synthetic: false,
    };
  }

  return {
    skinSlug: params.skinSlug,
    source: params.source,
    timeframe: params.timeframe,
    ts,
    open: params.price,
    high: params.price,
    low: params.price,
    close: params.price,
    volume: params.volume,
    synthetic: false,
  };
}
