// Utdrag ur 1177:s jour- och närakutregister (data/raw/1177-jour.json, data/raw/1177-narakut.json, scripts/07) med de
// fält som sidorna använder. Rådatan är gitignorerad och finns inte när bygget körs utan cache, så utdraget checkas in i
// src/data/jour-narakut.json (som src/data/vardtyper-mottagningar.json). Saknas rådatan behålls det incheckade utdraget.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const raw = (f) => path.join(ROT, "data", "raw", f);
const ut = path.join(ROT, "src", "data", "jour-narakut.json");
if (!fs.existsSync(raw("1177-jour.json")) || !fs.existsSync(raw("1177-narakut.json"))) {
  console.log("Ingen rådata för jour/närakut – behåller", path.relative(ROT, ut));
  process.exit(0);
}
const falt = (j) => ({ HsaId: j.HsaId, Heading: j.Heading, Address: j.Address, PhoneNumber: j.PhoneNumber, Latitude: j.Latitude, Longitude: j.Longitude, Url: j.Url });
const las = (f) => JSON.parse(fs.readFileSync(raw(f), "utf8"));
const J = las("1177-jour.json"), N = las("1177-narakut.json");
const data = {
  kalla: "1177 Hitta vård (Inera): jourmottagningar och närakuter",
  jour: { hamtad: J.hamtad, kalla: J.kalla, enheter: (J.enheter ?? []).map(falt) },
  narakut: { hamtad: N.hamtad, kalla: N.kalla, enheter: (N.enheter ?? []).map(falt) },
};
fs.writeFileSync(ut, JSON.stringify(data));
console.log(`jour ${data.jour.enheter.length}, närakut ${data.narakut.enheter.length} -> ${path.relative(ROT, ut)}`);
