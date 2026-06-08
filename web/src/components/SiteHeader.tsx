"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SearchBox from "@/components/SearchBox";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Header global : logo à gauche, recherche centrée (la "ligne rouge"), nav à droite.
 * Transparent par-dessus le hero, gagne un fond verre au scroll.
 */
export default function SiteHeader() {
  const router = useRouter();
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

        <SearchBox />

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
                <Link href="/portfolio" className="hidden transition-colors hover:text-white md:inline">
                  Portfolio
                </Link>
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
