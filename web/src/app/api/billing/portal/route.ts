import { createSupabaseServer } from "@/lib/supabase/server";
import { getStripe, isStripeConfigured, siteUrl } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * Ouvre le portail client Stripe (gestion/résiliation d'abonnement, màj carte).
 * Sans abonnement => renvoie vers /pricing. Hébergé par Stripe = annulation en 2 clics.
 */
export async function POST() {
  if (!isStripeConfigured()) return Response.json({ error: "Stripe non configuré" }, { status: 503 });

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  const customer = profile?.stripe_customer_id as string | undefined;
  if (!customer) return Response.json({ url: `${siteUrl()}/pricing` });

  const session = await getStripe().billingPortal.sessions.create({
    customer,
    return_url: `${siteUrl()}/`,
  });
  return Response.json({ url: session.url });
}
