/**
 * Neige qui tombe doucement dans une section (position absolute, clipée par le parent).
 * Flocons déterministes (pas d'aléatoire au rendu => pas de mismatch SSR/client).
 */
const FLAKES = Array.from({ length: 26 }, (_, i) => {
  const r = (salt: number) => (((i + 1) * 9301 + salt * 49297) % 233280) / 233280;
  return {
    left: Math.round(r(1) * 100),
    size: 2 + Math.round(r(2) * 3), // 2-5 px
    duration: 9 + Math.round(r(3) * 14), // 9-23 s
    delay: Math.round(r(4) * 20),
    opacity: 0.2 + r(5) * 0.5,
  };
});

export default function Snowfall() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `-${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
