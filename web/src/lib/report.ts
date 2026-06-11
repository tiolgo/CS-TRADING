import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured } from "./supabase/config";
import { getRepository } from "./store/repository";
import { INDICES, INDEX_SOURCE } from "./indices";

export interface IndexPerf {
  id: string;
  name: string;
  level: number;
  change30d: number; // %
}

export interface ReportMover {
  slug: string;
  name: string;
  firstClose: number;
  lastClose: number;
  changePct: number;
}

export interface MarketReport {
  windowDays: number;
  indices: IndexPerf[];
  winners: ReportMover[];
  losers: ReportMover[];
}

/** Données du "CS2 Skin Market Report" : perfs des indices + movers sur 30 jours. */
export async function getMarketReport(windowDays = 30): Promise<MarketReport> {
  const repo = getRepository();
  const cutoff = Math.floor(Date.now() / 1000) - windowDays * 86400;

  const indices: IndexPerf[] = [];
  for (const def of INDICES) {
    try {
      const candles = await repo.getCandles(def.id, INDEX_SOURCE, "1d");
      const window = candles.filter((c) => c.ts >= cutoff);
      if (window.length < 2) continue;
      const first = window[0].close;
      const last = window[window.length - 1].close;
      if (first <= 0) continue;
      indices.push({ id: def.id, name: def.name, level: last, change30d: ((last - first) / first) * 100 });
    } catch {
      // indice sans historique
    }
  }

  let winners: ReportMover[] = [];
  let losers: ReportMover[] = [];
  if (isSupabaseAdminConfigured()) {
    const db = createSupabaseAdmin();
    const enrich = async (
      rows: { slug: string; first_close: number; last_close: number; change_pct: number }[],
    ): Promise<ReportMover[]> => {
      if (rows.length === 0) return [];
      const { data: cat } = await db
        .from("skins_catalog")
        .select("slug,weapon,name,is_special")
        .in("slug", rows.map((r) => r.slug));
      const names = new Map(
        (cat ?? []).map((c) => [c.slug as string, `${c.is_special ? "★ " : ""}${c.weapon} | ${c.name}`]),
      );
      return rows.map((r) => ({
        slug: r.slug,
        name: names.get(r.slug) ?? r.slug,
        firstClose: r.first_close,
        lastClose: r.last_close,
        changePct: r.change_pct,
      }));
    };

    try {
      const [up, down] = await Promise.all([
        db.rpc("window_movers", { p_days: windowDays, p_dir: "up", p_limit: 10 }),
        db.rpc("window_movers", { p_days: windowDays, p_dir: "down", p_limit: 10 }),
      ]);
      winners = await enrich((up.data as never[]) ?? []);
      losers = await enrich((down.data as never[]) ?? []);
    } catch {
      // migration 13 absente
    }
  }

  return { windowDays, indices, winners, losers };
}
