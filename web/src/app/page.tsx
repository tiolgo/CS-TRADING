import SiteHeader from "@/components/SiteHeader";
import SkinRow from "@/components/SkinRow";
import IndexCard from "@/components/IndexCard";
import PricingPlans from "@/components/PricingPlans";
import HomeAutoRefresh from "@/components/HomeAutoRefresh";
import { getTop, getMovers, getIndices } from "@/lib/home";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

function SectionHead({ kicker, title, sub }: { kicker: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-7">
      <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{kicker}</span>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
    </div>
  );
}

export default async function Home() {
  const [traded, expensive, gainers, losers, indices, tier, user] = await Promise.all([
    getTop("liquidity", 5),
    getTop("price_desc", 5),
    getMovers("up", 5),
    getMovers("down", 5),
    getIndices(),
    getCurrentTier(),
    getCurrentUser(),
  ]);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <HomeAutoRefresh />

      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* 1 — HERO */}
        <section className="relative flex min-h-[78vh] flex-col items-center justify-center px-4 pt-20 text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
            <div className="hero-glow h-[34rem] w-[34rem] rounded-full bg-purple/25 blur-[130px]" />
          </div>
          <h1 className="hero-title font-display text-5xl font-semibold leading-[0.92] tracking-tight sm:text-7xl md:text-[7rem]">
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

      <footer className="border-t border-line px-6 py-10 text-center text-xs text-muted">
        <span className="font-display font-semibold text-zinc-300">cschart.com</span>. Plateforme
        d&apos;analyse, non affiliée à Valve ou Steam. Les prix sont des données de marché tierces.
      </footer>
    </div>
  );
}
