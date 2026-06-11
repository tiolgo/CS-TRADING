import { promises as fs } from "node:fs";
import path from "node:path";
import type { Candle, CatalogSkin, PriceSnapshot, SkinCategory, SourceId, Timeframe } from "../types";
import { isSupabaseAdminConfigured } from "../supabase/config";
import { SupabaseRepository } from "./supabase-repository";

/**
 * Interface de stockage. Impl locale (JSON) pour le dev ; une impl Supabase
 * prendra le relais en production (voir context.md §4). Frontière étanche =>
 * bascule de stockage isolée à `getRepository()`.
 */
export interface CatalogQuery {
  q?: string;
  weapon?: string;
  exterior?: string;
  category?: SkinCategory;
  rarity?: string;
  collection?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "liquidity" | "price_asc" | "price_desc" | "name";
  limit?: number;
  offset?: number;
}

export interface CatalogResult {
  items: CatalogSkin[];
  total: number;
  facets: { weapons: string[]; rarities: string[]; collections: string[] };
}

export interface Repository {
  // --- bougies / snapshots ---
  getCandles(skinSlug: string, source: SourceId, timeframe: Timeframe): Promise<Candle[]>;
  upsertCandle(candle: Candle): Promise<void>;
  replaceCandles(
    skinSlug: string,
    source: SourceId,
    timeframe: Timeframe,
    candles: Candle[],
  ): Promise<void>;
  appendSnapshot(snapshot: PriceSnapshot): Promise<void>;
  // --- catalogue (Phase 2) ---
  saveCatalog(skins: CatalogSkin[]): Promise<void>;
  listCatalog(query: CatalogQuery): Promise<CatalogResult>;
  getCatalogSkin(slug: string): Promise<CatalogSkin | undefined>;
  /** Tous les slugs du catalogue (léger) — pour le sitemap SEO. */
  listAllSlugs(): Promise<{ slug: string; updatedAt: number }[]>;
  // --- persistance ---
  flush(): Promise<void>;
}

function candleKey(c: Pick<Candle, "skinSlug" | "source" | "timeframe" | "ts">): string {
  return `${c.skinSlug}|${c.source}|${c.timeframe}|${c.ts}`;
}

// --- Cache fichier au niveau module : recharge seulement si le mtime a changé.
// Donne lecture rapide ET fraîcheur cross-process (après `npm run ingest/catalog`).
type CacheEntry = { mtimeMs: number; data: unknown };
const fileCache = new Map<string, CacheEntry>();

