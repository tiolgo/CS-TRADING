import { ImageResponse } from "next/og";
import { resolveSkin } from "@/lib/resolve";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Prix et graphique du skin CS2 sur cschart";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skin = await resolveSkin(slug);
  const name = skin ? `${skin.isSpecial ? "★ " : ""}${skin.weapon} | ${skin.name}` : "Skin CS2";
  const price = skin?.price != null ? `${skin.price.toFixed(2)} $` : null;
  const accent = skin?.rarityColor ?? "#a855f7";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#060608",
          color: "#ffffff",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: accent, marginRight: 14 }} />
            <span style={{ fontSize: 30, color: "#9a9aa6", letterSpacing: 1 }}>cschart</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.05 }}>{name}</span>
            {skin?.exterior && (
              <span style={{ fontSize: 30, color: "#9a9aa6", marginTop: 14 }}>{skin.exterior}</span>
            )}
            {price && <span style={{ fontSize: 80, fontWeight: 800, marginTop: 22 }}>{price}</span>}
          </div>

          <span style={{ fontSize: 26, color: "#9a9aa6" }}>Prix & graphique en direct · cschart.com</span>
        </div>

        {skin?.imageUrl && (
          <div style={{ display: "flex", alignItems: "center", marginLeft: 32 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={skin.imageUrl} width={460} height={345} style={{ objectFit: "contain" }} alt="" />
          </div>
        )}
      </div>
    ),
    { ...size },
  );
}
