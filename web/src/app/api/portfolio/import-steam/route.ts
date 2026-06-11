import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { parseSteamId, SteamInvError } from "@/lib/steam-inventory";
import { importSteamInventory } from "@/lib/portfolio-import";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** POST { steamId } → importe l'inventaire CS2 public dans le portfolio. */
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { steamId } = (await req.json()) as { steamId?: string };
  const id = parseSteamId(steamId ?? "");
  if (!id) {
    return Response.json(
      { error: "Enter your SteamID64 (17 digits) or your steamcommunity.com/profiles/… URL." },
      { status: 400 },
    );
  }

  try {
    const result = await importSteamInventory(supabase, userId, id);
    return Response.json(result);
  } catch (e) {
    if (e instanceof SteamInvError) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
