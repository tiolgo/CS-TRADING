import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/store/repository";
import { INDICES, INDEX_SOURCE } from "@/lib/indices";

export const dynamic = "force-dynamic";

/** Bougies d'un indice de marché (timeframes 1h / 1d). */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const def = INDICES.find((i) => i.id === id);
  if (!def) return Response.json({ error: "unknown index" }, { status: 404 });

  const tf = req.nextUrl.searchParams.get("tf") === "1d" ? "1d" : "1h";
  const candles = await getRepository().getCandles(id, INDEX_SOURCE, tf);
  return Response.json({ id, name: def.name, timeframe: tf, candles });
}
