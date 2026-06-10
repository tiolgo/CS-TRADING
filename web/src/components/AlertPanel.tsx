"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { SourceId } from "@/lib/types";

export type Comparator = "above" | "below" | "pct_up" | "pct_down";

export type PriceAlert = {
  id: number;
  skinSlug: string;
  skinName?: string;
  source: SourceId;
  comparator: Comparator;
  threshold: number;
  refPrice?: number | null;
  active: boolean;
  lastTriggeredAt: string | null;
};

/** Libellé lisible d'une alerte selon son comparateur. */
export function alertDesc(a: Pick<PriceAlert, "comparator" | "threshold">): string {
  switch (a.comparator) {
    case "above":
      return `≥ ${a.threshold.toFixed(2)} $`;
    case "below":
      return `≤ ${a.threshold.toFixed(2)} $`;
    case "pct_up":
      return `▲ +${a.threshold}%`;
    case "pct_down":
      return `▼ −${a.threshold}%`;
  }
}

/** Panneau de gestion des alertes pour un skin (sur /skin/[slug]). */
export default function AlertPanel({
  slug,
  defaultPrice,
  canAlert,
}: {
  slug: string;
  defaultPrice?: number | null;
  canAlert: boolean;
}) {
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [source, setSource] = useState<SourceId>("steam");
  const [comparator, setComparator] = useState<Comparator>("above");
  const [threshold, setThreshold] = useState(defaultPrice != null ? String(defaultPrice) : "");
  const isPct = comparator === "pct_up" || comparator === "pct_down";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/alerts?slug=${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (r.ok) setAlerts((await r.json()).alerts);
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skinSlug: slug, source, comparator, threshold: Number(threshold) }),
    });
    if (res.ok) {
      setThreshold("");
      await load();
    } else {
      setErr((await res.json().catch(() => ({}))).error ?? "Erreur");
    }
    setBusy(false);
  }

  async function act(method: "DELETE" | "PATCH", body: object) {
    await fetch("/api/alerts", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
  }

  const sel =
    "rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-white focus:border-purple/50 focus:outline-none";

  return (
    <div className="mt-6 rounded-2xl glass p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Price alerts</h3>

      {!canAlert && (
        <div className="mb-3 rounded-lg border border-purple/30 bg-purple/10 p-3 text-sm text-purple-soft">
          Price alerts are available on the{" "}
          <Link href="/pricing" className="font-semibold underline">
            Trader
          </Link>{" "}
          plan.
        </div>
      )}

      <form
        onSubmit={create}
        className={`flex flex-wrap items-end gap-2 ${canAlert ? "" : "pointer-events-none opacity-40"}`}
      >
        <select value={source} onChange={(e) => setSource(e.target.value as SourceId)} className={sel}>
          <option value="steam">Steam</option>
          <option value="skinport">Skinport</option>
          <option value="csfloat">CSFloat</option>
        </select>
        <select value={comparator} onChange={(e) => setComparator(e.target.value as Comparator)} className={sel}>
          <option value="above">goes above ≥</option>
          <option value="below">goes below ≤</option>
          <option value="pct_up">rises by +%</option>
          <option value="pct_down">drops by −%</option>
        </select>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          placeholder={isPct ? "%" : "price ($)"}
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          className={`${sel} w-28`}
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-white px-4 py-1.5 text-sm font-semibold text-ink hover:bg-white/90 disabled:opacity-50"
        >
          Create
        </button>
        {err && <span className="text-sm text-down">{err}</span>}
      </form>

      <ul className="mt-4 space-y-2">
        {alerts.length === 0 && <li className="text-sm text-muted">No alerts on this skin.</li>}
        {alerts.map((a) => (
          <li
            key={a.id}
            className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-sm"
          >
            <span className="font-medium text-white">
              {a.source} {alertDesc(a)}
            </span>
            {a.active ? (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">active</span>
            ) : (
              <span className="rounded bg-purple/15 px-2 py-0.5 text-xs text-accent">
                triggered{a.lastTriggeredAt ? ` on ${new Date(a.lastTriggeredAt).toLocaleString("en-US")}` : ""}
              </span>
            )}
            <div className="ml-auto flex gap-3 text-xs">
              {!a.active && (
                <button onClick={() => act("PATCH", { id: a.id, active: true })} className="text-accent hover:underline">
                  Re-arm
                </button>
              )}
              <button onClick={() => act("DELETE", { id: a.id })} className="text-muted hover:text-down">
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
