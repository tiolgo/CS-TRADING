import { runIngest } from "@/lib/ingest";
import { checkAlerts } from "@/lib/alerts";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Vercel : durée max de la fonction (s)

/**
 * Endpoint cron : ingestion (Skinport, rapide) + vérification d'alertes.
 * Déclenché par Vercel Cron (qui ajoute `Authorization: Bearer <CRON_SECRET>`)
 * ou manuellement via `?key=<CRON_SECRET>`.
 */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if (req.headers.get("authorization") === `Bearer ${secret}`) return true;
  return new URL(req.url).searchParams.get("key") === secret;
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: "non autorisé" }, { status: 401 });
  if (!isSupabaseAdminConfigured()) {
    return Response.json({ error: "Supabase non configuré" }, { status: 500 });
  }

  // Skinport = 1 appel groupé (rapide). Steam est trop lent/throttlé pour le serverless
  // → à ingérer via le worker local ou un environnement à long timeout.
  const ingest = await runIngest({ sources: ["skinport"] });
  const alerts = await checkAlerts();

  return Response.json({ ok: true, ingest, alerts, at: new Date().toISOString() });
}
