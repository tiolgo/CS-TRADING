import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import Sparkline from "@/components/Sparkline";
import PricingPlans from "@/components/PricingPlans";
import HomeAutoRefresh from "@/components/HomeAutoRefresh";
import { getTopTraded } from "@/lib/home";
import { getCurrentTier } from "@/lib/tier";
import { getCurrentUser } from "@/lib/auth";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const CAT_LABEL = { normal: null, stattrak: "StatTrak™", souvenir: "Souvenir" } as const;

export default async function Home() {
  const [top, tier, user] = await Promise.all([
    getTopTraded(5),
    getCurrentTier(),
    getCurrentUser(),
  ]);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <HomeAutoRefresh />

      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Top 5 les plus échangés */}
        <section className="pt-28">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Les plus <span className="text-gradient">échangés</span>
              </h1>
              <p className="mt-1 text-sm text-muted">
                Top 5 des skins les plus liquides, mis à jour en continu.
              </p>
            </div>
            <span className="flex items-center gap-2 text-xs text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-purple-soft shadow-[0_0_10px_2px_rgba(182,162,255,0.6)]" />
              live
            </span>
          </div>

          <ul className="space-y-3">
            {top.map((t, i) => {
              const catLabel = t.skin.category ? CAT_LABEL[t.skin.category] : null;
              const up = t.change >= 0;
              return (
                <li key={t.skin.slug}>
                  <Link
                    href={`/skin/${t.skin.slug}`}
                    className="flex items-center gap-4 rounded-2xl glass p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple/40"
                    style={t.skin.rarityColor ? { borderLeft: `3px solid ${t.skin.rarityColor}` } : undefined}
                  >
                    <span className="hidden w-5 text-center font-display text-lg font-bold text-muted sm:block">
                      {i + 1}
                    </span>

                    <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl bg-black/40">
                      {t.skin.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={t.skin.imageUrl} alt="" className="max-h-14 max-w-[5.5rem] object-contain" />
                      ) : (
                        <span className="text-xs text-zinc-600">n/a</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">
                        {t.skin.isSpecial ? "★ " : ""}
                        {t.skin.weapon} | {t.skin.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        <span>{t.skin.exterior}</span>
                        {catLabel && <span>· {catLabel}</span>}
                        {t.skin.rarity && (
                          <span style={{ color: t.skin.rarityColor ?? undefined }}>· {t.skin.rarity}</span>
                        )}
                        {t.skin.quantity != null && <span>· {t.skin.quantity} en vente</span>}
                      </div>
                    </div>

                    <div className="hidden shrink-0 sm:block">
                      <Sparkline points={t.series} id={t.skin.slug} />
                    </div>

                    <div className="w-24 shrink-0 text-right">
                      <div className="font-display text-lg font-semibold">
                        {t.skin.price != null ? `${t.skin.price.toFixed(2)} $` : "—"}
                      </div>
                      <div className={up ? "text-xs text-emerald-400" : "text-xs text-red-400"}>
                        {up ? "+" : ""}
                        {t.change.toFixed(1)}%
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Tarifs */}
        <section id="pricing" className="py-24">
          <div className="mb-10 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Abonnements
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Des offres simples
            </h2>
            <p className="mx-auto mt-3 max-w-md text-muted">
              Les charts sont gratuites sur inscription. Les options avancées en payant.
            </p>
          </div>
          <PricingPlans currentTier={tier} loggedIn={!!user} stripeReady={isStripeConfigured()} />
        </section>
      </main>
    </div>
  );
}
