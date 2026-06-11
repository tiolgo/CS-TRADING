import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { SteamSource } from "./data/steam";

const HOUR = 3600;
const DAY = 86400;
const CACHE_MS = 6 * 60 * 60 * 1000; // 6 h : assez frais, et respectueux du rate-limit Steam

export interface SteamCompare {
  price: number;
  volume: number | null;
  updatedAt: number; // epoch ms
}

/**
 * Prix Steam d'un skin, à la demande (page visitée) avec cache DB 6 h.
 * Bonus : chaque fetch écrit des bougies source="steam" → l'onglet Steam du chart
 * se remplit au fil des visites (multi-source réel, sans marteler Steam).
 */
export async function getSteamCompare(slug: string, marketHashName: string): Promise<SteamCompare | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const db = createSupabaseAdmin();

  const { data: hit } = await db
    .from("ext_prices")
    .select("price,volume,updated_at")
    .eq("slug", slug)
    .eq("source", "steam")
    .maybeSingle();
  if (hit && Date.now() - Date.parse(hit.updated_at as string) < CACHE_MS) {
    return { price: hit.price as number, volume: (hit.volume as number | null) ?? null, updatedAt: Date.parse(hit.updated_at as string) };
  }

  try {
    const quote = await new SteamSource("USD").fetchQuote(marketHashName);
    if (!quote) return stale(hit);
    const now = new Date().toISOString();
    await db.from("ext_prices").upsert({
      slug,
      source: "steam",
      price: quote.price,
      volume: quote.volume ?? null,
      updated_at: now,
    });

    // Bougies steam (1h + 1d) : l'historique multi-source s'accumule.
    const ts = Math.floor(Date.now() / 1000);
    const hourTs = Math.floor(ts / HOUR) * HOUR;
    const dayTs = Math.floor(ts / DAY) * DAY;
    const p = quote.price;
    await db.from("candles").upsert(
      [
        { skin_slug: slug, source: "steam", timeframe: "1h", ts: hourTs, open: p, high: p, low: p, close: p, volume: quote.volume ?? null, synthetic: false },
        { skin_slug: slug, source: "steam", timeframe: "1d", ts: dayTs, open: p, high: p, low: p, close: p, volume: quote.volume ?? null, synthetic: false },
      ],
      { onConflict: "skin_slug,source,timeframe,ts", ignoreDuplicates: true },
    );

    return { price: quote.price, volume: quote.volume ?? null, updatedAt: Date.now() };
  } catch {
    return stale(hit); // throttlé par Steam : on sert l'ancien prix s'il existe
  }
}

function stale(
  hit: { price: number; volume: number | null; updated_at: string } | null | undefined,
): SteamCompare | null {
  if (!hit) return null;
  return { price: hit.price, volume: hit.volume ?? null, updatedAt: Date.parse(hit.updated_at) };
}
