// Hämtar tandvårdsmottagningar i Sverige från OpenStreetMap (Overpass) till data/raw/dentist.json.
// amenity=dentist och healthcare=dentist (noder, vägar, relationer, med centrumpunkt).
// Återanvänder Overpass-klienten i ../osm-data (endast läsning). Cache: filer < 20 h återanvänds.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { overpass, log } from "../../osm-data/scripts/lib.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UT = path.join(ROT, "data", "raw", "dentist.json");

if (fs.existsSync(UT) && (Date.now() - fs.statSync(UT).mtimeMs) / 3.6e6 < 20 && !process.argv.includes("--tvinga")) {
  log("dentist.json är färsk, hoppar över hämtning");
  process.exit(0);
}

const Q = `[out:json][timeout:300];
area["ISO3166-1"="SE"][admin_level=2]->.se;
(
  nwr["amenity"="dentist"](area.se);
  nwr["healthcare"="dentist"](area.se);
);
out center tags;`;

const json = await overpass(Q, { label: "dentist", timeoutMs: 300_000 });
fs.mkdirSync(path.dirname(UT), { recursive: true });
fs.writeFileSync(UT, JSON.stringify({ hamtad: new Date().toISOString(), osm_base: json.osm3s?.timestamp_osm_base ?? null, elements: json.elements }));
log(`sparade ${json.elements.length} objekt till data/raw/dentist.json`);
