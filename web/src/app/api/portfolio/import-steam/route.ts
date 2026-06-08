import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { slugify } from "@/lib/skins";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/* eslint-disable @typescript-eslint/no-explicit-any */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

/** POST { steamId } → importe l'inventaire CS2 public dans le portfolio. */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { steamId } = (await req.json()) as { steamId?: string };
  const m = String(steamId ?? "").match(/(7656\d{13})/) ?? String(steamId ?? "").match(/(\d{17})/);
  const id = m?.[1];
  if (!id) {
    return Response.json(
      { error: "Donne ton SteamID64 (17 chiffres) ou l'URL steamcommunity.com/profiles/…" },
      { status: 400 },
    );
  }

  // Récupère l'inventaire CS2 (app 730, contexte 2) public.
  let inv: any;
  try {
    const res = await fetch(
      `https://steamcommunity.com/inventory/${id}/730/2?l=english&count=2000`,
      { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10000) },
    );
    if (res.status === 403) {
      return Response.json({ error: "Inventaire privé ou profil introuvable. Mets ton inventaire en public." }, { status: 400 });
    }
    if (res.status === 429) {
      return Response.json({ error: "Steam a limité les requêtes. Réessaie dans quelques minutes." }, { status: 429 });
    }
    if (!res.ok) return Response.json({ error: `Steam ${res.status}` }, { status: 502 });
    inv = await res.json();
  } catch {
    return Response.json({ error: "Steam injoignable (blocage ou délai dépassé)." }, { status: 502 });
  }

  if (!inv || !inv.assets || !inv.descriptions) {
    return Response.json({ error: "Inventaire vide ou privé." }, { status: 400 });
  }

  // market_hash_name par classid_instanceid.
  const descMap = new Map<string, string>();
  for (const d of inv.descriptions as any[]) {
    if (d.market_hash_name) descMap.set(`${d.classid}_${d.instanceid}`, d.market_hash_name);
  }
  // Agrège les quantités par slug.
  const qtyBySlug = new Map<string, number>();
  for (const a of inv.assets as any[]) {
    const mhn = descMap.get(`${a.classid}_${a.instanceid}`);
    if (!mhn) continue;
    const slug = slugify(mhn);
    qtyBySlug.set(slug, (qtyBySlug.get(slug) ?? 0) + (Number(a.amount) || 1));
  }
  if (qtyBySlug.size === 0) {
    return Response.json({ error: "Aucun skin chartable trouvé dans l'inventaire." }, { status: 400 });
  }

  const slugs = [...qtyBySlug.keys()];

  // Quels slugs existent dans notre catalogue ?
  const inCatalog = new Set<string>();
  for (const part of chunk(slugs, 200)) {
    const { data } = await supabase.from("skins_catalog").select("slug").in("slug", part);
    for (const r of data ?? []) inCatalog.add(r.slug as string);
  }

  // Évite les doublons : ne pas réimporter ce qui est déjà dans le portfolio.
  const { data: existing } = await supabase.from("portfolio").select("skin_slug").eq("user_id", userId);
  const owned = new Set((existing ?? []).map((r) => r.skin_slug as string));

  const rows = slugs
    .filter((s) => inCatalog.has(s) && !owned.has(s))
    .map((s) => ({ user_id: userId, skin_slug: s, quantity: qtyBySlug.get(s) ?? 1, buy_price: null, note: "steam" }));

  if (rows.length > 0) {
    for (const part of chunk(rows, 500)) {
      const { error } = await supabase.from("portfolio").insert(part);
      if (error) return Response.json({ error: error.message }, { status: 500 });
    }
  }

  return Response.json({
    imported: rows.length,
    matched: slugs.filter((s) => inCatalog.has(s)).length,
    alreadyOwned: slugs.filter((s) => inCatalog.has(s) && owned.has(s)).length,
    totalItems: qtyBySlug.size,
  });
}
