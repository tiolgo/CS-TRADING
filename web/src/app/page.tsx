import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SkinRow from "@/components/SkinRow";
import IndexCard from "@/components/IndexCard";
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
      <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{kicker}</span>
      <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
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

      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* 1 — HERO */}
        <section className="relative flex min-h-[82vh] flex-col items-center justify-center px-4 pt-20 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
            <div className="hero-glow h-[36rem] w-[36rem] rounded-full bg-purple/25 blur-[140px]" />
          </div>
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-purple" />
            Le terminal de trading des skins CS2
          </span>
          <h1 className="hero-title text-balance font-display text-5xl font-semibold leading-[0.92] tracking-tight sm:text-7xl md:text-[6.5rem]">
            Le charting des skins
            <br />
            <span className="hero-accent whitespace-nowrap">Counter-Strike 2</span>
          </h1>
          <p className="mt-6 max-w-xl text-balance text-base text-muted sm:text-lg">
            Graphiques en direct, indices de marché, alertes et suivi de portefeuille. Toute la donnée
            du marché CS2, au même endroit.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/markets"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
            >
              Explorer les marchés
            </Link>
            <Link
              href="#tarifs"
              className="rounded-full border border-line bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-purple/50"
            >
              Voir les tarifs
            </Link>
          </div>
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
