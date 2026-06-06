/**
 * Backfill d'amorçage : génère un historique journalier SYNTHÉTIQUE (clairement étiqueté
 * synthetic=true), ancré sur le prix réel courant, pour que la chart ne soit pas vide à la démo.
 * L'historique RÉEL se construit ensuite via `npm run ingest` (voir context.md §3).
 *
 * Préserve les bougies réelles déjà présentes ; ne (re)pose que la partie synthétique.
 *
 *   npm run backfill            # 180 jours par défaut
 *   npm run backfill -- 365     # nombre de jours custom
 */
import { loadEnv } from "./loadenv";
import { TRACKED_SKINS } from "../src/lib/skins";
import { SkinportSource } from "../src/lib/data/skinport";
import { SteamSource } from "../src/lib/data/steam";
import { CSFloatSource } from "../src/lib/data/csfloat";
import { getRepository } from "../src/lib/store/repository";
import type { Candle, SourceId } from "../src/lib/types";
import type { DataSource } from "../src/lib/data/source";

const CURRENCY = "USD";
const DAY = 86400;
const round2 = (n: number) => Math.round(n * 100) / 100;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function generateDailyHistory(
  skinSlug: string,
  source: SourceId,
  anchor: number,
  days: number,
): Candle[] {
  const todayStart = Math.floor(Date.now() / 1000 / DAY) * DAY;

  // Marche aléatoire douce, puis mise à l'échelle pour finir ~ au prix réel (anchor).
  const closes: number[] = [];
  let p = anchor;
  for (let i = 0; i < days; i++) {
    closes.push(p);
    const drift = (Math.random() - 0.5) * 0.04; // +/- ~2% par jour
    p = Math.max(0.01, p * (1 + drift));
  }
  const scale = anchor / closes[closes.length - 1];
  const scaled = closes.map((c) => c * scale);

  const candles: Candle[] = [];
  for (let i = 0; i < days; i++) {
    const ts = todayStart - (days - i) * DAY; // i=0 => le plus ancien ; days-1 => hier
    const close = scaled[i];
    const open = i === 0 ? close * (1 + (Math.random() - 0.5) * 0.02) : scaled[i - 1];
    const high = Math.max(open, close) * (1 + Math.random() * 0.02);
    const low = Math.min(open, close) * (1 - Math.random() * 0.02);
    candles.push({
      skinSlug,
      source,
      timeframe: "1d",
      ts,
      open: round2(open),
      high: round2(high),
      low: round2(low),
      close: round2(close),
      volume: Math.round(50 + Math.random() * 200),
      synthetic: true,
    });
  }
  return candles;
}

async function main() {
  loadEnv();
  const days = Number(process.argv[2]) || 180;
  const repo = getRepository();
  const sources: DataSource[] = [
    new SkinportSource(CURRENCY),
    new SteamSource(CURRENCY),
    new CSFloatSource(CURRENCY),
  ];

  for (const skin of TRACKED_SKINS) {
    for (const source of sources) {
      try {
        const quote = await source.fetchQuote(skin.marketHashName);
        if (!quote) {
          console.warn(`[${source.id}] pas d'ancre pour ${skin.marketHashName}, skip`);
          continue;
        }

        const existing = await repo.getCandles(skin.slug, source.id, "1d");
        const real = existing.filter((c) => !c.synthetic);
        const realTs = new Set(real.map((c) => c.ts));
        const synth = generateDailyHistory(skin.slug, source.id, quote.price, days).filter(
          (c) => !realTs.has(c.ts),
        );

        await repo.replaceCandles(skin.slug, source.id, "1d", [...synth, ...real]);
        console.log(
          `[${source.id}] ${skin.slug} : ${synth.length} bougies synthétiques (ancre ${quote.price} ${quote.currency}), ${real.length} réelles conservées`,
        );
        if (source.id === "steam") await sleep(1500);
      } catch (e) {
        console.error(`[${source.id}] erreur ${skin.slug}:`, (e as Error).message);
      }
    }
  }

  await repo.flush();
  console.log("Backfill terminé.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
