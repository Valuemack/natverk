// Skriver data/tatorter.json: SCB:s tätorter 2025 (namn, invånare, mittpunkt) per kommunkod. Folkmängden per kommun
// kommer från packages/core/src/folkmangd.js (SCB, samma som övriga sajter).
// Kommunsidorna räknar avståndet från varje tätort till närmaste apotek vid bygget, så att det följer apoteksdatan.
//
//   node scripts/scb-tatorter.mjs
//
// Indata som redan finns i repot (hämtade av andra sajter, öppna data):
//   ../brevladorna/kalldata/scb/Tatorter_2025.json  (SCB, Statistiska tätorter 2025, CC0), hämtad från
//   https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=stat:Tatorter_2025&outputFormat=application/json&srsName=EPSG:4326
// Mittpunkten är medelvärdet av hörnen i tätortens yttre gräns (samma metod som brevladorna.se).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TAT = path.join(ROT, "..", "brevladorna", "kalldata", "scb", "Tatorter_2025.json");

const polygoner = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const perKommun = {};
for (const f of JSON.parse(fs.readFileSync(TAT, "utf8")).features) {
  let sx = 0, sy = 0, n = 0;
  for (const poly of polygoner(f.geometry)) for (const [x, y] of poly[0]) { sx += x; sy += y; n++; }
  if (!n) continue;
  const kod = f.properties.kod;
  const namn = (f.properties.officielltnamn ?? "").replace(/_?\s*preliminär beteckning\s*$/i, "").trim();
  if (!namn) continue;
  (perKommun[kod.slice(0, 4)] ??= []).push({ namn, bef: f.properties.befolkning ?? 0, lat: +(sy / n).toFixed(5), lon: +(sx / n).toFixed(5) });
}
for (const l of Object.values(perKommun)) l.sort((a, b) => b.bef - a.bef);

const ut = {
  kalla: "SCB, Statistiska tätorter 2025 (referensdag 2025-12-31), öppna geodata (CC0)",
  tatorter: perKommun,
};
fs.writeFileSync(path.join(ROT, "data", "tatorter.json"), JSON.stringify(ut));
console.log(Object.keys(perKommun).length, "kommuner,", Object.values(perKommun).flat().length, "tätorter");
