import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

/** Gabarit commun des pages légales (Terms / Privacy / Refunds). */
export function LegalShell({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <h1 className="t-h1 text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {updated}</p>
        {intro && <p className="mt-6 text-sm leading-relaxed text-zinc-300">{intro}</p>}
        <div className="mt-8 space-y-8 text-sm leading-relaxed text-zinc-300">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-lg font-bold text-white">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
