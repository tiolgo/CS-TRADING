// Petite série de prix déterministe (pour l'aperçu sparkline des skins non suivis).
// Stable pour un même slug => pas de scintillement entre les rendus.

import type { Candle, SourceId, Timeframe } from "./types";
import { TIMEFRAME_SECONDS } from "./types";

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Série synthétique ~déterministe se terminant près de `base`. */
export function syntheticSeries(seed: string, base: number, n = 32): number[] {
  const rnd = mulberry32(hashSeed(seed));
  const out: number[] = [];
  let p = base * (0.82 + rnd() * 0.12);
  for (let i = 0; i < n; i++) {
    const drift = (rnd() - 0.47) * 0.05;
    p = Math.max(0.01, p * (1 + drift));
    out.push(p);
  }
  const scale = base / out[out.length - 1];
  return out.map((v) => v * scale);
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Bougies OHLC synthétiques (aperçu) pour un skin sans historique réel.
 * Déterministe (seed = slug+source+tf), ancré sur le prix courant `base`,
 * `synthetic: true` => clairement étiqueté côté UI.
 */
export function syntheticCandles(opts: {
  seed: string;
  base: number;
  skinSlug: string;
  source: SourceId;
  timeframe: Timeframe;
  n?: number;
}): Candle[] {
  const n = opts.n ?? 60;
  const size = TIMEFRAME_SECONDS[opts.timeframe];
  const rnd = mulberry32(hashSeed(`${opts.seed}|${opts.source}|${opts.timeframe}`));

  const closes: number[] = [];
  let p = opts.base * (0.8 + rnd() * 0.15);
  for (let i = 0; i < n; i++) {
    const drift = (rnd() - 0.47) * 0.05;
    p = Math.max(0.01, p * (1 + drift));
    closes.push(p);
  }
  const scale = opts.base / closes[closes.length - 1];
  const sc = closes.map((v) => v * scale);

  const nowBucket = Math.floor(Date.now() / 1000 / size) * size;
  const candles: Candle[] = [];
  for (let i = 0; i < n; i++) {
    const ts = nowBucket - (n - 1 - i) * size;
    const close = sc[i];
    const open = i === 0 ? close * (1 + (rnd() - 0.5) * 0.02) : sc[i - 1];
    const high = Math.max(open, close) * (1 + rnd() * 0.02);
    const low = Math.min(open, close) * (1 - rnd() * 0.02);
    candles.push({
      skinSlug: opts.skinSlug,
      source: opts.source,
      timeframe: opts.timeframe,
      ts,
      open: r2(open),
      high: r2(high),
      low: r2(low),
      close: r2(close),
      synthetic: true,
    });
  }
  return candles;
}
