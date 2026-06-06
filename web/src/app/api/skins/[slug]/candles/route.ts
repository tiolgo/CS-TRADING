import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/store/repository";
import { resolveSkin } from "@/lib/resolve";
import { TIMEFRAMES, type SourceId, type Timeframe } from "@/lib/types";

// Lecture disque + données live : jamais prérendu/caché.
export const dynamic = "force-dynamic";

const SOURCES: SourceId[] = ["steam", "skinport", "csfloat"];

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const skin = await resolveSkin(slug);
  if (!skin) return Response.json({ error: "skin inconnu" }, { status: 404 });

  const sp = req.nextUrl.searchParams;
  const source = (sp.get("source") ?? "steam") as SourceId;
  const tf = (sp.get("tf") ?? "1d") as Timeframe;

  if (!SOURCES.includes(source)) {
    return Response.json({ error: "source invalide" }, { status: 400 });
  }
  if (!TIMEFRAMES.includes(tf)) {
    return Response.json({ error: "timeframe invalide" }, { status: 400 });
  }

  const repo = getRepository();
  const candles = await repo.getCandles(slug, source, tf);

  return Response.json({
    skin: {
      slug: skin.slug,
      name: `${skin.weapon} | ${skin.name}`,
      exterior: skin.exterior,
    },
    source,
    timeframe: tf,
    currency: "USD",
    candles,
  });
}
