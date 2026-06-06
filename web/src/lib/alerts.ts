import { createSupabaseAdmin } from "./supabase/admin";
import { resolveSkin } from "./resolve";
import { SkinportSource } from "./data/skinport";
import { SteamSource } from "./data/steam";
import { CSFloatSource } from "./data/csfloat";
import type { DataSource } from "./data/source";
import type { SourceId } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface AlertCheckResult {
  checked: number;
  triggered: number;
}

/**
 * Compare le prix courant de chaque skin alerté à son seuil.
 * Alertes "one-shot" : au déclenchement, l'alerte passe `active=false`
 * et `last_triggered_at=now`. Le prix courant vient des adapters (gratuits).
 * Serveur-only (utilise le client admin Supabase).
 */
export async function checkAlerts(): Promise<AlertCheckResult> {
  const db = createSupabaseAdmin();
  const { data: alerts, error } = await db.from("alerts").select("*").eq("active", true);
  if (error) throw new Error(`lecture alertes: ${error.message}`);
  if (!alerts || alerts.length === 0) return { checked: 0, triggered: 0 };

  const sources: Record<SourceId, DataSource> = {
    steam: new SteamSource("USD"),
    skinport: new SkinportSource("USD"),
    csfloat: new CSFloatSource("USD"),
  };
  const priceCache = new Map<string, number | null>();
  let triggered = 0;

  for (const a of alerts) {
    const key = `${a.skin_slug}|${a.source}`;
    let price = priceCache.get(key);
    if (price === undefined) {
      const skin = await resolveSkin(a.skin_slug);
      if (!skin) {
        price = null;
      } else {
        try {
          const q = await sources[a.source as SourceId].fetchQuote(skin.marketHashName);
          price = q?.price ?? null;
        } catch (e) {
          console.error(`prix ${key}:`, (e as Error).message);
          price = null;
        }
        if (a.source === "steam") await sleep(1200); // throttle Steam
      }
      priceCache.set(key, price);
    }
    if (price == null) continue;

    const hit = a.comparator === "above" ? price >= a.threshold : price <= a.threshold;
    if (!hit) continue;

    const { error: upErr } = await db
      .from("alerts")
      .update({ active: false, last_triggered_at: new Date().toISOString() })
      .eq("id", a.id);
    if (upErr) {
      console.error(`maj alerte ${a.id}:`, upErr.message);
    } else {
      triggered++;
      console.log(
        `🔔 Alerte ${a.id} déclenchée : ${a.skin_slug} ${a.source} ${a.comparator} ${a.threshold} (prix ${price})`,
      );
    }
  }

  return { checked: alerts.length, triggered };
}
