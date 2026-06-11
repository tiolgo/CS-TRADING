"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SearchBox from "@/components/SearchBox";
import { Icon } from "@/components/Icon";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Header global : logo à gauche, recherche centrée, nav à droite avec page active
 * et menu compte (avatar). Transparent par-dessus le hero, fond verre au scroll.
 */
export default function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mSearch, setMSearch] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  async function logout() {
    setMenuOpen(false);
    await createSupabaseBrowser().auth.signOut();
    setEmail(null);
    router.refresh();
  }

  async function manageBilling() {
    setMenuOpen(false);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const d = await res.json();
      if (d.url) window.location.href = d.url;
    } catch {
      // réseau : on ignore, l'utilisateur peut réessayer
    }
  }

  const navCls = (href: string) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return `hidden rounded-lg px-3 py-1.5 text-sm transition-colors sm:inline ${
      active ? "text-white" : "text-muted hover:text-white"
    }`;
  };
  const menuItem =
    "block px-3 py-2.5 text-sm text-muted transition-colors hover:bg-white/5 hover:text-white";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? "border-b border-line bg-ink/70 backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="cschart.com">
          <Image src="/logo.png" alt="cschart.com" width={92} height={31} priority className="h-7 w-auto" />
        </Link>

        <div className="mx-auto hidden w-full max-w-md sm:block">
          <SearchBox />
        </div>
        <div className="flex-1 sm:hidden" />
        <button
          onClick={() => setMSearch(true)}
          aria-label="Search"
          className="rounded-lg p-2 text-muted transition-colors hover:text-white sm:hidden"
        >
          <Icon name="search" className="h-5 w-5" />
        </button>

        <nav className="flex shrink-0 items-center gap-1">
          <Link href="/markets" className={navCls("/markets")}>
            Markets
          </Link>
          <Link href="/deals" className={navCls("/deals")}>
            Deals
          </Link>
          <Link href="/pricing" className={navCls("/pricing")}>
            Pricing
          </Link>

          {authEnabled &&
            (email ? (
              <div ref={menuRef} className="relative ml-1">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-purple/20 text-sm font-semibold text-purple-soft ring-1 ring-line transition-colors hover:bg-purple/30"
                  aria-label="Account menu"
                >
                  {email[0]?.toUpperCase() ?? "U"}
                </button>
                {menuOpen && (
                  <div className="popover absolute right-0 mt-2 w-52 overflow-hidden rounded-xl">
                    <div className="truncate border-b border-line px-3 py-2.5 text-xs text-muted">{email}</div>
                    <Link href="/portfolio" onClick={() => setMenuOpen(false)} className={menuItem}>
                      Portfolio
                    </Link>
                    <Link href="/watchlist" onClick={() => setMenuOpen(false)} className={menuItem}>
                      Watchlist
                    </Link>
                    <Link href="/alerts" onClick={() => setMenuOpen(false)} className={menuItem}>
                      Alerts
                    </Link>
                    <button onClick={manageBilling} className={`${menuItem} w-full text-left`}>
                      Manage subscription
                    </button>
                    <Link href="/markets" onClick={() => setMenuOpen(false)} className={`${menuItem} sm:hidden`}>
                      Markets
                    </Link>
                    <Link href="/deals" onClick={() => setMenuOpen(false)} className={`${menuItem} sm:hidden`}>
                      Deals
                    </Link>
                    <Link href="/pricing" onClick={() => setMenuOpen(false)} className={`${menuItem} sm:hidden`}>
                      Pricing
                    </Link>
                    <button onClick={logout} className={`${menuItem} w-full border-t border-line text-left`}>
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="ml-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
              >
                Sign in
              </Link>
            ))}
        </nav>
      </div>

      {mSearch && (
        <div className="border-b border-line bg-ink/95 px-4 py-2.5 backdrop-blur-xl sm:hidden">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <SearchBox />
            </div>
            <button onClick={() => setMSearch(false)} className="shrink-0 text-sm text-muted">
              Cancel
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
