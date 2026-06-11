import { getSteamCompare } from "@/lib/multiprice";

const fmt = (v: number) => `$${v.toFixed(2)}`;

/**
 * Comparaison multi-marchés sur la page skin (rendu serveur, streamé).
 * Skinport (notre référence) vs Steam ; CSFloat arrive avec la clé API.
 */
export default async function MarketCompare({
  slug,
  marketHashName,
  skinportPrice,
}: {
  slug: string;
  marketHashName: string;
  skinportPrice: number | null;
}) {
  const steam = await getSteamCompare(slug, marketHashName);
  if (!steam && skinportPrice == null) return null;

  const spread =
    steam && skinportPrice != null && skinportPrice > 0
      ? ((steam.price - skinportPrice) / skinportPrice) * 100
      : null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl glass px-4 py-3 text-sm">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Across markets</span>
      {skinportPrice != null && (
        <span className="flex items-center gap-1.5">
          <span className="text-muted">Skinport</span>
          <span className="t-num font-semibold text-white">{fmt(skinportPrice)}</span>
        </span>
      )}
      {steam && (
        <span className="flex items-center gap-1.5">
          <span className="text-muted">Steam</span>
          <span className="t-num font-semibold text-white">{fmt(steam.price)}</span>
          {spread != null && Math.abs(spread) >= 1 && (
            <span className={`t-num text-xs font-semibold ${spread > 0 ? "text-up" : "text-down"}`}>
              ({spread > 0 ? "+" : ""}
              {spread.toFixed(1)}% vs Skinport)
            </span>
          )}
        </span>
      )}
      {steam?.volume != null && steam.volume > 0 && (
        <span className="text-xs text-muted">{steam.volume} sold on Steam (24h)</span>
      )}
      <span className="ml-auto text-xs text-muted">CSFloat — soon</span>
    </div>
  );
}
