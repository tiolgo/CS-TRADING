import { createSupabaseServer } from "@/lib/supabase/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

/** Snapshot immédiat de la valeur du portfolio (sinon le leaderboard attendrait le cron du lendemain). */
async function snapshotNow(userId: string): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;
  const db = createSupabaseAdmin();
  const { data: rows } = await db.from("portfolio").select("skin_slug,quantity").eq("user_id", userId);
  if (!rows || rows.length === 0) return;
  const slugs = [...new Set(rows.map((r) => r.skin_slug as string))];
  const prices = new Map<string, number>();
  for (let i = 0; i < slugs.length; i += 200) {
    const { data } = await db.from("skins_catalog").select("slug,price").in("slug", slugs.slice(i, i + 200));
    for (const r of data ?? []) if (r.price != null) prices.set(r.slug as string, r.price as number);
  }
  const value = rows.reduce((s, r) => s + (prices.get(r.skin_slug as string) ?? 0) * ((r.quantity as number) ?? 1), 0);
  if (value > 0) {
    await db
      .from("portfolio_snapshots")
      .upsert({ user_id: userId, day: new Date().toISOString().slice(0, 10), value }, { onConflict: "user_id,day" });
  }
}

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

/** Profil public : username + opt-in (RLS self read/update). */
export async function GET() {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return Response.json({ error: "unauthenticated" }, { status: 401 });

  const { data } = await supabase
    .from("profiles")
    .select("username,public_portfolio")
    .eq("id", auth.user.id)
    .maybeSingle();
  return Response.json({
    username: data?.username ?? "",
    publicPortfolio: data?.public_portfolio ?? false,
  });
}

export async function POST(req: Request) {
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return Response.json({ error: "unauthenticated" }, { status: 401 });

  const body = (await req.json()) as { username?: string; publicPortfolio?: boolean };
  const username = (body.username ?? "").trim();
  if (body.publicPortfolio && !username) {
    return Response.json({ error: "Pick a username to go public." }, { status: 400 });
  }
  if (username && !USERNAME_RE.test(username)) {
    return Response.json(
      { error: "Username: 3-20 characters, letters/numbers/underscore only." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({ username: username || null, public_portfolio: !!body.publicPortfolio })
    .eq("id", auth.user.id);
  if (error) {
    const msg = /duplicate|unique/i.test(error.message) ? "This username is already taken." : error.message;
    return Response.json({ error: msg }, { status: 400 });
  }

  if (body.publicPortfolio) await snapshotNow(auth.user.id);
  return Response.json({ ok: true });
}
