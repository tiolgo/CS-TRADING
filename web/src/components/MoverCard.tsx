import Link from "next/link";
import Sparkline from "./Sparkline";
import Change from "./Change";
import FlashValue from "./FlashValue";
import type { TopItem } from "@/lib/home";

function fmtPrice(n: number | null): string {
  if (n == null) return "—";
  const opts: Intl.NumberFormatOptions =
    n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `$${new Intl.NumberFormat("en-US", opts).format(n)}`;
}

/** Carte de classement compacte (dashboard) : rang, vignette, nom, sparkline, prix + variation. */
export default function MoverCard({
  title,
  items,
  empty = "Nothing here yet.",
  href = "/markets",
}: {
  title: string;
  items: TopItem[];
  empty?: string;
  href?: string;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl glass p-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="t-h3 text-base">{title}</h2>
        <Link href={href} className="text-xs text-muted transition-colors hover:text-white">
          View all
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="px-1 py-8 text-center text-sm text-muted">{empty}</p>
      ) : (
        <ul>
          {items.map((t, i) => (
            <li key={t.skin.slug}>
              <Link
                href={`/skin/${t.skin.slug}`}
                className="flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-white/5"
                style={t.skin.rarityColor ? { borderLeft: `3px solid ${t.skin.rarityColor}` } : undefined}
              >
                <span className="w-4 shrink-0 text-center font-display text-xs font-bold text-muted">{i + 1}</span>
                <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded bg-black/40">
                  {t.skin.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.skin.imageUrl} alt="" className="max-h-9 max-w-12 object-contain" loading="lazy" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {t.skin.isSpecial ? "★ " : ""}
                    {t.skin.weapon} | {t.skin.name}
                  </span>
                  <span className="block truncate text-xs text-muted">{t.skin.exterior}</span>
                </span>
                <span className="hidden shrink-0 xl:block">
                  <Sparkline points={t.series} id={`mc-${title}-${t.skin.slug}`} width={84} height={28} />
                </span>
                <span className="shrink-0 text-right">
                  <FlashValue
                    value={t.skin.price ?? 0}
                    className="block whitespace-nowrap font-display text-sm font-semibold text-white"
                  >
                    {fmtPrice(t.skin.price)}
                  </FlashValue>
                  <Change value={t.change} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
