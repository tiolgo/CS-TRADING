import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { SkinportSource } from "./data/skinport";
import { parseMarketHashName, type ParsedSkin } from "./parse";
import { slugify } from "./skins";
import { computeIndexLevels, computeRawIndexLevels } from "./indices";

/* eslint-disable @typescript-eslint/no-explicit-any */

const HOUR = 3600;
const DAY = 86400;
const CHUNK = 1000;

interface StateRow {
  skin_slug: string;
  last_price: number | null;
  day_ts: number | null;
  day_open: number | null;
  day_high: number | null;
  day_low: number | null;
}

async function loadState(db: SupabaseClient): Promise<Map<string, StateRow>> {
  const map = new Map<string, StateRow>();
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await db
      .from("price_state")
      .select("skin_slug,last_price,day_ts,day_open,day_high,day_low")
      .range(from, from + CHUNK - 1);
    if (error) throw new Error(`price_state read: ${error.message}`);
    for (const r of data as StateRow[]) map.set(r.skin_slug, r);
    if (!data || data.length < CHUNK) break;
  }
  return map;
}

async function chunkUpsert(db: SupabaseClient, table: string, rows: any[], onConflict: string) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + CHUNK), { onConflict });
    if (error) throw new Error(`${table} upsert: ${error.message}`);
  }
}

export interface MarketIngestResult {
  items: number;
  changed: number;
  candleWrites: number;
}

/**
 * Maintien du marché : un seul appel Skinport (tout le catalogue) → met à jour
 * les bougies 1h et 1d de CHAQUE skin d'arme, en "changes-only" (on n'écrit que
 * si le prix a bougé, sauf une bougie 1d par jour pour la continuité).
 * Serveur-only (client admin Supabase). À lancer ~toutes les heures.
 */
export async function runMarketIngest(): Promise<MarketIngestResult> {
  if (!isSupabaseAdminConfigured()) throw new Error("Supabase requis pour le maintien marché.");
  const db = createSupabaseAdmin();

  const raw = await new SkinportSource("USD").fetchCatalog();
  const now = Math.floor(Date.now() / 1000);
  const hourTs = Math.floor(now / HOUR) * HOUR;
  const dayTs = Math.floor(now / DAY) * DAY;
  const ts = new Date().toISOString();

  const state = await loadState(db);
  const candleRows: any[] = [];
  const stateRows: any[] = [];
  const seen = new Set<string>();
  let items = 0;
  let changed = 0;

  // Émet les bougies 1h/1d (changes-only + OHLC du jour) pour un symbole (skin ou indice).
  const emit = (slug: string, source: string, price: number, qty: number | null) => {
    const st = state.get(slug);
    const priceChanged = !st || st.last_price == null || Math.abs(st.last_price - price) > 1e-9;
    const newDay = !st || st.day_ts !== dayTs;
    if (priceChanged) {
      changed++;
      const dOpen = newDay ? price : (st!.day_open ?? price);
      const dHigh = newDay ? price : Math.max(st!.day_high ?? price, price);
      const dLow = newDay ? price : Math.min(st!.day_low ?? price, price);
      candleRows.push(
        { skin_slug: slug, source, timeframe: "1h", ts: hourTs, open: price, high: price, low: price, close: price, volume: qty, synthetic: false },
        { skin_slug: slug, source, timeframe: "1d", ts: dayTs, open: dOpen, high: dHigh, low: dLow, close: price, volume: qty, synthetic: false },
      );
      stateRows.push({ skin_slug: slug, last_price: price, day_ts: dayTs, day_open: dOpen, day_high: dHigh, day_low: dLow, updated_at: ts });
    } else if (newDay) {
      candleRows.push({ skin_slug: slug, source, timeframe: "1d", ts: dayTs, open: price, high: price, low: price, close: price, volume: qty, synthetic: false });
      stateRows.push({ skin_slug: slug, last_price: price, day_ts: dayTs, day_open: price, day_high: price, day_low: price, updated_at: ts });
    }
  };

  const parsedItems: { price: number; qty: number | null; parsed: ParsedSkin }[] = [];
  const rawItems: { name: string; price: number }[] = []; // non-skins (cases, stickers) pour leurs indices
  const seenRaw = new Set<string>();

  for (const it of raw) {
    if (it.price == null) continue;
    const parsed = parseMarketHashName(it.marketHashName);
    if (!parsed) {
      // pas un skin d'arme : on garde quand même cases & stickers pour les indices dédiés
      if (!seenRaw.has(it.marketHashName)) {
        seenRaw.add(it.marketHashName);
        rawItems.push({ name: it.marketHashName, price: it.price });
      }
      continue;
    }

    const slug = slugify(it.marketHashName);
    if (seen.has(slug)) continue; // dédoublonnage (le flux Skinport peut répéter un slug)
    seen.add(slug);
    items++;
    const qty = it.quantity ?? null; // liquidité = nb d'annonces en vente, stockée comme "volume"
    parsedItems.push({ price: it.price, qty, parsed });
    emit(slug, "skinport", it.price, qty);
  }

  // Indices propriétaires (pseudo-symboles, source "index").
  for (const idx of computeIndexLevels(parsedItems)) emit(idx.id, "index", idx.level, null);
  for (const idx of computeRawIndexLevels(rawItems)) emit(idx.id, "index", idx.level, null);

  await chunkUpsert(db, "candles", candleRows, "skin_slug,source,timeframe,ts");
  await chunkUpsert(db, "price_state", stateRows, "skin_slug");

  return { items, changed, candleWrites: candleRows.length };
}
