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
    desc: "Des bougies OHLC en 5 minutes, 1 heure et 1 jour, construites depuis les prix de marché et poussées en direct sur tes graphiques ouverts.",
    wide: true,
    icon: (
      <path d="M3 3v18h18M7 14l3-4 3 3 4-6" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    title: "Indicateurs techniques",
    desc: "SMA, Bollinger Bands, RSI et Stochastique. Réglables, comme sur une vraie plateforme de trading.",
    icon: <path d="M4 18c3 0 3-10 6-10s3 6 6 6 3-4 4-4" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  },
  {
    title: "Catalogue complet",
    desc: "Plus de 11 000 skins avec vignettes, raretés et collections. Recherche et filtres instantanés.",
    icon: <path d="M4 7h16M4 12h16M4 17h10" strokeWidth="1.6" fill="none" strokeLinecap="round" />,
  },
  {
    title: "Alertes de prix",
    desc: "Sois notifié dès qu'un skin franchit ton seuil. Pose tes alertes et laisse la plateforme veiller pour toi.",
    icon: <path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6m4 9a2 2 0 004 0" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  },
];

const TIERS = [
  { name: "Gratuit", price: "0 €", tagline: "", highlight: false, features: ["Charts après inscription", "Catalogue et recherche", "Indicateur SMA"] },
  { name: "Pro", price: "9 €", tagline: "/ mois", highlight: true, features: ["Tous les indicateurs", "Historique étendu", "Watchlists multiples"] },
  { name: "Trader", price: "19 €", tagline: "/ mois", highlight: false, features: ["Alertes de prix", "Sources avancées", "Accès anticipé"] },
];

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => {
        gsap.from(el, {
          y: 48,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%" },
        });
      });
      gsap.from(".feature-card", {
        y: 56,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: { trigger: ".features-grid", start: "top 80%" },
      });
      gsap.from(".tier-card", {
        y: 56,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: "power3.out",
        scrollTrigger: { trigger: ".pricing-grid", start: "top 84%" },
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative">
      <HeroScrub />

      {/* STATS */}
      <section className="border-y border-line bg-white/[0.012]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="reveal px-6 py-10 text-center">
              <div className="font-display text-4xl font-bold text-gradient">{s.value}</div>
              <div className="mt-1.5 text-sm text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-6 py-32">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
            La plateforme
          </span>
          <h2 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Une plateforme de <span className="text-gradient">données</span>,
            <br className="hidden sm:block" /> pas une marketplace.
          </h2>
          <p className="mt-5 text-lg text-muted">
            Tout pour analyser le marché des skins comme un actif financier.
          </p>
        </div>

        <div className="features-grid mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className={`feature-card group relative overflow-hidden rounded-3xl glass p-8 transition-transform duration-300 hover:-translate-y-1.5 ${
                f.wide ? "lg:col-span-2" : ""
              }`}
            >
              <div className="absolute -right-20 -top-20 h-44 w-44 rounded-full bg-purple/20 blur-3xl opacity-50 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="relative mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-line text-purple-soft">
                <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor">
                  {f.icon}
                </svg>
              </div>
              <h3 className="relative font-display text-2xl font-semibold">{f.title}</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-muted">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-line py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="reveal mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Abonnements
            </span>
            <h2 className="mt-5 font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Des offres simples
            </h2>
            <p className="mt-5 text-lg text-muted">
              Les charts sont gratuites sur inscription. Les options avancées en payant.
            </p>
          </div>

          <div className="pricing-grid mt-16 grid items-start gap-5 sm:grid-cols-3">
            {TIERS.map((t) => (
              <div
                key={t.name}
                className={`tier-card relative rounded-3xl p-8 ${t.highlight ? "glass glow-purple" : "glass"}`}
              >
                {t.highlight && (
                  <div className="absolute -top-3 left-8 rounded-full bg-purple px-3 py-0.5 text-xs font-semibold text-white">
                    Populaire
                  </div>
                )}
                <h3 className="font-display text-lg font-bold">{t.name}</h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-bold">{t.price}</span>
                  <span className="text-sm text-muted">{t.tagline}</span>
                </div>
                <ul className="mt-7 space-y-3 text-sm text-zinc-300">
                  {t.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span className="text-accent">✓</span>
                      {feat}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/pricing"
                  className={`mt-8 block rounded-full px-4 py-2.5 text-center text-sm font-semibold transition-all ${
                    t.highlight ? "bg-white text-ink hover:scale-[1.02]" : "border border-line text-white hover:border-purple-soft/60"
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
      <section className="reveal mx-auto max-w-4xl px-6 pb-32 text-center">
        <div className="relative overflow-hidden rounded-[2rem] glass p-14">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_120%_at_50%_0%,rgba(139,92,246,0.2),transparent)]" />
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Prêt à trader les skins comme un pro ?
          </h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-muted">
            Inscris-toi gratuitement et ouvre ta première chart en quelques secondes.
          </p>
          <Link
            href="/markets"
            className="mt-8 inline-block rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
          >
            Explorer les marchés
          </Link>
        </div>
      </section>

      <footer className="border-t border-line px-6 py-10 text-center text-xs text-muted">
        <span className="font-display font-semibold text-zinc-300">cschart.com</span>. Plateforme
        d&apos;analyse, non affiliée à Valve ou Steam. Les prix sont des données de marché tierces.
      </footer>
    </div>
  );
}
