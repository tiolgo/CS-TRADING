import Link from "next/link";
import Ridgeline from "./Ridgeline";
import type { DataStats } from "@/lib/data-stats";

/** Pied de page : crête signature, compteurs de confiance, liens, attribution. */
export default function SiteFooter({ stats }: { stats?: DataStats }) {
  const hasStats = stats && (stats.skins > 0 || stats.pricePoints > 0);
  return (
    <footer className="text-center text-xs text-muted">
      <Ridgeline />
      <div className="border-t border-line px-6 py-10">
      {hasStats && (
        <p className="mb-3 text-zinc-400">
          {stats!.skins.toLocaleString("en-US")} skins tracked ·{" "}
          {stats!.pricePoints.toLocaleString("en-US")} price points recorded · Skinport data, updated
          continuously
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <Link href="/markets" className="transition-colors hover:text-white">
          Markets
        </Link>
        <Link href="/pricing" className="transition-colors hover:text-white">
          Pricing
        </Link>
        <Link href="/leaderboard" className="transition-colors hover:text-white">
          Leaderboard
        </Link>
        <Link href="/report" className="transition-colors hover:text-white">
          Market report
        </Link>
        <Link href="/methodology" className="transition-colors hover:text-white">
          Methodology &amp; data
        </Link>
        <Link href="/terms" className="transition-colors hover:text-white">
          Terms
        </Link>
        <Link href="/privacy" className="transition-colors hover:text-white">
          Privacy
        </Link>
        <Link href="/refunds" className="transition-colors hover:text-white">
          Refunds
        </Link>
        <Link href="/legal" className="transition-colors hover:text-white">
          Legal notice
        </Link>
      </div>
      <span className="font-display font-semibold text-zinc-300">cschart.com</span>. Analytics
      platform, not affiliated with Valve or Steam. Prices are third-party market data.
      </div>
    </footer>
  );
}
