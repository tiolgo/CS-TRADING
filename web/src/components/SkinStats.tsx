import Change from "./Change";
import type { SkinStats } from "@/lib/stats";

function fmtPrice(v: number | null, currency: string): string {
  if (v == null) return "—";
  return `${currency}${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col gap-0.5 whitespace-nowrap px-4 py-2.5 first:pl-0">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
      <span className="font-display text-sm font-semibold">{children}</span>
    </div>
  );
}

/** En-tête de stats marché façon page symbole (24h, 7j, 30j, plus haut/bas, en vente). */
export default function SkinStats({
  stats,
  quantity,
  currency = "$",
}: {
  stats: SkinStats;
  quantity?: number | null;
  currency?: string;
}) {
  return (
    <div className="mb-5 flex items-center divide-x divide-line overflow-x-auto rounded-2xl glass px-4 py-1">
      <Cell label="Price">
        <span className="text-accent">{fmtPrice(stats.price, currency)}</span>
      </Cell>
      <Cell label="24h">
        <Change value={stats.change24h} />
      </Cell>
      <Cell label="7d">
        <Change value={stats.change7d} />
      </Cell>
      <Cell label="30d">
        <Change value={stats.change30d} />
      </Cell>
      <Cell label="High">{fmtPrice(stats.high, currency)}</Cell>
      <Cell label="Low">{fmtPrice(stats.low, currency)}</Cell>
      <Cell label="Listed">{quantity != null ? quantity.toLocaleString("en-US") : "—"}</Cell>
    </div>
  );
}
