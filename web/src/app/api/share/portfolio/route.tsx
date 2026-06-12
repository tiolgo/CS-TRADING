import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Carte P&L partageable (1200×630) : la boucle virale native du milieu.
 * GET ?value=4210&pnl=128&pct=3.1
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const value = Number(sp.get("value")) || 0;
  const pnl = sp.get("pnl") != null ? Number(sp.get("pnl")) : null;
  const pct = sp.get("pct") != null ? Number(sp.get("pct")) : null;
  const up = (pnl ?? 0) >= 0;

  const fmt = (v: number) =>
    `$${v.toLocaleString("en-US", v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #060608 0%, #101014 100%)",
          color: "#f4f4f6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${SITE_URL}/yeti/frost-avatar-256.png`} width={64} height={64} alt="" />
            <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1 }}>cschart</span>
          </div>
          <span style={{ fontSize: 24, color: "#9a9aa6" }}>CS2 skin portfolio</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <span style={{ fontSize: 28, color: "#9a9aa6", textTransform: "uppercase", letterSpacing: 4 }}>
            Portfolio value
          </span>
          <span style={{ fontSize: 110, fontWeight: 800, letterSpacing: -3 }}>{fmt(value)}</span>
          {pnl != null && (
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span
                style={{
                  display: "flex",
                  padding: "10px 24px",
                  borderRadius: 999,
                  fontSize: 36,
                  fontWeight: 700,
                  background: up ? "rgba(22,199,132,0.15)" : "rgba(234,57,67,0.15)",
                  color: up ? "#16c784" : "#ea3943",
                }}
              >
                {up ? "▲" : "▼"} {up ? "+" : "−"}
                {fmt(Math.abs(pnl))}
                {pct != null ? ` (${up ? "+" : ""}${pct.toFixed(1)}%)` : ""}
              </span>
              <span style={{ fontSize: 28, color: "#9a9aa6" }}>all-time P&L</span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 26, color: "#9a9aa6" }}>Track yours, free</span>
          <span style={{ fontSize: 30, fontWeight: 700, color: "#d4af37" }}>cschart.com</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
