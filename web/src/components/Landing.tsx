"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import HeroScrub from "./HeroScrub";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STATS = [
  { value: "11 000+", label: "skins suivis" },
  { value: "3", label: "sources de prix" },
  { value: "4", label: "indicateurs techniques" },
  { value: "~5 min", label: "fraîcheur des données" },
];

const FEATURES = [
  {
    title: "Charts en temps réel",
    desc: "Bougies OHLC 5m / 1h / 1d construites depuis les prix de marché, poussées en direct sur tes graphiques ouverts.",
    accent: "purple" as const,
    wide: true,
    icon: (
      <path d="M3 3v18h18M7 14l3-4 3 3 4-6" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: "Indicateurs techniques",
    desc: "SMA, Bollinger Bands, RSI et Stochastique — réglables, comme une vraie plateforme de trading.",
    accent: "gold" as const,
    icon: (
      <path d="M4 18c3 0 3-10 6-10s3 6 6 6 3-4 4-4" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: "Catalogue complet",
    desc: "Plus de 11 000 skins avec vignettes, raretés et collections. Recherche et filtres instantanés.",
    accent: "gold" as const,
    icon: (
      <path d="M4 7h16M4 12h16M4 17h10" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    ),
  },
  {
    title: "Alertes de prix",
    desc: "Sois notifié dès qu'un skin franchit ton seuil. Pose tes alertes et laisse la plateforme veiller.",
    accent: "purple" as const,
    icon: (
      <path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6m4 9a2 2 0 004 0" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
];

const TIERS = [
  {
    name: "Gratuit",
    price: "0 €",
    tagline: "",
    highlight: false,
    features: ["Charts après inscription", "Catalogue + recherche", "Indicateur SMA"],
  },
  {
    name: "Tier 1 · Pro",
    price: "9 €",
    tagline: "/ mois",
    highlight: true,
    features: ["Tous les indicateurs", "Historique étendu", "Watchlists multiples"],
  },
  {
    name: "Tier 2 · Trader",
    price: "19 €",
    tagline: "/ mois",
    highlight: false,
    features: ["Alertes de prix", "Sources avancées (CSFloat)", "Accès anticipé"],
  },
];

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => {
          gsap.from(el, {
            y: 40,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });
        gsap.from(".feature-card", {
          y: 50,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: { trigger: ".features-grid", start: "top 80%" },
        });
        gsap.from(".tier-card", {
          y: 50,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: { trigger: ".pricing-grid", start: "top 82%" },
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative">
      <HeroScrub />

      {/* STATS */}
      <section className="border-y border-line bg-white/[0.015]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="reveal px-6 py-8 text-center">
              <div className="font-display text-3xl font-bold text-gradient-gold">{s.value}</div>
              <div className="mt-1 text-sm text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-6 py-28">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            La plateforme
          </span>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Une plateforme de <span className="text-gradient-purple">données</span>,
            <br className="hidden sm:block" /> pas une marketplace.
          </h2>
          <p className="mt-4 text-muted">
            Tout pour analyser le marché des skins comme un actif financier.
          </p>
        </div>

        <div className="features-grid mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className={`feature-card group relative overflow-hidden rounded-2xl glass p-7 transition-all duration-300 hover:-translate-y-1 ${
                f.wide ? "lg:col-span-2" : ""
              }`}
            >
              <div
                className={`absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl transition-opacity duration-300 group-hover:opacity-100 ${
                  f.accent === "gold" ? "bg-gold/15 opacity-60" : "bg-purple/20 opacity-60"
                }`}
              />
              <div
                className={`relative mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-line ${
                  f.accent === "gold" ? "text-gold" : "text-purple-soft"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor">
                  {f.icon}
                </svg>
              </div>
              <h3 className="relative font-display text-xl font-semibold">{f.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* PRICING (teaser) */}
      <section id="pricing" className="border-t border-line py-28">
        <div className="mx-auto max-w-6xl px-6">
          <div className="reveal mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Abonnements
            </span>
            <h2 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Des offres simples
            </h2>
            <p className="mt-4 text-muted">
              Les charts gratuites sur inscription. Les options avancées en payant.
            </p>
          </div>

          <div className="pricing-grid mt-14 grid items-start gap-5 sm:grid-cols-3">
            {TIERS.map((t) => (
              <div
                key={t.name}
                className={`tier-card relative rounded-2xl p-7 ${
                  t.highlight ? "glass glow-purple" : "glass"
                }`}
              >
                {t.highlight && (
                  <div className="absolute -top-3 left-7 rounded-full bg-purple px-3 py-0.5 text-xs font-semibold text-white">
                    Populaire
                  </div>
                )}
                <h3 className="font-display text-lg font-bold">{t.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-bold">{t.price}</span>
                  <span className="text-sm text-muted">{t.tagline}</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
                  {t.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span className={t.highlight ? "text-purple-soft" : "text-gold"}>✓</span>
                      {feat}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/pricing"
                  className={`mt-7 block rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-all ${
                    t.highlight
                      ? "bg-gold text-ink hover:bg-gold-soft"
                      : "border border-line text-white hover:border-gold/50"
                  }`}
                >
                  Choisir
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="reveal mx-auto max-w-4xl px-6 pb-28 text-center">
        <div className="relative overflow-hidden rounded-3xl glass p-12">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_120%_at_50%_0%,rgba(139,92,246,0.18),transparent)]" />
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Prêt à trader les skins comme un pro ?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Inscris-toi gratuitement et ouvre ta première chart en quelques secondes.
          </p>
          <Link
            href="/markets"
            className="mt-7 inline-block rounded-full bg-gold px-7 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03] hover:bg-gold-soft"
          >
            Explorer les marchés →
          </Link>
        </div>
      </section>

      <footer className="border-t border-line px-6 py-10 text-center text-xs text-muted">
        <span className="font-display font-semibold text-zinc-300">cschart.com</span> — plateforme
        d&apos;analyse. Non affilié à Valve / Steam. Les prix sont des données de marché tierces.
      </footer>
    </div>
  );
}
