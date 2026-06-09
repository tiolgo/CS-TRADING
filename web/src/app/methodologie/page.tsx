import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getDataStats } from "@/lib/data-stats";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Méthodologie & données",
  description:
    "D'où viennent les prix des skins CS2 sur cschart, à quelle fréquence ils sont mis à jour, et comment sont calculés les indices de marché.",
  alternates: { canonical: `${SITE_URL}/methodologie` },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2 font-display text-xl font-bold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-zinc-300">{children}</div>
    </section>
  );
}

export default async function MethodologiePage() {
  const stats = await getDataStats();

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <h1 className="mb-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Méthodologie &amp; données
        </h1>
        <p className="mb-8 text-muted">
          Transparence totale sur l&apos;origine des prix et le calcul de nos indicateurs.
        </p>

        <Section title="Sources de prix">
          <p>
            Les prix proviennent de <strong>Skinport</strong> (API officielle publique), notre source
            principale pour l&apos;ensemble du catalogue CS2. Steam et CSFloat alimentent en complément
            certains skins. Nous ne sommes affiliés ni à Valve, ni à Steam, ni à ces marketplaces : ce
            sont des données de marché tierces, fournies à titre informatif.
          </p>
        </Section>

        <Section title="Fréquence de mise à jour">
          <p>
            Le marché est relevé en continu (environ chaque heure) et nous construisons notre propre
            historique au fil de l&apos;eau, en deux résolutions : <strong>horaire (1h)</strong> et{" "}
            <strong>journalière (1d)</strong>. Pour éviter les doublons, une bougie n&apos;est
            enregistrée que lorsque le prix évolue réellement.
          </p>
        </Section>

        <Section title="Calcul des indices">
          <p>
            Chaque indice (CS2 Composite, Couteaux, Gants, AK-47, AWP) correspond au{" "}
            <strong>prix moyen de ses constituants</strong>. Le « CS2 Composite » agrège les 500 skins
            les plus liquides du marché. La variation du jour compare le niveau actuel à celui de
            l&apos;ouverture. La mesure utile est la <strong>variation en %</strong> ; le niveau absolu
            n&apos;est qu&apos;un repère.
          </p>
        </Section>

        <Section title="Données « en construction »">
          <p>
            Notre historique se constitue depuis peu : tant qu&apos;un skin n&apos;a pas assez de relevés
            réels, son graphique affiche un <strong>aperçu synthétique clairement étiqueté</strong>, qui
            laisse place aux vraies données dès qu&apos;elles sont disponibles. Les prix et variations
            affichés sont, eux, toujours réels.
          </p>
        </Section>

        <Section title="Avertissement">
          <p>
            cschart est un outil d&apos;analyse, pas un conseil en investissement. Les prix des skins
            sont volatils et peuvent varier d&apos;une marketplace à l&apos;autre. Vérifiez toujours sur
            la marketplace avant toute transaction.
          </p>
        </Section>

        {(stats.skins > 0 || stats.pricePoints > 0) && (
          <p className="mt-10 rounded-2xl glass p-4 text-center text-sm text-zinc-300">
            À ce jour : <strong>{stats.skins.toLocaleString("fr-FR")}</strong> skins suivis ·{" "}
            <strong>{stats.pricePoints.toLocaleString("fr-FR")}</strong> points de prix enregistrés.
          </p>
        )}
      </main>
      <SiteFooter stats={stats} />
    </div>
  );
}
