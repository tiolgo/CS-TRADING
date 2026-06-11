import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdmin } from "../supabase/admin";
import type { Candle, CatalogSkin, PriceSnapshot, SkinCategory, SourceId, Timeframe } from "../types";
import type { CatalogQuery, CatalogResult, Repository } from "./repository";

const CHUNK = 1000;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function toCandle(r: any): Candle {
  return {
    skinSlug: r.skin_slug,
    source: r.source as SourceId,
    timeframe: r.timeframe as Timeframe,
    ts: Number(r.ts),
    open: r.open,
    high: r.high,
    low: r.low,
    close: r.close,
    volume: r.volume ?? undefined,
    synthetic: r.synthetic,
  };
}
function candleRow(c: Candle) {
  return {
    skin_slug: c.skinSlug,
    source: c.source,
    timeframe: c.timeframe,
    ts: c.ts,
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume ?? null,
    synthetic: c.synthetic,
  };
}
function toCatalog(r: any): CatalogSkin {
  return {
    slug: r.slug,
    marketHashName: r.market_hash_name,
    weapon: r.weapon,
    name: r.name,
    exterior: r.exterior,
    category: r.category as SkinCategory,
    isSpecial: r.is_special,
    price: r.price ?? null,
    low: r.low ?? null,
    quantity: r.quantity ?? null,
    rarity: r.rarity ?? null,
    rarityColor: r.rarity_color ?? null,
    collection: r.collection ?? null,
    imageUrl: r.image_url ?? null,
    updatedAt: r.updated_at ? Date.parse(r.updated_at) : Date.now(),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Store de production (Supabase / Postgres). Implémente la même interface que
 * LocalJsonRepository => 100% interchangeable via getRepository(). Serveur-only.
 */
export class SupabaseRepository implements Repository {
  private db: SupabaseClient;
  constructor() {
    this.db = createSupabaseAdmin();
  }

  async getCandles(skinSlug: string, source: SourceId, timeframe: Timeframe): Promise<Candle[]> {
    const { data, error } = await this.db
      .from("candles")
      .select("*")
      .eq("skin_slug", skinSlug)
      .eq("source", source)
      .eq("timeframe", timeframe)
      .order("ts", { ascending: true });
    if (error) throw new Error(`getCandles: ${error.message}`);
    return (data ?? []).map(toCandle);
  }

  async upsertCandle(candle: Candle): Promise<void> {
    const { error } = await this.db
      .from("candles")
      .upsert(candleRow(candle), { onConflict: "skin_slug,source,timeframe,ts" });
    if (error) throw new Error(`upsertCandle: ${error.message}`);
  }

  async replaceCandles(
    skinSlug: string,
    source: SourceId,
    timeframe: Timeframe,
    candles: Candle[],
  ): Promise<void> {
    const del = await this.db
      .from("candles")
      .delete()
      .eq("skin_slug", skinSlug)
      .eq("source", source)
      .eq("timeframe", timeframe);
    if (del.error) throw new Error(`replaceCandles(delete): ${del.error.message}`);
    for (const part of chunk(candles.map(candleRow), CHUNK)) {
      const { error } = await this.db.from("candles").insert(part);
      if (error) throw new Error(`replaceCandles(insert): ${error.message}`);
    }
  }

  async appendSnapshot(s: PriceSnapshot): Promise<void> {
    const { error } = await this.db.from("price_snapshots").insert({
      skin_slug: s.skinSlug,
      source: s.source,
      currency: s.currency,
      price: s.price,
      low: s.low ?? null,
      volume: s.volume ?? null,
      quantity: s.quantity ?? null,
      captured_at: new Date(s.capturedAt).toISOString(),
    });
    if (error) throw new Error(`appendSnapshot: ${error.message}`);
  }

  async saveCatalog(skins: CatalogSkin[]): Promise<void> {
    const rows = skins.map((s) => ({
      slug: s.slug,
      market_hash_name: s.marketHashName,
      weapon: s.weapon,
      name: s.name,
      exterior: s.exterior,
      category: s.category,
      is_special: s.isSpecial,
      price: s.price,
      low: s.low,
      quantity: s.quantity,
      rarity: s.rarity,
      rarity_color: s.rarityColor,
      collection: s.collection,
      image_url: s.imageUrl,
      updated_at: new Date(s.updatedAt).toISOString(),
    }));
    for (const part of chunk(rows, CHUNK)) {
      const { error } = await this.db.from("skins_catalog").upsert(part, { onConflict: "slug" });
      if (error) throw new Error(`saveCatalog: ${error.message}`);
    }
  }

  async listCatalog(query: CatalogQuery): Promise<CatalogResult> {
    let q = this.db.from("skins_catalog").select("*", { count: "exact" });
    if (query.q) {
      // Recherche par mots-clés : chaque mot doit apparaître, peu importe l'ordre
      // et sans exiger le "|" — "MP9 Orange Peel" trouve "MP9 | Orange Peel".
      const words = query.q
        .split(/[\s|]+/)
        .filter(Boolean)
        .slice(0, 6);
      for (const w of words) q = q.ilike("market_hash_name", `%${w}%`);
    }
    if (query.weapon) q = q.eq("weapon", query.weapon);
    if (query.exterior) q = q.eq("exterior", query.exterior);
    if (query.category) q = q.eq("category", query.category);
    if (query.rarity) q = q.eq("rarity", query.rarity);
    if (query.collection) q = q.eq("collection", query.collection);
    if (query.minPrice != null) q = q.gte("price", query.minPrice);
    if (query.maxPrice != null) q = q.lte("price", query.maxPrice);

    switch (query.sort ?? "liquidity") {
      case "price_asc":
        q = q.order("price", { ascending: true, nullsFirst: false });
        break;
      case "price_desc":
        q = q.order("price", { ascending: false, nullsFirst: false });
        break;
      case "name":
        q = q.order("market_hash_name", { ascending: true });
        break;
      default:
        q = q.order("quantity", { ascending: false, nullsFirst: false });
    }

    const offset = query.offset ?? 0;
    const limit = query.limit ?? 48;
    q = q.range(offset, offset + limit - 1);

    const { data, count, error } = await q;
    if (error) throw new Error(`listCatalog: ${error.message}`);

    const [wf, rf, cf] = await Promise.all([
      this.db.rpc("catalog_weapons"),
      this.db.rpc("catalog_rarities"),
      this.db.rpc("catalog_collections"),
    ]);
    const weapons = (wf.data ?? []).map((r: { weapon: string }) => r.weapon);
    const rarities = (rf.data ?? []).map((r: { rarity: string }) => r.rarity);
    const collections = (cf.data ?? []).map((r: { collection: string }) => r.collection);

    return {
      items: (data ?? []).map(toCatalog),
      total: count ?? 0,
      facets: { weapons, rarities, collections },
    };
  }

  async getCatalogSkin(slug: string): Promise<CatalogSkin | undefined> {
    const { data, error } = await this.db
      .from("skins_catalog")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(`getCatalogSkin: ${error.message}`);
    return data ? toCatalog(data) : undefined;
  }

  async listAllSlugs(): Promise<{ slug: string; updatedAt: number }[]> {
    const out: { slug: string; updatedAt: number }[] = [];
    for (let from = 0; ; from += CHUNK) {
      const { data, error } = await this.db
        .from("skins_catalog")
        .select("slug,updated_at")
        .range(from, from + CHUNK - 1);
      if (error) throw new Error(`listAllSlugs: ${error.message}`);
      for (const r of data ?? []) {
        out.push({ slug: r.slug, updatedAt: r.updated_at ? Date.parse(r.updated_at) : Date.now() });
      }
      if (!data || data.length < CHUNK) break;
    }
    return out;
  }

  async flush(): Promise<void> {
    // Écritures immédiates : rien à vider.
  }
}
