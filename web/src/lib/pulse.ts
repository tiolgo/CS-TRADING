import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { getIndices, type IndexItem } from "./home";

export interface Pulse {
  composite: IndexItem | null;
  upCount: number | null;
  downCount: number | null;
  totalListings: number | null;
}

/**
 * Pouls du marché pour le bandeau du dashboard : niveau du CS2 Composite,
 * largeur de marché du jour (hausses vs baisses) et annonces actives.
 * Tolérant : si la fonction SQL `market_pulse` n'existe pas encore, renvoie des nulls.
 */
export async function getPulse(): Promise<Pulse> {
  const indices = await getIndices();
  const composite = indices.find((i) => i.id === "idx-cs2") ?? null;

  let upCount: number | null = null;
  let downCount: number | null = null;
  let totalListings: number | null = null;

  if (isSupabaseAdminConfigured()) {
    try {
      const db = createSupabaseAdmin();
      const { data, error } = await db.rpc("market_pulse");
      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row) {
        upCount = Number(row.up_count);
        downCount = Number(row.down_count);
        totalListings = Number(row.total_listings);
      }
    } catch {
      // migration 09 pas encore passée
    }
  }

  return { composite, upCount, downCount, totalListings };
}
