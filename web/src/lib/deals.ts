import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";

export interface Deal {
  slug: string;
  name: string;
  exterior: string;
  imageUrl: string | null;
  rarityColor: string | null;
  price: number;
  median7: number;
  discountPct: number; // négatif = sous la médiane
  quantity: number;
}

/**
 * Deals du moment : prix actuel ≥ 8% sous la médiane 7 jours, avec liquidité.
 * Nécessite la migration 11 (fonction market_deals) ; sinon renvoie [].
 */
export async function getDeals(limit = 50): Promise<Deal[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const db = createSupabaseAdmin();

  const { data, error } = await db.rpc("market_deals", { p_limit: limit });
  if (error || !data) return [];
  const rows = data as { slug: string; last_price: number; median7: number; discount_pct: number; quantity: number }[];
  if (rows.length === 0) return [];

  const { data: cat } = await db
    .from("skins_catalog")
    .select("slug,weapon,name,is_special,exterior,image_url,rarity_color")
    .in("slug", rows.map((r) => r.slug));
  const bySlug = new Map((cat ?? []).map((c) => [c.slug as string, c]));

  return rows.map((r) => {
    const c = bySlug.get(r.slug);
    return {
      slug: r.slug,
      name: c ? `${c.is_special ? "★ " : ""}${c.weapon} | ${c.name}` : r.slug,
      exterior: (c?.exterior as string) ?? "",
      imageUrl: (c?.image_url as string | null) ?? null,
      rarityColor: (c?.rarity_color as string | null) ?? null,
      price: r.last_price,
      median7: r.median7,
      discountPct: r.discount_pct,
      quantity: r.quantity,
    };
  });
}
