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

/* ─────────────────────────────────────────────────────────────────────────
 * Listings détaillés (panneau "Live listings" sur la page skin).
 * L'adapter ci-dessus ne garde que le prix ; ici on expose float, pattern,
 * usure et stickers — la donnée "basique mais désirée" des collectionneurs.
 * ───────────────────────────────────────────────────────────────────────── */

/** Annonce CSFloat normalisée pour l'affichage. */
export interface CSFloatListingView {
  id: string;
  price: number; // dollars
  float: number | null;
  paintSeed: number | null;
  wearName: string | null;
  isStatTrak: boolean;
  isSouvenir: boolean;
  stickers: string[];
  watchers: number;
}

/** Forme (partielle) d'une annonce brute renvoyée par l'API. Prix en CENTS. */
interface CSFloatRawListing {
  id?: string;
  price?: number;
  watchers?: number;
  item?: {
    float_value?: number;
    paint_seed?: number;
    wear_name?: string;
    is_stattrak?: boolean;
    is_souvenir?: boolean;
    stickers?: { name?: string }[];
  };
}

function toView(l: CSFloatRawListing): CSFloatListingView | null {
  if (!l.id || l.price == null) return null;
  const it = l.item ?? {};
  return {
    id: l.id,
    price: l.price / 100,
    float: it.float_value ?? null,
    paintSeed: it.paint_seed ?? null,
    wearName: it.wear_name ?? null,
    isStatTrak: !!it.is_stattrak,
    isSouvenir: !!it.is_souvenir,
    stickers: (it.stickers ?? []).map((s) => s.name).filter((n): n is string => !!n),
    watchers: l.watchers ?? 0,
  };
}

const LISTINGS_TTL = 10 * 60 * 1000; // 10 min : ménage le rate-limit CSFloat
const listingsCache = new Map<string, { at: number; data: CSFloatListingView[] }>();

/**
 * Annonces buy-now les moins chères pour un skin (filtre par market_hash_name exact).
 * Renvoie null si pas de clé API ou en cas d'erreur réseau (le panneau se masque).
 */
export async function fetchCSFloatListings(
  marketHashName: string,
  limit = 8,
): Promise<CSFloatListingView[] | null> {
  const key = process.env.CSFLOAT_API_KEY;
  if (!key) return null;

  const hit = listingsCache.get(marketHashName);
  if (hit && Date.now() - hit.at < LISTINGS_TTL) return hit.data;

  const url =
    `${ENDPOINT}?market_hash_name=${encodeURIComponent(marketHashName)}` +
    `&sort_by=lowest_price&type=buy_now&limit=${limit}`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: key, Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`CSFloat ${res.status} ${res.statusText}`);
    const json = await res.json();
    // L'API renvoie un tableau, ou { data: [...] } selon le mode de pagination.
    const raw: CSFloatRawListing[] = Array.isArray(json) ? json : (json?.data ?? []);
    const data = raw.map(toView).filter((l): l is CSFloatListingView => l != null);
    listingsCache.set(marketHashName, { at: Date.now(), data });
    return data;
  } catch (e) {
    console.warn("[csfloat] listings:", (e as Error).message);
    return null;
  }
}
