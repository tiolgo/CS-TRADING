"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// Three.js / R3F sont client-only : chargés sans SSR.
const KarambitHero = dynamic(() => import("./KarambitHero"), { ssr: false });

/** Perf : on ne monte la scène 3D que lorsqu'elle est visible (libère le GPU au scroll). */
export default function HeroCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "150px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {inView && <KarambitHero />}
    </div>
  );
}
