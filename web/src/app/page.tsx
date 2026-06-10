import SiteHeader from "@/components/SiteHeader";
import SkinRow from "@/components/SkinRow";
import IndexCard from "@/components/IndexCard";
import HeroCanvas from "@/components/HeroCanvas";
import PricingPlans from "@/components/PricingPlans";
import HomeAutoRefresh from "@/components/HomeAutoRefresh";
import SiteFooter from "@/components/SiteFooter";
import { getTop, getMovers, getIndices } from "@/lib/home";
import { getDataStats } from "@/lib/data-stats";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

function SectionHead({ kicker, title, sub }: { kicker: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-7">
      <span className="t-kicker">{kicker}</span>
      <h2 className="t-h2 mt-3 text-balance text-3xl sm:text-4xl">{title}</h2>
      {sub && <p className="mt-2.5 max-w-2xl text-sm text-muted">{sub}</p>}
    </div>
  );
}

export default async function Home() {
  const [traded, expensive, gainers, losers, indices, dataStats, tier, user] = await Promise.all([
    getTop("liquidity", 5),
    getTop("price_desc", 5),
    getMovers("up", 5),
    getMovers("down", 5),
    getIndices(),
    getDataStats(),
    getCurrentTier(),
    getCurrentUser(),
  ]);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <HomeAutoRefresh />

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* 1 — HERO : titre seul sur fond vidéo Karambit (seule couleur du site) */}
        <section className="relative flex min-h-[90vh] flex-col items-center justify-center px-4 text-center">
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-screen -translate-x-1/2 translate-y-[6%] overflow-hidden">
            <HeroCanvas />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink" />
          </div>
          <h1
            className="hero-title reveal relative z-10 text-balance font-display text-5xl font-semibold leading-[0.92] tracking-tight sm:text-7xl md:text-[6.5rem]"
            style={{ animationDelay: "0.05s" }}
          >
            Charting the skins of
            <br />
            <span className="hero-accent whitespace-nowrap">Counter-Strike 2</span>
          </h1>
        </section>

        {/* 2 — MARKET INDICES */}
        {indices.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Overview"
              title={<>Market <span className="text-gradient">indices</span></>}
              sub="Average level per segment and today's change."
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {indices.map((idx) => (
                <IndexCard key={idx.id} item={idx} />
              ))}
            </div>
          </section>
        )}

        {/* 3 — TOP GAINERS */}
        {gainers.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Today"
              title={<>Top <span className="text-gradient">gainers</span></>}
              sub="Biggest gains since today's open."
            />
            <ul className="space-y-3">
              {gainers.map((t, i) => (
                <li key={t.skin.slug}>
                  <SkinRow item={t} rank={i + 1} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 2b — TOP LOSERS */}
        {losers.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Today"
              title={<>Top <span className="text-gradient">losers</span></>}
              sub="Biggest drops since today's open."
            />
            <ul className="space-y-3">
              {losers.map((t, i) => (
                <li key={t.skin.slug}>
                  <SkinRow item={t} rank={i + 1} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 3 — MOST TRADED */}
        <section className="pb-20">
          <SectionHead
            kicker="Top liquidity"
            title={<>Most <span className="text-gradient">traded</span></>}
            sub="The skins with the most listings for sale."
          />
          <ul className="space-y-3">
            {traded.map((t, i) => (
              <li key={t.skin.slug}>
                <SkinRow item={t} rank={i + 1} />
              </li>
            ))}
          </ul>
        </section>

        {/* 3 — MOST EXPENSIVE */}
        <section className="pb-20">
          <SectionHead
            kicker="High end"
            title={<>Most <span className="text-gradient">expensive</span></>}
            sub="The priciest skins on the market right now."
          />
          <ul className="space-y-3">
            {expensive.map((t, i) => (
              <li key={t.skin.slug}>
                <SkinRow item={t} rank={i + 1} />
              </li>
            ))}
          </ul>
        </section>

        {/* 4 — PRICING */}
        <section id="pricing" className="py-24">
          <SectionHead
            kicker="Plans"
            title="Simple pricing"
            sub="Charts are free once you sign up. Advanced features are paid."
          />
          <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
        </section>
      </main>

      <SiteFooter stats={dataStats} />
    </div>
  );
}
