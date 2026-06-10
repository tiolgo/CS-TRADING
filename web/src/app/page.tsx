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
            Le charting des skins
            <br />
            <span className="hero-accent whitespace-nowrap">Counter-Strike 2</span>
          </h1>
        </section>

        {/* 2 — INDICES DU MARCHÉ */}
        {indices.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Vue d'ensemble"
              title={<>Indices du <span className="text-gradient">marché</span></>}
              sub="Niveau moyen par segment et variation du jour."
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {indices.map((idx) => (
                <IndexCard key={idx.id} item={idx} />
              ))}
            </div>
          </section>
        )}

        {/* 3 — TOP HAUSSES DU JOUR */}
        {gainers.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Aujourd'hui"
              title={<>Top <span className="text-gradient">hausses</span></>}
              sub="Plus fortes hausses depuis l'ouverture du jour."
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

        {/* 2b — TOP BAISSES DU JOUR */}
        {losers.length > 0 && (
          <section className="pb-20">
            <SectionHead
              kicker="Aujourd'hui"
              title={<>Top <span className="text-gradient">baisses</span></>}
              sub="Plus fortes baisses depuis l'ouverture du jour."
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

        {/* 3 — LES PLUS ÉCHANGÉS */}
        <section className="pb-20">
          <SectionHead
            kicker="Top liquidité"
            title={<>Les plus <span className="text-gradient">échangés</span></>}
            sub="Les skins avec le plus d'annonces en vente."
          />
          <ul className="space-y-3">
            {traded.map((t, i) => (
              <li key={t.skin.slug}>
                <SkinRow item={t} rank={i + 1} />
              </li>
            ))}
          </ul>
        </section>

        {/* 3 — LES PLUS CHERS */}
        <section className="pb-20">
          <SectionHead
            kicker="Haut de gamme"
            title={<>Les plus <span className="text-gradient">chers</span></>}
            sub="Les skins les plus chers du marché en ce moment."
          />
          <ul className="space-y-3">
            {expensive.map((t, i) => (
              <li key={t.skin.slug}>
                <SkinRow item={t} rank={i + 1} />
              </li>
            ))}
          </ul>
        </section>

        {/* 4 — TARIFS */}
        <section id="tarifs" className="py-24">
          <SectionHead
            kicker="Abonnements"
            title="Des offres simples"
            sub="Les charts sont gratuites sur inscription. Les options avancées en payant."
          />
          <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
        </section>
      </main>

      <SiteFooter stats={dataStats} />
    </div>
  );
}
