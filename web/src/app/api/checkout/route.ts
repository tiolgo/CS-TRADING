import { createSupabaseServer } from "@/lib/supabase/server";
import { getStripe, isStripeConfigured, priceIdForTier, siteUrl, type PaidTier } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** Crée une session Stripe Checkout (abonnement) pour le tier choisi. */
export async function POST(req: Request) {
  if (!isStripeConfigured()) {
    return Response.json({ error: "Stripe non configuré" }, { status: 503 });
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { tier } = (await req.json()) as { tier?: PaidTier };
  if (tier !== "tier1" && tier !== "tier2") {
    return Response.json({ error: "tier invalide" }, { status: 400 });
  }
  const price = priceIdForTier(tier);
  if (!price) return Response.json({ error: "price non configuré" }, { status: 500 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  // tier1 = abonnement mensuel ; tier2 = Lifetime (paiement unique).
  const lifetime = tier === "tier2";
  const existingCustomer = (profile?.stripe_customer_id as string | undefined) ?? undefined;
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: lifetime ? "payment" : "subscription",
    line_items: [{ price, quantity: 1 }],
    success_url: `${siteUrl()}/pricing?success=1`,
    cancel_url: `${siteUrl()}/pricing?canceled=1`,
    client_reference_id: user.id,
    metadata: { user_id: user.id, tier },
    ...(lifetime ? {} : { subscription_data: { metadata: { user_id: user.id, tier } } }),
    ...(existingCustomer
      ? { customer: existingCustomer }
      : {
          customer_email: user.email ?? undefined,
          // En mode paiement unique, force la création d'un customer (sinon pas de portail).
          ...(lifetime ? { customer_creation: "always" as const } : {}),
        }),
  });

  return Response.json({ url: session.url });
}
