import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import PriceChart from "@/components/PriceChart";
import WatchButton from "@/components/WatchButton";
import AlertPanel from "@/components/AlertPanel";
import { resolveSkin } from "@/lib/resolve";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentTier } from "@/lib/tier";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const CATEGORY_LABEL = { normal: null, stattrak: "StatTrak™", souvenir: "Souvenir" } as const;

export default async function SkinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skin = await resolveSkin(slug);
  if (!skin) notFound();

  const [user, tier] = await Promise.all([getCurrentUser(), getCurrentTier()]);
  // Gating : charts réservées aux inscrits — uniquement quand l'auth est active.
  const gated = isSupabaseConfigured() && !user;
  const catLabel = skin.category ? CATEGORY_LABEL[skin.category] : null;

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-4">
            {skin.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={skin.imageUrl} alt="" className="h-16 w-24 object-contain" />
            )}
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {skin.isSpecial ? "★ " : ""}
                {skin.weapon} | {skin.name}
              </h1>
              <p className="text-sm text-zinc-400">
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
                <div className="text-xs uppercase tracking-wide text-zinc-500">Prix Skinport</div>
                <div className="text-xl font-semibold">{skin.price.toFixed(2)} $</div>
              </div>
            )}
          </div>
        </div>

        {gated ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900 p-12 text-center">
            <p className="text-lg font-semibold">Inscris-toi pour voir les charts</p>
            <p className="max-w-md text-sm text-zinc-400">
              Les charts et indicateurs sont gratuits, sur inscription.
            </p>
            <Link
              href="/login"
              className="rounded-full bg-amber-500 px-6 py-2.5 text-sm font-semibold text-black hover:bg-amber-400"
            >
              Créer un compte / se connecter
            </Link>
          </div>
        ) : (
          <>
            <PriceChart slug={skin.slug} />
            {user && (
              <AlertPanel slug={skin.slug} defaultPrice={skin.price} canAlert={tier === "tier2"} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
