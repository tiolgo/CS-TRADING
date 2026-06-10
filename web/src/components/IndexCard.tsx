import Link from "next/link";
import Sparkline from "./Sparkline";
import Change from "./Change";
import FlashValue from "./FlashValue";
import type { IndexItem } from "@/lib/home";

/** Carte d'indice de marché : nom, niveau, variation du jour, mini-courbe. Cliquable → page de l'indice. */
export default function IndexCard({ item }: { item: IndexItem }) {
  return (
    <Link href={`/index/${item.id}`} className="flex items-center gap-4 rounded-2xl glass p-4 lift">
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium uppercase tracking-wide text-muted">{item.name}</div>
        <div className="mt-1 flex items-center gap-2">
          <FlashValue value={item.level} className="whitespace-nowrap font-display text-lg font-bold text-white">
            ${item.level.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </FlashValue>
          <Change value={item.change} />
        </div>
      </div>
      {item.series.length >= 2 && (
        <div className="hidden shrink-0 sm:block">
          <Sparkline points={item.series} id={item.id} />
        </div>
      )}
    </Link>
  );
}
