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
    features: [
      "Catalogue complet + recherche",
      "Indices & dashboard de marché",
      "Charts + indicateur SMA",
      "1 watchlist",
    ],
  },
  {
    id: "tier1",
    name: "Pro",
    price: "12 €",
    tagline: "/ mois",
    paid: true,
    highlight: true,
    features: [
      "Tous les indicateurs techniques",
      "Terminal plein écran + outils de dessin",
      "Portfolio illimité + P&L",
      "Watchlist enrichie",
      "Historique étendu",
    ],
  },
  {
    id: "tier2",
    name: "Trader",
    price: "29 €",
    tagline: "/ mois",
    paid: true,
    features: [
      "Tout le plan Pro, plus :",
      "Alertes prix & % (Discord/Telegram)",
      "Données float & pattern (à venir)",
      "Arbitrage multi-marchés (à venir)",
      "Accès anticipé aux nouveautés",
    ],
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
      {err && <p className="mb-4 text-center text-sm text-red-400">{err}</p>}
      <div className="grid items-start gap-5 sm:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = currentTier === p.id;
          return (
            <div
              key={p.id}
              className={`relative rounded-2xl p-7 ${p.highlight ? "glass glow-purple" : "glass"}`}
            >
              {p.highlight && (
                <div className="absolute -top-3 left-7 rounded-full bg-purple px-3 py-0.5 text-xs font-semibold text-white">
                  Populaire
                </div>
              )}
              <h3 className="font-display text-lg font-bold">{p.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-display text-4xl font-bold">{p.price}</span>
                <span className="text-sm text-muted">{p.tagline}</span>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <span className={p.highlight ? "text-purple-soft" : "text-accent"}>✓</span>
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <div className="mt-7 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-center text-sm font-semibold text-emerald-300">
                  Plan actuel
                </div>
              ) : p.paid ? (
                <button
                  onClick={() => choose(p.id as "tier1" | "tier2")}
                  disabled={busy != null}
                  className={`mt-7 block w-full rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-all disabled:opacity-50 ${
                    p.highlight
                      ? "bg-white text-ink hover:bg-white/90"
                      : "border border-line text-white hover:border-purple/50"
                  }`}
                >
                  {busy === p.id ? "…" : "Choisir"}
                </button>
              ) : (
                <div className="mt-7 px-4 py-2.5 text-center text-sm text-muted">Offre de base</div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
