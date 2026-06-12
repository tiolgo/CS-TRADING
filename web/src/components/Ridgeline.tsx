/**
 * Motif signature : la ligne de crête (qui est aussi… une courbe de prix).
 * Utilisé en séparateur de sections, footer, 404. Discret, jamais criard.
 */
export default function Ridgeline({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block h-16 w-full sm:h-24 ${className}`}
    >
      <defs>
        <linearGradient id="ridge-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(65,199,214,0.10)" />
          <stop offset="100%" stopColor="rgba(65,199,214,0)" />
        </linearGradient>
      </defs>
      {/* crête arrière (plus douce) */}
      <path
        d="M0 95 L90 70 L180 86 L290 52 L380 78 L470 60 L560 82 L640 48 L730 72 L830 40 L920 66 L1010 50 L1100 74 L1200 58 L1200 120 L0 120 Z"
        fill="rgba(255,255,255,0.025)"
      />
      {/* crête avant */}
      <path
        d="M0 105 L80 84 L170 96 L260 64 L350 90 L450 70 L540 95 L630 56 L710 84 L800 34 L890 76 L980 60 L1080 88 L1200 68 L1200 120 L0 120 Z"
        fill="url(#ridge-fill)"
      />
      <path
        d="M0 105 L80 84 L170 96 L260 64 L350 90 L450 70 L540 95 L630 56 L710 84 L800 34 L890 76 L980 60 L1080 88 L1200 68"
        fill="none"
        stroke="rgba(142,227,236,0.35)"
        strokeWidth="1.5"
      />
      {/* le sommet : un point lumineux (l'ATH) */}
      <circle cx="800" cy="34" r="3" fill="#8ee3ec" opacity="0.9" />
    </svg>
  );
}
