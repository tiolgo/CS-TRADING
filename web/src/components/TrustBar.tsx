/**
 * Bandeau de confiance factuel (PAS de "partenaire") : ce sur quoi cschart s'appuie réellement.
 * Wordmarks gris, usage nominatif uniquement.
 */
const ITEMS = [
  { name: "TradingView", note: "charts" },
  { name: "Skinport", note: "market data" },
  { name: "Steam", note: "trading" },
  { name: "CSFloat", note: "trading" },
];

export default function TrustBar() {
  return (
    <div className="border-y border-line/60 py-7">
      <p className="mb-5 text-center text-[11px] font-medium uppercase tracking-[0.25em] text-muted">
        Powered by
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 px-4">
        {ITEMS.map((it) => (
          <span key={it.name} className="flex flex-col items-center gap-0.5">
            <span className="font-display text-xl font-bold tracking-tight text-zinc-400 transition-colors hover:text-zinc-200">
              {it.name}
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">{it.note}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
