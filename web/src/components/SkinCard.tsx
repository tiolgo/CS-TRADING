import Link from "next/link";
import type { CatalogSkin } from "@/lib/types";

const CATEGORY_BADGE: Record<CatalogSkin["category"], { label: string; cls: string } | null> = {
  normal: null,
  stattrak: { label: "StatTrak™", cls: "bg-orange-500/15 text-orange-300" },
  souvenir: { label: "Souvenir", cls: "bg-yellow-500/15 text-yellow-300" },
};

export default function SkinCard({ skin }: { skin: CatalogSkin }) {
  const badge = CATEGORY_BADGE[skin.category];
  return (
    <Link
      href={`/skin/${skin.slug}`}
      className="group relative flex items-center gap-3 overflow-hidden rounded-xl glass p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-purple/40"
      style={skin.rarityColor ? { borderLeft: `3px solid ${skin.rarityColor}` } : undefined}
    >
      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-black/40">
        {skin.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={skin.imageUrl} alt="" className="max-h-14 max-w-20 object-contain" loading="lazy" />
        ) : (
          <span className="text-[10px] text-zinc-600">—</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-white">
          {skin.isSpecial ? "★ " : ""}
          {skin.weapon} | {skin.name}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
          <span>{skin.exterior}</span>
          {badge && <span className={`rounded px-1.5 py-0.5 font-medium ${badge.cls}`}>{badge.label}</span>}
          {skin.rarity && <span style={{ color: skin.rarityColor ?? undefined }}>{skin.rarity}</span>}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div className="font-display text-sm font-semibold text-accent">
          {skin.price != null ? `${skin.price.toFixed(2)} $` : "—"}
        </div>
        {skin.quantity != null && <div className="text-xs text-muted">{skin.quantity} en vente</div>}
      </div>
    </Link>
  );
}
