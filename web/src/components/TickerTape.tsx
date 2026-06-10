import Link from "next/link";
import type { IndexItem, TopItem } from "@/lib/home";

interface TickerItem {
  key: string;
  href: string;
  label: string;
  value: string | null;
  change: number;
}

const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;

function Cell({ it }: { it: TickerItem }) {
  return (
    <Link href={it.href} className="flex shrink-0 items-center gap-2 px-5 transition-opacity hover:opacity-80">
      <span className="text-xs font-semibold uppercase tracking-wide text-zinc-300">{it.label}</span>
      {it.value && <span className="t-num text-xs text-muted">{it.value}</span>}
      <span className={`t-num text-xs font-semibold ${it.change >= 0 ? "text-up" : "text-down"}`}>
        {pct(it.change)}
      </span>
    </Link>
  );
}

/** Bandeau boursier défilant : indices + plus gros mouvements du jour. */
export default function TickerTape({ indices, movers }: { indices: IndexItem[]; movers: TopItem[] }) {
  const items: TickerItem[] = [
    ...indices.map((i) => ({
      key: i.id,
      href: `/index/${i.id}`,
      label: i.name,
      value: `$${i.level.toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
      change: i.change,
    })),
    ...movers.map((t) => ({
      key: t.skin.slug,
      href: `/skin/${t.skin.slug}`,
      label: `${t.skin.isSpecial ? "★ " : ""}${t.skin.weapon} | ${t.skin.name}`,
      value: t.skin.price != null ? `$${t.skin.price.toLocaleString("en-US", { maximumFractionDigits: 2 })}` : null,
      change: t.change,
    })),
  ];
  if (items.length === 0) return null;

  return (
    <div className="relative left-1/2 mb-5 w-screen -translate-x-1/2 overflow-hidden border-y border-line bg-white/[0.02] py-2">
      <div className="ticker-track">
        {/* deux copies pour une boucle sans couture */}
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {items.map((it) => (
              <Cell key={`${copy}-${it.key}`} it={it} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
