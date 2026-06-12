import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import PageHeader from "@/components/PageHeader";
import Change from "@/components/Change";
import EmptyState from "@/components/EmptyState";
import { getDeals } from "@/lib/deals";
import { getCurrentTier } from "@/lib/tier";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deals: skins priced below market",
  description:
    "CS2 skins currently listed well below their 7-day median price. Spot underpriced listings before anyone else.",
  alternates: { canonical: `${SITE_URL}/deals` },
};

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function DealsPage() {
  const [tier, deals] = await Promise.all([getCurrentTier(), getDeals(50)]);
  const paid = tier !== "free";
  const visible = paid ? deals : deals.slice(0, 3);
  const lockedCount = paid ? 0 : Math.max(0, deals.length - 3);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader
          kicker="Alpha"
          title="Deals"
          sub="Skins currently priced at least 8% below their own 7-day median, with real liquidity. Refreshed continuously."
        />

        {deals.length === 0 ? (
          <EmptyState
            frost="find"
            title="The mountain is quiet"
            sub="No unusual discounts right now. Frost scans the slopes around the clock, check back soon."
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/skin/${d.slug}`}
                  className="flex items-center gap-4 rounded-2xl glass p-4 lift"
                  style={d.rarityColor ? { borderLeft: `3px solid ${d.rarityColor}` } : undefined}
                >
                  <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-black/40">
                    {d.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={d.imageUrl} alt="" className="max-h-12 max-w-16 object-contain" loading="lazy" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{d.name}</span>
                    <span className="block text-xs text-muted">
                      {d.exterior} · {d.quantity} listed · 7d median {fmt(d.median7)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-display text-base font-bold text-white">{fmt(d.price)}</span>
                    <Change value={d.discountPct} />
                  </span>
                </Link>
              </li>
            ))}

            {lockedCount > 0 && (
              <li className="relative overflow-hidden rounded-2xl glass">
                {/* aperçu flouté des deals verrouillés */}
                <div className="pointer-events-none select-none space-y-3 p-4 blur-md">
                  {deals.slice(3, 6).map((d) => (
                    <div key={d.slug} className="flex items-center justify-between gap-4">
                      <span className="truncate text-sm font-semibold">{d.name}</span>
                      <span className="font-display text-sm font-bold">{fmt(d.price)}</span>
                    </div>
                  ))}
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/60 p-6 text-center">
                  <p className="font-display text-lg font-bold">
                    {lockedCount} more deal{lockedCount > 1 ? "s" : ""} right now
                  </p>
                  <p className="max-w-sm text-sm text-muted">
                    One good deal pays for months of cschart. Unlock the full scanner.
                  </p>
                  <Link
                    href="/pricing"
                    className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
                  >
                    Unlock all deals
                  </Link>
                </div>
              </li>
            )}
          </ul>
        )}

        <p className="mt-6 text-xs text-muted">
          Discount = current lowest listing vs the skin&apos;s own 7-day median. Always verify on the marketplace
          before buying — listings move fast.
        </p>
      </main>
    </div>
  );
}
