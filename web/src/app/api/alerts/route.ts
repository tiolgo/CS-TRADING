import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { resolveSkin } from "@/lib/resolve";
import type { SourceId } from "@/lib/types";

export const dynamic = "force-dynamic";

const SOURCES: SourceId[] = ["steam", "skinport", "csfloat"];
const COMPARATORS = ["above", "below", "pct_up", "pct_down"] as const;
type Comparator = (typeof COMPARATORS)[number];

/* eslint-disable @typescript-eslint/no-explicit-any */
function toAlert(r: any) {
  return {
    id: r.id,
    skinSlug: r.skin_slug,
    source: r.source as SourceId,
    comparator: r.comparator as Comparator,
    threshold: r.threshold,
    refPrice: r.ref_price ?? null,
    active: r.active,
    lastTriggeredAt: r.last_triggered_at,
    createdAt: r.created_at,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** GET ?slug= → alertes de l'utilisateur (filtrées par skin si fourni). */
export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  const slug = req.nextUrl.searchParams.get("slug");
  let q = supabase.from("alerts").select("*").eq("user_id", user.id);
  if (slug) q = q.eq("skin_slug", slug);
  const { data, error } = await q.order("created_at", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const alerts = await Promise.all(
    (data ?? []).map(async (r) => {
      const a = toAlert(r);
      const skin = await resolveSkin(a.skinSlug);
      return { ...a, skinName: skin ? `${skin.weapon} | ${skin.name}` : a.skinSlug };
    }),
  );
  return Response.json({ alerts });
}

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  // Gating : la création d'alertes est réservée aux plans payants.
  const { data: prof } = await supabase
    .from("profiles")
    .select("tier")
    .eq("id", user.id)
    .maybeSingle();
  if (!prof?.tier || prof.tier === "free") {
    return Response.json(
      { error: "Alerts are available on a paid plan." },
      { status: 403 },
    );
  }

  const body = (await req.json()) as {
    skinSlug?: string;
    source?: string;
    comparator?: string;
    threshold?: number;
  };

  const source = (body.source ?? "steam") as SourceId;
  const comparator = body.comparator as Comparator;
  const threshold = Number(body.threshold);

  const skin = body.skinSlug ? await resolveSkin(body.skinSlug) : null;
  if (!skin) return Response.json({ error: "invalid skin" }, { status: 400 });
  if (!SOURCES.includes(source)) return Response.json({ error: "invalid source" }, { status: 400 });
  if (!COMPARATORS.includes(comparator))
    return Response.json({ error: "invalid comparator" }, { status: 400 });
  if (!Number.isFinite(threshold) || threshold <= 0)
    return Response.json({ error: "invalid threshold" }, { status: 400 });

  // Percentage alerts: reference price = current price (Skinport catalog).
  const isPct = comparator === "pct_up" || comparator === "pct_down";
  const refPrice = isPct ? (skin.price ?? null) : null;
  if (isPct && refPrice == null)
    return Response.json({ error: "Reference price unavailable for this skin." }, { status: 400 });

  const { data, error } = await supabase
    .from("alerts")
    .insert({
      user_id: user.id,
      skin_slug: body.skinSlug,
      source,
      comparator,
      threshold,
      ref_price: refPrice,
      active: true,
    })
    .select("*")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ alert: toAlert(data) });
}

export async function PATCH(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { id, active } = (await req.json()) as { id?: number; active?: boolean };
  if (id == null) return Response.json({ error: "id manquant" }, { status: 400 });

  // Réarmement : on remet active=true et on efface le dernier déclenchement.
  const patch =
    active === true ? { active: true, last_triggered_at: null } : { active: !!active };
  const { error } = await supabase.from("alerts").update(patch).eq("id", id).eq("user_id", user.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "non authentifié" }, { status: 401 });

  const { id } = (await req.json()) as { id?: number };
  if (id == null) return Response.json({ error: "id manquant" }, { status: 400 });
  const { error } = await supabase.from("alerts").delete().eq("id", id).eq("user_id", user.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
