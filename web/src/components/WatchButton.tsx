"use client";

import { useEffect, useState } from "react";

/** Bouton suivi/retrait d'un skin dans la watchlist de l'utilisateur connecté. */
export default function WatchButton({ slug }: { slug: string }) {
  const [watching, setWatching] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/watchlist?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { watching: false }))
      .then((d) => alive && setWatching(!!d.watching))
      .catch(() => alive && setWatching(false));
    return () => {
      alive = false;
    };
  }, [slug]);

  async function toggle() {
    if (watching == null || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/watchlist", {
        method: watching ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) {
        const d = await res.json();
        setWatching(!!d.watching);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={watching == null || busy}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
        watching
          ? "border-amber-500 bg-amber-500/10 text-amber-400"
          : "border-zinc-600 text-zinc-300 hover:border-amber-500"
      }`}
    >
      {watching ? "★ Suivi" : "☆ Suivre"}
    </button>
  );
}
