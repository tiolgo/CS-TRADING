import { createSupabaseServer } from "./supabase/server";
import { createSupabaseAdmin } from "./supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "./supabase/config";
import { getRepository } from "./store/repository";
import { INDEX_SOURCE } from "./indices";

/** Une nouvelle "visite" démarre après 30 min d'inactivité. */
const SESSION_MS = 30 * 60 * 1000;

export interface SinceVisit {
  prevVisit: number; // epoch ms
  hours: number;
  compositeChange: number | null; // % du CS2 Composite depuis la dernière visite
  alertsTriggered: number; // alertes déclenchées depuis la dernière visite
}

/**
 * Bannière "while you were away" : enregistre la visite (last_seen_at) et,
 * si une session précédente existe, renvoie ce qui a changé depuis.
 * Renvoie null pour la toute première visite ou en cours de session.
 */
export async function getSinceLastVisit(): Promise<SinceVisit | null> {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return null;

  const db = createSupabaseAdmin();
  const { data: prof } = await db
    .from("profiles")
    .select("last_seen_at,prev_visit_at")
    .eq("id", userId)
    .maybeSingle();
  if (prof === undefined) return null; // table sans colonnes (migration 10 absente) => maybeSingle error -> data null, ok

  const now = Date.now();
  const lastSeen = prof?.last_seen_at ? Date.parse(prof.last_seen_at) : null;
  let prevVisit = prof?.prev_visit_at ? Date.parse(prof.prev_visit_at) : null;

  try {
    if (lastSeen == null || now - lastSeen > SESSION_MS) {
      // Nouvelle session : l'ancienne last_seen devient la "visite précédente".
      prevVisit = lastSeen;
      await db
        .from("profiles")
        .update({
          last_seen_at: new Date(now).toISOString(),
          prev_visit_at: lastSeen ? new Date(lastSeen).toISOString() : null,
        })
        .eq("id", userId);
    } else {
      await db.from("profiles").update({ last_seen_at: new Date(now).toISOString() }).eq("id", userId);
    }
  } catch {
    return null; // colonnes absentes (migration 10 pas encore passée)
  }

  if (!prevVisit) return null;
  const hours = (now - prevVisit) / 3_600_000;
  if (hours < 1) return null; // pas de bannière pour une absence de quelques minutes

  // Variation du CS2 Composite depuis la visite précédente (bougies 1h de l'indice).
  let compositeChange: number | null = null;
  try {
    const candles = await getRepository().getCandles("idx-cs2", INDEX_SOURCE, "1h");
    if (candles.length >= 2) {
      const prevSec = Math.floor(prevVisit / 1000);
      let ref = candles[0];
      for (const c of candles) if (c.ts <= prevSec) ref = c;
      const last = candles[candles.length - 1];
      if (ref.close > 0 && last.ts > ref.ts) {
        compositeChange = ((last.close - ref.close) / ref.close) * 100;
      }
    }
  } catch {
    // pas d'historique d'indice
  }

  const { count } = await db
    .from("alerts")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gt("last_triggered_at", new Date(prevVisit).toISOString());

  return { prevVisit, hours, compositeChange, alertsTriggered: count ?? 0 };
}
