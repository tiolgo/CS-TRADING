/**
 * Tâche quotidienne : snapshots de portfolio + morning briefs Discord.
 * À planifier ~8h00 (cron-job.org → /api/cron/daily?key=...). Test local :
 *
 *   npm run daily
 */
import { loadEnv } from "./loadenv";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/config";
import { runDaily } from "../src/lib/daily";

async function main() {
  loadEnv();
  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase requis (web/.env.local).");
    process.exit(1);
  }
  const r = await runDaily();
  console.log(`Daily: ${r.snapshots} snapshot(s) · ${r.briefs} brief(s) envoyés`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
