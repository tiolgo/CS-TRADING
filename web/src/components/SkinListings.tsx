import { fetchCSFloatListings } from "@/lib/data/csfloat";
import { buyLinks, csfloatItemUrl } from "@/lib/affiliate";
import { Icon } from "./Icon";

/**
 * Panneau "Live listings" (rendu serveur, streamé) : les annonces buy-now les
 * moins chères sur CSFloat, avec float, pattern et stickers. Donnée basique mais
 * désirée des collectionneurs, rendue lisible (bande d'usure + marqueur).
 * Se masque si pas de clé CSFLOAT_API_KEY ou aucune annonce.
 */

// Couleur du float selon la bande d'usure (FN → BS).
const WEAR_BANDS = [
  { max: 0.07, color: "#4bb38a" }, // Factory New
  { max: 0.15, color: "#41c7d6" }, // Minimal Wear
  { max: 0.38, color: "#8ee3ec" }, // Field-Tested
  { max: 0.45, color: "#d3a24b" }, // Well-Worn
  { max: 1.01, color: "#d3636b" }, // Battle-Scarred
];
const wearColor = (f: number) => (WEAR_BANDS.find((b) => f < b.max) ?? WEAR_BANDS[4]).color;

// Bande d'usure 0–1 (zones FN→BS), volontairement discrète : le marqueur est le focus.
const WEAR_GRADIENT =
  "linear-gradient(90deg, #4bb38a 0% 7%, #41c7d6 7% 15%, #8ee3ec 15% 38%, #d3a24b 38% 45%, #d3636b 45% 100%)";

export default async function SkinListings({ marketHashName }: { marketHashName: string }) {
  const listings = await fetchCSFloatListings(marketHashName, 8);
  if (!listings || listings.length === 0) return null;

  const allUrl = buyLinks(marketHashName).find((l) => l.id === "csfloat")!.url;

  return (
    <div className="mt-5 rounded-2xl glass p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">Live listings</h2>
          <p className="text-xs text-muted">Cheapest buy-now on CSFloat, with float &amp; pattern</p>
        </div>
        <a
          href={allUrl}
          target="_blank"
          rel="noopener nofollow sponsored"
          className="shrink-0 text-xs font-semibold text-accent transition-transform hover:translate-x-0.5"
        >
          All on CSFloat →
        </a>
      </div>

      <ul>
        {listings.map((l) => {
          const f = l.float;
          return (
            <li
              key={l.id}
              className="flex items-center gap-3 border-t border-line/60 py-2.5 first:border-t-0"
            >
              {/* Bande d'usure + marqueur de float */}
              <div className="hidden w-24 shrink-0 sm:block">
                {f != null && (
                  <div className="relative h-1.5 rounded-full opacity-60" style={{ background: WEAR_GRADIENT }}>
                    <span
                      className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-white shadow"
                      style={{ left: `${Math.min(100, Math.max(0, f * 100))}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Float */}
              <span
                className="t-num w-[4.5rem] shrink-0 text-sm font-semibold"
                style={{ color: f != null ? wearColor(f) : undefined }}
                title={f != null ? String(f) : undefined}
              >
                {f != null ? f.toFixed(4) : "—"}
              </span>

              {/* Pattern (paint seed) */}
              <span className="t-num hidden w-14 shrink-0 text-xs text-muted sm:block">
                {l.paintSeed != null ? `#${l.paintSeed}` : ""}
              </span>

              {/* Stickers */}
              <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-hidden sm:flex">
                {l.stickers.slice(0, 3).map((s, i) => (
                  <span
                    key={i}
                    className="truncate rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-400"
                    title={s}
                  >
                    {s}
                  </span>
                ))}
                {l.stickers.length > 3 && (
                  <span className="shrink-0 text-[10px] text-zinc-500">+{l.stickers.length - 3}</span>
                )}
              </div>

              {/* Prix */}
              <span className="t-num ml-auto shrink-0 font-display text-sm font-semibold text-white">
                ${l.price.toFixed(2)}
              </span>

              {/* Lien vers l'annonce (monétisé) */}
              <a
                href={csfloatItemUrl(l.id)}
                target="_blank"
                rel="noopener nofollow sponsored"
                className="flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-xs font-medium text-white transition-colors hover:border-purple/50 hover:bg-white/5"
              >
                View
                <Icon name="external" className="h-3 w-3 text-muted" />
              </a>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] text-zinc-600">
        Float is the wear value (0 = pristine, 1 = battle-scarred). Pattern is the paint seed. Live from CSFloat.
      </p>
    </div>
  );
}
