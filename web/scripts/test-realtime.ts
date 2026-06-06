/**
 * Smoke test Realtime : s'abonne aux changements de `candles`, écrit une bougie
 * de test, et vérifie que l'événement est bien reçu (push). Puis nettoie.
 * Nécessite la migration 03_realtime.sql.
 *
 *   npm run test:realtime
 */
import { loadEnv } from "./loadenv";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl, supabaseAnonKey, isSupabaseAdminConfigured } from "../src/lib/supabase/config";
import { createSupabaseAdmin } from "../src/lib/supabase/admin";

const TEST_SLUG = "zzz-realtime-test";

async function main() {
  loadEnv();
  if (!isSupabaseAdminConfigured()) {
    console.error("❌ Supabase requis (web/.env.local).");
    process.exit(1);
  }
  const anon = createClient(supabaseUrl()!, supabaseAnonKey()!);
  const admin = createSupabaseAdmin();

  const got = new Promise<void>((resolve) => {
    anon
      .channel("rt-test")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "candles" },
        (payload) => {
          const r = payload.new as Record<string, unknown>;
          if (r?.skin_slug !== TEST_SLUG) return; // filtre côté client (debug)
          console.log("📡 Événement Realtime reçu (close =", r?.close, ")");
          resolve();
        },
      )
      .subscribe(async (status) => {
        console.log("statut canal :", status);
        if (status === "SUBSCRIBED") {
          const ts = Math.floor(Date.now() / 1000 / 300) * 300;
          const { error } = await admin.from("candles").upsert(
            {
              skin_slug: TEST_SLUG,
              source: "steam",
              timeframe: "5m",
              ts,
              open: 1,
              high: 1,
              low: 1,
              close: Math.round(Math.random() * 10000) / 100,
              synthetic: false,
            },
            { onConflict: "skin_slug,source,timeframe,ts" },
          );
          if (error) console.error("upsert:", error.message);
          else console.log("écriture déclenchée, attente du push…");
        }
      });
  });

  const timeout = new Promise<void>((_, rej) =>
    setTimeout(() => rej(new Error("timeout 12s — Realtime non reçu (migration 03 lancée ?)")), 12000),
  );

  try {
    await Promise.race([got, timeout]);
    console.log("✅ Realtime OK (push reçu).");
  } catch (e) {
    console.error(`❌ ${(e as Error).message}`);
    process.exitCode = 1;
  } finally {
    await admin.from("candles").delete().eq("skin_slug", TEST_SLUG);
    await anon.removeAllChannels();
    console.log("✅ Nettoyage OK.");
    process.exit(process.exitCode ?? 0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
