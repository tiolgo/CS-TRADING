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
  portfolioDayPnl: number | null; // variation $ depuis l'ouverture du jour
  portfolioDayPnlPct: number | null;
  portfolioSeries: number[]; // valeur quotidienne (snapshots, jusqu'à 30 j)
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

  const [pf, wl, trig, act, snaps] = await Promise.all([
    supabase.from("portfolio").select("skin_slug,quantity,buy_price").eq("user_id", userId),
    supabase.from("watchlists").select("skin_slug").eq("user_id", userId),
    supabase
      .from("alerts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("active", false)
      .not("last_triggered_at", "is", null),
    supabase.from("alerts").select("*", { count: "exact", head: true }).eq("user_id", userId).eq("active", true),
    supabase
      .from("portfolio_snapshots")
      .select("day,value")
      .eq("user_id", userId)
      .order("day", { ascending: false })
      .limit(30),
  ]);

  const positions = pf.data ?? [];
  const watchSlugs = (wl.data ?? []).map((r) => r.skin_slug as string);
  const slugs = [...new Set([...positions.map((p) => p.skin_slug as string), ...watchSlugs])];

  const bySlug = new Map<string, { price: number | null; name: string }>();
  const stateBySlug = new Map<string, { last: number; open: number }>();
  let watchMovers: WatchMover[] = [];

  if (isSupabaseAdminConfigured() && slugs.length > 0) {
    const db = createSupabaseAdmin();
    for (let i = 0; i < slugs.length; i += 200) {
      const part = slugs.slice(i, i + 200);
      const [cat, st] = await Promise.all([
        db.from("skins_catalog").select("slug,weapon,name,is_special,price").in("slug", part),
        db.from("price_state").select("skin_slug,last_price,day_open").in("skin_slug", part),
      ]);
      for (const r of cat.data ?? []) {
        bySlug.set(r.slug as string, {
          price: (r.price as number | null) ?? null,
          name: `${r.is_special ? "★ " : ""}${r.weapon} | ${r.name}`,
        });
      }
      for (const r of st.data ?? []) {
        if (r.day_open != null && r.day_open > 0 && r.last_price != null) {
          stateBySlug.set(r.skin_slug as string, { last: r.last_price as number, open: r.day_open as number });
        }
      }
    }

    watchMovers = watchSlugs
      .map((slug) => {
        const s = stateBySlug.get(slug);
        if (!s) return null;
        return {
          slug,
          name: bySlug.get(slug)?.name ?? slug,
          change: ((s.last - s.open) / s.open) * 100,
        };
      })
      .filter((m): m is WatchMover => m != null)
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
      .slice(0, 3);
  }

  let value = 0;
  let cost = 0;
  let hasCost = false;
  let dayPnl = 0;
  let dayOpenValue = 0;
  let hasDayState = false;
  for (const p of positions) {
    const qty = (p.quantity as number) ?? 1;
    const slug = p.skin_slug as string;
    const price = bySlug.get(slug)?.price;
    if (price != null) value += price * qty;
    if (p.buy_price != null) {
      cost += (p.buy_price as number) * qty;
      hasCost = true;
    }
    const st = stateBySlug.get(slug);
    if (st) {
      dayPnl += (st.last - st.open) * qty;
      dayOpenValue += st.open * qty;
      hasDayState = true;
    }
  }
  const pnl = hasCost && cost > 0 ? value - cost : null;
  const pnlPct = pnl != null && cost > 0 ? (pnl / cost) * 100 : null;
  const portfolioDayPnl = hasDayState ? dayPnl : null;
  const portfolioDayPnlPct = hasDayState && dayOpenValue > 0 ? (dayPnl / dayOpenValue) * 100 : null;

  // Série quotidienne (snapshots) : du plus ancien au plus récent + le point du jour.
  const snapRows = (snaps.data ?? []).slice().reverse();
  const portfolioSeries = snapRows.map((r) => r.value as number);
  if (positions.length > 0) portfolioSeries.push(value);

  return {
    positions: positions.length,
    portfolioValue: value,
    portfolioPnl: pnl,
    portfolioPnlPct: pnlPct,
    portfolioDayPnl,
    portfolioDayPnlPct,
    portfolioSeries,
    watchCount: watchSlugs.length,
    watchMovers,
    alertsActive: act.count ?? 0,
    alertsTriggered: trig.count ?? 0,
  };
}
