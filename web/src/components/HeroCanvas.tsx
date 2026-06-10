"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// Three.js / R3F sont client-only : chargés sans SSR.
const KarambitHero = dynamic(() => import("./KarambitHero"), { ssr: false });

/**
 * Garde-fou perf : on ne monte la scène 3D que si elle est visible (libère le GPU
 * au scroll) et on la coupe si l'appareil demande à économiser (reduced-motion / data saver).
 */
export default function HeroCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (reduce || nav.connection?.saveData) {
      setAllowed(false);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {allowed && inView && <KarambitHero />}
    </div>
  );
}
