import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import Sparkline from "@/components/Sparkline";
import { getPublicProfile } from "@/lib/social";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const title = `${username} — public CS2 skin portfolio`;
  return {
    title,
    description: `${username}'s public CS2 skin portfolio on cschart: holdings and total value, priced live.`,
    alternates: { canonical: `${SITE_URL}/u/${encodeURIComponent(username)}` },
  };
}

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const profile = await getPublicProfile(decodeURIComponent(username));
  if (!profile) notFound();

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="t-kicker">Public portfolio</span>
            <h1 className="t-h1 mt-1 text-3xl sm:text-4xl">{profile.username}</h1>
          </div>
          <Link href="/leaderboard" className="pb-1 text-sm text-muted transition-colors hover:text-white">
            ← Leaderboard
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl glass p-5">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted">Total value</div>
            <div className="t-num mt-1 font-display text-4xl font-bold">{fmt(profile.totalValue)}</div>
            <div className="mt-1 text-xs text-muted">
              {profile.positions.length} position{profile.positions.length > 1 ? "s" : ""} · live prices
            </div>
          </div>
          {profile.series.length >= 2 && (
            <Sparkline points={profile.series} id={`pub-${profile.username}`} width={180} height={48} />
          )}
        </div>

        <ul className="mt-6 space-y-2">
          {profile.positions.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/skin/${p.slug}`}
                className="flex items-center gap-3 rounded-xl glass px-3 py-2.5 lift"
                style={p.rarityColor ? { borderLeft: `3px solid ${p.rarityColor}` } : undefined}
              >
                <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-black/40">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt="" className="max-h-10 max-w-14 object-contain" loading="lazy" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {p.quantity > 1 ? `${p.quantity}× ` : ""}
                  {p.name}
                </span>
                <span className="t-num shrink-0 font-display text-sm font-semibold">{fmt(p.value)}</span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-8 rounded-2xl glass p-4 text-center text-sm text-muted">
          Want yours here?{" "}
          <Link href="/portfolio" className="font-semibold text-white underline">
            Track your skins and go public
          </Link>{" "}
          — it&apos;s free.
        </p>
      </main>
    </div>
  );
}
