import { steamLoginUrl } from "@/lib/steam-auth";

export const dynamic = "force-dynamic";

/** Redirige vers la page de connexion Steam (OpenID). */
export async function GET() {
  return Response.redirect(steamLoginUrl(), 302);
}
