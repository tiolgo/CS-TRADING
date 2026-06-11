"use client";

import { useState } from "react";

interface Valuation {
  totalValue: number;
  matchedItems: number;
  top: { name: string; price: number; qty: number }[];
}

const fmt = (v: number) =>
  `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Le "aha" sans compte : colle ton profil Steam → valeur de ton inventaire, tout de suite. */
export default function InventoryValuator() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [val, setVal] = useState<Valuation | null>(null);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    setBusy(true);
    setErr(null);
    setVal(null);
    try {
      const res = await fetch(`/api/inventory/value?steamId=${encodeURIComponent(input.trim())}`);
      const d = await res.json();
      if (!res.ok) setErr(d.error ?? "Error");
      else setVal(d);
    } catch {
      setErr("Network error — try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pointer-events-auto mx-auto w-full max-w-xl">
      <form
        onSubmit={check}
        className="flex gap-2 rounded-2xl border border-line bg-ink/85 p-2 shadow-2xl backdrop-blur-xl"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste your Steam profile URL"
          className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-zinc-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="shrink-0 rounded-xl bg-white px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white/90 disabled:opacity-40"
        >
          {busy ? "Valuing…" : "Value it"}
        </button>
      </form>

      {err && <p className="mt-3 text-sm text-down">{err}</p>}

      {val && (
        <div className="reveal mt-4 rounded-2xl border border-line bg-ink/85 p-5 text-left shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Your inventory</span>
            <span className="text-xs text-muted">{val.matchedItems} items priced</span>
          </div>
          <div className="t-num mt-1 font-display text-4xl font-bold text-white">{fmt(val.totalValue)}</div>
          {val.top.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-zinc-300">
              {val.top.map((t) => (
                <li key={t.name} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {t.qty > 1 ? `${t.qty}× ` : ""}
                    {t.name}
                  </span>
                  <span className="t-num shrink-0">{fmt(t.price * t.qty)}</span>
                </li>
              ))}
            </ul>
          )}
          <a
            href="/login"
            className="mt-4 block rounded-full bg-white px-5 py-2.5 text-center text-sm font-semibold text-ink transition-colors hover:bg-white/90"
          >
            Track it daily — sign in free
          </a>
        </div>
      )}
    </div>
  );
}
