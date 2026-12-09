// Ortstyp (OSM place=city/town/suburb …) för ortnamnen i skyddsrumsdatan, till data/orttyp.json.
// Används för att inte ge en egen sida åt en stad (place=town/city) vars skyddsrum delats upp på dess stadsdelar.
// Saknas OSM-råfilen behålls förra filen.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROT, "..", "osm-data", "data", "raw", "places.json");
if (!existsSync(RAW)) { console.log("places.json saknas – behåller data/orttyp.json"); process.exit(0); }
const namn = new Set(JSON.parse(readFileSync(join(ROT, "data", "skyddsrum.json"), "utf8")).skyddsrum.map((s) => s.ort).filter(Boolean));
const ut = {};
for (const p of JSON.parse(readFileSync(RAW, "utf8")).elements) {
  const n = p.tags?.["name:sv"] || p.tags?.name;
  if (n && namn.has(n) && p.tags.place) (ut[n] ??= []).includes(p.tags.place) || ut[n].push(p.tags.place);
}
writeFileSync(join(ROT, "data", "orttyp.json"), JSON.stringify(ut));
console.log(`orttyp: ${Object.keys(ut).length} namn`);
