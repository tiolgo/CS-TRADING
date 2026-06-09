/** En-tête de page standard : kicker + titre + sous-titre (grammaire visuelle unifiée). */
export default function PageHeader({
  kicker,
  title,
  sub,
}: {
  kicker?: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-8">
      {kicker && <span className="t-kicker">{kicker}</span>}
      <h1 className={`t-h1 text-3xl sm:text-4xl ${kicker ? "mt-3" : ""}`}>{title}</h1>
      {sub && <p className="mt-2.5 max-w-2xl text-sm text-muted">{sub}</p>}
    </div>
  );
}
