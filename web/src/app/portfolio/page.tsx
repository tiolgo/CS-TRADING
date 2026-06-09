import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import PortfolioManager from "@/components/PortfolioManager";
import PageHeader from "@/components/PageHeader";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Suivez la valeur et la plus-value de votre inventaire de skins CS2.",
  robots: { index: false },
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader
          kicker="Compte"
          title="Mon portfolio"
          sub="Suis la valeur et la plus-value de tes skins."
        />
        {children}
      </main>
    </div>
  );
}

export default async function PortfolioPage() {
  if (!isSupabaseConfigured()) {
    return (
      <Shell>
        <p className="text-muted">Auth non configurée (voir context.md §8).</p>
      </Shell>
    );
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <Shell>
        <p className="mb-4 text-muted">Connecte-toi pour suivre ton portfolio.</p>
        <Link
          href="/login"
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
        >
          Connexion
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <PortfolioManager />
    </Shell>
  );
}
