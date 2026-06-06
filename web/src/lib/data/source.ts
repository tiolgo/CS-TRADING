import type { SourceId } from "../types";

/**
 * Cotation normalisée renvoyée par une source de prix, indépendamment du marché.
 * C'est le contrat commun qui rend la plateforme NON dépendante d'une source unique
 * (voir context.md §3 "Anti-dépendance").
 */
export interface MarketQuote {
  source: SourceId;
  currency: string;
  price: number; // prix de référence (médian)
  low?: number; // plus bas listing
  volume?: number; // volume 24h
  quantity?: number; // nombre de listings
}

/**
 * Adapter de source de prix. Chaque marketplace (Steam, Skinport, CSFloat, ...)
 * implémente cette interface. Ajouter/retirer une source = ajouter/retirer un adapter.
 */
export interface DataSource {
  readonly id: SourceId;
  /** Renvoie la cotation courante pour un market_hash_name, ou null si introuvable. */
  fetchQuote(marketHashName: string): Promise<MarketQuote | null>;
}
