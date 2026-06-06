import type { TrackedSkin } from "./types";

/** Génère un slug stable et URL-friendly à partir d'un market_hash_name. */
export function slugify(marketHashName: string): string {
  return marketHashName
    .toLowerCase()
    .replace(/[|()]/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Construit un TrackedSkin ; le slug est dérivé (= slug du catalogue). */
function track(marketHashName: string, weapon: string, name: string, exterior: string): TrackedSkin {
  return { slug: slugify(marketHashName), marketHashName, weapon, name, exterior };
}

/**
 * Skins activement suivis : un historique de bougies réel se construit pour eux
 * (via `npm run ingest` / le worker). Le reste du catalogue (~11k) est browsable
 * mais n'a pas d'historique tant qu'il n'est pas suivi.
 *
 * ⚠️ Coût Steam : chaque skin = 1 appel priceoverview throttlé. Garder la liste raisonnable.
 */
export const TRACKED_SKINS: TrackedSkin[] = [
  track("AK-47 | Redline (Field-Tested)", "AK-47", "Redline", "Field-Tested"),
  track("AWP | Asiimov (Field-Tested)", "AWP", "Asiimov", "Field-Tested"),
  track("AK-47 | Asiimov (Field-Tested)", "AK-47", "Asiimov", "Field-Tested"),
  track("M4A4 | Asiimov (Field-Tested)", "M4A4", "Asiimov", "Field-Tested"),
  track("AK-47 | Vulcan (Minimal Wear)", "AK-47", "Vulcan", "Minimal Wear"),
  track("AWP | Neo-Noir (Factory New)", "AWP", "Neo-Noir", "Factory New"),
  track("M4A1-S | Hyper Beast (Field-Tested)", "M4A1-S", "Hyper Beast", "Field-Tested"),
  track("USP-S | Kill Confirmed (Minimal Wear)", "USP-S", "Kill Confirmed", "Minimal Wear"),
  track("Desert Eagle | Blaze (Factory New)", "Desert Eagle", "Blaze", "Factory New"),
  track("Glock-18 | Fade (Factory New)", "Glock-18", "Fade", "Factory New"),
  track("AK-47 | Case Hardened (Field-Tested)", "AK-47", "Case Hardened", "Field-Tested"),
  track("AWP | Hyper Beast (Field-Tested)", "AWP", "Hyper Beast", "Field-Tested"),
  track("AK-47 | Bloodsport (Factory New)", "AK-47", "Bloodsport", "Factory New"),
  track("AWP | Wildfire (Factory New)", "AWP", "Wildfire", "Factory New"),
  track("Desert Eagle | Code Red (Factory New)", "Desert Eagle", "Code Red", "Factory New"),
  track("M4A1-S | Printstream (Field-Tested)", "M4A1-S", "Printstream", "Field-Tested"),
  track("AK-47 | The Empress (Field-Tested)", "AK-47", "The Empress", "Field-Tested"),
  track("USP-S | Orion (Factory New)", "USP-S", "Orion", "Factory New"),
  track("Glock-18 | Water Elemental (Factory New)", "Glock-18", "Water Elemental", "Factory New"),
  track("AWP | Lightning Strike (Factory New)", "AWP", "Lightning Strike", "Factory New"),
  track("M4A4 | The Emperor (Factory New)", "M4A4", "The Emperor", "Factory New"),
  track("AK-47 | Frontside Misty (Field-Tested)", "AK-47", "Frontside Misty", "Field-Tested"),
  track("AWP | Containment Breach (Field-Tested)", "AWP", "Containment Breach", "Field-Tested"),
  track("M4A1-S | Player Two (Factory New)", "M4A1-S", "Player Two", "Factory New"),
];

export function getSkinBySlug(slug: string): TrackedSkin | undefined {
  return TRACKED_SKINS.find((s) => s.slug === slug);
}
