import { EXTERIORS, type SkinCategory } from "./types";

const EXTERIOR_SET = new Set<string>(EXTERIORS);

export interface ParsedSkin {
  weapon: string;
  name: string;
  exterior: string;
  category: SkinCategory;
  isSpecial: boolean; // ★ couteau / gants
}

/**
 * Parse un market_hash_name Steam en skin d'arme chartable.
 * Retourne null pour tout ce qui n'est pas un skin d'arme avec usure
 * (stickers, caisses, agents, graffitis, music kits, couteaux "Vanilla", etc.).
 *
 * Exemples valides :
 *   "AK-47 | Redline (Field-Tested)"
 *   "StatTrak™ AWP | Asiimov (Well-Worn)"
 *   "Souvenir AWP | Dragon Lore (Factory New)"
 *   "★ Karambit | Doppler (Factory New)"
 *   "★ StatTrak™ Bayonet | Doppler (Factory New)"
 */
export function parseMarketHashName(mhn: string): ParsedSkin | null {
  let rest = mhn;

  // Préfixes, dans l'ordre où Steam les écrit : ★ puis StatTrak™/Souvenir.
  let isSpecial = false;
  if (rest.startsWith("★ ")) {
    isSpecial = true;
    rest = rest.slice(2);
  }
  let category: SkinCategory = "normal";
  if (rest.startsWith("StatTrak™ ")) {
    category = "stattrak";
    rest = rest.slice("StatTrak™ ".length);
  } else if (rest.startsWith("Souvenir ")) {
    category = "souvenir";
    rest = rest.slice("Souvenir ".length);
  }

  const pipe = rest.indexOf(" | ");
  if (pipe === -1) return null;

  const weapon = rest.slice(0, pipe).trim();
  const after = rest.slice(pipe + 3).trim(); // ex. "Redline (Field-Tested)"

  const m = after.match(/^(.*) \(([^)]+)\)$/);
  if (!m) return null;

  const name = m[1].trim();
  const exterior = m[2].trim();
  if (!weapon || !name) return null;
  if (!EXTERIOR_SET.has(exterior)) return null; // exclut ce qui n'a pas d'usure standard

  return { weapon, name, exterior, category, isSpecial };
}
