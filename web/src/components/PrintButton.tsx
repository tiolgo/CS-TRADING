"use client";

/** Export PDF natif du navigateur (Ctrl+P) — zéro dépendance, rendu print dédié. */
export default function PrintButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="print-hide rounded-full border border-line px-5 py-2 text-sm font-semibold text-white transition-colors hover:border-white/40"
    >
      {label} ↓
    </button>
  );
}
