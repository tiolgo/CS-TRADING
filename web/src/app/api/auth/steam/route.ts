import type { NextRequest } from "next/server";
import { steamLoginUrl } from "@/lib/steam-auth";

export const dynamic = "force-dynamic";

/** Redirige vers la page de connexion Steam (OpenID). */
export async function GET(req: NextRequest) {
  return Response.redirect(steamLoginUrl(req.nextUrl.origin), 302);
}
