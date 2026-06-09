import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import AlertsManager from "@/components/AlertsManager";
import NotifySettings from "@/components/NotifySettings";
import PageHeader from "@/components/PageHeader";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader kicker="Compte" title="Mes alertes" sub="Sois prévenu dès qu'un skin atteint ton seuil." />
        {children}
      </main>
    </div>
  );
}

export default async function AlertsPage() {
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
        <p className="mb-4 text-muted">Connecte-toi pour gérer tes alertes.</p>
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
      <NotifySettings />
      <AlertsManager />
    </Shell>
  );
}
