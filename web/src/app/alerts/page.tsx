import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import AlertsManager from "@/components/AlertsManager";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Mes alertes</h1>
        {children}
      </main>
    </div>
  );
}

export default async function AlertsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <Shell>
        <p className="text-zinc-400">Auth non configurée (voir context.md §8).</p>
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
        <p className="mb-4 text-zinc-400">Connecte-toi pour gérer tes alertes.</p>
        <Link
          href="/login"
          className="rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black hover:bg-amber-400"
        >
          Connexion
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <AlertsManager />
    </Shell>
  );
}
