/** Mini-courbe de prix en SVG (violet), sans axes. Composant pur. */
export default function Sparkline({
  points,
  width = 160,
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
  const pad = 4;
  const span = max - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * (width - pad * 2) + pad;
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);

  const line = points.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${height} L${x(0).toFixed(1)},${height} Z`;
  const up = points[points.length - 1] >= points[0];
  const stroke = up ? "#b6a2ff" : "#8b5cf6";
  const gid = `spark-${id}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
