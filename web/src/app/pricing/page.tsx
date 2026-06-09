import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PricingPlans from "@/components/PricingPlans";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tarifs",
  description:
    "Graphiques gratuits sur inscription. Indicateurs avancés, alertes et données premium pour les traders de skins CS2.",
  alternates: { canonical: `${SITE_URL}/pricing` },
};

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const sp = await searchParams;
  const [tier, user] = await Promise.all([getCurrentTier(), getCurrentUser()]);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Abonnements</span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">Des offres simples</h1>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Charts gratuites sur inscription. Options avancées en payant.
          </p>
        </div>

        {sp.success && (
          <p className="mx-auto mt-8 max-w-xl rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center text-sm text-emerald-300">
            Paiement confirmé 🎉 Ton abonnement est actif (quelques secondes peuvent être nécessaires).
          </p>
        )}
        {sp.canceled && (
          <p className="mx-auto mt-8 max-w-xl rounded-xl glass p-4 text-center text-sm text-muted">
            Paiement annulé.
          </p>
        )}

        <div className="mt-12">
          <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
        </div>
      </main>
    </div>
  );
}
