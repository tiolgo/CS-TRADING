"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface Hit {
  slug: string;
  name: string;
  exterior: string;
  price: number | null;
  imageUrl: string | null;
  rarityColor: string | null;
}

/** Recherche instantanée : autocomplete avec vignettes, navigation clavier, raccourci ⌘K/Ctrl+K. */
export default function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Raccourci global ⌘K / Ctrl+K → focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fermeture au clic extérieur.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  // Fetch debouncé.
  useEffect(() => {
    const needle = q.trim();
    if (needle.length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(needle)}`);
        const data = (await res.json()) as { items: Hit[] };
        setHits(data.items ?? []);
        setActive(0);
      } catch {
        setHits([]);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(id);
  }, [q]);

  function go(slug: string) {
    setOpen(false);
    setQ("");
    router.push(`/skin/${slug}`);
  }
  function seeAll() {
    const needle = q.trim();
    if (!needle) return;
    setOpen(false);
    router.push(`/markets?q=${encodeURIComponent(needle)}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active < hits.length && hits[active]) go(hits[active].slug);
      else seeAll();
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  const showDropdown = open && q.trim().length >= 2;

  return (
    <div ref={boxRef} className="relative mx-auto w-full max-w-md">
      <div className="relative">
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
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Rechercher un skin (ex. Redline)…"
          className="w-full rounded-full border border-line bg-white/5 py-2 pl-10 pr-12 text-sm text-white placeholder:text-muted backdrop-blur transition-colors focus:border-purple/50 focus:bg-white/[0.07] focus:outline-none"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center rounded border border-line bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-muted sm:flex">
          ⌘K
        </kbd>
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-line bg-[#0c0c11] shadow-2xl">
          {loading && hits.length === 0 ? (
            <div className="px-4 py-3 text-sm text-muted">Recherche…</div>
          ) : hits.length === 0 ? (
            <div className="px-4 py-3 text-sm text-muted">Aucun skin trouvé.</div>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto py-1">
              {hits.map((h, i) => (
                <li key={h.slug}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(h.slug)}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                      i === active ? "bg-white/10" : "hover:bg-white/5"
                    }`}
                    style={h.rarityColor ? { borderLeft: `3px solid ${h.rarityColor}` } : undefined}
                  >
                    <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded bg-black/40">
                      {h.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={h.imageUrl} alt="" className="max-h-9 max-w-12 object-contain" loading="lazy" />
                      ) : (
                        <span className="text-[10px] text-zinc-600">—</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-white">{h.name}</span>
                      <span className="block text-xs text-muted">{h.exterior}</span>
                    </span>
                    {h.price != null && (
                      <span className="shrink-0 whitespace-nowrap text-sm font-semibold text-accent">
                        {h.price.toFixed(2)} $
                      </span>
                    )}
                  </button>
                </li>
              ))}
              <li>
                <button
                  onClick={seeAll}
                  onMouseEnter={() => setActive(hits.length)}
                  className={`w-full px-3 py-2 text-left text-xs transition-colors ${
                    active === hits.length ? "bg-white/10 text-white" : "text-muted hover:text-white"
                  }`}
                >
                  Voir tous les résultats pour « {q.trim()} »
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
