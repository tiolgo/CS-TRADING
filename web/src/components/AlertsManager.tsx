"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { alertDesc, type PriceAlert } from "./AlertPanel";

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

  if (alerts == null) return <p className="text-muted">Loading…</p>;
  if (alerts.length === 0)
    return (
      <p className="text-muted">
        No alerts yet. Create one from a skin&apos;s page (the “Price alerts” section).
      </p>
    );

  return (
    <ul className="space-y-2">
      {alerts.map((a) => (
        <li
          key={a.id}
          className="flex flex-wrap items-center gap-3 rounded-lg glass px-4 py-3 text-sm"
        >
          <Link href={`/skin/${a.skinSlug}`} className="font-medium text-white hover:text-accent">
            {a.skinName ?? a.skinSlug}
          </Link>
          <span className="text-zinc-300">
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
  );
}
