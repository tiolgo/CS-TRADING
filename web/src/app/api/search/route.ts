import { getRepository } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

/** Autocomplete de recherche : skins correspondants, triés par liquidité. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return Response.json({ items: [] });

  try {
    const { items } = await getRepository().listCatalog({ q, sort: "liquidity", limit: 8 });
    return Response.json({
      items: items.map((s) => ({
        slug: s.slug,
        name: `${s.isSpecial ? "★ " : ""}${s.weapon} | ${s.name}`,
        exterior: s.exterior,
        price: s.price ?? null,
        imageUrl: s.imageUrl ?? null,
        rarityColor: s.rarityColor ?? null,
      })),
    });
  } catch {
    return Response.json({ items: [] });
  }
}
