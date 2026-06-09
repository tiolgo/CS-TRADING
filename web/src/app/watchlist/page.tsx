import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import WatchlistTable from "@/components/WatchlistTable";
import PageHeader from "@/components/PageHeader";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getWatchItems } from "@/lib/watchlist";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-24 sm:px-6">
        <PageHeader kicker="Suivi" title="Ma watchlist" sub="Tes skins suivis, avec prix et variations." />
        {children}
      </main>
    </div>
  );
}

export default async function WatchlistPage() {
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
        <p className="mb-4 text-muted">Connecte-toi pour gérer ta watchlist.</p>
        <Link
          href="/login"
          className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
        >
          Connexion
        </Link>
      </Shell>
    );
  }

  const { data } = await supabase
    .from("watchlists")
    .select("skin_slug")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const slugs = (data ?? []).map((r) => r.skin_slug as string);
  const items = await getWatchItems(slugs);

  return (
    <Shell>
      <WatchlistTable initial={items} />
    </Shell>
  );
}
