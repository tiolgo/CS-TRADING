// Enrichissement du catalogue (image, rareté, collection) depuis le dataset
// communautaire ByMykel/CSGO-API. Utilisé UNIQUEMENT à la construction du catalogue
// (npm run catalog) ; les valeurs sont ensuite stockées chez nous => pas de dépendance runtime.

const NOT_GROUPED =
  "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json";
const GROUPED = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json";

export interface Enrichment {
  image: string | null;
  rarity: string | null;
  rarityColor: string | null;
  collection: string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function fetchJson(url: string): Promise<any[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return JSON.parse(await res.text()); // servi en text/plain par raw.githubusercontent
}

/** Map market_hash_name → enrichissement. */
export async function loadEnrichmentMap(): Promise<Map<string, Enrichment>> {
  const [notGrouped, grouped] = await Promise.all([fetchJson(NOT_GROUPED), fetchJson(GROUPED)]);

  // collection par skin_id (depuis le fichier groupé).
  const collBySkinId = new Map<string, string>();
  for (const s of grouped) {
    if (s.collections && s.collections.length) collBySkinId.set(s.id, s.collections[0].name);
  }

  const map = new Map<string, Enrichment>();
  for (const it of notGrouped) {
    if (!it.market_hash_name) continue;
    map.set(it.market_hash_name, {
      image: it.image ?? null,
      rarity: it.rarity?.name ?? null,
      rarityColor: it.rarity?.color ?? null,
      collection: it.skin_id ? (collBySkinId.get(it.skin_id) ?? null) : null,
    });
  }
  return map;
}
/* eslint-enable @typescript-eslint/no-explicit-any */
