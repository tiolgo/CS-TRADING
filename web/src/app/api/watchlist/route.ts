import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

async function getUserId() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** GET ?slug= → { watching } ; GET sans slug → { slugs }. */
export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured()) return Response.json({ error: "non authentifié" }, { status: 401 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });

  const slug = req.nextUrl.searchParams.get("slug");
  if (slug) {
    const { data } = await supabase
      .from("watchlists")
      .select("skin_slug")
      .eq("user_id", userId)
      .eq("skin_slug", slug)
      .maybeSingle();
    return Response.json({ watching: !!data });
  }

  const { data } = await supabase.from("watchlists").select("skin_slug").eq("user_id", userId);
  return Response.json({ slugs: (data ?? []).map((r) => r.skin_slug) });
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });
  const { slug } = (await req.json()) as { slug?: string };
  if (!slug) return Response.json({ error: "slug manquant" }, { status: 400 });

  const supabase = await createSupabaseServer();
  const { error } = await supabase.from("watchlists").upsert({ user_id: userId, skin_slug: slug });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ watching: true });
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return Response.json({ error: "non authentifié" }, { status: 401 });
  const { slug } = (await req.json()) as { slug?: string };
  if (!slug) return Response.json({ error: "slug manquant" }, { status: 400 });

  const supabase = await createSupabaseServer();
  const { error } = await supabase
    .from("watchlists")
    .delete()
    .eq("user_id", userId)
    .eq("skin_slug", slug);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ watching: false });
}
