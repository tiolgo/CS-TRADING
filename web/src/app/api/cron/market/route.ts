import { runMarketIngest } from "@/lib/market";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron horaire : maintien des bougies 1h/1d de tout le catalogue (Skinport, changes-only).
 * Protégé par CRON_SECRET (header Authorization: Bearer, ou ?key=).
 */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if (req.headers.get("authorization") === `Bearer ${secret}`) return true;
  return new URL(req.url).searchParams.get("key") === secret;
}

export async function GET(req: Request) {
  if (!authorized(req)) return Response.json({ error: "non autorisé" }, { status: 401 });
  try {
    const r = await runMarketIngest();
    return Response.json({ ok: true, ...r, at: new Date().toISOString() });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
