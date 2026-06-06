/**
 * Parse une valeur monétaire renvoyée par une source (ex. Steam "$1,234.56").
 * Renvoie null si non parsable. Hypothèse : format US (virgule = milliers, point = décimale).
 */
export function parseMoney(raw: string | number | null | undefined): number | null {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;

  // Retire tout sauf chiffres, points et virgules.
  const cleaned = raw.replace(/[^0-9.,]/g, "");
  if (!cleaned) return null;

  // Format US : on supprime les virgules de milliers, on garde le point décimal.
  const normalized = cleaned.replace(/,/g, "");
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : null;
}
