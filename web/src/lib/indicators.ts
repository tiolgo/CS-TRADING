// Indicateurs techniques : math pure, sans dépendance au rendu.
// Toutes les fonctions renvoient des tableaux alignés sur l'entrée ; les valeurs
// non calculables (warm-up) valent null.

/** Moyenne mobile simple sur `period` valeurs. */
export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;

  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** RSI de Wilder sur `period` (par défaut 14). */
export function rsi(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return out;

  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const ch = values[i] - values[i - 1];
    if (ch >= 0) gain += ch;
    else loss -= ch;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const ch = values[i] - values[i - 1];
    const g = ch > 0 ? ch : 0;
    const l = ch < 0 ? -ch : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

/** Bandes de Bollinger : moyenne (SMA) ± `mult` écarts-types sur `period`. */
export function bollinger(
  values: number[],
  period: number,
  mult: number,
): { middle: (number | null)[]; upper: (number | null)[]; lower: (number | null)[] } {
  const middle = sma(values, period);
  const upper: (number | null)[] = new Array(values.length).fill(null);
  const lower: (number | null)[] = new Array(values.length).fill(null);

  for (let i = period - 1; i < values.length; i++) {
    const mean = middle[i];
    if (mean == null) continue;
    let variance = 0;
    for (let j = i - period + 1; j <= i; j++) variance += (values[j] - mean) ** 2;
    const sd = Math.sqrt(variance / period);
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { middle, upper, lower };
}

/** Oscillateur stochastique : %K sur `kPeriod`, %D = SMA(%K) sur `dPeriod`. */
export function stochastic(
  highs: number[],
  lows: number[],
  closes: number[],
  kPeriod: number,
  dPeriod: number,
): { k: (number | null)[]; d: (number | null)[] } {
  const n = closes.length;
  const k: (number | null)[] = new Array(n).fill(null);

  for (let i = kPeriod - 1; i < n; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - kPeriod + 1; j <= i; j++) {
      if (highs[j] > hh) hh = highs[j];
      if (lows[j] < ll) ll = lows[j];
    }
    k[i] = hh === ll ? 50 : (100 * (closes[i] - ll)) / (hh - ll);
  }

  const d: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (i < kPeriod - 1 + (dPeriod - 1)) continue;
    let sum = 0;
    let ok = true;
    for (let j = i - dPeriod + 1; j <= i; j++) {
      const v = k[j];
      if (v == null) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) d[i] = sum / dPeriod;
  }
  return { k, d };
}

/** Moyenne mobile exponentielle : amorcée par la SMA des `period` premières valeurs. */
export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;

  let seed = 0;
  for (let i = 0; i < period; i++) seed += values[i];
  let prev = seed / period;
  out[period - 1] = prev;

  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** ATR (Wilder) : true range lissé sur `period`. */
export function atr(highs: number[], lows: number[], closes: number[], period: number): (number | null)[] {
  const n = closes.length;
  const out: (number | null)[] = new Array(n).fill(null);
  if (n <= period) return out;

  const tr = (i: number) =>
    i === 0
      ? highs[0] - lows[0]
      : Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));

  let sum = 0;
  for (let i = 1; i <= period; i++) sum += tr(i);
  let prev = sum / period;
  out[period] = prev;

  for (let i = period + 1; i < n; i++) {
    prev = (prev * (period - 1) + tr(i)) / period;
    out[i] = prev;
  }
  return out;
}

/** MACD : EMA(fast) - EMA(slow), ligne de signal EMA(signalP) du MACD, histogramme = écart. */
export function macd(
  values: number[],
  fast: number,
  slow: number,
  signalP: number,
): { macd: (number | null)[]; signal: (number | null)[]; hist: (number | null)[] } {
  const n = values.length;
  const fastE = ema(values, fast);
  const slowE = ema(values, slow);
  const m: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const a = fastE[i];
    const b = slowE[i];
    if (a != null && b != null) m[i] = a - b;
  }

  // EMA du MACD en ignorant le warm-up (amorce SMA sur les premières valeurs définies).
  const s: (number | null)[] = new Array(n).fill(null);
  const start = m.findIndex((v) => v != null);
  if (start >= 0 && n - start >= signalP) {
    let seed = 0;
    for (let i = start; i < start + signalP; i++) seed += m[i] as number;
    let prev = seed / signalP;
    s[start + signalP - 1] = prev;
    const k = 2 / (signalP + 1);
    for (let i = start + signalP; i < n; i++) {
      prev = (m[i] as number) * k + prev * (1 - k);
      s[i] = prev;
    }
  }

  const h: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (m[i] != null && s[i] != null) h[i] = (m[i] as number) - (s[i] as number);
  }
  return { macd: m, signal: s, hist: h };
}

