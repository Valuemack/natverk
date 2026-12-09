// Hämtar laddstationer och Europavägar (E4, E6, E18, E20) i Sverige från OpenStreetMap via Overpass.
// Rådata → data/raw/*.json. Filer yngre än 20 h återanvänds. Ett anrop åt gången (Overpass-regler).
//   node scripts/01-hamta.mjs [--fresh]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { overpass, writeJSON, sleep, log } from "../../osm-data/scripts/lib.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const FRESH = process.argv.includes("--fresh");
const SE = 'area["ISO3166-1"="SE"][admin_level=2]->.se;';
const HEAD = '[out:json][timeout:600][maxsize:1000000000];';

const FRAGOR = {
  laddning: `${HEAD}${SE}nwr[amenity=charging_station](area.se);out tags center;`,
  // Huvudvägarnas geometri: vägar med ref som innehåller E 4/E 6/E 18/E 20 (motorväg, motortrafikled, landsväg).
  evagar: `${HEAD}${SE}way[highway~"^(motorway|trunk|primary)$"][ref~"(^|;)\\\\s*E ?(4|6|18|20)\\\\s*(;|$)"](area.se);out tags geom;`,
};

fs.mkdirSync(RAW, { recursive: true });
let forsta = true;
for (const [namn, q] of Object.entries(FRAGOR)) {
  const fil = path.join(RAW, `${namn}.json`);
  if (!FRESH && fs.existsSync(fil) && (Date.now() - fs.statSync(fil).mtimeMs) / 3.6e6 < 20) { log(`${namn}: cache`); continue; }
  if (!forsta) await sleep(10_000);
  forsta = false;
  const j = await overpass(q, { label: namn, timeoutMs: 600_000 });
  writeJSON(fil, { fetched: new Date().toISOString(), osm_base: j.osm3s?.timestamp_osm_base, elements: j.elements });
}
log("klart");
