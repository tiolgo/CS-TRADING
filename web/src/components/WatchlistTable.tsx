"use client";

import { useState } from "react";
import Link from "next/link";
import Sparkline from "./Sparkline";
import { Icon } from "./Icon";
import Change from "./Change";
import EmptyState from "./EmptyState";
import type { WatchItem } from "@/lib/watchlist";

type SortKey = "name" | "price" | "change24h" | "change7d";

function fmtPrice(n: number | null): string {
  if (n == null) return "—";
  const opts: Intl.NumberFormatOptions =
    n >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `$${new Intl.NumberFormat("en-US", opts).format(n)}`;
}

export default function WatchlistTable({ initial }: { initial: WatchItem[] }) {
  const [items, setItems] = useState(initial);
  const [sortKey, setSortKey] = useState<SortKey>("change24h");
  const [asc, setAsc] = useState(false);

  function sortBy(k: SortKey) {
    if (k === sortKey) setAsc((a) => !a);
    else {
      setSortKey(k);
      setAsc(k === "name");
    }
  }

  const sorted = [...items].sort((a, b) => {
    let d: number;
    if (sortKey === "name") d = a.name.localeCompare(b.name);
    else d = (a[sortKey] ?? -Infinity) - (b[sortKey] ?? -Infinity);
    return asc ? d : -d;
  });

  async function remove(slug: string) {
    setItems((prev) => prev.filter((i) => i.slug !== slug));
    await fetch("/api/watchlist", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
  }

  const Th = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={`px-4 py-3 font-medium ${right ? "text-right" : "text-left"}`}>
      <button onClick={() => sortBy(k)} className="inline-flex items-center gap-1 hover:text-white">
        {label}
        {sortKey === k && (
          <Icon name={asc ? "caret-up" : "caret-down"} className="h-3 w-3 text-accent" />
        )}
      </button>
    </th>
  );

  if (items.length === 0) {
    return (
      <EmptyState
        frost="empty"
        title="Nothing on your radar yet"
        sub="Follow skins from their page with ☆ Follow, and Frost will keep watch for you."
      />
    );
  }

  return (
    <>
      {/* Mobile : cartes empilées */}
      <ul className="space-y-3 sm:hidden">
        {sorted.map((it) => (
          <li
            key={it.slug}
            className="rounded-2xl glass p-3"
            style={it.rarityColor ? { borderLeft: `3px solid ${it.rarityColor}` } : undefined}
          >
            <div className="flex items-center gap-3">
              <Link href={`/skin/${it.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded bg-black/40">
                  {it.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.imageUrl} alt="" className="max-h-10 max-w-14 object-contain" loading="lazy" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{it.name}</span>
                  <span className="block text-xs text-muted">{it.exterior}</span>
                </span>
              </Link>
              <button
                onClick={() => remove(it.slug)}
                className="shrink-0 p-1 text-muted hover:text-down"
                aria-label="Remove"
              >
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="font-display font-semibold text-white">{fmtPrice(it.price)}</span>
                <Change value={it.change24h} />
              </div>
              <Sparkline points={it.series} id={`${it.slug}-m`} width={110} height={36} />
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop : tableau */}
      <div className="hidden overflow-x-auto rounded-2xl glass sm:block">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase tracking-wide text-muted">
          <tr className="border-b border-line">
            <Th k="name" label="Skin" />
            <Th k="price" label="Price" right />
            <Th k="change24h" label="24h" right />
            <Th k="change7d" label="7d" right />
            <th className="px-4 py-3 text-right font-medium">Trend</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((it) => (
            <tr key={it.slug} className="border-b border-line/50 last:border-0">
              <td className="px-4 py-3">
                <Link
                  href={`/skin/${it.slug}`}
                  className="flex items-center gap-2 hover:text-white"
                  style={it.rarityColor ? { borderLeft: `3px solid ${it.rarityColor}`, paddingLeft: 8 } : undefined}
                >
                  <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded bg-black/40">
                    {it.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.imageUrl} alt="" className="max-h-8 max-w-11 object-contain" loading="lazy" />
                    ) : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{it.name}</span>
                    <span className="block text-xs text-muted">{it.exterior}</span>
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3 text-right font-semibold text-white">{fmtPrice(it.price)}</td>
              <td className="px-4 py-3 text-right">
                <Change value={it.change24h} />
              </td>
              <td className="px-4 py-3 text-right">
                <Change value={it.change7d} />
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end">
                  <Sparkline points={it.series} id={it.slug} />
                </div>
              </td>
              <td className="px-4 py-3 text-right">
                <button
                  onClick={() => remove(it.slug)}
                  className="text-muted transition-colors hover:text-down"
                  aria-label="Remove"
                >
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
