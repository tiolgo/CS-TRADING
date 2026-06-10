import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getDataStats } from "@/lib/data-stats";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Methodology & data",
  description:
    "Where CS2 skin prices on cschart come from, how often they update, and how the market indices are computed.",
  alternates: { canonical: `${SITE_URL}/methodology` },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-2 font-display text-xl font-bold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-zinc-300">{children}</div>
    </section>
  );
}

export default async function MethodologyPage() {
  const stats = await getDataStats();

  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <h1 className="mb-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Methodology &amp; data
        </h1>
        <p className="mb-8 text-muted">
          Full transparency on where prices come from and how our metrics are computed.
        </p>

        <Section title="Price sources">
          <p>
            Prices come from <strong>Skinport</strong> (official public API), our primary source for the
            entire CS2 catalog. Steam and CSFloat supplement certain skins. We are not affiliated with
            Valve, Steam, or these marketplaces: this is third-party market data, provided for
            informational purposes.
          </p>
        </Section>

        <Section title="Update frequency">
          <p>
            The market is sampled continuously (roughly hourly) and we build our own history over time, at
            two resolutions: <strong>hourly (1h)</strong> and <strong>daily (1d)</strong>. To avoid
            duplicates, a candle is only recorded when the price actually moves.
          </p>
        </Section>

        <Section title="Index calculation">
          <p>
            Each index (CS2 Composite, Knives, Gloves, AK-47, AWP) is the{" "}
            <strong>average price of its constituents</strong>. The “CS2 Composite” aggregates the 500
            most liquid skins on the market. The daily change compares the current level to the open. The
            useful measure is the <strong>% change</strong>; the absolute level is only a reference.
          </p>
        </Section>

        <Section title="Data “being built”">
          <p>
            Our history has only recently started: until a skin has enough real data points, its chart
            shows a <strong>clearly labeled synthetic preview</strong> that gives way to real data as soon
            as it&apos;s available. The displayed prices and changes are always real.
          </p>
        </Section>

        <Section title="Disclaimer">
          <p>
            cschart is an analytics tool, not investment advice. Skin prices are volatile and can vary
            from one marketplace to another. Always check on the marketplace before any transaction.
          </p>
        </Section>

        {(stats.skins > 0 || stats.pricePoints > 0) && (
          <p className="mt-10 rounded-2xl glass p-4 text-center text-sm text-zinc-300">
            To date: <strong>{stats.skins.toLocaleString("en-US")}</strong> skins tracked ·{" "}
            <strong>{stats.pricePoints.toLocaleString("en-US")}</strong> price points recorded.
          </p>
        )}
      </main>
      <SiteFooter stats={stats} />
    </div>
  );
}
