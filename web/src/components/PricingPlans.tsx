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
    name: "Free",
    price: "$0",
    tagline: "",
    paid: false,
    features: [
      "Full catalog + search",
      "Indices & market dashboard",
      "Charts + SMA indicator",
      "1 watchlist",
    ],
  },
  {
    id: "tier1",
    name: "Pro",
    price: "$12",
    tagline: "/ mo",
    paid: true,
    highlight: true,
    features: [
      "All technical indicators",
      "Fullscreen terminal + drawing tools",
      "Unlimited portfolio + P&L",
      "Enhanced watchlist",
      "Extended history",
    ],
  },
  {
    id: "tier2",
    name: "Trader",
    price: "$29",
    tagline: "/ mo",
    paid: true,
    features: [
      "Everything in Pro, plus:",
      "Price & % alerts (Discord/Telegram)",
      "Float & pattern data (coming soon)",
      "Multi-market arbitrage (coming soon)",
      "Early access to new features",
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
      setErr("Stripe is not configured yet.");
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
        setErr(d.error ?? "Error");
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
                <div className="absolute -top-3 left-7 rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-ink">
                  Popular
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
                  Current plan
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
                  {busy === p.id ? "…" : "Choose"}
                </button>
              ) : (
                <div className="mt-7 px-4 py-2.5 text-center text-sm text-muted">Base plan</div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
