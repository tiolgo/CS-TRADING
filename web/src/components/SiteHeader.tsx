"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Header global : logo à gauche, recherche centrée (la "ligne rouge"), nav à droite.
 * Transparent par-dessus le hero, gagne un fond verre au scroll.
 */
export default function SiteHeader() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const authEnabled = isSupabaseConfigured();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!authEnabled) return;
    const supabase = createSupabaseBrowser();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setEmail(session?.user?.email ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, [authEnabled]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const needle = q.trim();
    if (needle) router.push(`/markets?q=${encodeURIComponent(needle)}`);
  }

  async function logout() {
    await createSupabaseBrowser().auth.signOut();
    setEmail(null);
    router.refresh();
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? "border-b border-line bg-ink/70 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="cschart.com">
          <Image src="/logo.png" alt="cschart.com" width={92} height={31} priority className="h-7 w-auto" />
        </Link>

        <form onSubmit={submit} className="mx-auto w-full max-w-md">
          <div className="group relative">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <circle cx="11" cy="11" r="7" strokeWidth="1.6" />
              <path d="m20 20-3-3" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher un skin (ex. Redline)…"
              className="w-full rounded-full border border-line bg-white/5 py-2 pl-10 pr-4 text-sm text-white placeholder:text-muted backdrop-blur transition-colors focus:border-purple/50 focus:bg-white/[0.07] focus:outline-none"
            />
          </div>
        </form>

        <nav className="flex shrink-0 items-center gap-4 text-sm text-muted">
          <Link href="/markets" className="hidden transition-colors hover:text-white sm:inline">
            Marchés
          </Link>
          <Link href="/pricing" className="hidden transition-colors hover:text-white sm:inline">
            Tarifs
          </Link>
          {authEnabled &&
            (email ? (
              <>
                <Link href="/watchlist" className="hidden transition-colors hover:text-white md:inline">
                  Watchlist
                </Link>
                <Link href="/alerts" className="hidden transition-colors hover:text-white md:inline">
                  Alertes
                </Link>
                <button onClick={logout} className="transition-colors hover:text-white">
                  Déconnexion
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-white px-4 py-1.5 font-semibold text-ink transition-colors hover:bg-white/90"
              >
                Connexion
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}
