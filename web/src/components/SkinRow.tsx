import Link from "next/link";
import Sparkline from "./Sparkline";
import type { TopItem } from "@/lib/home";

const CAT_LABEL = { normal: null, stattrak: "StatTrak™", souvenir: "Souvenir" } as const;

function formatPrice(n: number | null): string {
  if (n == null) return "—";
  const opts: Intl.NumberFormatOptions =
    n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `${new Intl.NumberFormat("fr-FR", opts).format(n)} $`;
}

/** Ligne d'un classement de skins : rang, image, infos, sparkline, prix + variation. */
export default function SkinRow({ item, rank }: { item: TopItem; rank: number }) {
  const { skin, series, change } = item;
  const catLabel = skin.category ? CAT_LABEL[skin.category] : null;
  const up = change >= 0;
  const rc = skin.rarityColor;

  return (
    <Link
      href={`/skin/${skin.slug}`}
      className="flex items-center gap-4 rounded-2xl glass p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple/40"
      style={
        rc
          ? { borderLeft: `4px solid ${rc}`, boxShadow: `inset 16px 0 32px -20px ${rc}, -1px 0 16px -5px ${rc}` }
          : undefined
      }
    >
      <span className="hidden w-5 text-center font-display text-lg font-bold text-muted sm:block">
        {rank}
      </span>

      <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl bg-black/40">
        {skin.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={skin.imageUrl} alt="" className="max-h-14 max-w-[5.5rem] object-contain" />
        ) : (
          <span className="text-xs text-zinc-600">n/a</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">
          {skin.isSpecial ? "★ " : ""}
          {skin.weapon} | {skin.name}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>{skin.exterior}</span>
          {catLabel && <span>· {catLabel}</span>}
          {skin.rarity && <span style={{ color: skin.rarityColor ?? undefined }}>· {skin.rarity}</span>}
          {skin.quantity != null && <span>· {skin.quantity} en vente</span>}
        </div>
      </div>

      <div className="hidden shrink-0 sm:block">
        <Sparkline points={series} id={skin.slug} />
      </div>

      <div className="shrink-0 text-right">
        <div className="whitespace-nowrap font-display text-xl font-bold text-yellow-300 [text-shadow:0_0_18px_rgba(253,224,71,0.45)]">
          {formatPrice(skin.price)}
        </div>
        <div className={up ? "text-xs font-medium text-emerald-400" : "text-xs font-medium text-red-400"}>
          {up ? "+" : ""}
          {change.toFixed(1)}%
        </div>
      </div>
    </Link>
  );
}
