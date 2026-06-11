import type { NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import { verifySteamCallback, steamEmail, steamPassword } from "@/lib/steam-auth";
import { importSteamInventory } from "@/lib/portfolio-import";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Retour Steam OpenID : vérifie l'identité, crée/connecte le compte Supabase,
 * importe l'inventaire au premier login, puis redirige vers le dashboard.
 */
export async function GET(req: NextRequest) {
  const fail = (reason: string) =>
    Response.redirect(`${SITE_URL}/login?steam_error=${encodeURIComponent(reason)}`, 302);

  if (!isSupabaseAdminConfigured()) return fail("Steam sign-in unavailable.");

  const steamId = await verifySteamCallback(req.nextUrl.searchParams);
  if (!steamId) return fail("Steam verification failed. Try again.");

  const email = steamEmail(steamId);
  const password = steamPassword(steamId);
  const admin = createSupabaseAdmin();

  // Crée le compte s'il n'existe pas (sinon erreur "already registered" → on continue).
  let isNew = false;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { provider: "steam", steam_id: steamId },
  });
  if (created?.user) isNew = true;
  else if (createErr && !/already|exists/i.test(createErr.message)) return fail(createErr.message);

  // Connexion : pose les cookies de session via le client lié à la requête.
  const supabase = await createSupabaseServer();
  const { data: signIn, error: signErr } = await supabase.auth.signInWithPassword({ email, password });
  if (signErr || !signIn.user) return fail(signErr?.message ?? "Sign-in failed.");

  // Premier login : auto-import de l'inventaire (l'aha immédiat). Échec toléré (inventaire privé…).
  if (isNew) {
    try {
      await importSteamInventory(admin, signIn.user.id, steamId);
    } catch {
      // l'utilisateur pourra importer manuellement depuis /portfolio
    }
  }

  return Response.redirect(`${SITE_URL}/${isNew ? "portfolio" : ""}`, 302);
}
