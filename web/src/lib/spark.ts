// Petite série de prix déterministe (pour l'aperçu sparkline des skins non suivis).
// Stable pour un même slug => pas de scintillement entre les rendus.

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Série synthétique ~déterministe se terminant près de `base`. */
export function syntheticSeries(seed: string, base: number, n = 32): number[] {
  const rnd = mulberry32(hashSeed(seed));
  const out: number[] = [];
  let p = base * (0.82 + rnd() * 0.12);
  for (let i = 0; i < n; i++) {
    const drift = (rnd() - 0.47) * 0.05;
    p = Math.max(0.01, p * (1 + drift));
    out.push(p);
  }
  const scale = base / out[out.length - 1];
  return out.map((v) => v * scale);
}
