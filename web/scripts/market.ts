/**
 * Maintien marché : 1 appel Skinport → bougies 1h/1d (changes-only) pour tout le catalogue.
 * À lancer ~toutes les heures (cron). Voir context.md.
 *
 *   npm run market
 */
import { loadEnv } from "./loadenv";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/config";
import { runMarketIngest } from "../src/lib/market";

async function main() {
  loadEnv();
  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase requis (web/.env.local).");
    process.exit(1);
  }
  const t = Date.now();
  const r = await runMarketIngest();
  console.log(
    `Marché : ${r.items} skins · ${r.changed} changés · ${r.candleWrites} bougies écrites en ${((Date.now() - t) / 1000).toFixed(1)}s`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
