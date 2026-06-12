import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import IndexCard from "@/components/IndexCard";
import HeroCanvas from "@/components/HeroCanvas";
import PricingPlans from "@/components/PricingPlans";
import HomeAutoRefresh from "@/components/HomeAutoRefresh";
import SiteFooter from "@/components/SiteFooter";
import PulseBar from "@/components/PulseBar";
import MoverCard from "@/components/MoverCard";
import MyOverviewCards from "@/components/MyOverview";
import TickerTape from "@/components/TickerTape";
import SinceVisitBanner from "@/components/SinceVisit";
import EventsStrip, { pickEvents } from "@/components/EventsStrip";
import TrustBar from "@/components/TrustBar";
import PaymentBadges from "@/components/PaymentBadges";
import InventoryValuator from "@/components/InventoryValuator";
import { getTop, getMovers, getIndices } from "@/lib/home";
import { getPulse } from "@/lib/pulse";
import { getMyOverview } from "@/lib/overview";
import { getSinceLastVisit } from "@/lib/visit";
import { getDataStats } from "@/lib/data-stats";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  const [traded, expensive, gainers, losers, indices, dataStats, pulse, tier, overview, since] =
    await Promise.all([
      getTop("liquidity", 5),
      getTop("price_desc", 5),
      getMovers("up", 5),
      getMovers("down", 5),
      getIndices(),
      getDataStats(),
      getPulse(),
      getCurrentTier(),
      user ? getMyOverview() : Promise.resolve(null),
      user ? getSinceLastVisit() : Promise.resolve(null),
    ]);

  // Plus gros mouvement absolu du jour (hausse ou baisse).
  const topMover =
    [gainers[0], losers[0]]
      .filter((t) => t != null)
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0] ?? null;
  const updatedAt = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <HomeAutoRefresh />

      {/* HERO — visiteurs uniquement : data-first, l'AK reste l'ambiance de marque */}
      {!user && (
        <section className="relative flex min-h-[92vh] flex-col items-center justify-center gap-8 px-4 text-center">
          <div className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-screen -translate-x-1/2 translate-y-[6%] overflow-hidden">
            <div className="aurora" />
            <HeroCanvas />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink" />
          </div>
          {/* Frost a planté son drapeau ici */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/yeti/frost-hero.webp"
            alt=""
            width={150}
            height={150}
            className="float-y pointer-events-none absolute bottom-8 right-[5%] z-10 hidden w-36 object-contain drop-shadow-[0_18px_40px_rgba(65,199,214,0.25)] lg:block"
          />
          <h1
            className="hero-title reveal relative z-10 text-balance font-display text-5xl font-semibold leading-[0.95] tracking-tight sm:text-7xl md:text-[5.5rem]"
            style={{ animationDelay: "0.05s" }}
          >
            Every <span className="hero-accent whitespace-nowrap">CS2 skin</span>,
            <br />
            charted live.
          </h1>
          <div className="reveal relative z-10 w-full" style={{ animationDelay: "0.15s" }}>
            <InventoryValuator />
          </div>
          {(dataStats.skins > 0 || dataStats.pricePoints > 0) && (
            <p className="reveal relative z-10 text-sm text-muted" style={{ animationDelay: "0.25s" }}>
              {dataStats.skins.toLocaleString("en-US")} skins tracked hourly ·{" "}
              {dataStats.pricePoints.toLocaleString("en-US")} price points recorded
            </p>
          )}
        </section>
      )}

      <main className={`mx-auto max-w-6xl px-4 pb-24 sm:px-6 ${user ? "pt-20" : "pt-12"}`}>
        {/* Confiance : sur quoi cschart s'appuie (visiteurs) */}
        {!user && <TrustBar />}

        {/* Bandeau boursier défilant */}
        <TickerTape indices={indices} movers={[...gainers, ...losers]} />

        {/* En-tête du dashboard */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="t-kicker">{user ? "Dashboard" : "Live market"}</span>
            <h2 className="t-h2 mt-1 text-2xl sm:text-3xl">Market overview</h2>
          </div>
          <span className="pb-1.5 text-xs text-muted">Updated {updatedAt}</span>
        </div>

        {/* 0 — Pendant ton absence */}
        {since && <SinceVisitBanner data={since} />}

        {/* 1 — Le pouls du marché (gut-check 5 secondes) */}
        <PulseBar pulse={pulse} topMover={topMover} />

        {/* 1b — Mouvements inhabituels du jour */}
        <EventsStrip events={pickEvents(gainers, losers)} />

        {/* 2 — Ton aperçu (portfolio, watchlist, alertes) */}
        {user && overview && <MyOverviewCards data={overview} />}

        {/* 3 — Les mouvements du jour */}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <MoverCard title="Top gainers" items={gainers} empty="Waiting for today's market moves…" />
          <MoverCard title="Top losers" items={losers} empty="Waiting for today's market moves…" />
        </div>

        {/* 4 — Liquidité & haut de gamme */}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <MoverCard title="Most traded" items={traded} />
          <MoverCard title="Most expensive" items={expensive} />
        </div>

        {/* 5 — Indices */}
        {indices.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="t-h3 text-base">Market indices</h2>
              <Link href="/methodology" className="text-xs text-muted transition-colors hover:text-white">
                Methodology
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {indices.map((idx) => (
                <IndexCard key={idx.id} item={idx} />
              ))}
            </div>
          </div>
        )}

        {/* 6 — Tarifs : visiteurs uniquement (un dashboard n'est pas une page de vente) */}
        {!user && (
          <section id="pricing" className="py-24">
            <div className="mb-7">
              <span className="t-kicker">Plans</span>
              <h2 className="t-h2 mt-3 text-balance text-3xl sm:text-4xl">Simple pricing</h2>
              <p className="mt-2.5 max-w-2xl text-sm text-muted">
                Charts are free once you sign up. Advanced features are paid.
              </p>
            </div>
            <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
            <PaymentBadges />
          </section>
        )}
      </main>

      <SiteFooter stats={dataStats} />
    </div>
  );
}
