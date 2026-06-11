"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import type { Tier } from "@/lib/tier";

type Plan = {
  id: Tier;
  name: string;
  blurb: string;
  price: string;
  origPrice?: string;
  tagline: string;
  sub?: string;
  save?: string;
  features: string[];
  paid: boolean;
  highlight?: boolean;
  accent: string;
};

// Les deux offres payantes débloquent EXACTEMENT la même chose : seul le prix/engagement diffère.
const FULL_FEATURES = [
  "Everything in Free, plus:",
  "All technical indicators",
  "Fullscreen terminal + drawing tools",
  "Unlimited portfolio + P&L",
  "Price & % alerts (Discord / Telegram)",
  "Float & pattern data (coming soon)",
  "Multi-market arbitrage (coming soon)",
  "Early access to new features",
];

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    blurb: "Best for getting started",
    price: "$0",
    tagline: "",
    paid: false,
    accent: "#9a9aa6",
    features: ["Full catalog + search", "Indices & market dashboard", "Charts + SMA indicator", "1 watchlist"],
  },
  {
    id: "tier1",
    name: "Monthly",
    blurb: "Everything unlocked",
    price: "$9.99",
    origPrice: "$20",
    tagline: "/ mo",
    sub: "Founding price — locked in forever",
    save: "Save 50%",
    paid: true,
    highlight: true,
    accent: "#a855f7",
    features: FULL_FEATURES,
  },
  {
    id: "tier2",
    name: "Lifetime",
    blurb: "Founders deal — limited seats",
    price: "$199",
    tagline: "one-time",
    sub: "Pay once, never again",
    paid: true,
    accent: "#f5b945",
    features: [
      "Everything unlocked, forever",
      "All future features included",
      "Founders badge",
      "Priority support",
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
  const [idx, setIdx] = useState(() => Math.max(0, PLANS.findIndex((p) => p.highlight)));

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

  function PlanCard({ p }: { p: Plan }) {
    const isCurrent = currentTier === p.id;
    return (
      <div
        className={`relative flex h-full flex-col overflow-hidden rounded-2xl p-7 ${p.highlight ? "glass glow-purple" : "glass"}`}
        style={{ borderTop: `2px solid ${p.accent}` }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-25"
          style={{ background: `radial-gradient(60% 100% at 50% 0%, ${p.accent}, transparent 70%)` }}
        />
        <div className="flex items-center gap-2.5">
          <h3 className="font-display text-lg font-bold" style={{ color: p.accent }}>
            {p.name}
          </h3>
          {p.highlight && (
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink">
              Most popular
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-muted">{p.blurb}</p>

        <div className="mt-4 flex items-baseline gap-1.5">
          {p.origPrice && <span className="text-lg text-muted line-through">{p.origPrice}</span>}
          <span className="font-display text-4xl font-bold">{p.price}</span>
          <span className="text-sm text-muted">{p.tagline}</span>
          {p.save && (
            <span className="ml-1 rounded-full bg-up/15 px-2 py-0.5 text-xs font-semibold text-up">{p.save}</span>
          )}
        </div>
        <p className="mt-1 h-4 text-xs text-muted">{p.sub ?? ""}</p>

        <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
          {p.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5">
              <span style={{ color: p.accent }}>✓</span>
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-7">
          {isCurrent ? (
            <div className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-center text-sm font-semibold text-emerald-300">
              Current plan
            </div>
          ) : p.paid ? (
            <>
              <button
                onClick={() => choose(p.id as "tier1" | "tier2")}
                disabled={busy != null}
                className={`block w-full rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-all disabled:opacity-50 ${
                  p.highlight ? "bg-white text-ink hover:bg-white/90" : "border border-line text-white hover:border-white/40"
                }`}
              >
                {busy === p.id ? "…" : p.id === "tier2" ? "Become a founder" : "Get full access"}
              </button>
              <p className="mt-2 text-center text-xs text-muted">
                {p.id === "tier2" ? "One-time payment — no subscription" : "Cancel anytime"}
              </p>
            </>
          ) : (
            <div className="px-4 py-2.5 text-center text-sm text-muted">Base plan</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {err && <p className="mb-4 text-center text-sm text-down">{err}</p>}

      {/* Desktop : grille 3 colonnes */}
      <div className="hidden items-stretch gap-5 sm:grid sm:grid-cols-3">
        {PLANS.map((p) => (
          <PlanCard key={p.id} p={p} />
        ))}
      </div>

      {/* Mobile : carrousel un plan à la fois */}
      <div className="sm:hidden">
        <PlanCard p={PLANS[idx]} />
        <div className="mt-5 flex items-center justify-center gap-5">
          <button
            onClick={() => setIdx((i) => (i - 1 + PLANS.length) % PLANS.length)}
            aria-label="Previous plan"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-white active:scale-95"
          >
            <Icon name="chevron-left" className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            {PLANS.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setIdx(i)}
                aria-label={`Go to ${p.name}`}
                className="h-2 rounded-full transition-all"
                style={{ width: i === idx ? 22 : 8, background: i === idx ? p.accent : "rgba(255,255,255,0.25)" }}
              />
            ))}
          </div>
          <button
            onClick={() => setIdx((i) => (i + 1) % PLANS.length)}
            aria-label="Next plan"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-white active:scale-95"
          >
            <Icon name="chevron-right" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
