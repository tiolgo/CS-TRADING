/**
 * Smoke test e2e du déclenchement d'alerte (nécessite Supabase) :
 * crée un user + une alerte qui DOIT se déclencher, lance le worker,
 * vérifie le désarmement, puis nettoie.
 *
 *   npm run test:alerts
 */
import { loadEnv } from "./loadenv";
import { isSupabaseAdminConfigured } from "../src/lib/supabase/config";
import { createSupabaseAdmin } from "../src/lib/supabase/admin";
import { checkAlerts } from "../src/lib/alerts";

async function main() {
  loadEnv();
  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase requis (remplis web/.env.local).");
    process.exit(1);
  }
  const admin = createSupabaseAdmin();

  const email = `alerttest_${Date.now()}@example.com`;
  const created = await admin.auth.admin.createUser({
    email,
    password: "test123456",
    email_confirm: true,
  });
  if (created.error) throw new Error(`createUser: ${created.error.message}`);
  const userId = created.data.user!.id;

  try {
    const ins = await admin
      .from("alerts")
      .insert({
        user_id: userId,
        skin_slug: "ak-47-redline-field-tested",
        source: "steam",
        comparator: "above",
        threshold: 1, // AK Redline ~42 $ => doit déclencher
        active: true,
      })
      .select("id")
      .single();
    if (ins.error) throw new Error(`insert alert: ${ins.error.message}`);
    console.log(`Alerte test créée (id=${ins.data.id}, steam ≥ 1 $)`);

    const res = await checkAlerts();
    console.log(`checkAlerts: ${res.triggered}/${res.checked} déclenchée(s)`);

    const { data: after } = await admin
      .from("alerts")
      .select("active,last_triggered_at")
      .eq("id", ins.data.id)
      .single();

    if (after && after.active === false && after.last_triggered_at) {
      console.log("✅ Déclenchement OK (alerte désarmée + horodatée).");
    } else {
      console.error("❌ Alerte NON déclenchée :", after);
      process.exitCode = 1;
    }
  } finally {
    await admin.auth.admin.deleteUser(userId); // cascade => supprime l'alerte
    console.log("✅ Nettoyage OK (user test supprimé).");
  }
}

main().catch((e) => {
  console.error(`❌ ${(e as Error).message}`);
  process.exit(1);
});
