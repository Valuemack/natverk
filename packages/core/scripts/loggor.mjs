// Gör sajternas logga och favicons av källbilderna i packages/core/loggor/<tema>.png.
//   node packages/core/scripts/loggor.mjs            # alla sajter med logga: true i stilar.js
//   node packages/core/scripts/loggor.mjs apoteken   # bara en sajt
// Skriver till sites/<sajt>/public/: logga.webp (sidhuvudet), favicon-48.png, favicon-192.png, apple-touch-icon.png.
// Källbilderna är genererade med gpt-image-2.6 (platta vektormärken, ingen text) och sparade i 512 px.
import sharp from "sharp";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stilFor } from "../src/stilar.js";

const ROT = resolve(fileURLToPath(import.meta.url), "../../../..");
const KALLA = join(ROT, "packages/core/loggor");
const valda = process.argv.slice(2);

for (const sajt of readdirSync(join(ROT, "sites"))) {
  if (valda.length && !valda.includes(sajt)) continue;
  const sitejs = join(ROT, "sites", sajt, "src/site.js");
  if (!existsSync(sitejs)) continue;
  const tema = readFileSync(sitejs, "utf8").match(/tema:\s*"([a-z]+)"/)?.[1];
  if (!tema || !stilFor(tema).logga) continue;
  const src = join(KALLA, `${tema}.png`);
  if (!existsSync(src)) { console.warn(`${sajt}: saknar ${src}`); continue; }
  const pub = join(ROT, "sites", sajt, "public");
  const trimmad = await sharp(src).trim({ threshold: 10 }).toBuffer();
  const ruta = (n, luft = 0, bg = { r: 0, g: 0, b: 0, alpha: 0 }) => sharp(trimmad)
    .resize(n - 2 * luft, n - 2 * luft, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: luft, bottom: luft, left: luft, right: luft, background: bg });
  await ruta(192).webp({ quality: 88, alphaQuality: 90 }).toFile(join(pub, "logga.webp"));
  await ruta(48, 1).png({ palette: true, compressionLevel: 9 }).toFile(join(pub, "favicon-48.png"));
  await ruta(192, 8).png({ palette: true, compressionLevel: 9 }).toFile(join(pub, "favicon-192.png"));
  // Apple lägger inte genomskinlighet snyggt: vit platta med luft runt märket.
  await sharp(await ruta(180, 20, { r: 255, g: 255, b: 255, alpha: 1 }).png().toBuffer()).flatten({ background: "#ffffff" })
    .png({ palette: true, compressionLevel: 9 }).toFile(join(pub, "apple-touch-icon.png"));
  console.log(`${sajt} (${tema}): logga och favicons klara`);
}
