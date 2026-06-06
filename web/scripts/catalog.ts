/**
 * Construit le catalogue browsable (Phase 2) depuis Skinport /v1/items :
 * parse chaque market_hash_name en skin d'arme + prix courant, puis sauvegarde.
 * À relancer périodiquement pour rafraîchir prix/quantités.
 *
 *   npm run catalog
 */
import { loadEnv } from "./loadenv";
import { SkinportSource } from "../src/lib/data/skinport";
import { parseMarketHashName } from "../src/lib/parse";
import { slugify } from "../src/lib/skins";
import { loadEnrichmentMap } from "../src/lib/enrich";
import { getRepository } from "../src/lib/store/repository";
import type { CatalogSkin } from "../src/lib/types";

const CURRENCY = "USD";

async function main() {
  loadEnv();
  const sp = new SkinportSource(CURRENCY);
  const [raw, enrich] = await Promise.all([sp.fetchCatalog(), loadEnrichmentMap()]);
  const now = Date.now();

  const skins: CatalogSkin[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  let enriched = 0;

  for (const it of raw) {
    const p = parseMarketHashName(it.marketHashName);
    if (!p) {
      skipped++;
      continue;
    }
    const slug = slugify(it.marketHashName);
    if (seen.has(slug)) continue; // dédoublonnage défensif
    seen.add(slug);

    const e = enrich.get(it.marketHashName);
    if (e?.image) enriched++;

    skins.push({
      slug,
      marketHashName: it.marketHashName,
      weapon: p.weapon,
      name: p.name,
      exterior: p.exterior,
      category: p.category,
      isSpecial: p.isSpecial,
      price: it.price,
      low: it.low,
      quantity: it.quantity,
      rarity: e?.rarity ?? null,
      rarityColor: e?.rarityColor ?? null,
      collection: e?.collection ?? null,
      imageUrl: e?.image ?? null,
      updatedAt: now,
    });
  }

  const repo = getRepository();
  await repo.saveCatalog(skins);

  console.log(`Catalogue : ${skins.length} skins d'arme retenus / ${raw.length} items (skipped ${skipped}).`);
  console.log(`Enrichis (image) : ${enriched}/${skins.length}`);
  const weapons = [...new Set(skins.map((s) => s.weapon))];
  console.log(`Armes distinctes : ${weapons.length}`);
  console.log("Échantillon :");
  for (const s of skins.slice(0, 6)) {
    console.log(
      `  ${s.slug} | ${s.weapon} ${s.name} (${s.exterior}) [${s.category}${s.isSpecial ? " ★" : ""}] ${s.price} ${CURRENCY}`,
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
