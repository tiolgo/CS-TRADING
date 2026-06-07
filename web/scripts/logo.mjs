// Détoure le logo (blanc sur noir) → blanc sur fond transparent (alpha = luminance), puis trim.
//   node scripts/logo.mjs
import sharp from "sharp";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), ".."); // depuis web/ → racine projet
const SRC = path.join(ROOT, "visuals", "kling_20260607_作品_Logo_desig_5491_0.png");
const OUT = path.resolve(process.cwd(), "public", "logo.png");

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const lum = Math.max(data[i], data[i + 1], data[i + 2]); // blanc→255, noir→0
  data[i] = 255;
  data[i + 1] = 255;
  data[i + 2] = 255;
  data[i + 3] = lum; // alpha = luminance
}

await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
  .trim()
  .resize({ width: 720, withoutEnlargement: true })
  .png()
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
console.log(`✅ logo.png écrit (${meta.width}×${meta.height}, transparent) → ${OUT}`);
