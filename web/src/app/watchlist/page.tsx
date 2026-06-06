import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SkinCard from "@/components/SkinCard";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getRepository } from "@/lib/store/repository";
import type { CatalogSkin } from "@/lib/types";

export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Ma watchlist</h1>
        {children}
      </main>
    </div>
  );
}

export default async function WatchlistPage() {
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
        <p className="mb-4 text-zinc-400">Connecte-toi pour gérer ta watchlist.</p>
        <Link
          href="/login"
          className="rounded-full bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black hover:bg-amber-400"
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

  const repo = getRepository();
  const resolved = await Promise.all(slugs.map((s) => repo.getCatalogSkin(s)));
  const skins = resolved.filter((s): s is CatalogSkin => !!s);

  return (
    <Shell>
      {skins.length === 0 ? (
        <p className="text-zinc-400">
          Ta watchlist est vide. Ajoute des skins depuis leur page avec ☆ Suivre.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skins.map((s) => (
            <li key={s.slug}>
              <SkinCard skin={s} />
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
