import Sparkline from "./Sparkline";
import type { IndexItem } from "@/lib/home";

/** Carte d'indice de marché : nom, niveau, variation du jour, mini-courbe. */
export default function IndexCard({ item }: { item: IndexItem }) {
  const up = item.change >= 0;
  return (
    <div className="flex items-center gap-4 rounded-2xl glass p-4">
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium uppercase tracking-wide text-muted">{item.name}</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="whitespace-nowrap font-display text-lg font-bold text-white">
            {item.level.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $
          </span>
          <span className={up ? "text-xs font-medium text-emerald-400" : "text-xs font-medium text-red-400"}>
            {up ? "+" : ""}
            {item.change.toFixed(2)}%
          </span>
        </div>
      </div>
      {item.series.length >= 2 && (
        <div className="hidden shrink-0 sm:block">
          <Sparkline points={item.series} id={item.id} />
        </div>
      )}
    </div>
  );
}
