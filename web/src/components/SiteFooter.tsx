import Link from "next/link";
import type { DataStats } from "@/lib/data-stats";

/** Pied de page : compteurs de confiance, liens, attribution des sources. */
export default function SiteFooter({ stats }: { stats?: DataStats }) {
  const hasStats = stats && (stats.skins > 0 || stats.pricePoints > 0);
  return (
    <footer className="border-t border-line px-6 py-10 text-center text-xs text-muted">
      {hasStats && (
        <p className="mb-3 text-zinc-400">
          {stats!.skins.toLocaleString("fr-FR")} skins suivis ·{" "}
          {stats!.pricePoints.toLocaleString("fr-FR")} points de prix enregistrés · données Skinport,
          mises à jour en continu
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <Link href="/markets" className="transition-colors hover:text-white">
          Marchés
        </Link>
        <Link href="/pricing" className="transition-colors hover:text-white">
          Tarifs
        </Link>
        <Link href="/methodologie" className="transition-colors hover:text-white">
          Méthodologie &amp; données
        </Link>
      </div>
      <span className="font-display font-semibold text-zinc-300">cschart.com</span>. Plateforme
      d&apos;analyse, non affiliée à Valve ou Steam. Les prix sont des données de marché tierces.
    </footer>
  );
}
