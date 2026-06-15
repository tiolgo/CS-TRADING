import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import MarketCompare from "@/components/MarketCompare";
import SkinListings from "@/components/SkinListings";
import PriceChart from "@/components/PriceChart";
import WatchButton from "@/components/WatchButton";
import AlertPanel from "@/components/AlertPanel";
import SkinStats from "@/components/SkinStats";
import BuyLinks from "@/components/BuyLinks";
import { resolveSkin, type ResolvedSkin } from "@/lib/resolve";
import { getSkinStats } from "@/lib/stats";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentTier } from "@/lib/tier";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

const CATEGORY_LABEL = { normal: null, stattrak: "StatTrak™", souvenir: "Souvenir" } as const;

function displayName(skin: ResolvedSkin): string {
  return `${skin.isSpecial ? "★ " : ""}${skin.weapon} | ${skin.name} (${skin.exterior})`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const skin = await resolveSkin(slug);
  if (!skin) return { title: "Skin not found" };

  const name = displayName(skin);
  const priceStr = skin.price != null ? `$${skin.price.toFixed(2)}` : null;
  const title = `${name}: price & chart`;
  const description = `Price, history and technical indicators for ${name}${
    priceStr ? `. Current price: ${priceStr}` : ""
  }. Track this CS2 skin on ${SITE_NAME}.`;
  const url = `${SITE_URL}/skin/${slug}`;

  // L'image OG est générée par opengraph-image.tsx (carte prix + skin).
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", siteName: SITE_NAME },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SkinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skin = await resolveSkin(slug);
  if (!skin) notFound();

  const [user, tier, stats] = await Promise.all([
    getCurrentUser(),
    getCurrentTier(),
    getSkinStats(skin.slug, skin.price),
  ]);
  const gated = isSupabaseConfigured() && !user;
  const catLabel = skin.category ? CATEGORY_LABEL[skin.category] : null;

  const name = displayName(skin);
  const url = `${SITE_URL}/skin/${skin.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    image: skin.imageUrl ?? undefined,
    category: skin.collection ?? "Skin Counter-Strike 2",
    url,
    ...(skin.price != null
      ? {
          offers: {
            "@type": "Offer",
            price: skin.price,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url,
          },
        }
      : {}),
  };

  return (
    <div className="min-h-screen text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main className="mx-auto max-w-[1600px] px-4 pb-24 pt-24 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {skin.imageUrl && (
              <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl glass">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={skin.imageUrl} alt="" className="max-h-16 max-w-24 object-contain" />
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {skin.isSpecial ? "★ " : ""}
                {skin.weapon} | {skin.name}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {skin.exterior}
                {catLabel ? ` · ${catLabel}` : ""}
                {skin.rarity && (
                  <>
                    {" · "}
                    <span style={{ color: skin.rarityColor ?? undefined }}>{skin.rarity}</span>
                  </>
                )}
                {skin.collection ? ` · ${skin.collection}` : ""}
                {!skin.tracked && " · history being built"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">{user && <WatchButton slug={skin.slug} />}</div>
        </div>

        <SkinStats stats={stats} quantity={skin.quantity} />

        {/* Prix multi-marchés (streamé : ne bloque pas le rendu) */}
        <Suspense fallback={null}>
          <MarketCompare slug={skin.slug} marketHashName={skin.marketHashName} skinportPrice={skin.price ?? null} />
        </Suspense>

        <BuyLinks mhn={skin.marketHashName} />

        {/* Chart libre pour tous (SEO + aha) ; indicateurs/dessin/alertes via compte */}
        <div className="rounded-2xl glass p-3 sm:p-4">
          <PriceChart slug={skin.slug} locked={gated} />
        </div>

        {/* Annonces live (float + pattern) — streamé, se masque sans clé CSFloat */}
        <Suspense fallback={null}>
          <SkinListings marketHashName={skin.marketHashName} />
        </Suspense>

        {user && (
          <AlertPanel slug={skin.slug} defaultPrice={skin.price} canAlert={tier !== "free"} />
        )}
      </main>
    </div>
  );
}