/** Canaux de Keltner : EMA(close) ± mult × ATR. */
export function keltner(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number,
  mult: number,
): { middle: (number | null)[]; upper: (number | null)[]; lower: (number | null)[] } {
  const middle = ema(closes, period);
  const a = atr(highs, lows, closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = 0; i < closes.length; i++) {
    const m = middle[i];
    const v = a[i];
    if (m != null && v != null) {
      upper[i] = m + mult * v;
      lower[i] = m - mult * v;
    }
  }
  return { middle, upper, lower };
}

/**
 * Pivots (swing points) : un pivot haut à i est le max strict de la fenêtre
 * [i-lookback, i+lookback] (confirmé seulement `lookback` bougies plus tard).
 */
export function pivots(
  highs: number[],
  lows: number[],
  lookback: number,
): { high: (number | null)[]; low: (number | null)[] } {
  const n = highs.length;
  const high: (number | null)[] = new Array(n).fill(null);
  const low: (number | null)[] = new Array(n).fill(null);

  for (let i = lookback; i < n - lookback; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue;
      if (highs[j] >= highs[i]) isHigh = false;
      if (lows[j] <= lows[i]) isLow = false;
      if (!isHigh && !isLow) break;
    }
    if (isHigh) high[i] = highs[i];
    if (isLow) low[i] = lows[i];
  }
  return { high, low };
}

export interface SrLevel {
  price: number;
  /** Nombre de pivots fusionnés dans ce niveau (force). */
  strength: number;
}

/**
 * Niveaux S/R automatiques : pivots hauts + bas clusterisés par proximité
 * (tolérance en % du prix médian), triés par force décroissante.
 */
export function srLevels(
  highs: number[],
  lows: number[],
  lookback: number,
  maxLevels: number,
  tolPct = 0.006,
): SrLevel[] {
  const piv = pivots(highs, lows, lookback);
  const prices: number[] = [];
  for (let i = 0; i < highs.length; i++) {
    if (piv.high[i] != null) prices.push(piv.high[i] as number);
    if (piv.low[i] != null) prices.push(piv.low[i] as number);
  }
  if (prices.length === 0) return [];

  prices.sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)];
  const tol = Math.max(median * tolPct, 1e-9);

  // Fusion gloutonne des prix triés : un cluster s'étend tant que l'écart < tolérance.
  const levels: SrLevel[] = [];
  let sum = prices[0];
  let count = 1;
  for (let i = 1; i <= prices.length; i++) {
    if (i < prices.length && prices[i] - sum / count < tol) {
      sum += prices[i];
      count++;
    } else {
      levels.push({ price: sum / count, strength: count });
      if (i < prices.length) {
        sum = prices[i];
        count = 1;
      }
    }
  }
  return levels.sort((a, b) => b.strength - a.strength).slice(0, maxLevels);
}

export interface SdZone {
  top: number;
  bottom: number;
  /** Index de la bougie d'origine (pivot). */
  fromIdx: number;
  kind: "supply" | "demand";
}

/**
 * Zones supply/demand (order blocks) : autour des pivots, zone = mèche → corps de
 * la bougie pivot ; une zone est invalidée dès qu'une clôture la traverse.
 */
