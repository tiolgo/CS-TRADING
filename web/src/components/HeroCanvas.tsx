"use client";

import dynamic from "next/dynamic";

// Three.js / R3F sont client-only : chargés sans SSR.
const KarambitHero = dynamic(() => import("./KarambitHero"), { ssr: false });

export default function HeroCanvas() {
  return <KarambitHero />;
}
