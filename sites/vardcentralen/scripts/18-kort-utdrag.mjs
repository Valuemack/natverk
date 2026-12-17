// Utdrag ur 1177-korten (data/raw/1177-kort/<hsa>.json, scripts/03) med de fält som sidorna använder: telefon, tider,
// adresser, listningsregler, mottagningens egna texter, huvudman och e-tjänster/drop-in-text. Rådatan är gitignorerad
// och finns inte när bygget körs utan cache, så utdraget checkas in i src/data/kort-1177.json (som jour-narakut.json,
// scripts/17). Saknas rådatan behålls det incheckade utdraget.
// Ombyggnaden 2026-12-17.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(ROT, "data", "raw", "1177-kort");
const ut = path.join(ROT, "src", "data", "kort-1177.json");
if (!fs.existsSync(dir)) {
  console.log("Ingen rådata för 1177-korten – behåller", path.relative(ROT, ut));
  process.exit(0);
}
// Bara mottagningarna i dagens data/enheter.json tas med. Utdraget är facit för vilka mottagningar som byggs
// (filtret i src/site.js), så att en cachemiss i CI med äldre enheter.json inte ger sidor för nedlagda mottagningar.
const E = JSON.parse(fs.readFileSync(path.join(ROT, "data", "enheter.json"), "utf8"));
const hsa = new Set((Array.isArray(E) ? E : E.enheter).map((e) => e.extra?.hsa_id).filter(Boolean));
const FALT = ["Phone", "BusinessHours", "UnitListingRelation", "PracticalInformation", "TemporaryInformation", "PatientInformation",
  "OwnerAndFinancing", "RoadDescription", "PostalAddress", "Address", "AccessibilityUrl", "IndoorRouteDescription"];
const kort = {};
for (const h of [...hsa].sort()) {
  const f = path.join(dir, `${h}.json`);
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  const c = j.card ?? null;
  const card = c ? Object.fromEntries(FALT.filter((k) => c[k] != null).map((k) => [k, c[k]])) : null;
  if (card && c._flags) card._flags = { dropinText: c._flags.dropinText, eServiceNames: c._flags.eServiceNames };
  kort[h] = { hamtad: j.hamtad ?? null, card };
}
fs.writeFileSync(ut, JSON.stringify({ kalla: "1177 Hitta vård (Inera): mottagningarnas kontaktkort", kort }));
console.log(`${Object.keys(kort).length} kort -> ${path.relative(ROT, ut)} (${Math.round(fs.statSync(ut).size / 1024)} kB)`);

// Antal tillfrågade i Nationell patientenkät (Vårdbetygs öppna data, CC BY 4.0) för samma mottagningar -> src/data/npe-inbjudna.json.
const csv = path.join(ROT, "data", "raw", "vardbetyg-vardcentraler.csv");
if (fs.existsSync(csv)) {
  const [h, ...r] = fs.readFileSync(csv, "utf8").split(/\r?\n/).filter(Boolean).map((x) => x.split(","));
  const i = { hsa: h.indexOf("hsa_id"), inv: h.indexOf("invited"), ans: h.indexOf("answered") };
  const inb = {};
  // Raden delas på komma; namn med komma förskjuter kolumnerna, så bara rader med rätt antal fält används.
  for (const x of r) if (x.length === h.length && hsa.has(x[i.hsa])) inb[x[i.hsa]] = { inv: +x[i.inv], ans: +x[i.ans] };
  const ut2 = path.join(ROT, "src", "data", "npe-inbjudna.json");
  fs.writeFileSync(ut2, JSON.stringify({ kalla: "Vårdbetyg, Nationell patientenkät (CC BY 4.0)", inb }));
  console.log(`${Object.keys(inb).length} enkätrader -> ${path.relative(ROT, ut2)}`);
}
