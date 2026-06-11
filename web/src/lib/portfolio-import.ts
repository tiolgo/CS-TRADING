import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchInventoryQuantities } from "./steam-inventory";

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

export interface ImportResult {
  imported: number;
  matched: number;
  alreadyOwned: number;
  totalItems: number;
}

/**
 * Importe l'inventaire CS2 public d'un SteamID64 dans le portfolio d'un user.
 * Fonctionne avec un client RLS (session) ou admin (auto-import au login Steam).
 */
export async function importSteamInventory(
  db: SupabaseClient,
  userId: string,
  steamId64: string,
): Promise<ImportResult> {
  const qtyBySlug = await fetchInventoryQuantities(steamId64);
  const slugs = [...qtyBySlug.keys()];

  const inCatalog = new Set<string>();
  for (const part of chunk(slugs, 200)) {
    const { data } = await db.from("skins_catalog").select("slug").in("slug", part);
    for (const r of data ?? []) inCatalog.add(r.slug as string);
  }

  const { data: existing } = await db.from("portfolio").select("skin_slug").eq("user_id", userId);
  const owned = new Set((existing ?? []).map((r) => r.skin_slug as string));

  const rows = slugs
    .filter((s) => inCatalog.has(s) && !owned.has(s))
    .map((s) => ({
      user_id: userId,
      skin_slug: s,
      quantity: qtyBySlug.get(s) ?? 1,
      buy_price: null,
      note: "steam",
    }));

  for (const part of chunk(rows, 500)) {
    const { error } = await db.from("portfolio").insert(part);
    if (error) throw new Error(error.message);
  }

  return {
    imported: rows.length,
    matched: slugs.filter((s) => inCatalog.has(s)).length,
    alreadyOwned: slugs.filter((s) => inCatalog.has(s) && owned.has(s)).length,
    totalItems: qtyBySlug.size,
  };
}
