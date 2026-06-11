import type { NextRequest } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { parseSteamId, fetchInventoryQuantities, SteamInvError } from "@/lib/steam-inventory";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface Valuation {
  steamId: string;
  totalValue: number;
  matchedItems: number;
  totalItems: number;
  top: { name: string; price: number; qty: number }[];
  at: number;
}

// Cache mémoire 10 min : évite de marteler Steam (rate-limits serveur).
const cache = new Map<string, Valuation>();
const TTL = 10 * 60 * 1000;

/**
 * GET ?steamId=… → valorisation instantanée d'un inventaire CS2 public,
 * SANS compte. C'est le "aha" de la landing.
 */
export async function GET(req: NextRequest) {
  const id = parseSteamId(req.nextUrl.searchParams.get("steamId") ?? "");
  if (!id) {
    return Response.json(
      { error: "Paste your SteamID64 or steamcommunity.com profile URL." },
      { status: 400 },
    );
  }
  if (!isSupabaseAdminConfigured()) {
    return Response.json({ error: "Service unavailable." }, { status: 503 });
  }

  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < TTL) return Response.json(hit);

  try {
    const qtyBySlug = await fetchInventoryQuantities(id);
    const slugs = [...qtyBySlug.keys()];
    const db = createSupabaseAdmin();

    let totalValue = 0;
    let matchedItems = 0;
    const items: { name: string; price: number; qty: number }[] = [];
    for (let i = 0; i < slugs.length; i += 200) {
      const { data } = await db
        .from("skins_catalog")
        .select("slug,weapon,name,is_special,price")
        .in("slug", slugs.slice(i, i + 200));
      for (const r of data ?? []) {
        const price = r.price as number | null;
        if (price == null) continue;
        const qty = qtyBySlug.get(r.slug as string) ?? 1;
        totalValue += price * qty;
        matchedItems += qty;
        items.push({ name: `${r.is_special ? "★ " : ""}${r.weapon} | ${r.name}`, price, qty });
      }
    }

    const out: Valuation = {
      steamId: id,
      totalValue,
      matchedItems,
      totalItems: [...qtyBySlug.values()].reduce((s, n) => s + n, 0),
      top: items.sort((a, b) => b.price * b.qty - a.price * a.qty).slice(0, 3),
      at: Date.now(),
    };
    cache.set(id, out);
    return Response.json(out);
  } catch (e) {
    if (e instanceof SteamInvError) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
