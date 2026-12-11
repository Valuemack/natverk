// Hämtar SCB:s öppna geodata och tabeller till radata/scb/ i repo-roten (gitignorerad, committas aldrig).
// Ägaren godkände nedladdningen 2026-12-11. Licens: CC0 enligt SCB:s användningsvillkor för öppna data
// (https://scb.se/om-scb/om-scb.se-och-anvandningsvillkor/). Vi anger ändå SCB som källa på sidorna.
// Filerna kan läsas av andra sajter (till exempel jourapotek): se radata/scb/KALLOR.json för format och datum.
//
//   befolkning_1km_2025.gpkg  SCB, befolkning per 1 km-ruta 31 dec 2025 (kön, femårsklasser), SWEREF 99 TM
//   RegSO_2025.gpkg           SCB, regionala statistikområden 2025 (polygoner, kommunkod, namn), SWEREF 99 TM
//   TAB6574-RegSO-2025.csv    SCB, folkmängd per RegSO 31 dec 2025 (PxWeb API v2)
//   Smaorter-2025.json        SCB, småorter 2025 (kod, befolkning, landareal; ingen geometri) via WFS
//   TAB628-2025.json          SCB, folkmängd, landareal och invånare per km² per kommun 2002 och 2025
//   TAB6897-2025.json         SCB, folkmängd i och utanför tätort per kommun 2025
//
// Kör: node sites/skyddsrum/scripts/05-hamta-scb.mjs  (hoppar över filer som redan finns; --om hämtar om)
import { mkdirSync, existsSync, writeFileSync, statSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const MAPP = resolve(ROT, "radata/scb");
const UA = "narmasteskyddsrum-bygg/1.0";
const OM = process.argv.includes("--om");
const WFS = "https://geodata.scb.se/geoserver/stat/wfs?service=WFS&REQUEST=GetFeature&version=1.1.0&outputFormat=geopackage&TYPENAMES=";
const PX = "https://statistikdatabasen.scb.se/api/v2/tables/";

const FILER = [
  { fil: "befolkning_1km_2025.gpkg", url: WFS + "stat:befolkning_1km_2025", beskrivning: "Befolkning per 1 km-ruta 31 dec 2025, totalt, kön och femårsklasser. Rutor utan befolkning saknas. EPSG:3006." },
  { fil: "RegSO_2025.gpkg", url: WFS + "stat:RegSO_2025", beskrivning: "Regionala statistikområden 2025 med regsokod, regsonamn, kommunkod. EPSG:3006." },
  { fil: "Smaorter-2025.json", url: "https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=1.1.0&request=GetFeature&outputFormat=application/json&typeName=stat:Smaorter_2025&propertyName=kod,befolkning,landareal_varde", beskrivning: "Småorter 2025 utan geometri: kod (kommunkoden först), befolkning, landareal (ha)." },
  { fil: "TAB628-2025.json", url: PX + "TAB628/data?lang=sv&valueCodes[Region]=*&valueCodes[Kon]=1%2B2&valueCodes[ContentsCode]=BE0101U1,BE0101U2,BE0101U3&valueCodes[Tid]=2002,2025&outputFormat=json-stat2", beskrivning: "Folkmängd, landareal och invånare per km² per region 2002 och 2025." },
  { fil: "TAB6897-2025.json", url: PX + "TAB6897/data?lang=sv&valueCodes[Region]=*&valueCodes[TypOmr]=IT,UT,TOT&valueCodes[ContentsCode]=000004UF&valueCodes[Tid]=2025&outputFormat=json-stat2", beskrivning: "Folkmängd i och utanför tätort per kommun 2025." },
];

mkdirSync(MAPP, { recursive: true });
const hamta = async (url) => {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 120)}`);
  return Buffer.from(await r.arrayBuffer());
};
const logg = [];
for (const f of FILER) {
  const ut = resolve(MAPP, f.fil);
  if (!existsSync(ut) || OM) { console.log("hämtar", f.fil); writeFileSync(ut, await hamta(f.url)); }
  logg.push({ ...f, byte: statSync(ut).size, hamtad: statSync(ut).mtime.toISOString().slice(0, 10) });
}
// Folkmängd per RegSO (TAB6574) kräver koderna, som läses ur RegSO-filen.
const { DatabaseSync } = await import("node:sqlite");
const db = new DatabaseSync(resolve(MAPP, "RegSO_2025.gpkg"), { readOnly: true });
const tabell = db.prepare("select table_name from gpkg_contents where data_type='features'").get().table_name;
const koder = db.prepare(`select regsokod from "${tabell}"`).all().map((r) => r.regsokod);
db.close();
const csvFil = resolve(MAPP, "TAB6574-RegSO-2025.csv");
if (!existsSync(csvFil) || OM) {
  let ut = "";
  for (let i = 0; i < koder.length; i += 100) {
    const del = koder.slice(i, i + 100).map((k) => `${k}_RegSO2025`).join(",");
    const t = (await hamta(`${PX}TAB6574/data?lang=sv&valueCodes[Region]=${del}&valueCodes[Alder]=totalt&valueCodes[Kon]=1%2B2&valueCodes[ContentsCode]=000007Y7&valueCodes[Tid]=2025&outputFormat=csv`)).toString("utf8");
    ut += i === 0 ? t : t.split("\n").slice(1).join("\n");
  }
  writeFileSync(csvFil, ut);
}
logg.push({ fil: "TAB6574-RegSO-2025.csv", url: PX + "TAB6574/data (Region=<regsokod>_RegSO2025, Alder=totalt, Kon=1+2, Tid=2025, csv)", beskrivning: "Folkmängd per RegSO 31 dec 2025.", byte: statSync(csvFil).size, hamtad: statSync(csvFil).mtime.toISOString().slice(0, 10) });
writeFileSync(resolve(MAPP, "KALLOR.json"), JSON.stringify({
  kalla: "Statistiska centralbyrån (SCB)", licens: "CC0 (SCB:s användningsvillkor för öppna data och geodata)",
  villkor: "https://scb.se/om-scb/om-scb.se-och-anvandningsvillkor/", godkand: "Ägaren godkände nedladdningen 2026-12-11",
  format: "GeoPackage (SQLite, läs med node:sqlite; geometri som GPKG-blob med WKB, EPSG:3006) samt json-stat2 och csv",
  filer: logg,
}, null, 2));
console.log(logg.map((l) => `${l.fil} ${(l.byte / 1e6).toFixed(1)} MB`).join("\n"));