export function sdZones(
  opens: number[],
  highs: number[],
  lows: number[],
  closes: number[],
  lookback: number,
  maxPerSide: number,
): SdZone[] {
  const piv = pivots(highs, lows, lookback);
  const supply: SdZone[] = [];
  const demand: SdZone[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (piv.high[i] != null) {
      const top = highs[i];
      const bottom = Math.max(opens[i], closes[i]);
      let broken = false;
      for (let j = i + lookback; j < closes.length; j++) {
        if (closes[j] > top) {
          broken = true;
          break;
        }
      }
      if (!broken && top > bottom) supply.push({ top, bottom, fromIdx: i, kind: "supply" });
    }
    if (piv.low[i] != null) {
      const bottom = lows[i];
      const top = Math.min(opens[i], closes[i]);
      let broken = false;
      for (let j = i + lookback; j < closes.length; j++) {
        if (closes[j] < bottom) {
          broken = true;
          break;
        }
      }
      if (!broken && top > bottom) demand.push({ top, bottom, fromIdx: i, kind: "demand" });
    }
  }
  // Les plus récentes d'abord, bornées par côté.
  return [...supply.slice(-maxPerSide), ...demand.slice(-maxPerSide)];
}

export interface ProfileRow {
  /** Bornes de prix du bin. */
  p0: number;
  p1: number;
  /** Poids agrégé (annonces ou temps-au-prix). */
  w: number;
}

export interface VolumeProfileResult {
  rows: ProfileRow[];
  /** Index du bin POC (poids max). */
  poc: number;
  /** Bornes (index de bins) de la value area 70%. */
  vaLow: number;
  vaHigh: number;
  maxW: number;
  /** true si pondéré par les annonces (`volume`), false si temps-au-prix (TPO). */
  usedVolume: boolean;
}

/**
 * Profil de prix : répartit le poids de chaque bougie sur les bins de prix
 * chevauchés par [low, high] (au prorata du recouvrement). Pondère par `volume`
 * (nombre d'annonces) quand assez présent, sinon temps-au-prix (1 par bougie).
 */
export function volumeProfile(
  highs: number[],
  lows: number[],
  volumes: (number | null | undefined)[],
  bins: number,
): VolumeProfileResult | null {
  const n = highs.length;
  if (n < 2 || bins < 2) return null;

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < n; i++) {
    if (lows[i] < min) min = lows[i];
    if (highs[i] > max) max = highs[i];
  }
  if (!isFinite(min) || !isFinite(max) || max <= min) return null;

  const withVol = volumes.filter((v) => v != null && v > 0).length;
  const usedVolume = withVol >= n / 2;

  const step = (max - min) / bins;
  const rows: ProfileRow[] = Array.from({ length: bins }, (_, i) => ({
    p0: min + i * step,
    p1: min + (i + 1) * step,
    w: 0,
  }));

  for (let i = 0; i < n; i++) {
    const lo = lows[i];
    const hi = highs[i];
    const weight = usedVolume ? (volumes[i] ?? 0) : 1;
    if (weight <= 0) continue;
    const span = Math.max(hi - lo, 1e-9);
    const b0 = Math.max(0, Math.min(bins - 1, Math.floor((lo - min) / step)));
    const b1 = Math.max(0, Math.min(bins - 1, Math.floor((hi - min) / step)));
    for (let b = b0; b <= b1; b++) {
      const overlap = Math.min(hi, rows[b].p1) - Math.max(lo, rows[b].p0);
      if (overlap > 0) rows[b].w += (weight * overlap) / span;
    }
  }

  let poc = 0;
  let total = 0;
  let maxW = 0;
  for (let b = 0; b < bins; b++) {
    total += rows[b].w;
    if (rows[b].w > maxW) {
      maxW = rows[b].w;
      poc = b;
    }
  }
  if (total <= 0) return null;

  // Value area 70% : extension gloutonne depuis le POC vers le voisin le plus lourd.
  let va = rows[poc].w;
  let vaLow = poc;
  let vaHigh = poc;
  while (va < total * 0.7 && (vaLow > 0 || vaHigh < bins - 1)) {
    const below = vaLow > 0 ? rows[vaLow - 1].w : -1;
    const above = vaHigh < bins - 1 ? rows[vaHigh + 1].w : -1;
    if (above >= below) {
      vaHigh++;
      va += above;
    } else {
      vaLow--;
      va += below;
    }
  }

  return { rows, poc, vaLow, vaHigh, maxW, usedVolume };
}
