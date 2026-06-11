import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PricingPlans from "@/components/PricingPlans";
import PaymentBadges from "@/components/PaymentBadges";
import TrustBar from "@/components/TrustBar";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Free charts on sign-up. Advanced indicators, alerts and premium data for CS2 skin traders.",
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
          <span className="t-kicker">Plans</span>
          <h1 className="t-h1 mt-4 text-4xl sm:text-5xl">Simple pricing</h1>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Charts are free once you sign up. Advanced features are paid.
          </p>
        </div>

        {sp.success && (
          <p className="mx-auto mt-8 max-w-xl rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center text-sm text-emerald-300">
            Payment confirmed 🎉 Your subscription is active (it may take a few seconds).
          </p>
        )}
        {sp.canceled && (
          <p className="mx-auto mt-8 max-w-xl rounded-xl glass p-4 text-center text-sm text-muted">
            Payment canceled.
          </p>
        )}

        <div className="mt-12">
          <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
          <PaymentBadges />
        </div>

        <div className="mt-16">
          <TrustBar />
        </div>
      </main>
    </div>
  );
}
