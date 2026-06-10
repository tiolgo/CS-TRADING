import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { getIndices } from "./home";
import { SITE_URL } from "./seo";

export interface DailyResult {
  snapshots: number;
  briefs: number;
}

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;

/**
 * Tâche quotidienne (cron, ~8h00) :
 *  1. snapshot de la valeur du portfolio de chaque utilisateur (historique 30 j du dashboard) ;
 *  2. "morning brief" Discord pour les abonnés (daily_brief = true).
 */
export async function runDaily(): Promise<DailyResult> {
  if (!isSupabaseAdminConfigured()) throw new Error("Supabase requis pour la tâche quotidienne.");
  const db = createSupabaseAdmin();

  // ---- 1. Snapshots de valeur de portfolio
  const { data: rows } = await db.from("portfolio").select("user_id,skin_slug,quantity");
  const byUser = new Map<string, { slug: string; qty: number }[]>();
  const slugSet = new Set<string>();
  for (const r of rows ?? []) {
    const arr = byUser.get(r.user_id as string) ?? [];
    arr.push({ slug: r.skin_slug as string, qty: (r.quantity as number) ?? 1 });
    byUser.set(r.user_id as string, arr);
    slugSet.add(r.skin_slug as string);
  }

  const prices = new Map<string, number>();
  const slugs = [...slugSet];
  for (let i = 0; i < slugs.length; i += 500) {
    const { data } = await db.from("skins_catalog").select("slug,price").in("slug", slugs.slice(i, i + 500));
    for (const r of data ?? []) if (r.price != null) prices.set(r.slug as string, r.price as number);
  }

  const day = new Date().toISOString().slice(0, 10);
  const valueByUser = new Map<string, number>();
  for (const [userId, items] of byUser) {
    valueByUser.set(
      userId,
      items.reduce((s, i) => s + (prices.get(i.slug) ?? 0) * i.qty, 0),
    );
  }
  const snapRows = [...valueByUser.entries()].map(([user_id, value]) => ({ user_id, day, value }));
  let snapshots = 0;
  for (let i = 0; i < snapRows.length; i += 500) {
    const { error } = await db
      .from("portfolio_snapshots")
      .upsert(snapRows.slice(i, i + 500), { onConflict: "user_id,day" });
    if (!error) snapshots += Math.min(500, snapRows.length - i);
  }

  // ---- 2. Briefs Discord (opt-in)
  const { data: subs } = await db
    .from("notification_settings")
    .select("user_id,discord_webhook")
    .eq("daily_brief", true)
    .not("discord_webhook", "is", null);
  if (!subs || subs.length === 0) return { snapshots, briefs: 0 };

  // Pouls du marché, partagé entre tous les briefs.
  const indices = await getIndices();
  const composite = indices.find((i) => i.id === "idx-cs2") ?? null;

  let breadthLine: string | null = null;
  try {
    const { data } = await db.rpc("market_pulse");
    const row = Array.isArray(data) ? data[0] : data;
    if (row) {
      const movers = Number(row.up_count) + Number(row.down_count);
      if (movers > 0) breadthLine = `Breadth: ${Math.round((Number(row.up_count) / movers) * 100)}% of movers up`;
    }
  } catch {
    // migration 09 absente
  }

  let topMoverLine: string | null = null;
  try {
    const { data } = await db.rpc("top_movers", { p_dir: "up", p_limit: 1 });
    const row = Array.isArray(data) ? data[0] : null;
    if (row) {
      const { data: cat } = await db
        .from("skins_catalog")
        .select("weapon,name,is_special")
        .eq("slug", row.slug)
        .maybeSingle();
      const name = cat ? `${cat.is_special ? "★ " : ""}${cat.weapon} | ${cat.name}` : row.slug;
      topMoverLine = `Top mover: ${name} ${pct(Number(row.change_pct))}`;
    }
  } catch {
    // pas de movers
  }

  const marketLines = [
    "📊 **cschart morning brief**",
    composite ? `CS2 Composite: ${fmt(composite.level)} (${pct(composite.change)} today)` : null,
    breadthLine,
    topMoverLine,
  ].filter(Boolean) as string[];

  const since24h = new Date(Date.now() - 86_400_000).toISOString();
  let briefs = 0;
  for (const s of subs) {
    const userId = s.user_id as string;
    const value = valueByUser.get(userId);
    const { count } = await db
      .from("alerts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gt("last_triggered_at", since24h);

    const lines = [
      ...marketLines,
      value != null ? `Your portfolio: ${fmt(value)}` : null,
      count ? `Alerts triggered (24h): ${count}` : null,
      SITE_URL,
    ].filter(Boolean) as string[];

    try {
      await fetch(s.discord_webhook as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: lines.join("\n") }),
        signal: AbortSignal.timeout(6000),
      });
      briefs++;
    } catch {
      // webhook mort : on continue
    }
  }

  return { snapshots, briefs };
}
