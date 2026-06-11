import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import PortfolioManager from "@/components/PortfolioManager";
import PublicProfileCard from "@/components/PublicProfileCard";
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
          kicker="Account"
          title="My portfolio"
          sub="Track the value and P&L of your skins."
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
        <p className="text-muted">Authentication is not configured yet.</p>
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
        <p className="mb-4 text-muted">Sign in to track your portfolio.</p>
        <Link
          href="/login"
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
        >
          Sign in
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <PortfolioManager />
      <PublicProfileCard />
    </Shell>
  );
}
