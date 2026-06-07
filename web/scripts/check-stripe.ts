/**
 * Valide la config Stripe : la clé secrète fonctionne et les 2 price IDs existent.
 *   npm run check:stripe
 */
import { loadEnv } from "./loadenv";
import { isStripeConfigured, getStripe } from "../src/lib/stripe";

async function main() {
  loadEnv();
  if (!isStripeConfigured()) {
    console.error("❌ Stripe non configuré : mets STRIPE_SECRET_KEY + STRIPE_PRICE_TIER1/2 dans web/.env.local.");
    process.exit(1);
  }
  const stripe = getStripe();
  const targets: [string, string][] = [
    ["Tier 1", process.env.STRIPE_PRICE_TIER1!],
    ["Tier 2", process.env.STRIPE_PRICE_TIER2!],
  ];

  for (const [label, id] of targets) {
    try {
      const p = await stripe.prices.retrieve(id, { expand: ["product"] });
      const amount = (p.unit_amount ?? 0) / 100;
      const interval = p.recurring?.interval ?? "ponctuel";
      const prod =
        p.product && typeof p.product !== "string" && !("deleted" in p.product) ? p.product.name : "";
      console.log(
        `✅ ${label}: ${amount} ${(p.currency ?? "").toUpperCase()} / ${interval} — ${prod} (${id})`,
      );
    } catch (e) {
      console.error(`❌ ${label} (${id}) : ${(e as Error).message}`);
      process.exitCode = 1;
    }
  }

  if (process.exitCode) console.error("\n⚠️ Corrige les price IDs (ou la clé) ci-dessus.");
  else console.log("\n🎉 Stripe prêt (clé valide + 2 prix récurrents trouvés).");
}

main().catch((e) => {
  console.error(`❌ ${(e as Error).message}`);
  process.exit(1);
});
