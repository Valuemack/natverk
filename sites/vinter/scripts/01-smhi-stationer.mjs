// SMHI:s öppna meteorologiska observationer, parameter 8 = snödjup (momentanvärde kl 06, 1 gång/dygn).
// Licens: Creative Commons Erkännande 4.0 (CC BY 4.0), se data/LICENS-OCH-KALLOR.txt.
// Utdata: data/raw/smhi-stationer.json (aktiva stationer).
import path from "node:path";
import { RAW, hamta, skrivJson, log } from "./lib.mjs";

const URL = "https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/8.json";
const j = await hamta(URL);
const aktiva = j.station.filter((s) => s.active).map((s) => ({
  id: s.id ?? Number(s.key),
  namn: s.name,
  agare: s.owner,
  lat: s.latitude,
  lon: s.longitude,
  hojd: s.height,
  fran: new Date(s.from).toISOString().slice(0, 10),
  till: new Date(s.to).toISOString().slice(0, 10),
}));
skrivJson(path.join(RAW, "smhi-stationer.json"), { hamtad: new Date().toISOString(), antalTotalt: j.station.length, stationer: aktiva });
log(`${aktiva.length} aktiva snödjupsstationer av ${j.station.length}`);
