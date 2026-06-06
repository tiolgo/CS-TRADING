import Link from "next/link";
import type { CatalogSkin } from "@/lib/types";

const CATEGORY_BADGE: Record<CatalogSkin["category"], { label: string; cls: string } | null> = {
  normal: null,
  stattrak: { label: "StatTrak™", cls: "bg-orange-500/20 text-orange-300" },
  souvenir: { label: "Souvenir", cls: "bg-yellow-500/20 text-yellow-300" },
};

export default function SkinCard({ skin }: { skin: CatalogSkin }) {
  const badge = CATEGORY_BADGE[skin.category];
  return (
    <Link
      href={`/skin/${skin.slug}`}
      className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900 p-3 transition-colors hover:border-amber-500"
      style={skin.rarityColor ? { borderLeft: `3px solid ${skin.rarityColor}` } : undefined}
    >
      <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded bg-zinc-950/60">
        {skin.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={skin.imageUrl} alt="" className="max-h-12 max-w-16 object-contain" loading="lazy" />
        ) : (
          <span className="text-[10px] text-zinc-600">—</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-zinc-100">
          {skin.isSpecial ? "★ " : ""}
          {skin.weapon} | {skin.name}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
          <span>{skin.exterior}</span>
          {badge && (
            <span className={`rounded px-1.5 py-0.5 font-medium ${badge.cls}`}>{badge.label}</span>
          )}
          {skin.rarity && (
            <span style={{ color: skin.rarityColor ?? undefined }}>{skin.rarity}</span>
          )}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div className="text-sm font-semibold text-zinc-100">
          {skin.price != null ? `${skin.price.toFixed(2)} $` : "—"}
        </div>
        {skin.quantity != null && (
          <div className="text-xs text-zinc-500">{skin.quantity} en vente</div>
        )}
      </div>
    </Link>
  );
}
