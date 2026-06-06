// Domaine métier partagé (voir context.md §4 "Modèle de données").

/** Identifiant d'une source de prix. Une source = un adapter (voir lib/data). */
export type SourceId = "steam" | "skinport" | "csfloat";

/** Granularité des bougies. Plancher = 5 min (cf. context.md : pas de tick temps réel). */
export type Timeframe = "5m" | "1h" | "1d";

export const TIMEFRAMES: Timeframe[] = ["5m", "1h", "1d"];

/** Durée d'un timeframe en secondes (les bougies sont indexées en secondes epoch). */
export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  "5m": 300,
  "1h": 3600,
  "1d": 86400,
};

/** Catégorie d'un skin selon son préfixe Steam. */
export type SkinCategory = "normal" | "stattrak" | "souvenir";

/** Les 5 niveaux d'usure (exterior) d'un skin d'arme. */
export const EXTERIORS = [
  "Factory New",
  "Minimal Wear",
  "Field-Tested",
  "Well-Worn",
  "Battle-Scarred",
] as const;

/**
 * Skin du catalogue browsable (Phase 2), dérivé du catalogue Skinport.
 * `price/quantity` = snapshot Skinport courant (pour l'affichage liste, sans ingestion par skin).
 */
export interface CatalogSkin {
  slug: string;
  marketHashName: string;
  weapon: string; // ex. "AK-47", "Karambit", "Specialist Gloves"
  name: string; // ex. "Redline"
  exterior: string; // une valeur de EXTERIORS
  category: SkinCategory;
  isSpecial: boolean; // ★ (couteau / gants)
  price: number | null; // prix courant Skinport (médian/suggested)
  low: number | null;
  quantity: number | null;
  // Enrichissement (dataset CS2, stocké chez nous) :
  rarity: string | null; // ex. "Classified"
  rarityColor: string | null; // ex. "#d32ce6"
  collection: string | null; // ex. "The Phoenix Collection"
  imageUrl: string | null;
  updatedAt: number; // epoch ms
}

/** Un skin suivi par la plateforme (catalogue minimal pour la tranche verticale). */
export interface TrackedSkin {
  slug: string; // ex. "ak-47-redline-field-tested"
  marketHashName: string; // clé canonique Steam, jointure entre sources
  weapon: string; // ex. "AK-47"
  name: string; // ex. "Redline"
  exterior: string; // ex. "Field-Tested"
  rarity?: string;
  collection?: string;
}

/** Relevé de prix brut capturé à un instant donné depuis une source. */
export interface PriceSnapshot {
  skinSlug: string;
  source: SourceId;
  currency: string; // ex. "USD"
  price: number; // prix de référence retenu (médian)
  low?: number; // plus bas listing observé
  volume?: number; // volume 24h (fourni par Steam)
  quantity?: number; // nombre de listings (fourni par Skinport)
  capturedAt: number; // epoch ms
}

/** Bougie OHLC agrégée. `ts` est en SECONDES epoch (format attendu par lightweight-charts). */
export interface Candle {
  skinSlug: string;
  source: SourceId;
  timeframe: Timeframe;
  ts: number; // début du bucket, en secondes
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
  /** true = bougie d'amorçage synthétique (pas un vrai échange). Voir context.md §3. */
  synthetic: boolean;
}
