"use client";

import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FRAME_COUNT = 121;
const frameUrl = (i: number) => `/hero/frame_${String(i + 1).padStart(3, "0")}.webp`;

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
) {
  const ir = img.width / img.height;
  const cr = w / h;
  let dw: number, dh: number, dx: number, dy: number;
  if (cr > ir) {
    dw = w;
    dh = w / ir;
    dx = 0;
    dy = (h - dh) / 2;
  } else {
    dh = h;
    dw = h * ir;
    dy = 0;
    dx = (w - dw) / 2;
  }
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, dx, dy, dw, dh);
}

/** Hero plein écran : séquence d'images scrubbée au scroll (canvas) + overlay. */
export default function HeroScrub() {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const stateRef = useRef({ frame: 0 });

  useGSAP(
    () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Préchargement des frames.
      const images: HTMLImageElement[] = [];
      for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.src = frameUrl(i);
        images.push(img);
      }
      imagesRef.current = images;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const resize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        render();
      };
      const render = () => {
        const idx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(stateRef.current.frame)));
        const img = images[idx];
        if (img && img.complete && img.naturalWidth) {
          drawCover(ctx, img, canvas.width, canvas.height);
        }
      };

      if (images[0].complete && images[0].naturalWidth) {
        resize();
      } else {
        images[0].onload = () => {
          resize();
          ScrollTrigger.refresh();
        };
      }
      window.addEventListener("resize", resize);

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(stateRef.current, {
          frame: FRAME_COUNT - 1,
          ease: "none",
          snap: "frame",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.4,
          },
          onUpdate: render,
        });

        // Reveal du texte au chargement.
        gsap.from(".hero-rise", {
          y: 32,
          opacity: 0,
          duration: 1,
          stagger: 0.12,
          ease: "power3.out",
        });
        // Disparition de l'overlay quand on scrolle dans le hero.
        gsap.to(".hero-overlay", {
          opacity: 0,
          y: -40,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "38% top",
            scrub: true,
          },
        });
      });

      return () => window.removeEventListener("resize", resize);
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative h-[300vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Scrims pour la lisibilité du texte */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_40%,transparent,rgba(8,8,10,0.55))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />

        {/* Overlay texte */}
        <div className="hero-overlay absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="hero-rise mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_8px_2px_rgba(212,175,55,0.7)]" />
            Données de marché en quasi temps réel
          </span>

          <h1 className="hero-rise font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl md:text-[5.5rem]">
            Les skins CS2,
            <br />
            comme des <span className="text-gradient-gold">actifs</span>.
          </h1>

          <p className="hero-rise mt-6 max-w-xl text-base text-muted sm:text-lg">
            Charts, indicateurs techniques et alertes — pour analyser et trader les skins
            Counter-Strike comme tu trades les marchés.
          </p>

          <div className="hero-rise mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/markets"
              className="rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03] hover:bg-gold-soft"
            >
              Explorer les marchés →
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-line bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-purple-soft/60"
            >
              Voir les offres
            </Link>
          </div>

          <div className="hero-rise mt-14 flex flex-col items-center gap-2 text-xs text-muted">
            <span>défile</span>
            <span className="h-9 w-5 rounded-full border border-line p-1">
              <span className="mx-auto block h-2 w-1 animate-bounce rounded-full bg-gold" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
