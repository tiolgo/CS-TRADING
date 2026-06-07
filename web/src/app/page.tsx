import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SkinRow from "@/components/SkinRow";
import BuzzCard from "@/components/BuzzCard";
import PricingPlans from "@/components/PricingPlans";
import HomeAutoRefresh from "@/components/HomeAutoRefresh";
import { getTop } from "@/lib/home";
import { fetchBuzz } from "@/lib/reddit";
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
  const [traded, expensive, buzz, tier, user] = await Promise.all([
    getTop("liquidity", 5),
    getTop("price_desc", 5),
    fetchBuzz(6),
    getCurrentTier(),
    getCurrentUser(),
  ]);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <HomeAutoRefresh />

      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* 1 — HERO */}
        <section className="flex flex-col items-center pb-20 pt-40 text-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-1.5 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-soft shadow-[0_0_10px_2px_rgba(182,162,255,0.6)]" />
            cschart.com
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            La meilleure plateforme de <span className="text-gradient">charting</span>
            <br className="hidden sm:block" /> pour les skins Counter-Strike 2.
          </h1>
          <p className="mt-6 max-w-xl text-base text-muted sm:text-lg">
            Suis les prix, analyse les tendances et reçois des alertes sur tes skins préférés,
            comme sur une vraie plateforme de trading.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/markets"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
            >
              Explorer les marchés
            </Link>
            <Link
              href="#tarifs"
              className="rounded-full border border-line bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-purple-soft/60"
            >
              Voir les offres
            </Link>
          </div>
        </section>

        {/* 2 — LES PLUS ÉCHANGÉS */}
        <section className="pb-20">
          <div className="flex items-end justify-between">
            <SectionHead
              kicker="Top liquidité"
              title={<>Les plus <span className="text-gradient">échangés</span></>}
              sub="Les skins avec le plus d'annonces en vente."
            />
            <span className="mb-7 flex items-center gap-2 text-xs text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-purple-soft" />
              live
            </span>
          </div>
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

        {/* 4 — BUZZ / TWEETS */}
        <section className="pb-20">
          <SectionHead
            kicker="Le buzz"
            title={<>Ça bouge sur <span className="text-gradient">Reddit</span></>}
            sub="Les posts skins les plus populaires de la semaine."
          />
          {buzz.length === 0 ? (
            <p className="rounded-2xl glass p-6 text-center text-sm text-muted">
              Buzz indisponible pour le moment.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {buzz.map((p) => (
                <BuzzCard key={p.id} post={p} />
              ))}
            </div>
          )}
        </section>

        {/* 5 — TARIFS */}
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
