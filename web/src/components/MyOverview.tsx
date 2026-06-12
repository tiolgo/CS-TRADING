import Link from "next/link";
import Change from "./Change";
import FlashValue from "./FlashValue";
import Sparkline from "./Sparkline";
import { Icon } from "./Icon";
import type { MyOverview } from "@/lib/overview";

function fmt(v: number): string {
  const opts: Intl.NumberFormatOptions =
    v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `$${v.toLocaleString("en-US", opts)}`;
}

const cardCls = "rounded-2xl glass p-5";
const labelCls = "flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-muted";
const ctaCls = "mt-3 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-ink";

/** "Ton aperçu" : portfolio, watchlist movers, alertes — la raison de revenir chaque matin. */
export default function MyOverviewCards({ data }: { data: MyOverview }) {
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-3">
      {/* Portfolio */}
      <Link href="/portfolio" className={`${cardCls} lift`}>
        <div className={labelCls}>
          Your portfolio
          <Icon name="wallet" className="h-4 w-4" />
        </div>
        {data.positions > 0 ? (
          <>
            <div className="mt-2 flex items-end justify-between gap-3">
              <FlashValue value={data.portfolioValue} className="t-num font-display text-3xl font-bold">
                {fmt(data.portfolioValue)}
              </FlashValue>
              {data.portfolioSeries.length >= 2 && (
                <Sparkline points={data.portfolioSeries} id="pf-series" width={110} height={32} />
              )}
            </div>
            {/* Le chiffre qui fait revenir : la variation du jour */}
            {data.portfolioDayPnl != null && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                {data.portfolioDayPnlPct != null && <Change value={data.portfolioDayPnlPct} />}
                <span className={data.portfolioDayPnl >= 0 ? "font-semibold text-up" : "font-semibold text-down"}>
                  {data.portfolioDayPnl >= 0 ? "+" : "−"}
                  {fmt(Math.abs(data.portfolioDayPnl))} today
                </span>
              </div>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
              {data.portfolioPnl != null && (
                <span>
                  {data.portfolioPnl >= 0 ? "+" : "−"}
                  {fmt(Math.abs(data.portfolioPnl))} all-time ·
                </span>
              )}
              <span>
                {data.positions} position{data.positions > 1 ? "s" : ""}
              </span>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Track your skins and check your P&L every morning.</p>
            <span className={ctaCls}>Add your skins</span>
          </>
        )}
      </Link>

      {/* Watchlist movers */}
      <div className={cardCls}>
        <div className={labelCls}>
          Watchlist movers
          <Link href="/watchlist" className="normal-case tracking-normal transition-colors hover:text-white">
            View
          </Link>
        </div>
        {data.watchMovers.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {data.watchMovers.map((m) => (
              <li key={m.slug}>
                <Link
                  href={`/skin/${m.slug}`}
                  className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/5"
                >
                  <span className="min-w-0 truncate text-sm">{m.name}</span>
                  <Change value={m.change} />
                </Link>
              </li>
            ))}
          </ul>
        ) : data.watchCount > 0 ? (
          <p className="mt-2 text-sm text-muted">No moves in your watchlist yet today.</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Follow skins to see what moved overnight.</p>
            <Link href="/markets" className={ctaCls}>
              Browse markets
            </Link>
          </>
        )}
      </div>

      {/* Alertes */}
      <Link href="/alerts" className={`${cardCls} lift`}>
        <div className={labelCls}>
          Alerts
          <Icon name="bell" className="h-4 w-4" />
        </div>
        {data.alertsTriggered > 0 ? (
          <>
            <div className="mt-2 font-display text-3xl font-bold text-accent">{data.alertsTriggered}</div>
            <div className="mt-1 text-xs text-muted">triggered, review them</div>
          </>
        ) : data.alertsActive > 0 ? (
          <>
            <div className="mt-2 font-display text-3xl font-bold">{data.alertsActive}</div>
            <div className="mt-1 text-xs text-muted">active · all quiet on the mountain</div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Get pinged when a skin hits your price.</p>
            <span className={ctaCls}>Create an alert</span>
          </>
        )}
      </Link>
    </div>
  );
}
