import { Icon } from "./Icon";

/** Badge de variation : pilule fléchée teintée (vert/rouge de marque). */
export default function Change({
  value,
  className = "",
}: {
  value: number | null;
  className?: string;
}) {
  if (value == null) return <span className={`text-muted ${className}`}>—</span>;
  const up = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
        up ? "bg-up/10 text-up" : "bg-down/10 text-down"
      } ${className}`}
    >
      <Icon name={up ? "caret-up" : "caret-down"} className="h-3 w-3" />
      {Math.abs(value).toFixed(2)}%
    </span>
  );
}
