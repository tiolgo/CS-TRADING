/**
 * Liens d'achat vers les marketplaces, prêts pour l'affiliation.
 * Renseigne les identifiants d'affiliation en variables d'env quand tu rejoins
 * les programmes (sinon liens simples, toujours utiles) :
 *   NEXT_PUBLIC_SKINPORT_REF, NEXT_PUBLIC_CSFLOAT_REF
 */
const SKINPORT_REF = process.env.NEXT_PUBLIC_SKINPORT_REF;
const CSFLOAT_REF = process.env.NEXT_PUBLIC_CSFLOAT_REF;
const DMARKET_REF = process.env.NEXT_PUBLIC_DMARKET_REF;

export interface BuyLink {
  id: string;
  label: string;
  url: string;
}

/** Lien direct vers une annonce CSFloat précise (réutilise l'ID d'affiliation). */
export function csfloatItemUrl(id: string): string {
  return `https://csfloat.com/item/${id}${CSFLOAT_REF ? `?ref=${CSFLOAT_REF}` : ""}`;
}

export function buyLinks(marketHashName: string): BuyLink[] {
  const q = encodeURIComponent(marketHashName);
  return [
    {
      id: "skinport",
      label: "Skinport",
      url: `https://skinport.com/market?search=${q}${SKINPORT_REF ? `&r=${SKINPORT_REF}` : ""}`,
    },
    {
      id: "csfloat",
      label: "CSFloat",
      url: `https://csfloat.com/search?market_hash_name=${q}${CSFLOAT_REF ? `&ref=${CSFLOAT_REF}` : ""}`,
    },
    {
      id: "dmarket",
      label: "DMarket",
      url: `https://dmarket.com/ingame-items/item-list/csgo-skins?title=${q}${DMARKET_REF ? `&ref=${DMARKET_REF}` : ""}`,
    },
    {
      id: "steam",
      label: "Steam",
      url: `https://steamcommunity.com/market/listings/730/${q}`,
    },
  ];
}
