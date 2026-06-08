import { cache } from "react";
import { getRepository } from "./store/repository";
import { getSkinBySlug } from "./skins";
import type { SkinCategory } from "./types";

/** Skin résolu pour l'affichage, qu'il vienne du catalogue ou de la liste suivie. */
export interface ResolvedSkin {
  slug: string;
  marketHashName: string;
  weapon: string;
  name: string;
  exterior: string;
  category?: SkinCategory;
  isSpecial?: boolean;
  price?: number | null;
  quantity?: number | null;
  rarity?: string | null;
  rarityColor?: string | null;
  collection?: string | null;
  imageUrl?: string | null;
  /** true si le skin est activement suivi (=> historique de bougies construit). */
  tracked: boolean;
}

/**
 * Résout un slug : d'abord le catalogue (Phase 2), sinon repli sur les skins suivis
 * (utile avant le 1er `npm run catalog`). Renvoie null si introuvable.
 */
async function _resolveSkin(slug: string): Promise<ResolvedSkin | null> {
  const repo = getRepository();
  const cat = await repo.getCatalogSkin(slug);
  if (cat) {
    return {
      slug: cat.slug,
      marketHashName: cat.marketHashName,
      weapon: cat.weapon,
      name: cat.name,
      exterior: cat.exterior,
      category: cat.category,
      isSpecial: cat.isSpecial,
      price: cat.price,
      quantity: cat.quantity,
      rarity: cat.rarity,
      rarityColor: cat.rarityColor,
      collection: cat.collection,
      imageUrl: cat.imageUrl,
      tracked: !!getSkinBySlug(slug),
    };
  }

  const t = getSkinBySlug(slug);
  if (t) {
    return {
      slug: t.slug,
      marketHashName: t.marketHashName,
      weapon: t.weapon,
      name: t.name,
      exterior: t.exterior,
      tracked: true,
    };
  }

  return null;
}

/**
 * Résout un slug, mémoïsé par requête (React cache) : `generateMetadata` et la page
 * partagent ainsi un seul accès DB.
 */
export const resolveSkin = cache(_resolveSkin);
