// Utdrag ur laddstolpar-sajtens laddstationer (OpenStreetMap, ODbL, © OpenStreetMap-bidragsgivare) till data/laddstationer-osm.json.
// Bara de fält parkeringssidorna använder: namn, operatör, läge, högsta effekt, likström (snabbladdning) och antal uttag.
// Filen är incheckad, eftersom ../laddstationer/data inte är det; kör om skriptet lokalt när laddstationsdatan hämtats på nytt:
//   node scripts/laddstationer-utdrag.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const kalla = path.join(ROT, "../laddstationer/data/laddstationer.json");
const alla = JSON.parse(fs.readFileSync(kalla, "utf8"));
// Stationer bara för kunder (access=customers) tas inte med.
const ut = alla.filter((s) => s.lat != null && s.lon != null && !s.extra?.kund).map((s) => ({
  namn: s.namn, kedja: s.kedja ?? null, lat: +s.lat.toFixed(6), lon: +s.lon.toFixed(6),
  kw: s.extra?.maxKw ?? null, dc: !!s.extra?.dc, uttag: s.extra?.uttag ?? null, kommun: s.kommun ?? null, gata: s.gatuadress ?? s.extra?.gataNara ?? null,
}));
const datum = alla.map((s) => s.uppdaterad).filter(Boolean).sort().at(-1) ?? null;
fs.writeFileSync(path.join(ROT, "data/laddstationer-osm.json"), JSON.stringify({ kalla: "OpenStreetMap (ODbL), © OpenStreetMap-bidragsgivare", hamtad: datum, stationer: ut }));
console.log(`${ut.length} laddstationer, data från ${datum}`);
