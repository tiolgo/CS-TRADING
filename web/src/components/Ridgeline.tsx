/**
 * Chaîne de montagnes signature : trois plans de silhouettes lisses (perspective
 * atmosphérique), sommets enneigés, lueur d'aurore derrière la crête. Pas de zigzag.
 */
export default function Ridgeline({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 140"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block h-20 w-full sm:h-28 ${className}`}
    >
      <defs>
        <linearGradient id="ridge-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(65,199,214,0)" />
          <stop offset="100%" stopColor="rgba(65,199,214,0.07)" />
        </linearGradient>
        <linearGradient id="ridge-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(142,227,236,0.05)" />
          <stop offset="100%" stopColor="rgba(142,227,236,0.01)" />
        </linearGradient>
        <linearGradient id="ridge-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(65,199,214,0.10)" />
          <stop offset="100%" stopColor="rgba(65,199,214,0.02)" />
        </linearGradient>
        <linearGradient id="ridge-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#15181d" />
          <stop offset="100%" stopColor="#0a0c0f" />
        </linearGradient>
      </defs>

      {/* lueur d'aurore basse derrière les crêtes */}
      <rect x="0" y="60" width="1200" height="80" fill="url(#ridge-sky)" />

      {/* plan lointain (brume) */}
      <path
        d="M0,98
           C 90,92 150,74 230,72 C 310,70 350,86 430,84
           C 510,82 560,62 640,60 C 720,58 770,78 850,76
           C 930,74 980,58 1060,58 C 1120,58 1160,70 1200,68
           L1200,140 L0,140 Z"
        fill="url(#ridge-far)"
      />

      {/* plan moyen */}
      <path
        d="M0,112
           C 60,108 110,88 170,84 C 230,80 270,96 330,94
           C 400,92 450,64 520,60 C 590,56 640,84 710,86
           C 780,88 830,52 900,48 C 950,45 990,64 1050,70
           C 1110,76 1160,68 1200,72
           L1200,140 L0,140 Z"
        fill="url(#ridge-mid)"
      />

      {/* sommets enneigés du plan moyen */}
      <path d="M880,56 C 890,50 902,48 912,52 C 905,49 895,50 888,54 Z" fill="rgba(232,244,246,0.5)" />
      <path d="M505,68 C 513,62 524,61 532,65 C 524,62 514,63 508,67 Z" fill="rgba(232,244,246,0.35)" />

      {/* plan avant (sombre, ancre la page) */}
      <path
        d="M0,140 L0,124
           C 70,120 120,106 180,104 C 250,102 300,116 370,114
           C 440,112 490,90 560,88 C 630,86 680,108 750,110
           C 820,112 880,94 950,92 C 1020,90 1080,108 1140,110
           C 1165,111 1185,108 1200,106
           L1200,140 Z"
        fill="url(#ridge-front)"
      />
    </svg>
  );
}
