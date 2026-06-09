import type { MetadataRoute } from "next";
import { getRepository } from "@/lib/store/repository";
import { SITE_URL } from "@/lib/seo";

// Régénéré une fois par jour (le catalogue bouge lentement).
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/markets`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/methodologie`, changeFrequency: "monthly", priority: 0.4 },
  ];

  let skins: { slug: string; updatedAt: number }[] = [];
  try {
    skins = await getRepository().listAllSlugs();
  } catch {
    skins = [];
  }

  const skinRoutes: MetadataRoute.Sitemap = skins.map((s) => ({
    url: `${SITE_URL}/skin/${s.slug}`,
    lastModified: new Date(s.updatedAt),
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticRoutes, ...skinRoutes];
}
