import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import PageHeader from "@/components/PageHeader";
import Change from "@/components/Change";
import { getLeaderboard } from "@/lib/social";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leaderboard — top CS2 skin portfolios",
  description: "The most valuable public CS2 skin portfolios on cschart, updated daily. Make yours public and climb the ranks.",
  alternates: { canonical: `${SITE_URL}/leaderboard` },
};

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const medal = (rank: number) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `${rank}`);

export default async function LeaderboardPage() {
  const rows = await getLeaderboard(50);

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader
          kicker="Community"
          title="Portfolio leaderboard"
          sub="The most valuable public portfolios, refreshed daily. Go public from your portfolio page to enter."
        />

        {rows.length === 0 ? (
          <div className="rounded-2xl glass p-10 text-center">
            <p className="font-display text-lg font-bold">The board is wide open.</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              No public portfolio yet — be the first on the board. Open your portfolio and switch on
              “Public profile”.
            </p>
            <Link
              href="/portfolio"
              className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
            >
              Make mine public
            </Link>
          </div>
        ) : (
          <ol className="space-y-2">
            {rows.map((r) => (
              <li key={r.username}>
                <Link
                  href={`/u/${encodeURIComponent(r.username)}`}
                  className="flex items-center gap-4 rounded-2xl glass px-4 py-3 lift"
                >
                  <span className="w-9 shrink-0 text-center font-display text-lg font-bold text-muted">
                    {medal(r.rank)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{r.username}</span>
                  {r.changePct != null && <Change value={r.changePct} />}
                  <span className="t-num shrink-0 font-display text-base font-bold">{fmt(r.value)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}

        <p className="mt-6 text-xs text-muted">
          Values come from daily snapshots of public portfolios (current market prices × quantities). Buy
          prices and P&L stay private.
        </p>
      </main>
    </div>
  );
}
