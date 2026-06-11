import { createHmac } from "crypto";

/**
 * Login Steam via OpenID 2.0 (aucune clé API requise).
 * Pont vers Supabase : un user email/mot de passe déterministe, créé côté admin —
 * le mot de passe est dérivé d'un secret serveur et ne quitte jamais le serveur.
 */

const STEAM_OPENID = "https://steamcommunity.com/openid/login";

/** `origin` = origine de la requête (localhost en dev, cschart.com en prod). */
export function steamLoginUrl(origin: string): string {
  const returnTo = `${origin}/api/auth/steam/callback`;
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": origin,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  return `${STEAM_OPENID}?${params}`;
}

/** Vérifie la réponse OpenID auprès de Steam et renvoie le SteamID64, ou null. */
export async function verifySteamCallback(searchParams: URLSearchParams): Promise<string | null> {
  const claimed = searchParams.get("openid.claimed_id") ?? "";
  const m = claimed.match(/\/openid\/id\/(7656\d{13})/);
  if (!m) return null;

  // check_authentication : on renvoie TOUS les paramètres signés à Steam.
  const body = new URLSearchParams();
  for (const [k, v] of searchParams.entries()) body.set(k, v);
  body.set("openid.mode", "check_authentication");

  try {
    const res = await fetch(STEAM_OPENID, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    if (!/is_valid\s*:\s*true/.test(text)) return null;
    return m[1];
  } catch {
    return null;
  }
}

/** Email Supabase déterministe pour un compte Steam. */
export function steamEmail(steamId64: string): string {
  return `steam-${steamId64}@users.cschart.com`;
}

/** Mot de passe déterministe, dérivé d'un secret serveur (jamais exposé). */
export function steamPassword(steamId64: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.CRON_SECRET ?? "";
  return createHmac("sha256", `steam-auth:${secret}`).update(steamId64).digest("hex");
}
