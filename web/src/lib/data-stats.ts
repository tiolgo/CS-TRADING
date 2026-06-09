import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";

export interface DataStats {
  skins: number;
  pricePoints: number;
}

/** Compteurs de confiance : nb de skins au catalogue + nb de points de prix (bougies). */
export async function getDataStats(): Promise<DataStats> {
  if (!isSupabaseAdminConfigured()) return { skins: 0, pricePoints: 0 };
  try {
    const db = createSupabaseAdmin();
    const [cat, cand] = await Promise.all([
      db.from("skins_catalog").select("*", { count: "exact", head: true }),
      db.from("candles").select("*", { count: "estimated", head: true }),
    ]);
    return { skins: cat.count ?? 0, pricePoints: cand.count ?? 0 };
  } catch {
    return { skins: 0, pricePoints: 0 };
  }
}
