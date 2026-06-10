import Link from "next/link";
import Change from "./Change";
import FlashValue from "./FlashValue";
import Sparkline from "./Sparkline";
import type { Pulse } from "@/lib/pulse";
import type { TopItem } from "@/lib/home";

const compact = (n: number) => Intl.NumberFormat("en-US", { notation: "compact" }).format(n);

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl glass p-4">
      <div className="truncate text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
      {children}
    </div>
  );
}

/** Bandeau "pouls du marché" : le gut-check 5 secondes en haut du dashboard. */
export default function PulseBar({ pulse, topMover }: { pulse: Pulse; topMover: TopItem | null }) {
  const { composite, upCount, downCount, totalListings } = pulse;
  const movers = (upCount ?? 0) + (downCount ?? 0);
  const upPct = movers > 0 ? Math.round(((upCount ?? 0) / movers) * 100) : null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {composite ? (
        <Link href={`/index/${composite.id}`} className="min-w-0 overflow-hidden rounded-2xl glass lift p-4">
          <div className="truncate text-[11px] font-medium uppercase tracking-wide text-muted">CS2 Composite</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <FlashValue value={composite.level} className="t-num font-display text-2xl font-bold">
              ${composite.level.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </FlashValue>
            <Change value={composite.change} />
          </div>
          {composite.series.length >= 2 && (
            <div className="mt-2 hidden sm:block">
              <Sparkline points={composite.series} id="pulse-composite" width={150} height={30} />
            </div>
          )}
        </Link>
      ) : (
        <Card label="CS2 Composite">
          <div className="mt-1.5 text-2xl font-bold text-muted">—</div>
        </Card>
      )}

      <Card label="Market breadth">
        {upPct != null ? (
          <>
            <div className="mt-1.5 font-display text-2xl font-bold">
              {upPct}% <span className="text-sm font-normal text-muted">advancing</span>
            </div>
            <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="bg-up" style={{ width: `${upPct}%` }} />
              <div className="flex-1 bg-down" />
            </div>
          </>
        ) : (
          <div className="mt-1.5 text-2xl font-bold text-muted">—</div>
        )}
      </Card>

      <Card label="Active listings">
        {totalListings != null ? (
          <>
            <div className="mt-1.5 font-display text-2xl font-bold">{compact(totalListings)}</div>
            <div className="mt-1 text-xs text-muted">across the market</div>
          </>
        ) : (
          <div className="mt-1.5 text-2xl font-bold text-muted">—</div>
        )}
      </Card>

      {topMover ? (
        <Link href={`/skin/${topMover.skin.slug}`} className="min-w-0 overflow-hidden rounded-2xl glass lift p-4">
          <div className="truncate text-[11px] font-medium uppercase tracking-wide text-muted">Top mover today</div>
          <div className="mt-1.5 truncate text-sm font-semibold">
            {topMover.skin.isSpecial ? "★ " : ""}
            {topMover.skin.weapon} | {topMover.skin.name}
          </div>
          <div className="mt-1.5">
            <Change value={topMover.change} />
          </div>
        </Link>
      ) : (
        <Card label="Top mover today">
          <div className="mt-1.5 text-sm text-muted">Waiting for market moves…</div>
        </Card>
      )}
    </div>
  );
}
