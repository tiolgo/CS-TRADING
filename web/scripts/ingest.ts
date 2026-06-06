/**
 * Ingestion : capture les prix réels des skins suivis → snapshots + bougies 5m/1h/1d.
 * À lancer périodiquement (~5 min). Voir aussi `npm run worker` (boucle auto).
 *
 *   npm run ingest
 */
import { loadEnv } from "./loadenv";
import { runIngest } from "../src/lib/ingest";

async function main() {
  loadEnv();
  const { skins, captured } = await runIngest();
  console.log(`Ingestion terminée. ${captured} cotations capturées sur ${skins} skins suivis.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
