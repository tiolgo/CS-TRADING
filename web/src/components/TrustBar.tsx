/**
 * Bandeau de confiance factuel (PAS de "partenaire") : ce sur quoi cschart s'appuie réellement.
 * Wordmarks en gris, usage nominatif uniquement.
 */
const ITEMS = [
  { label: "Charts by", name: "TradingView" },
  { label: "Market data from", name: "Skinport" },
  { label: "Trade on", name: "Steam" },
  { label: "& ", name: "CSFloat" },
];

export default function TrustBar() {
  return (
    <div className="border-y border-line/60 py-6">
      <p className="mb-4 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
        Powered by
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 text-zinc-400">
        {ITEMS.map((it) => (
          <span key={it.name} className="flex items-baseline gap-1.5">
            <span className="text-xs text-muted">{it.label}</span>
            <span className="font-display text-base font-semibold tracking-tight text-zinc-300">{it.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
