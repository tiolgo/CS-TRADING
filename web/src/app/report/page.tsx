import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Change from "@/components/Change";
import PrintButton from "@/components/PrintButton";
import { getMarketReport } from "@/lib/report";
import { getDataStats } from "@/lib/data-stats";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CS2 Skin Market Report",
  description:
    "The state of the CS2 skin market: proprietary index performance, biggest winners and losers over the last 30 days. Free, citable, updated continuously by cschart.",
  alternates: { canonical: `${SITE_URL}/report` },
};

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default async function ReportPage() {
  const [report, stats] = await Promise.all([getMarketReport(30), getDataStats()]);
  const month = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="t-kicker">Research</span>
            <h1 className="t-h1 mt-2 text-3xl sm:text-5xl">CS2 Skin Market Report</h1>
          </div>
          <PrintButton />
        </div>
        <p className="mt-3 max-w-2xl text-muted">
          {month} · rolling 30-day window · computed from {SITE_NAME}&apos;s proprietary dataset
          {stats.skins > 0 ? ` (${stats.skins.toLocaleString("en-US")} skins tracked hourly)` : ""}. Free to cite
          with a link to cschart.com.
        </p>

        {/* Performances des indices */}
        <section className="mt-10">
          <h2 className="t-h2 mb-4 text-2xl">Index performance — 30 days</h2>
          {report.indices.length === 0 ? (
            <p className="rounded-2xl glass p-8 text-center text-muted">
              Index history is still being built — come back in a few days.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {report.indices.map((i) => (
                <Link key={i.id} href={`/index/${i.id}`} className="flex items-center justify-between gap-3 rounded-2xl glass p-4 lift">
                  <span className="font-medium">{i.name}</span>
                  <span className="flex items-center gap-3">
                    <span className="t-num font-display font-bold">{fmt(i.level)}</span>
                    <Change value={i.change30d} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Winners / losers */}
        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          {(
            [
              ["Biggest winners — 30 days", report.winners],
              ["Biggest losers — 30 days", report.losers],
            ] as const
          ).map(([title, rows]) => (
            <div key={title}>
              <h2 className="t-h3 mb-3 text-lg">{title}</h2>
              {rows.length === 0 ? (
                <p className="rounded-2xl glass p-6 text-center text-sm text-muted">Not enough history yet.</p>
              ) : (
                <ol className="space-y-2">
                  {rows.map((m, i) => (
                    <li key={m.slug}>
                      <Link
                        href={`/skin/${m.slug}`}
                        className="flex items-center gap-3 rounded-xl glass px-3 py-2.5 text-sm lift"
                      >
                        <span className="w-5 shrink-0 text-center font-display text-xs font-bold text-muted">
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                        <span className="shrink-0 text-xs text-muted">
                          {fmt(m.firstClose)} → {fmt(m.lastClose)}
                        </span>
                        <Change value={m.changePct} />
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </section>

        <p className="mt-12 rounded-2xl glass p-5 text-sm text-zinc-300">
          <strong>Methodology.</strong> Indices are the average price of their constituents, sampled hourly from
          market data (see{" "}
          <Link href="/methodology" className="underline">
            methodology
          </Link>
          ). Movers compare each skin&apos;s first and last daily close in the window; minimum liquidity applies.
          Quote freely — please credit and link <strong>cschart.com</strong>.
        </p>
      </main>
      <SiteFooter stats={stats} />
    </div>
  );
}
