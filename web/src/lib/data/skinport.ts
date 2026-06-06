import type { DataSource, MarketQuote } from "./source";

/** Forme (partielle) d'un item renvoyé par Skinport /v1/items. */
interface SkinportItem {
  market_hash_name: string;
  currency: string;
  min_price: number | null;
  max_price: number | null;
  mean_price: number | null;
  median_price: number | null;
  suggested_price: number | null;
  quantity: number | null;
}

const ENDPOINT = "https://api.skinport.com/v1/items";
const CATALOG_TTL_MS = 5 * 60 * 1000; // Skinport cache /v1/items 5 min côté serveur.

/**
 * Adapter Skinport — source PRIMAIRE (gratuite, officielle, sans auth).
 * Un seul appel renvoie tout le catalogue CS2 ; on le met en cache mémoire 5 min
 * et on sert toutes les recherches d'items depuis ce cache.
 * Doc : https://docs.skinport.com/items
 */
export class SkinportSource implements DataSource {
  readonly id = "skinport" as const;
  private currency: string;
  private cache: Map<string, SkinportItem> | null = null;
  private cacheAt = 0;
  private inflight: Promise<Map<string, SkinportItem>> | null = null;

  constructor(currency = "USD") {
    this.currency = currency;
  }

  private async loadCatalog(): Promise<Map<string, SkinportItem>> {
    const fresh = this.cache && Date.now() - this.cacheAt < CATALOG_TTL_MS;
    if (fresh) return this.cache!;
    if (this.inflight) return this.inflight;

    const url = `${ENDPOINT}?app_id=730&currency=${encodeURIComponent(this.currency)}&tradable=0`;
    this.inflight = (async () => {
      // Node/undici décompresse Brotli automatiquement (br requis par Skinport).
      const res = await fetch(url, {
        headers: { Accept: "application/json", "Accept-Encoding": "br" },
      });
      if (!res.ok) throw new Error(`Skinport ${res.status} ${res.statusText}`);
      const items = (await res.json()) as SkinportItem[];
      const map = new Map<string, SkinportItem>();
      for (const it of items) map.set(it.market_hash_name, it);
      this.cache = map;
      this.cacheAt = Date.now();
      this.inflight = null;
      return map;
    })();

    try {
      return await this.inflight;
    } catch (e) {
      this.inflight = null;
      throw e;
    }
  }

  /** Liste normalisée de TOUT le catalogue (pour la construction du catalogue browsable). */
  async fetchCatalog(): Promise<
    { marketHashName: string; currency: string; price: number | null; low: number | null; quantity: number | null }[]
  > {
    const catalog = await this.loadCatalog();
    const out = [];
    for (const it of catalog.values()) {
      out.push({
        marketHashName: it.market_hash_name,
        currency: it.currency || this.currency,
        price: it.median_price ?? it.suggested_price ?? it.mean_price ?? null,
        low: it.min_price ?? null,
        quantity: it.quantity ?? null,
      });
    }
    return out;
  }

  async fetchQuote(marketHashName: string): Promise<MarketQuote | null> {
    const catalog = await this.loadCatalog();
    const item = catalog.get(marketHashName);
    if (!item) return null;

    // Prix de référence : on privilégie le médian, sinon suggested/mean.
    const price = item.median_price ?? item.suggested_price ?? item.mean_price;
    if (price == null) return null;

    return {
      source: this.id,
      currency: item.currency || this.currency,
      price,
      low: item.min_price ?? undefined,
      quantity: item.quantity ?? undefined,
    };
  }
}
