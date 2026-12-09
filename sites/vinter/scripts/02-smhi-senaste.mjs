// Senaste fyra månaderna snödjup per aktiv station (SMHI "latest-months").
// Ett anrop per station, max 1/s. Cache: hoppar över stationer hämtade senaste 12 h.
// Utdata: data/raw/smhi-senaste/<id>.json  { id, varden: [[ "YYYY-MM-DD", meter|null, kvalitet ], ...] }
import path from "node:path";
import { RAW, hamta, lasJson, skrivJson, alderTimmar, log } from "./lib.mjs";

const MAPP = path.join(RAW, "smhi-senaste");
const { stationer } = lasJson(path.join(RAW, "smhi-stationer.json"));
const maxAlder = Number(process.env.MAX_ALDER_H ?? 12);
let hamtade = 0, fel = 0;
for (const s of stationer) {
  const fil = path.join(MAPP, `${s.id}.json`);
  if (alderTimmar(fil) < maxAlder) continue;
  try {
    const j = await hamta(`https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/8/station/${s.id}/period/latest-months/data.json`);
    const varden = (j?.value ?? []).map((v) => [new Date(v.date).toISOString().slice(0, 10), v.value === "" || v.value == null ? null : Number(v.value), v.quality]);
    skrivJson(fil, { id: s.id, hamtad: new Date().toISOString(), varden });
    hamtade++;
    if (hamtade % 50 === 0) log(`${hamtade} hämtade`);
  } catch (e) {
    fel++;
    log(`fel ${s.id} ${s.namn}: ${e.message}`);
  }
}
log(`klart: ${hamtade} hämtade, ${fel} fel`);
