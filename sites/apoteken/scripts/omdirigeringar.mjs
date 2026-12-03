// Skriver dist/_redirects efter bygget: 301 för varje sida i sammanslagning-utford.csv (fran;till;skal).
// Körs av "npm run build" (astro build && node scripts/omdirigeringar.mjs), alltså även i dagliga bygget.
//
// Cloudflare Pages tillåter 2 000 statiska + 100 dynamiska regler, och en regel följs ALLTID, även om sidan finns
// (developers.cloudflare.com/pages/configuration/redirects/). Därför kontrolleras varje regel mot dist:
//   - källan får inte finnas som sida (då har datan ändrats så att sidan byggs igen – regeln hoppas över),
//   - målsidan måste finnas, och ankaret (#apotek) måste finnas på målsidan; annars tas ankaret bort,
//   - varje källa skrivs både med och utan avslutande snedstreck (/a/b/ och /a/b).
// Blir det för många regler avbryts bygget (hellre ett stoppat bygge än tysta 404:or).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROT, "dist");
const MAX_STATISKA = 2000;
const fil = (u) => path.join(DIST, decodeURIComponent(u), "index.html");
const finns = (u) => fs.existsSync(fil(u));

const rader = fs.readFileSync(path.join(ROT, "sammanslagning-utford.csv"), "utf8").replace(/^﻿/, "").split(/\r?\n/).slice(1).filter(Boolean)
  .map((l) => { const [fran, till] = l.split(";"); const t = new URL(till); return { fran: new URL(fran).pathname, sida: t.pathname, ankare: t.hash.slice(1) }; });

const html = new Map();
const harAnkare = (sida, id) => {
  if (!html.has(sida)) html.set(sida, fs.readFileSync(fil(sida), "utf8"));
  return html.get(sida).includes(`id="${id}"`);
};

const regler = [], hoppade = [], utanAnkare = [];
for (const r of rader) {
  if (finns(r.fran)) { hoppade.push(r.fran); continue; }
  if (!finns(r.sida)) throw new Error(`Målet finns inte: ${r.fran} → ${r.sida}`);
  let till = r.sida;
  if (r.ankare) {
    if (harAnkare(r.sida, r.ankare)) till += `#${r.ankare}`;
    else utanAnkare.push(r.fran);
  }
  regler.push({ fran: r.fran, till });
}
// Inga kedjor: inget mål får självt vara en källa.
const kallor = new Set(regler.map((r) => r.fran));
for (const r of regler) if (kallor.has(r.till.split("#")[0])) throw new Error(`Kedja av omdirigeringar: ${r.fran} → ${r.till}`);

const statiska = regler.flatMap((r) => [`${r.fran} ${r.till} 301`, `${r.fran.replace(/\/$/, "")} ${r.till} 301`]);
if (statiska.length > MAX_STATISKA) throw new Error(`${statiska.length} statiska regler – Cloudflare Pages tillåter ${MAX_STATISKA}.`);

const ut = path.join(DIST, "_redirects");
const HUVUD = "# Genereras av scripts/omdirigeringar.mjs vid varje bygge ur sammanslagning-utford.csv – ändra inte för hand.";
// Regler från public/_redirects (om sådana finns) behålls; ett tidigare genererat block ersätts.
const fore = fs.existsSync(ut) ? fs.readFileSync(ut, "utf8").split(HUVUD)[0].trimEnd() : "";
fs.writeFileSync(ut, (fore ? fore + "\n" : "") + [
  HUVUD,
  `# ${regler.length} sammanslagna sidor, ${statiska.length} statiska regler (med och utan avslutande snedstreck).`,
  ...statiska,
].join("\n") + "\n");
console.log(`_redirects: ${regler.length} sammanslagna sidor → ${statiska.length} statiska regler (gräns ${MAX_STATISKA}).` +
  (hoppade.length ? ` Hoppade över ${hoppade.length} (sidan finns igen): ${hoppade.slice(0, 5).join(", ")}.` : "") +
  (utanAnkare.length ? ` ${utanAnkare.length} utan ankare (apoteket finns inte längre på målsidan): ${utanAnkare.slice(0, 5).join(", ")}.` : ""));
