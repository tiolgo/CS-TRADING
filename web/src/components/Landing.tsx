"use client";

import { useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// 3D côté client uniquement (three a besoin du navigateur).
const GoldModel = dynamic(() => import("./GoldModel"), { ssr: false, loading: () => null });

const FEATURES = [
  {
    title: "Charts OHLC",
    desc: "Bougies 5m / 1h / 1d construites à partir des prix de marché, mises à jour en continu.",
  },
  {
    title: "Indicateurs techniques",
    desc: "SMA, Bollinger Bands, RSI et Stochastique — réglables, comme sur une plateforme de trading.",
  },
  {
    title: "Alertes de prix",
    desc: "Sois notifié dès qu'un skin franchit ton seuil. (Offre Tier 2.)",
  },
];

const TIERS = [
  {
    name: "Gratuit",
    price: "0 €",
    tagline: "Pour découvrir",
    highlight: false,
    features: ["Charts après inscription", "Catalogue complet + recherche", "Indicateur SMA"],
    cta: "Commencer",
  },
  {
    name: "Tier 1 · Pro",
    price: "9 €",
    tagline: "/ mois",
    highlight: true,
    features: ["Tout le Gratuit", "Tous les indicateurs", "Historique étendu", "Watchlists multiples"],
    cta: "Choisir Pro",
  },
  {
    name: "Tier 2 · Trader",
    price: "19 €",
    tagline: "/ mois",
    highlight: false,
    features: ["Tout le Pro", "Alertes de prix illimitées", "Options avancées", "Accès anticipé"],
    cta: "Choisir Trader",
  },
];

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Respecte prefers-reduced-motion : pas d'animation si l'utilisateur le demande.
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-line", {
          y: 40,
          opacity: 0,
          duration: 1,
          stagger: 0.15,
          ease: "power3.out",
        });
        gsap.to(".hero-content", {
          opacity: 0,
          y: -60,
          ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 55%", scrub: true },
        });
        gsap.from(".feature-card", {
          y: 60,
          opacity: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: { trigger: ".features", start: "top 80%" },
        });
        gsap.from(".tier-card", {
          y: 60,
          opacity: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: { trigger: ".pricing", start: "top 80%" },
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="bg-zinc-950 text-zinc-100">
      {/* HERO : section haute (200vh) avec canvas 3D en sticky => effet "épinglé" natif. */}
      <section className="hero relative h-[200vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <div className="absolute inset-0">
            <GoldModel />
          </div>
          <div className="hero-content relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
            <h1
              className="hero-line text-5xl font-bold leading-tight tracking-tight sm:text-7xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Les skins CS2,
              <br />
              <span className="text-amber-400">comme des actifs.</span>
            </h1>
            <p className="hero-line mt-6 max-w-xl text-lg text-zinc-300">
              Charts, indicateurs techniques et alertes — pour analyser et trader les skins
              Counter-Strike comme tu trades les marchés.
            </p>
            <div className="hero-line mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/markets"
                className="rounded-full bg-amber-500 px-6 py-3 font-semibold text-black transition-colors hover:bg-amber-400"
              >
                Explorer les marchés →
              </Link>
              <a
                href="#pricing"
                className="rounded-full border border-zinc-600 px-6 py-3 font-semibold text-zinc-200 transition-colors hover:border-amber-500"
              >
                Voir les offres
              </a>
            </div>
            <div className="hero-line mt-12 animate-bounce text-sm text-zinc-500">↓ scroll</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features border-t border-zinc-900 px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <h2
            className="mb-12 text-center text-3xl font-bold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Une plateforme de <span className="text-amber-400">données</span>, pas une marketplace.
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="feature-card rounded-xl border border-zinc-800 bg-zinc-900 p-6"
              >
                <h3 className="text-lg font-semibold text-amber-400">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="pricing border-t border-zinc-900 px-4 py-24">
        <div className="mx-auto max-w-5xl">
          <h2
            className="mb-3 text-center text-3xl font-bold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Des offres simples
          </h2>
          <p className="mb-12 text-center text-zinc-400">
            Les charts gratuites sur inscription. Les options avancées en payant.
          </p>
          <div className="grid items-start gap-6 sm:grid-cols-3">
            {TIERS.map((t) => (
              <div
                key={t.name}
                className={`tier-card rounded-2xl border p-6 ${
                  t.highlight
                    ? "border-amber-500 bg-zinc-900 shadow-lg shadow-amber-500/10"
                    : "border-zinc-800 bg-zinc-900"
                }`}
              >
                {t.highlight && (
                  <div className="mb-3 inline-block rounded-full bg-amber-500 px-3 py-0.5 text-xs font-semibold text-black">
                    Populaire
                  </div>
                )}
                <h3 className="text-xl font-bold">{t.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{t.price}</span>
                  <span className="text-sm text-zinc-500">{t.tagline}</span>
                </div>
                <ul className="mt-5 space-y-2 text-sm text-zinc-300">
                  {t.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <span className="text-amber-400">✓</span>
                      {feat}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/pricing"
                  className={`mt-6 block rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
                    t.highlight
                      ? "bg-amber-500 text-black hover:bg-amber-400"
                      : "border border-zinc-600 text-zinc-200 hover:border-amber-500"
                  }`}
                >
                  {t.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-900 px-4 py-10 text-center text-xs text-zinc-600">
        CS SkinCharts — plateforme d&apos;analyse. Non affilié à Valve / Steam. Les prix sont des
        données de marché tierces.
      </footer>
    </div>
  );
}
