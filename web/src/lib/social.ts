import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";

export interface LeaderboardRow {
  rank: number;
  username: string;
  value: number;
  changePct: number | null; // ~30 j
}

export interface PublicPosition {
  slug: string;
  name: string;
  imageUrl: string | null;
  rarityColor: string | null;
  quantity: number;
  value: number; // prix actuel × quantité
}

export interface PublicProfile {
  username: string;
  totalValue: number;
  positions: PublicPosition[];
  series: number[]; // valeur quotidienne (30 j)
}

/** Classement des portfolios publics (valeurs issues des snapshots quotidiens). */
export async function getLeaderboard(limit = 50): Promise<LeaderboardRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const db = createSupabaseAdmin();
  const { data, error } = await db.rpc("leaderboard", { p_limit: limit });
  if (error || !data) return [];
  return (data as { username: string; value: number; change_pct: number | null }[]).map((r, i) => ({
    rank: i + 1,
    username: r.username,
    value: r.value,
    changePct: r.change_pct,
  }));
}

/** Profil public par username (null si inexistant ou privé). Pas de P&L ni de prix d'achat exposés. */
export async function getPublicProfile(username: string): Promise<PublicProfile | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const db = createSupabaseAdmin();

  const { data: prof } = await db
    .from("profiles")
    .select("id,username,public_portfolio")
    .ilike("username", username)
    .maybeSingle();
  if (!prof || !prof.public_portfolio || !prof.username) return null;

  const [pf, snaps] = await Promise.all([
    db.from("portfolio").select("skin_slug,quantity").eq("user_id", prof.id),
    db
      .from("portfolio_snapshots")
      .select("day,value")
      .eq("user_id", prof.id)
      .order("day", { ascending: false })
      .limit(30),
  ]);

  const rows = pf.data ?? [];
  const slugs = [...new Set(rows.map((r) => r.skin_slug as string))];
  const bySlug = new Map<
    string,
    { name: string; price: number | null; imageUrl: string | null; rarityColor: string | null }
  >();
  for (let i = 0; i < slugs.length; i += 200) {
    const { data } = await db
      .from("skins_catalog")
      .select("slug,weapon,name,is_special,price,image_url,rarity_color")
      .in("slug", slugs.slice(i, i + 200));
    for (const r of data ?? []) {
      bySlug.set(r.slug as string, {
        name: `${r.is_special ? "★ " : ""}${r.weapon} | ${r.name}`,
        price: (r.price as number | null) ?? null,
        imageUrl: (r.image_url as string | null) ?? null,
        rarityColor: (r.rarity_color as string | null) ?? null,
      });
    }
  }

  let totalValue = 0;
  const positions: PublicPosition[] = [];
  for (const r of rows) {
    const c = bySlug.get(r.skin_slug as string);
    if (!c || c.price == null) continue;
    const qty = (r.quantity as number) ?? 1;
    const value = c.price * qty;
    totalValue += value;
    positions.push({
      slug: r.skin_slug as string,
      name: c.name,
      imageUrl: c.imageUrl,
      rarityColor: c.rarityColor,
      quantity: qty,
      value,
    });
  }
  positions.sort((a, b) => b.value - a.value);

  return {
    username: prof.username as string,
    totalValue,
    positions: positions.slice(0, 50),
    series: (snaps.data ?? []).slice().reverse().map((s) => s.value as number),
  };
}
