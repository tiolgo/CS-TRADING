import { slugify } from "./skins";

/* eslint-disable @typescript-eslint/no-explicit-any */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

export class SteamInvError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Extrait un SteamID64 d'une saisie libre (id brut ou URL de profil). */
export function parseSteamId(input: string): string | null {
  const m = String(input ?? "").match(/(7656\d{13})/) ?? String(input ?? "").match(/(\d{17})/);
  return m?.[1] ?? null;
}

/**
 * Inventaire CS2 public d'un SteamID64 → quantités par slug.
 * Lève SteamInvError avec un message montrable à l'utilisateur.
 */
export async function fetchInventoryQuantities(steamId64: string): Promise<Map<string, number>> {
  let inv: any;
  try {
    const res = await fetch(`https://steamcommunity.com/inventory/${steamId64}/730/2?l=english&count=2000`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 403) {
      throw new SteamInvError("Inventory is private or profile not found. Set your inventory to public.", 400);
    }
    if (res.status === 429) {
      throw new SteamInvError("Steam rate-limited the request. Try again in a few minutes.", 429);
    }
    if (!res.ok) throw new SteamInvError(`Steam ${res.status}`, 502);
    inv = await res.json();
  } catch (e) {
    if (e instanceof SteamInvError) throw e;
    throw new SteamInvError("Steam unreachable (blocked or timed out).", 502);
  }

  if (!inv || !inv.assets || !inv.descriptions) {
    throw new SteamInvError("Inventory empty or private.", 400);
  }

  const descMap = new Map<string, string>();
  for (const d of inv.descriptions as any[]) {
    if (d.market_hash_name) descMap.set(`${d.classid}_${d.instanceid}`, d.market_hash_name);
  }
  const qtyBySlug = new Map<string, number>();
  for (const a of inv.assets as any[]) {
    const mhn = descMap.get(`${a.classid}_${a.instanceid}`);
    if (!mhn) continue;
    const slug = slugify(mhn);
    qtyBySlug.set(slug, (qtyBySlug.get(slug) ?? 0) + (Number(a.amount) || 1));
  }
  if (qtyBySlug.size === 0) throw new SteamInvError("No chartable skin found in the inventory.", 400);
  return qtyBySlug;
}
