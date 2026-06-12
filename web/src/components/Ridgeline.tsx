/**
 * Bande panoramique signature : la vraie chaîne de montagnes glaciaire (logo),
 * fondue dans le fond de page par le haut pour une intégration sans couture.
 */
export default function Ridgeline({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative w-full overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/peaks.webp"
        alt=""
        className="h-44 w-full object-cover object-[center_58%] sm:h-60 lg:h-72"
      />
      {/* fondu du ciel vers le fond de page (haut) */}
      <div className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-ink via-ink/60 to-transparent" />
      {/* ancrage discret en bas */}
      <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-ink/40 to-transparent" />
    </div>
  );
}
