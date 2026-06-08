import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getRepository } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

async function getUserId() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** GET → positions calculées (prix actuel, valeur, P&L) + résumé. */
export async function GET() {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { data: rows } = await supabase
    .from("portfolio")
    .select("id,skin_slug,quantity,buy_price,note,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const repo = getRepository();
  const positions = [];
  let totalValue = 0;
  let totalCost = 0;

  for (const r of rows ?? []) {
    const skin = await repo.getCatalogSkin(r.skin_slug);
    const price = skin?.price ?? null;
    const qty = r.quantity as number;
    const buyPrice = (r.buy_price as number | null) ?? null;
    const value = price != null ? price * qty : null;
    const cost = buyPrice != null ? buyPrice * qty : null;
    const pnl = value != null && cost != null ? value - cost : null;
    const pnlPct = pnl != null && cost ? (pnl / cost) * 100 : null;
    if (value != null) totalValue += value;
    if (cost != null) totalCost += cost;

    positions.push({
      id: r.id,
      slug: r.skin_slug,
      name: skin ? `${skin.isSpecial ? "★ " : ""}${skin.weapon} | ${skin.name}` : r.skin_slug,
      exterior: skin?.exterior ?? "",
      imageUrl: skin?.imageUrl ?? null,
      rarityColor: skin?.rarityColor ?? null,
      quantity: qty,
      buyPrice,
      price,
      value,
      cost,
      pnl,
      pnlPct,
    });
  }

  const totalPnl = totalCost > 0 ? totalValue - totalCost : null;
  const totalPnlPct = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : null;

  return Response.json({
    positions,
    summary: { totalValue, totalCost, totalPnl, totalPnlPct, count: positions.length },
  });
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });
  const body = (await req.json()) as {
    skinSlug?: string;
    quantity?: number | string;
    buyPrice?: number | string | null;
    note?: string;
  };
  if (!body.skinSlug) return Response.json({ error: "skinSlug manquant" }, { status: 400 });

  const qty = Number(body.quantity) > 0 ? Number(body.quantity) : 1;
  const bp =
    body.buyPrice != null && body.buyPrice !== "" && Number(body.buyPrice) >= 0
      ? Number(body.buyPrice)
      : null;

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("portfolio").insert({
    user_id: userId,
    skin_slug: body.skinSlug,
    quantity: qty,
    buy_price: bp,
    note: body.note || null,
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });
  const { id } = (await req.json()) as { id?: number };
  if (id == null) return Response.json({ error: "id manquant" }, { status: 400 });

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("portfolio").delete().eq("user_id", userId).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
