/**
 * Worker : lance ingestion + vérification d'alertes toutes les 5 min, en continu.
 * Garde ce terminal ouvert. (Pour du hands-off : Task Scheduler — voir context.md.)
 *
 *   npm run worker
 */
import { loadEnv } from "./loadenv";
import { runIngest } from "../src/lib/ingest";
import { checkAlerts } from "../src/lib/alerts";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/config";

const INTERVAL_MS = 5 * 60 * 1000;
let running = false;

async function tick() {
  if (running) return; // évite le chevauchement si un tick dépasse 5 min
  running = true;
  const t = new Date().toLocaleTimeString("fr-FR");
  try {
    const ing = await runIngest();
    console.log(`[${t}] ingestion : ${ing.captured}/${ing.skins * 2} cotations`);

    if (isSupabaseAdminConfigured()) {
      const al = await checkAlerts();
      console.log(`[${t}] alertes : ${al.triggered} déclenchée(s) / ${al.checked} active(s)`);
    }
  } catch (e) {
    console.error(`[${t}] erreur tick :`, (e as Error).message);
  } finally {
    running = false;
  }
}

async function main() {
  loadEnv();
  console.log("Worker démarré : ingestion + alertes toutes les 5 min. Ctrl+C pour arrêter.");
  await tick();
  setInterval(tick, INTERVAL_MS);
}

main();
