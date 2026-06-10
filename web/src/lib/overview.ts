import { createSupabaseServer } from "./supabase/server";
import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "./supabase/config";

export interface WatchMover {
  slug: string;
  name: string;
  change: number; // % depuis l'ouverture du jour
}

export interface MyOverview {
  positions: number;
  portfolioValue: number;
  portfolioPnl: number | null; // null si aucun prix d'achat renseigné
  portfolioPnlPct: number | null;
  watchCount: number;
  watchMovers: WatchMover[];
  alertsActive: number;
  alertsTriggered: number;
}

/**
 * Aperçu personnel pour le dashboard (utilisateur connecté) :
 * valeur/P&L du portfolio, plus gros mouvements de la watchlist aujourd'hui,
 * alertes actives et déclenchées. Lectures user via RLS, prix via client admin.
 */
export async function getMyOverview(): Promise<MyOverview | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return null;

  const [pf, wl, trig, act] = await Promise.all([
    supabase.from("portfolio").select("skin_slug,quantity,buy_price").eq("user_id", userId),
    supabase.from("watchlists").select("skin_slug").eq("user_id", userId),
    supabase
      .from("alerts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("active", false)
      .not("last_triggered_at", "is", null),
    supabase.from("alerts").select("*", { count: "exact", head: true }).eq("user_id", userId).eq("active", true),
  ]);

  const positions = pf.data ?? [];
  const watchSlugs = (wl.data ?? []).map((r) => r.skin_slug as string);
  const slugs = [...new Set([...positions.map((p) => p.skin_slug as string), ...watchSlugs])];

  const bySlug = new Map<string, { price: number | null; name: string }>();
  let watchMovers: WatchMover[] = [];

  if (isSupabaseAdminConfigured() && slugs.length > 0) {
    const db = createSupabaseAdmin();
    for (let i = 0; i < slugs.length; i += 200) {
      const { data } = await db
        .from("skins_catalog")
        .select("slug,weapon,name,is_special,price")
        .in("slug", slugs.slice(i, i + 200));
      for (const r of data ?? []) {
        bySlug.set(r.slug as string, {
          price: (r.price as number | null) ?? null,
          name: `${r.is_special ? "★ " : ""}${r.weapon} | ${r.name}`,
        });
      }
    }

    if (watchSlugs.length > 0) {
      const { data } = await db
        .from("price_state")
        .select("skin_slug,last_price,day_open")
        .in("skin_slug", watchSlugs.slice(0, 200));
      watchMovers = (data ?? [])
        .filter((r) => r.day_open != null && r.day_open > 0 && r.last_price != null)
        .map((r) => ({
          slug: r.skin_slug as string,
          name: bySlug.get(r.skin_slug as string)?.name ?? (r.skin_slug as string),
          change: (((r.last_price as number) - (r.day_open as number)) / (r.day_open as number)) * 100,
        }))
        .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
        .slice(0, 3);
    }
  }

  let value = 0;
  let cost = 0;
  let hasCost = false;
  for (const p of positions) {
    const qty = (p.quantity as number) ?? 1;
    const price = bySlug.get(p.skin_slug as string)?.price;
    if (price != null) value += price * qty;
    if (p.buy_price != null) {
      cost += (p.buy_price as number) * qty;
      hasCost = true;
    }
  }
  const pnl = hasCost && cost > 0 ? value - cost : null;
  const pnlPct = pnl != null && cost > 0 ? (pnl / cost) * 100 : null;

  return {
    positions: positions.length,
    portfolioValue: value,
    portfolioPnl: pnl,
    portfolioPnlPct: pnlPct,
    watchCount: watchSlugs.length,
    watchMovers,
    alertsActive: act.count ?? 0,
    alertsTriggered: trig.count ?? 0,
  };
}
