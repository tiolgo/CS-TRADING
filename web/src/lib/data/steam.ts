import type { DataSource, MarketQuote } from "./source";
import { parseMoney } from "../money";

/** Réponse de l'endpoint priceoverview (gratuit, sans login). */
interface SteamPriceOverview {
  success: boolean;
  lowest_price?: string; // ex. "$42.80"
  median_price?: string; // ex. "$42.72"
  volume?: string; // ex. "112" (sur 24h)
}

// currency=1 => USD (codes ISO numériques internes de Steam).
const STEAM_CURRENCY: Record<string, number> = { USD: 1, GBP: 2, EUR: 3 };

/**
 * Adapter Steam Community Market — PRIX DE RÉFÉRENCE ("le" prix).
 * Endpoint priceoverview : gratuit, sans login, mais throttlé agressivement
 * => à n'appeler que pour les skins suivis, avec un délai entre appels.
 */
export class SteamSource implements DataSource {
  readonly id = "steam" as const;
  private currencyCode: number;
  private currency: string;

  constructor(currency = "USD") {
    this.currency = currency;
    this.currencyCode = STEAM_CURRENCY[currency] ?? 1;
  }

  async fetchQuote(marketHashName: string): Promise<MarketQuote | null> {
    const url =
      `https://steamcommunity.com/market/priceoverview/` +
      `?appid=730&currency=${this.currencyCode}` +
      `&market_hash_name=${encodeURIComponent(marketHashName)}`;

    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Steam ${res.status} ${res.statusText}`);
    const data = (await res.json()) as SteamPriceOverview;
    if (!data.success) return null;

    const median = parseMoney(data.median_price);
    const low = parseMoney(data.lowest_price);
    const price = median ?? low;
    if (price == null) return null;

    return {
      source: this.id,
      currency: this.currency,
      price,
      low: low ?? undefined,
      volume: data.volume ? parseInt(data.volume.replace(/[^0-9]/g, ""), 10) : undefined,
    };
  }
}
