// Grillplatser ur OpenStreetMap (leisure=firepit, amenity=bbq; ODbL), i kort form för lekplatssidorna.
// Läser den härledda databasen som friluft-sajten redan har byggt ur Geofabrik-uttaget (sites/friluft/data/friluft.json,
// OSM-datum i dess meta) och skriver data/grillplatser.json med bara läge, namn och kommun.
//
// Kan bara köras lokalt: sites/friluft/data/ är inte incheckad. Det är data/grillplatser.json som checkas in och
// som bygget (även nattbygget) läser.
//
//   node scripts/grillplatser.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IN = path.resolve(ROT, "../friluft/data/friluft.json");
const d = JSON.parse(fs.readFileSync(IN, "utf8"));
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const poster = d.objekt.filter((o) => o.typ === "grillplats" && o.lat != null)
  .map((o) => ({ lat: r5(o.lat), lon: r5(o.lon), namn: o.osmNamn ?? null, kommun: o.kommun ?? null }));
const ut = { kalla: "OpenStreetMap (leisure=firepit, amenity=bbq), © OpenStreetMap-bidragsgivare, ODbL", osmDatum: d.meta?.osm_datum ?? null, poster };
fs.writeFileSync(path.join(ROT, "data/grillplatser.json"), JSON.stringify(ut));
console.log(`${poster.length} grillplatser, OSM-datum ${ut.osmDatum}`);
