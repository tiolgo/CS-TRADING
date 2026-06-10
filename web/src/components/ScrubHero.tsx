"use client";

import { useEffect, useRef } from "react";

const N = 121;
const src = (i: number) => `/hero/ak/frame_${String(i + 1).padStart(3, "0")}.webp`;

/**
 * Hero "scrubbing" : la vidéo (extraite en frames webp) défile au scroll.
 * Rendu sur <canvas> (fit cover), 1re frame affichée immédiatement, zéro WebGL.
 */
export default function ScrubHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const frameRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const imgs: HTMLImageElement[] = [];
    for (let i = 0; i < N; i++) {
      const im = new Image();
      im.src = src(i);
      imgs[i] = im;
    }
    imagesRef.current = imgs;

    const draw = (idx: number) => {
      const im = imgs[idx];
      if (!im || !im.complete || !im.naturalWidth) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      ctx.clearRect(0, 0, cw, ch);
      const ir = im.naturalWidth / im.naturalHeight;
      const cr = cw / ch;
      let dw: number;
      let dh: number;
      if (cr > ir) {
        dw = cw;
        dh = cw / ir;
      } else {
        dh = ch;
        dw = ch * ir;
      }
      ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      draw(frameRef.current);
    };

    const onScroll = () => {
      const progress = Math.min(Math.max(window.scrollY / (window.innerHeight * 0.85), 0), 1);
      const idx = Math.round(progress * (N - 1));
      if (idx !== frameRef.current) {
        frameRef.current = idx;
        requestAnimationFrame(() => draw(idx));
      }
    };

    // Première frame dès qu'elle est prête.
    const first = imgs[0];
    if (first.complete) draw(0);
    else first.onload = () => draw(0);

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" />;
}
