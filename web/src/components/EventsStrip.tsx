import Link from "next/link";
import Change from "./Change";
import { Icon } from "./Icon";
import type { TopItem } from "@/lib/home";

const THRESHOLD = 10; // % : au-delà = mouvement inhabituel

/** Sélectionne les mouvements "événements" du jour (|variation| ≥ seuil). */
export function pickEvents(gainers: TopItem[], losers: TopItem[]): TopItem[] {
  return [...gainers, ...losers]
    .filter((t) => Math.abs(t.change) >= THRESHOLD)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 3);
}

/** Bande "market events" : pourquoi aujourd'hui mérite un coup d'œil. */
export default function EventsStrip({ events }: { events: TopItem[] }) {
  if (events.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl glass px-4 py-3">
      <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-accent">
        <Icon name="activity" className="h-4 w-4" />
        Unusual moves
      </span>
      {events.map((t) => (
        <Link
          key={t.skin.slug}
          href={`/skin/${t.skin.slug}`}
          className="flex min-w-0 items-center gap-2 text-sm text-zinc-300 transition-colors hover:text-white"
        >
          <span className="max-w-[16rem] truncate">
            {t.skin.isSpecial ? "★ " : ""}
            {t.skin.weapon} | {t.skin.name}
          </span>
          <Change value={t.change} />
        </Link>
      ))}
    </div>
  );
}
