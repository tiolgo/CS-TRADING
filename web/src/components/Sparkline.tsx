/** Mini-courbe de prix en SVG (lissée, couleur up/down de marque, remplissage dégradé). */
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

  const P = points.map((v, i) => ({ x: x(i), y: y(v) }));
  // Lissage : quadratiques passant par les milieux de segments.
  let line = `M${P[0].x.toFixed(1)},${P[0].y.toFixed(1)}`;
  for (let i = 1; i < P.length; i++) {
    const mx = ((P[i - 1].x + P[i].x) / 2).toFixed(1);
    const my = ((P[i - 1].y + P[i].y) / 2).toFixed(1);
    line += ` Q${P[i - 1].x.toFixed(1)},${P[i - 1].y.toFixed(1)} ${mx},${my}`;
  }
  line += ` L${P[P.length - 1].x.toFixed(1)},${P[P.length - 1].y.toFixed(1)}`;
  const area = `${line} L${x(points.length - 1).toFixed(1)},${height} L${x(0).toFixed(1)},${height} Z`;

  const up = points[points.length - 1] >= points[0];
  const stroke = up ? "#16c784" : "#ea3943";

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill-${id})`} />
      <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
