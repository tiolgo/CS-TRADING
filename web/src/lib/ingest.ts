import { TRACKED_SKINS } from "./skins";
import { SkinportSource } from "./data/skinport";
import { SteamSource } from "./data/steam";
import { CSFloatSource } from "./data/csfloat";
import { getRepository } from "./store/repository";
import { applyTick } from "./candles";
import { TIMEFRAMES, type SourceId } from "./types";
import type { DataSource } from "./data/source";

const CURRENCY = "USD";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface IngestResult {
  skins: number;
  captured: number;
}

/**
 * Capture les prix courants des skins suivis (chaque source), écrit un snapshot
 * et met à jour les bougies 5m/1h/1d. Réutilisé par `npm run ingest`, le worker et le cron.
 * `opts.sources` permet de limiter les sources (ex. le cron Vercel fait du Skinport-only
 * pour rester dans la limite de temps serverless ; Steam est throttlé/lent).
 */
export async function runIngest(opts?: { sources?: SourceId[] }): Promise<IngestResult> {
  const repo = getRepository();
  const all: DataSource[] = [
    new SkinportSource(CURRENCY),
    new SteamSource(CURRENCY),
    new CSFloatSource(CURRENCY),
  ];
  const sources = opts?.sources ? all.filter((s) => opts.sources!.includes(s.id)) : all;
  const now = Date.now();
  const epochSec = Math.floor(now / 1000);
  let captured = 0;

  for (const skin of TRACKED_SKINS) {
    for (const source of sources) {
      try {
        const quote = await source.fetchQuote(skin.marketHashName);
        if (!quote) {
          console.warn(`[${source.id}] pas de cotation pour ${skin.marketHashName}`);
          continue;
        }

        await repo.appendSnapshot({
          skinSlug: skin.slug,
          source: source.id,
          currency: quote.currency,
          price: quote.price,
          low: quote.low,
          volume: quote.volume,
          quantity: quote.quantity,
          capturedAt: now,
        });

        for (const tf of TIMEFRAMES) {
          const candles = await repo.getCandles(skin.slug, source.id, tf);
          const candle = applyTick(candles[candles.length - 1], {
            skinSlug: skin.slug,
            source: source.id,
            timeframe: tf,
            epochSec,
            price: quote.price,
            volume: quote.volume,
          });
          await repo.upsertCandle(candle);
        }
        captured++;

        // Steam throttle agressivement (~20 req/min) ; CSFloat plus souple.
        if (source.id === "steam") await sleep(3500);
        else if (source.id === "csfloat") await sleep(1000);
      } catch (e) {
        console.error(`[${source.id}] erreur ${skin.slug}:`, (e as Error).message);
      }
    }
  }

  await repo.flush();
  return { skins: TRACKED_SKINS.length, captured };
}
