/**
 * Worker d'alertes : compare les prix courants aux seuils et déclenche les alertes.
 * À lancer après l'ingestion (idéalement planifié, ~5 min). Voir context.md Phase 5.
 *
 *   npm run check:alerts
 */
import { loadEnv } from "./loadenv";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/config";
import { checkAlerts } from "../src/lib/alerts";

async function main() {
  loadEnv();
  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase requis pour les alertes (remplis web/.env.local).");
    process.exit(1);
  }
  const { checked, triggered } = await checkAlerts();
  console.log(`Terminé. ${triggered} déclenchée(s) sur ${checked} active(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