async function readJsonCached<T>(file: string, fallback: T): Promise<T> {
  try {
    const stat = await fs.stat(file);
    const cached = fileCache.get(file);
    if (cached && cached.mtimeMs === stat.mtimeMs) return cached.data as T;
    const raw = await fs.readFile(file, "utf8");
    const data = JSON.parse(raw) as T;
    fileCache.set(file, { mtimeMs: stat.mtimeMs, data });
    return data;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
  try {
    const stat = await fs.stat(file);
    fileCache.set(file, { mtimeMs: stat.mtimeMs, data });
  } catch {
    // ignore
  }
}

const SORTERS: Record<NonNullable<CatalogQuery["sort"]>, (a: CatalogSkin, b: CatalogSkin) => number> =
  {
    liquidity: (a, b) => (b.quantity ?? 0) - (a.quantity ?? 0),
    price_asc: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
    price_desc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
    name: (a, b) => a.marketHashName.localeCompare(b.marketHashName),
  };

/**
 * Stockage JSON local (dev). Les mutations (scripts) bufferisent en mémoire
 * d'instance puis `flush()` écrit sur disque. Les lectures (API) passent par le
 * cache module mtime-aware. Remplacé par Postgres/Supabase à l'échelle.
 */
export class LocalJsonRepository implements Repository {
  private dir: string;
  private candlesFile: string;
  private snapshotsFile: string;
  private catalogFile: string;
  private candles: Map<string, Candle> | null = null;
  private snapshots: PriceSnapshot[] | null = null;

  constructor(dataDir?: string) {
    this.dir = dataDir ?? path.join(process.cwd(), ".data");
    this.candlesFile = path.join(this.dir, "candles.json");
    this.snapshotsFile = path.join(this.dir, "snapshots.json");
    this.catalogFile = path.join(this.dir, "catalog.json");
  }

  private async loadCandles(): Promise<Map<string, Candle>> {
    if (!this.candles) {
      const arr = await readJsonCached<Candle[]>(this.candlesFile, []);
      // Copie (Map) : ne pas muter le tableau en cache.
      this.candles = new Map(arr.map((c) => [candleKey(c), c]));
    }
    return this.candles;
  }

  private async loadSnapshots(): Promise<PriceSnapshot[]> {
    if (!this.snapshots) {
      const arr = await readJsonCached<PriceSnapshot[]>(this.snapshotsFile, []);
      this.snapshots = [...arr]; // copie
    }
    return this.snapshots;
  }

  async getCandles(skinSlug: string, source: SourceId, timeframe: Timeframe): Promise<Candle[]> {
    const map = await this.loadCandles();
    const out: Candle[] = [];
    for (const c of map.values()) {
      if (c.skinSlug === skinSlug && c.source === source && c.timeframe === timeframe) out.push(c);
    }
    out.sort((a, b) => a.ts - b.ts);
    return out;
  }

  async upsertCandle(candle: Candle): Promise<void> {
    const map = await this.loadCandles();
    map.set(candleKey(candle), candle);
  }

  async replaceCandles(
    skinSlug: string,
    source: SourceId,
    timeframe: Timeframe,
    candles: Candle[],
  ): Promise<void> {
    const map = await this.loadCandles();
    for (const [k, c] of map) {
      if (c.skinSlug === skinSlug && c.source === source && c.timeframe === timeframe) map.delete(k);
    }
    for (const c of candles) map.set(candleKey(c), c);
  }

  async appendSnapshot(snapshot: PriceSnapshot): Promise<void> {
    const arr = await this.loadSnapshots();
    arr.push(snapshot);
  }

  async saveCatalog(skins: CatalogSkin[]): Promise<void> {
    await writeJson(this.catalogFile, skins);
  }

  async listCatalog(query: CatalogQuery): Promise<CatalogResult> {
    const all = await readJsonCached<CatalogSkin[]>(this.catalogFile, []);

    let items = all;
    if (query.q) {
      // Mots-clés (AND) : "MP9 Orange Peel" trouve "MP9 | Orange Peel".
      const words = query.q.toLowerCase().split(/[\s|]+/).filter(Boolean).slice(0, 6);
      items = items.filter((s) => {
        const name = s.marketHashName.toLowerCase();
        return words.every((w) => name.includes(w));
      });
    }
    if (query.weapon) items = items.filter((s) => s.weapon === query.weapon);
    if (query.exterior) items = items.filter((s) => s.exterior === query.exterior);
    if (query.category) items = items.filter((s) => s.category === query.category);
    if (query.rarity) items = items.filter((s) => s.rarity === query.rarity);
    if (query.collection) items = items.filter((s) => s.collection === query.collection);
    if (query.minPrice != null) items = items.filter((s) => (s.price ?? 0) >= query.minPrice!);
    if (query.maxPrice != null) items = items.filter((s) => (s.price ?? Infinity) <= query.maxPrice!);

    const total = items.length;
    const sorted = [...items].sort(SORTERS[query.sort ?? "liquidity"]);
    const offset = query.offset ?? 0;
    const limit = query.limit ?? 48;
    const page = sorted.slice(offset, offset + limit);

    const uniqSorted = (vals: (string | null)[]) =>
      [...new Set(vals.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
    return {
      items: page,
      total,
      facets: {
        weapons: uniqSorted(all.map((s) => s.weapon)),
        rarities: uniqSorted(all.map((s) => s.rarity)),
        collections: uniqSorted(all.map((s) => s.collection)),
      },
    };
  }

  async getCatalogSkin(slug: string): Promise<CatalogSkin | undefined> {
    const all = await readJsonCached<CatalogSkin[]>(this.catalogFile, []);
    return all.find((s) => s.slug === slug);
  }

  async listAllSlugs(): Promise<{ slug: string; updatedAt: number }[]> {
    const all = await readJsonCached<CatalogSkin[]>(this.catalogFile, []);
    return all.map((s) => ({ slug: s.slug, updatedAt: s.updatedAt ?? Date.now() }));
  }

  async flush(): Promise<void> {
    if (this.candles) {
      const arr = [...this.candles.values()].sort(
        (a, b) => a.skinSlug.localeCompare(b.skinSlug) || a.ts - b.ts,
      );
      await writeJson(this.candlesFile, arr);
    }
    if (this.snapshots) {
      await writeJson(this.snapshotsFile, this.snapshots);
    }
  }
}

/**
 * Fabrique du repository courant : Supabase si configuré (URL + service role),
 * sinon store JSON local. Seul point de bascule du stockage.
 *
 * Le client Supabase est mémoïsé (lectures toujours fraîches côté DB) ; le store
 * local renvoie une nouvelle instance par appel (fraîcheur via cache mtime).
 */
let _supabaseRepo: Repository | null = null;
export function getRepository(): Repository {
  if (isSupabaseAdminConfigured()) {
    if (!_supabaseRepo) _supabaseRepo = new SupabaseRepository();
    return _supabaseRepo;
  }
  return new LocalJsonRepository();
}
