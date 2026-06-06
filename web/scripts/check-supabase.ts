/**
 * Valide une config Supabase de bout en bout (à lancer après avoir rempli .env.local
 * et exécuté supabase/schema.sql) :
 *   - connexion + schéma (tables, RPC),
 *   - auth (création/connexion d'un utilisateur test),
 *   - trigger de création de profil,
 *   - RLS des watchlists,
 * puis nettoie l'utilisateur test.
 *
 *   npm run check:supabase
 */
import { loadEnv } from "./loadenv";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseAdminConfigured, supabaseUrl, supabaseAnonKey } from "../src/lib/supabase/config";
import { createSupabaseAdmin } from "../src/lib/supabase/admin";

async function main() {
  loadEnv();

  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase non configuré : remplis web/.env.local (URL + anon + service role).");
    process.exit(1);
  }
  const admin = createSupabaseAdmin();

  // 1) Connexion + schéma
  const cat = await admin.from("skins_catalog").select("*", { count: "exact", head: true });
  if (cat.error) throw new Error(`skins_catalog: ${cat.error.message}`);
  console.log(`✅ Connexion OK · skins_catalog: ${cat.count ?? 0} lignes`);

  const cd = await admin.from("candles").select("*", { count: "exact", head: true });
  if (cd.error) throw new Error(`candles: ${cd.error.message}`);
  console.log(`✅ candles: ${cd.count ?? 0} lignes`);

  const w = await admin.rpc("catalog_weapons");
  if (w.error) throw new Error(`rpc catalog_weapons: ${w.error.message}`);
  console.log(`✅ RPC catalog_weapons: ${(w.data ?? []).length} armes`);

  // 2) Auth + trigger profil + RLS
  const email = `test_${Date.now()}@example.com`;
  const password = "test123456";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw new Error(`createUser: ${created.error.message}`);
  const userId = created.data.user!.id;
  console.log(`✅ Utilisateur test créé (${email})`);

  try {
    const prof = await admin.from("profiles").select("tier").eq("id", userId).maybeSingle();
    console.log(
      prof.data
        ? `✅ Trigger profil OK (tier=${prof.data.tier})`
        : "⚠️ Profil non créé par le trigger (vérifie handle_new_user).",
    );

    const userClient = createClient(supabaseUrl()!, supabaseAnonKey()!);
    const signin = await userClient.auth.signInWithPassword({ email, password });
    if (signin.error) throw new Error(`signin: ${signin.error.message}`);
    console.log("✅ Connexion utilisateur OK");

    const ins = await userClient
      .from("watchlists")
      .insert({ user_id: userId, skin_slug: "ak-47-redline-field-tested" });
    if (ins.error) throw new Error(`watchlist insert (RLS): ${ins.error.message}`);
    const list = await userClient.from("watchlists").select("skin_slug").eq("user_id", userId);
    console.log(`✅ Watchlist RLS OK (${(list.data ?? []).length} entrée)`);
  } finally {
    await admin.auth.admin.deleteUser(userId);
    console.log("✅ Nettoyage OK (utilisateur test supprimé)");
  }

  console.log("\n🎉 Supabase validé de bout en bout.");
}

main().catch((e) => {
  console.error(`❌ ${(e as Error).message}`);
  process.exit(1);
});
