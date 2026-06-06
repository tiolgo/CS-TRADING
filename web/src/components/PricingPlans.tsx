"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Tier } from "@/lib/tier";

type Plan = {
  id: Tier;
  name: string;
  price: string;
  tagline: string;
  features: string[];
  paid: boolean;
  highlight?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Gratuit",
    price: "0 €",
    tagline: "",
    paid: false,
    features: ["Charts après inscription", "Catalogue complet + recherche", "Indicateur SMA"],
  },
  {
    id: "tier1",
    name: "Tier 1 · Pro",
    price: "9 €",
    tagline: "/ mois",
    paid: true,
    highlight: true,
    features: ["Tout le Gratuit", "Tous les indicateurs", "Historique étendu", "Watchlists multiples"],
  },
  {
    id: "tier2",
    name: "Tier 2 · Trader",
    price: "19 €",
    tagline: "/ mois",
    paid: true,
    features: ["Tout le Pro", "Alertes de prix", "Sources avancées (CSFloat)", "Accès anticipé"],
  },
];

export default function PricingPlans({
  currentTier,
  loggedIn,
  stripeReady,
}: {
  currentTier: Tier;
  loggedIn: boolean;
  stripeReady: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function choose(tier: "tier1" | "tier2") {
    setErr(null);
    if (!loggedIn) {
      router.push("/login");
      return;
    }
    if (!stripeReady) {
      setErr("Stripe n'est pas encore configuré (voir context.md §Stripe).");
      return;
    }
    setBusy(tier);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const d = await res.json();
      if (d.url) window.location.href = d.url;
      else {
        setErr(d.error ?? "Erreur");
        setBusy(null);
      }
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      {err && <p className="mb-4 text-sm text-red-400">{err}</p>}
      <div className="grid items-start gap-6 sm:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = currentTier === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-6 ${
                p.highlight
                  ? "border-amber-500 bg-zinc-900 shadow-lg shadow-amber-500/10"
                  : "border-zinc-800 bg-zinc-900"
              }`}
            >
              {p.highlight && (
                <div className="mb-3 inline-block rounded-full bg-amber-500 px-3 py-0.5 text-xs font-semibold text-black">
                  Populaire
                </div>
              )}
              <h3 className="text-xl font-bold">{p.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-bold">{p.price}</span>
                <span className="text-sm text-zinc-500">{p.tagline}</span>
              </div>
              <ul className="mt-5 space-y-2 text-sm text-zinc-300">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span className="text-amber-400">✓</span>
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="mt-6 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-center text-sm font-semibold text-emerald-300">
                  Plan actuel
                </div>
              ) : p.paid ? (
                <button
                  onClick={() => choose(p.id as "tier1" | "tier2")}
                  disabled={busy != null}
                  className={`mt-6 block w-full rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-colors disabled:opacity-50 ${
                    p.highlight
                      ? "bg-amber-500 text-black hover:bg-amber-400"
                      : "border border-zinc-600 text-zinc-200 hover:border-amber-500"
                  }`}
                >
                  {busy === p.id ? "…" : "Choisir"}
                </button>
              ) : (
                <div className="mt-6 px-4 py-2.5 text-center text-sm text-zinc-500">Offre de base</div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
