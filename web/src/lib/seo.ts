/** Constantes SEO partagées (URL canonique, nom de marque). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://cs-trading-new.vercel.app"
).replace(/\/$/, "");

export const SITE_NAME = "cschart";

/** Construit une URL absolue à partir d'un chemin (`/skin/...`). */
export function absUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
