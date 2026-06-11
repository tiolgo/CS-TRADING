import type Stripe from "stripe";
import { getStripe, tierFromPriceId } from "@/lib/stripe";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Webhook Stripe : met à jour profiles.tier selon les événements d'abonnement.
 * Vérifie la signature (STRIPE_WEBHOOK_SECRET). Body brut requis (req.text()).
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "webhook non configuré" }, { status: 503 });

  const sig = req.headers.get("stripe-signature");
  if (!sig) return Response.json({ error: "signature manquante" }, { status: 400 });

  const stripe = getStripe();
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (e) {
    return Response.json({ error: `signature invalide: ${(e as Error).message}` }, { status: 400 });
  }

  const admin = createSupabaseAdmin();

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    const userId = s.client_reference_id ?? s.metadata?.user_id ?? null;
    const tier = (s.metadata?.tier as "tier1" | "tier2" | undefined) ?? "tier1";
    if (userId) {
      await admin
        .from("profiles")
        .update({
          tier,
          stripe_customer_id: typeof s.customer === "string" ? s.customer : null,
          stripe_subscription_id: typeof s.subscription === "string" ? s.subscription : null,
          // Lifetime (paiement unique) : statut dédié, jamais downgradé par les events d'abo.
          subscription_status: s.mode === "payment" ? "lifetime" : "active",
        })
        .eq("id", userId);
    }
  } else if (
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const priceId = sub.items.data[0]?.price?.id;
    const active = sub.status === "active" || sub.status === "trialing";
    const deleted = event.type === "customer.subscription.deleted";
    await admin
      .from("profiles")
      .update({
        tier: deleted || !active ? "free" : (tierFromPriceId(priceId) ?? "tier1"),
        subscription_status: deleted ? "canceled" : sub.status,
        stripe_subscription_id: sub.id,
      })
      .eq("stripe_customer_id", customerId)
      .neq("subscription_status", "lifetime"); // un Lifetime ne se downgrade jamais
  }

  return Response.json({ received: true });
}
