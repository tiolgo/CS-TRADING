import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import PriceChart from "@/components/PriceChart";
import WatchButton from "@/components/WatchButton";
import AlertPanel from "@/components/AlertPanel";
import { resolveSkin, type ResolvedSkin } from "@/lib/resolve";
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
  if (!skin) return { title: "Skin introuvable" };

  const name = displayName(skin);
  const priceStr = skin.price != null ? `${skin.price.toFixed(2)} $` : null;
  const title = `${name} — prix & graphique`;
  const description = `Cours, historique et indicateurs techniques pour ${name}${
    priceStr ? `. Prix actuel : ${priceStr}` : ""
  }. Suivez le marché de ce skin CS2 sur ${SITE_NAME}.`;
  const url = `${SITE_URL}/skin/${slug}`;
  const images = skin.imageUrl ? [{ url: skin.imageUrl }] : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", siteName: SITE_NAME, images },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: skin.imageUrl ? [skin.imageUrl] : undefined,
    },
  };
}

export default async function SkinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skin = await resolveSkin(slug);
  if (!skin) notFound();

  const [user, tier] = await Promise.all([getCurrentUser(), getCurrentTier()]);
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
      <main className="mx-auto max-w-[1760px] px-4 pb-20 pt-24 sm:px-6">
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
                {!skin.tracked && " · historique en construction"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user && <WatchButton slug={skin.slug} />}
            {skin.price != null && (
              <div className="text-right">
                <div className="text-xs uppercase tracking-wide text-muted">Prix Skinport</div>
                <div className="font-display text-2xl font-bold text-accent">{skin.price.toFixed(2)} $</div>
              </div>
            )}
          </div>
        </div>

        {gated ? (
          <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl glass p-14 text-center">
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_120%_at_50%_0%,rgba(139,92,246,0.15),transparent)]" />
            <p className="font-display text-xl font-bold">Inscris-toi pour voir les charts</p>
            <p className="max-w-md text-sm text-muted">
              Les charts et indicateurs sont gratuits, sur simple inscription.
            </p>
            <Link
              href="/login"
              className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
            >
              Créer un compte / se connecter
            </Link>
          </div>
        ) : (
          <>
            <div className="rounded-2xl glass p-3 sm:p-4">
              <PriceChart slug={skin.slug} />
            </div>
            {user && (
              <AlertPanel slug={skin.slug} defaultPrice={skin.price} canAlert={tier === "tier2"} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
