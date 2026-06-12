import type { MetadataRoute } from "next";
import { getRepository } from "@/lib/store/repository";
import { SITE_URL } from "@/lib/seo";
import { INDICES } from "@/lib/indices";

// Régénéré une fois par jour (le catalogue bouge lentement).
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/markets`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/methodology`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/report`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/deals`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${SITE_URL}/leaderboard`, changeFrequency: "daily", priority: 0.5 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/refunds`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/legal`, changeFrequency: "yearly", priority: 0.2 },
    ...INDICES.map((i) => ({
      url: `${SITE_URL}/index/${i.id}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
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
