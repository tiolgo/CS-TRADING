"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";

interface Position {
  id: number;
  slug: string;
  name: string;
  exterior: string;
  imageUrl: string | null;
  rarityColor: string | null;
  quantity: number;
  buyPrice: number | null;
  price: number | null;
  value: number | null;
  cost: number | null;
  pnl: number | null;
  pnlPct: number | null;
}
interface Summary {
  totalValue: number;
  totalCost: number;
  totalPnl: number | null;
  totalPnlPct: number | null;
  count: number;
}
interface Hit {
  slug: string;
  name: string;
  exterior: string;
  imageUrl: string | null;
}

function fmt(v: number | null): string {
  if (v == null) return "—";
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function Pnl({ abs, pct }: { abs: number | null; pct: number | null }) {
  if (abs == null) return <span className="text-muted">—</span>;
  const up = abs >= 0;
  return (
    <span className={up ? "text-up" : "text-down"}>
      {up ? "+" : ""}
      {fmt(abs)}
      {pct != null && <span className="ml-1 text-xs">({up ? "+" : ""}{pct.toFixed(1)}%)</span>}
    </span>
  );
}

export default function PortfolioManager() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  // formulaire d'ajout
  const [pickQ, setPickQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [picked, setPicked] = useState<Hit | null>(null);
  const [qty, setQty] = useState("1");
  const [buyPrice, setBuyPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pickRef = useRef<HTMLDivElement>(null);

  // import Steam
  const [steamId, setSteamId] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/portfolio", { cache: "no-store" });
      const d = await res.json();
      setPositions(d.positions ?? []);
      setSummary(d.summary ?? null);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  // recherche skin (debounce)
  useEffect(() => {
    if (picked) return;
    const needle = pickQ.trim();
    if (needle.length < 2) {
      setHits([]);
      return;
    }
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(needle)}`);
        const d = await res.json();
        setHits(d.items ?? []);
      } catch {
        setHits([]);
      }
    }, 180);
    return () => clearTimeout(id);
  }, [pickQ, picked]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (pickRef.current && !pickRef.current.contains(e.target as Node)) setHits([]);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  async function add() {
    if (!picked) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skinSlug: picked.slug, quantity: qty, buyPrice }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error ?? "Erreur");
        return;
      }
      setPicked(null);
      setPickQ("");
      setQty("1");
      setBuyPrice("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    await fetch("/api/portfolio", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  async function importSteam() {
    if (!steamId.trim()) return;
    setImporting(true);
    setImportMsg(null);
    try {
      const res = await fetch("/api/portfolio/import-steam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steamId }),
      });
      const d = await res.json();
      if (!res.ok) {
        setImportMsg(d.error ?? "Erreur");
        return;
      }
      setImportMsg(
        `${d.imported} skin(s) imported${d.alreadyOwned ? ` · ${d.alreadyOwned} already added` : ""}.`,
      );
      setSteamId("");
      await load();
    } finally {
      setImporting(false);
    }
  }

  const inputCls =
    "rounded-lg border border-line bg-surface px-3 py-2 text-sm text-white placeholder:text-muted focus:border-purple/50 focus:outline-none";

  return (
    <div className="space-y-6">
      {/* Résumé */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl glass p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Total value</div>
          <div className="mt-1 font-display text-xl font-bold text-accent">{fmt(summary?.totalValue ?? 0)}</div>
        </div>
        <div className="rounded-2xl glass p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Total cost</div>
          <div className="mt-1 font-display text-xl font-bold">{fmt(summary?.totalCost ?? 0)}</div>
        </div>
        <div className="rounded-2xl glass p-4">
          <div className="text-xs uppercase tracking-wide text-muted">P&amp;L</div>
          <div className="mt-1 font-display text-xl font-bold">
            <Pnl abs={summary?.totalPnl ?? null} pct={summary?.totalPnlPct ?? null} />
          </div>
        </div>
        <div className="rounded-2xl glass p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted">
            Positions
            {summary && summary.count > 0 && (
              <button
                onClick={() =>
                  window.open(
                    `/api/share/portfolio?value=${summary.totalValue.toFixed(2)}${
                      summary.totalPnl != null ? `&pnl=${summary.totalPnl.toFixed(2)}` : ""
                    }${summary.totalPnlPct != null ? `&pct=${summary.totalPnlPct.toFixed(1)}` : ""}`,
                    "_blank",
                  )
                }
                className="normal-case tracking-normal text-accent hover:underline"
              >
                Share P&L ↗
              </button>
            )}
          </div>
          <div className="mt-1 font-display text-xl font-bold">{summary?.count ?? 0}</div>
        </div>
      </div>

      {/* Ajout */}
      <div className="rounded-2xl glass p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div ref={pickRef} className="relative flex-1 min-w-[220px]">
            <label className="text-xs font-medium uppercase tracking-wide text-muted">Skin</label>
            {picked ? (
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm">
                <span className="flex-1 truncate">{picked.name} <span className="text-muted">({picked.exterior})</span></span>
                <button onClick={() => setPicked(null)} className="text-muted hover:text-white" aria-label="Remove">
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <input
                value={pickQ}
                onChange={(e) => setPickQ(e.target.value)}
                placeholder="Search a skin…"
                className={`mt-1 w-full ${inputCls}`}
              />
            )}
            {!picked && hits.length > 0 && (
              <div className="popover absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl py-1">
                {hits.map((h) => (
                  <button
                    key={h.slug}
                    onClick={() => {
                      setPicked(h);
                      setHits([]);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-white/5"
                  >
                    <span className="flex h-7 w-10 shrink-0 items-center justify-center rounded bg-black/40">
                      {h.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={h.imageUrl} alt="" className="max-h-7 max-w-10 object-contain" loading="lazy" />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{h.name}</span>
                    <span className="shrink-0 text-xs text-muted">{h.exterior}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-muted">Quantity</label>
            <input value={qty} onChange={(e) => setQty(e.target.value)} type="number" min={1} className={`mt-1 w-24 ${inputCls}`} />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wide text-muted">Buy price (unit)</label>
            <input value={buyPrice} onChange={(e) => setBuyPrice(e.target.value)} type="number" min={0} step="0.01" placeholder="optional" className={`mt-1 w-32 ${inputCls}`} />
          </div>
          <button
            onClick={add}
            disabled={!picked || busy}
            className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white/90 disabled:opacity-40"
          >
            {busy ? "…" : "Add"}
          </button>
        </div>
        {err && <p className="mt-2 text-sm text-down">{err}</p>}
      </div>

      {/* Import Steam */}
      <div className="rounded-2xl glass p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="text-xs font-medium uppercase tracking-wide text-muted">
              Import from Steam
            </label>
            <input
              value={steamId}
              onChange={(e) => setSteamId(e.target.value)}
              placeholder="SteamID64 or profile URL…"
              className={`mt-1 w-full ${inputCls}`}
            />
          </div>
          <button
            onClick={importSteam}
            disabled={!steamId.trim() || importing}
            className="rounded-full border border-line px-5 py-2 text-sm font-semibold text-white transition-colors hover:border-purple/50 disabled:opacity-40"
          >
            {importing ? "Importing…" : "Import inventory"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Your CS2 inventory must be public. Buy price isn&apos;t imported (Steam doesn&apos;t provide it).
        </p>
        {importMsg && <p className="mt-1 text-sm text-accent">{importMsg}</p>}
      </div>

      {/* Positions */}
      {loading ? (
        <p className="rounded-2xl glass p-8 text-center text-muted">Loading…</p>
      ) : positions.length === 0 ? (
        <p className="rounded-2xl glass p-8 text-center text-muted">
          No positions. Add your skins above to track your P&amp;L.
        </p>
      ) : (
        <>
          {/* Mobile : cartes empilées */}
          <ul className="space-y-3 sm:hidden">
            {positions.map((p) => (
              <li
                key={p.id}
                className="rounded-2xl glass p-3"
                style={p.rarityColor ? { borderLeft: `3px solid ${p.rarityColor}` } : undefined}
              >
                <div className="flex items-center gap-3">
                  <Link href={`/skin/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-black/40">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" className="max-h-10 max-w-14 object-contain" loading="lazy" />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block text-xs text-muted">
                        {p.exterior} · {p.quantity}×
                      </span>
                    </span>
                  </Link>
                  <button
                    onClick={() => remove(p.id)}
                    className="shrink-0 p-1 text-muted hover:text-down"
                    aria-label="Delete"
                  >
                    <Icon name="x" className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-muted">Price</div>
                    {fmt(p.price)}
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-muted">Value</div>
                    <span className="font-semibold text-accent">{fmt(p.value)}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wide text-muted">P&amp;L</div>
                    <Pnl abs={p.pnl} pct={p.pnlPct} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop : tableau */}
          <div className="hidden overflow-x-auto rounded-2xl glass sm:block">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th className="px-4 py-3 text-left font-medium">Skin</th>
                <th className="px-4 py-3 text-right font-medium">Qty</th>
                <th className="px-4 py-3 text-right font-medium">Buy</th>
                <th className="px-4 py-3 text-right font-medium">Current</th>
                <th className="px-4 py-3 text-right font-medium">Value</th>
                <th className="px-4 py-3 text-right font-medium">P&amp;L</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p.id} className="border-b border-line/50 last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/skin/${p.slug}`}
                      className="flex items-center gap-2 hover:text-white"
                      style={p.rarityColor ? { borderLeft: `3px solid ${p.rarityColor}`, paddingLeft: 8 } : undefined}
                    >
                      <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded bg-black/40">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt="" className="max-h-8 max-w-11 object-contain" loading="lazy" />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate">{p.name}</span>
                        <span className="block text-xs text-muted">{p.exterior}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right">{p.quantity}</td>
                  <td className="px-4 py-3 text-right text-muted">{fmt(p.buyPrice)}</td>
                  <td className="px-4 py-3 text-right">{fmt(p.price)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-accent">{fmt(p.value)}</td>
                  <td className="px-4 py-3 text-right">
                    <Pnl abs={p.pnl} pct={p.pnlPct} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => remove(p.id)} className="text-muted transition-colors hover:text-down" aria-label="Delete">
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}
    </div>
  );
}
