"use client";

import { useState } from "react";
import { Icon } from "./Icon";

/**
 * Affiche les filtres /marchés en ligne sur desktop, et dans un panneau coulissant
 * (bottom sheet) déclenché par un bouton sur mobile.
 */
export default function FilterSheet({
  children,
  activeCount,
}: {
  children: React.ReactNode;
  activeCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile : bouton d'ouverture */}
      <button
        onClick={() => setOpen(true)}
        className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-white/5 px-4 py-3 text-sm font-medium text-white sm:hidden"
      >
        <Icon name="grid" className="h-4 w-4 text-muted" />
        Filtres
        {activeCount > 0 && (
          <span className="rounded-full bg-white px-1.5 text-xs font-semibold text-ink">{activeCount}</span>
        )}
      </button>

      {/* Desktop : filtres en ligne */}
      <div className="hidden sm:block">{children}</div>

      {/* Mobile : bottom sheet */}
      {open && (
        <div className="fixed inset-0 z-[60] sm:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-line bg-ink p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-lg font-semibold">Filtres</span>
              <button onClick={() => setOpen(false)} aria-label="Fermer" className="text-muted hover:text-white">
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
