import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/store/repository";
import { resolveSkin } from "@/lib/resolve";
import { syntheticCandles } from "@/lib/spark";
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
  const real = await repo.getCandles(slug, source, tf);

  // Pas (assez) d'historique réel pour ce skin => aperçu synthétique étiqueté,
  // ancré sur le prix courant, pour que la chart ne soit jamais vide.
  const candles =
    real.length >= 5
      ? real
      : syntheticCandles({
          seed: slug,
          base: skin.price ?? 1,
          skinSlug: slug,
          source,
          timeframe: tf,
        });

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
