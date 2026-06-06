"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Header global, calqué sur TradingView : logo à gauche, recherche centrée.
 * (La "ligne rouge" du projet — voir context.md §1.)
 * La recherche envoie vers /markets?q= ; l'état auth s'affiche si Supabase est configuré.
 */
export default function SiteHeader() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const authEnabled = isSupabaseConfigured();

  useEffect(() => {
    if (!authEnabled) return;
    const supabase = createSupabaseBrowser();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [authEnabled]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const needle = q.trim();
    if (!needle) return;
    router.push(`/markets?q=${encodeURIComponent(needle)}`);
  }

  async function logout() {
    const supabase = createSupabaseBrowser();
    await supabase.auth.signOut();
    setEmail(null);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 flex items-center gap-4 border-b border-zinc-800 bg-zinc-950/80 px-4 py-3 backdrop-blur">
      <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
        <span className="rounded bg-amber-500 px-1.5 py-0.5 text-black">CS</span>
        <span className="text-zinc-100" style={{ fontFamily: "var(--font-display)" }}>
          SkinCharts
        </span>
      </Link>

      <form onSubmit={submit} className="mx-auto w-full max-w-md">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher un skin (ex. Redline)…"
          className="w-full rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
        />
      </form>

      <nav className="flex items-center gap-4 text-sm text-zinc-400">
        <Link href="/markets" className="hidden hover:text-zinc-100 sm:inline">
          Marchés
        </Link>
        <Link href="/pricing" className="hidden hover:text-zinc-100 sm:inline">
          Tarifs
        </Link>
        {authEnabled &&
          (email ? (
            <>
              <Link href="/watchlist" className="hidden hover:text-zinc-100 sm:inline">
                Watchlist
              </Link>
              <Link href="/alerts" className="hidden hover:text-zinc-100 sm:inline">
                Alertes
              </Link>
              <span className="hidden max-w-[12ch] truncate text-zinc-500 md:inline">{email}</span>
              <button onClick={logout} className="hover:text-zinc-100">
                Déconnexion
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-amber-500 px-3 py-1 font-medium text-black hover:bg-amber-400"
            >
              Connexion
            </Link>
          ))}
      </nav>
    </header>
  );
}
