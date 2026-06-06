import type { DataSource, MarketQuote } from "./source";

/** Forme (partielle) d'un listing CSFloat. Prix en CENTS. */
interface CSFloatListing {
  price?: number; // cents
  item?: { market_hash_name?: string; float_value?: number };
}

const ENDPOINT = "https://csfloat.com/api/v1/listings";

/**
 * Adapter CSFloat — 3e source (marketplace western), réduit la dépendance Steam.
 * Nécessite CSFLOAT_API_KEY (clé gratuite : profil CSFloat → onglet Developer).
 * Sans clé : inerte (renvoie null) => l'app reste fonctionnelle.
 * Prix de référence = listing buy-now le moins cher. Doc : https://docs.csfloat.com/
 */
export class CSFloatSource implements DataSource {
  readonly id = "csfloat" as const;
  private currency: string;
  private warned = false;

  constructor(currency = "USD") {
    this.currency = currency;
  }

  async fetchQuote(marketHashName: string): Promise<MarketQuote | null> {
    const key = process.env.CSFLOAT_API_KEY;
    if (!key) {
      if (!this.warned) {
        console.warn("[csfloat] CSFLOAT_API_KEY absent — source ignorée.");
        this.warned = true;
      }
      return null;
    }

    const url =
      `${ENDPOINT}?market_hash_name=${encodeURIComponent(marketHashName)}` +
      `&sort_by=lowest_price&limit=1&type=buy_now`;
    const res = await fetch(url, {
      headers: { Authorization: key, Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`CSFloat ${res.status} ${res.statusText}`);

    const data = (await res.json()) as CSFloatListing[];
    const listing = Array.isArray(data) ? data[0] : null;
    if (!listing || listing.price == null) return null;

    const price = listing.price / 100; // cents → dollars
    return { source: this.id, currency: this.currency, price, low: price };
  }
}
