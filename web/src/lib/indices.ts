import type { ParsedSkin } from "./parse";
import type { SourceId } from "./types";

/** Les indices sont stockés comme des pseudo-symboles dans la table candles. */
export const INDEX_SOURCE = "index" as SourceId;

export interface IndexDef {
  id: string;
  name: string;
}

export const INDICES: IndexDef[] = [
  { id: "idx-cs2", name: "CS2 Composite" },
  { id: "idx-knives", name: "Couteaux" },
  { id: "idx-gloves", name: "Gants" },
  { id: "idx-ak47", name: "AK-47" },
  { id: "idx-awp", name: "AWP" },
];

function isGlove(weapon: string): boolean {
  return weapon.includes("Gloves") || weapon === "Hand Wraps";
}

const mean = (arr: number[]): number | null =>
  arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : null;

/**
 * Niveau de chaque indice = prix moyen de ses constituants (le % de variation est
 * la mesure utile ; l'absolu donne un repère). CS2 Composite = top 500 liquidité.
 */
export function computeIndexLevels(
  items: { price: number; qty: number | null; parsed: ParsedSkin }[],
): { id: string; level: number }[] {
  const cs2 = [...items]
    .sort((a, b) => (b.qty ?? 0) - (a.qty ?? 0))
    .slice(0, 500)
    .map((i) => i.price);
  const knives = items.filter((i) => i.parsed.isSpecial && !isGlove(i.parsed.weapon)).map((i) => i.price);
  const gloves = items.filter((i) => i.parsed.isSpecial && isGlove(i.parsed.weapon)).map((i) => i.price);
  const ak = items.filter((i) => i.parsed.weapon === "AK-47").map((i) => i.price);
  const awp = items.filter((i) => i.parsed.weapon === "AWP").map((i) => i.price);

  const out: { id: string; level: number }[] = [];
  const add = (id: string, arr: number[]) => {
    const m = mean(arr);
    if (m != null) out.push({ id, level: m });
  };
  add("idx-cs2", cs2);
  add("idx-knives", knives);
  add("idx-gloves", gloves);
  add("idx-ak47", ak);
  add("idx-awp", awp);
  return out;
}
