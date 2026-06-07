"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Rafraîchit les données serveur (top 5) périodiquement, sans recharger la page. */
export default function HomeAutoRefresh({ intervalMs = 60000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
