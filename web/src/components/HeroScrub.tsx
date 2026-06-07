"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FRAME_COUNT = 121;
const frameUrl = (i: number) => `/hero/frame_${String(i + 1).padStart(3, "0")}.webp`;

const LINE1 = ["Tradez", "les", "skins", "CS2"];
const LINE2 = ["comme", "des", "actifs."];

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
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

function Word({ children, accent }: { children: string; accent?: boolean }) {
  return (
    <span className="hero-word mr-[0.25em] inline-block overflow-hidden align-bottom">
      <span className={`inline-block ${accent ? "text-accent" : ""}`}>{children}</span>
    </span>
  );
}

export default function HeroScrub() {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ frame: 0 });
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useGSAP(
    () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const images: HTMLImageElement[] = [];
      let loaded = 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const render = () => {
        const idx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(stateRef.current.frame)));
        const img = images[idx];
        if (img && img.complete && img.naturalWidth) drawCover(ctx, img, canvas.width, canvas.height);
      };
      const resize = () => {
        canvas.width = Math.round(canvas.clientWidth * dpr);
        canvas.height = Math.round(canvas.clientHeight * dpr);
        render();
      };

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const start = () => {
        resize();
        setReady(true);
        ScrollTrigger.refresh();
        if (reduce) return;
        // Révélation du titre mot par mot.
        gsap.from(".hero-word > span", {
          yPercent: 120,
          duration: 1,
          stagger: 0.07,
          ease: "power4.out",
          delay: 0.1,
        });
        gsap.from(".hero-fade", {
          y: 24,
          opacity: 0,
          duration: 1,
          stagger: 0.1,
          ease: "power3.out",
          delay: 0.5,
        });
      };

      for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.onload = () => {
          loaded++;
          setProgress(Math.round((loaded / FRAME_COUNT) * 100));
          if (loaded === 1) render();
          if (loaded === FRAME_COUNT) start();
        };
        img.src = frameUrl(i);
        images.push(img);
      }
      window.addEventListener("resize", resize);

      if (!reduce) {
        gsap.to(stateRef.current, {
          frame: FRAME_COUNT - 1,
          ease: "none",
          snap: "frame",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.4 },
          onUpdate: render,
        });
        gsap.to(".hero-content", {
          opacity: 0,
          y: -60,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "40% top", scrub: true },
        });
      }

      return () => window.removeEventListener("resize", resize);
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative h-[300vh]">
      {/* Préchargeur */}
      <div
        className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink transition-opacity duration-700 ${
          ready ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div className="font-display text-sm uppercase tracking-[0.3em] text-muted">cschart.com</div>
        <div className="mt-6 font-display text-6xl font-bold tabular-nums text-white">{progress}%</div>
        <div className="mt-6 h-px w-56 overflow-hidden bg-white/10">
          <div
            className="h-full bg-purple-soft transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_42%,transparent,rgba(8,8,10,0.6))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" />

        <div className="hero-content absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="hero-fade mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-soft shadow-[0_0_10px_2px_rgba(182,162,255,0.7)]" />
            Données de marché en quasi temps réel
          </span>

          <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-7xl md:text-[5.75rem]">
            <span className="block">
              {LINE1.map((w) => (
                <Word key={w}>{w}</Word>
              ))}
            </span>
            <span className="block">
              {LINE2.map((w) => (
                <Word key={w} accent={w === "actifs."}>
                  {w}
                </Word>
              ))}
            </span>
          </h1>

          <p className="hero-fade mt-7 max-w-xl text-base text-muted sm:text-lg">
            Charts, indicateurs techniques et alertes pour analyser et trader les skins
            Counter-Strike comme tu trades les marchés.
          </p>

          <div className="hero-fade mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/markets"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
            >
              Explorer les marchés
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-line bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-purple-soft/60"
            >
              Voir les offres
            </Link>
          </div>

          <div className="hero-fade mt-14 flex flex-col items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted">
            défile
            <span className="h-9 w-5 rounded-full border border-line p-1">
              <span className="mx-auto block h-2 w-1 animate-bounce rounded-full bg-purple-soft" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
