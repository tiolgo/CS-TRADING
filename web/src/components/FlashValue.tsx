"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fait flasher son contenu en vert/rouge quand `value` change entre deux
 * rendus (l'auto-refresh du dashboard). Feuille cliente : l'état survit
 * aux rafraîchissements des Server Components.
 */
export default function FlashValue({
  value,
  children,
  className = "",
}: {
  value: number;
  children: React.ReactNode;
  className?: string;
}) {
  const prev = useRef(value);
  const [flash, setFlash] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (prev.current !== value) {
      setFlash(value > prev.current ? "up" : "down");
      prev.current = value;
      const t = setTimeout(() => setFlash(null), 1200);
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span className={`${className} ${flash === "up" ? "flash-up" : flash === "down" ? "flash-down" : ""}`}>
      {children}
    </span>
  );
}
