import Stripe from "stripe";

export type PaidTier = "tier1" | "tier2";

/** Stripe configuré = clé secrète + les 2 price IDs présents. */
export function isStripeConfigured(): boolean {
  return !!(
    process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_PRICE_TIER1 &&
    process.env.STRIPE_PRICE_TIER2
  );
}

let _stripe: Stripe | null = null;
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY manquant");
  if (!_stripe) _stripe = new Stripe(key);
  return _stripe;
}

export function priceIdForTier(tier: PaidTier): string | undefined {
  return tier === "tier1" ? process.env.STRIPE_PRICE_TIER1 : process.env.STRIPE_PRICE_TIER2;
}

export function tierFromPriceId(priceId: string | undefined | null): PaidTier | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_TIER1) return "tier1";
  if (priceId === process.env.STRIPE_PRICE_TIER2) return "tier2";
  return null;
}

/** Base URL pour les redirections Stripe (succès/annulation). */
export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}
