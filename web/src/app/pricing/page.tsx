import SiteHeader from "@/components/SiteHeader";
import PricingPlans from "@/components/PricingPlans";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; canceled?: string }>;
}) {
  const sp = await searchParams;
  const [tier, user] = await Promise.all([getCurrentTier(), getCurrentUser()]);

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-2 text-3xl font-bold tracking-tight">Abonnements</h1>
        <p className="mb-8 text-zinc-400">Charts gratuites sur inscription. Options avancées en payant.</p>

        {sp.success && (
          <p className="mb-6 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            Paiement confirmé 🎉 Ton abonnement est actif (quelques secondes peuvent être nécessaires).
          </p>
        )}
        {sp.canceled && (
          <p className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900 p-4 text-sm text-zinc-400">
            Paiement annulé.
          </p>
        )}

        <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
      </main>
    </div>
  );
}
