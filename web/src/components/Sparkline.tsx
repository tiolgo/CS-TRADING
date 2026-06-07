/** Mini-courbe de prix en SVG (violet vif + glow), sans axes. Composant pur. */
export default function Sparkline({
  points,
  width = 168,
  height = 56,
  id,
}: {
  points: number[];
  width?: number;
  height?: number;
  id: string;
}) {
  if (points.length < 2) return <div style={{ width, height }} />;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const pad = 5;
  const span = max - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * (width - pad * 2) + pad;
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);

  const line = points.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${height} L${x(0).toFixed(1)},${height} Z`;
  const up = points[points.length - 1] >= points[0];
  const stroke = up ? "#c4b5fd" : "#a855f7";

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
        <filter id={`glow-${id}`} x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d={area} fill={`url(#fill-${id})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        filter={`url(#glow-${id})`}
      />
    </svg>
  );
}
