"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PriceAlert } from "./AlertPanel";

/** Liste + gestion de TOUTES les alertes de l'utilisateur (page /alerts). */
export default function AlertsManager() {
  const [alerts, setAlerts] = useState<PriceAlert[] | null>(null);

  async function load() {
    const r = await fetch("/api/alerts", { cache: "no-store" });
    setAlerts(r.ok ? (await r.json()).alerts : []);
  }
  useEffect(() => {
    load();
  }, []);

  async function act(method: "DELETE" | "PATCH", body: object) {
    await fetch("/api/alerts", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
  }

  if (alerts == null) return <p className="text-zinc-500">Chargement…</p>;
  if (alerts.length === 0)
    return (
      <p className="text-zinc-400">
        Aucune alerte. Crée-en depuis la page d&apos;un skin (section « Alertes de prix »).
      </p>
    );

  return (
    <ul className="space-y-2">
      {alerts.map((a) => (
        <li
          key={a.id}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm"
        >
          <Link href={`/skin/${a.skinSlug}`} className="font-medium text-zinc-100 hover:text-amber-400">
            {a.skinName ?? a.skinSlug}
          </Link>
          <span className="text-zinc-300">
            {a.source} {a.comparator === "above" ? "≥" : "≤"} {a.threshold.toFixed(2)} $
          </span>
          {a.active ? (
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">actif</span>
          ) : (
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">
              déclenchée{a.lastTriggeredAt ? ` le ${new Date(a.lastTriggeredAt).toLocaleString("fr-FR")}` : ""}
            </span>
          )}
          <div className="ml-auto flex gap-3 text-xs">
            {!a.active && (
              <button onClick={() => act("PATCH", { id: a.id, active: true })} className="text-amber-400 hover:underline">
                Réarmer
              </button>
            )}
            <button onClick={() => act("DELETE", { id: a.id })} className="text-zinc-500 hover:text-red-400">
              Supprimer
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
