// Lägger in Brings utlämningsställen i Sverige (Bring Pickup Point API, /SE/all) i ombudsdatan.
// Ersätter de Bring-platser som kom från OpenStreetMap: Brings egen lista är fullständig och har adress och öppettider.
//
//   node scripts/bring-ombud.mjs [kalldata/bring/SE-all-ÅÅÅÅ-MM-DD.json]
//
// Hämtning (görs av ägaren eller lokalt, nyckeln ligger i natverk/.hemligt/bring.json och checkas aldrig in):
//   GET https://api.bring.com/pickuppoint/api/pickuppoint/SE/all.json
//   med X-Mybring-API-Uid, X-Mybring-API-Key och X-Bring-Client-URL.
// Råfilen sparas i kalldata/bring/, som inte checkas in.
//
// Kommun: majoriteten av PostNords brevlådor med samma postnummer; finns inget sådant, kommunen för närmaste brevlåda.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const KALL = path.join(ROT, "kalldata/bring");
const fil = process.argv[2] ?? path.join(KALL, fs.readdirSync(KALL).filter((f) => /^SE-all-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().pop());
const hamtad = fil.match(/(\d{4}-\d{2}-\d{2})/)[1];
const punkter = JSON.parse(fs.readFileSync(fil, "utf8")).pickupPoint.filter((p) => p.status === "ACTIVE");

const lasMapp = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const lador = lasMapp(path.join(DATA, "brevlador"));
const kommuner = JSON.parse(fs.readFileSync(path.join(DATA, "kommuner.json"), "utf8"));
const kommunPerKod = new Map(kommuner.map((k) => [k.kommunkod, k]));

// Postnummer -> vanligaste kommunkod bland lådorna.
const pn = new Map();
for (const b of lador) {
  if (!b.postnummer) continue;
  const k = b.postnummer.replace(/\s/g, "");
  const m = pn.get(k) ?? new Map();
  m.set(b.kommunkod, (m.get(b.kommunkod) ?? 0) + 1);
  pn.set(k, m);
}
const rad = Math.PI / 180;
const meter = (a, b) => {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};
function kommunFor(p) {
  const m = pn.get(String(p.postalCode ?? "").replace(/\s/g, ""));
  if (m) return [...m].sort((a, b) => b[1] - a[1])[0][0];
  let bast = null, d = Infinity;
  for (const b of lador) { const x = meter(p, b); if (x < d) { d = x; bast = b; } }
  return bast?.kommunkod ?? null;
}

// Versaler -> vanlig stavning. Förkortningar som skrivs med versaler behålls.
const VERSALER = new Set(["ICA", "OKQ8", "AB", "HB", "KB", "ST1", "BP", "Q8", "IKEA", "PO", "DHL", "SPAR", "CC"]);
function snygga(s) {
  if (!s) return null;
  const t = s.trim();
  if (t !== t.toUpperCase()) return t; // redan blandad stavning
  return t.toLowerCase().split(/(\s+|-|\/)/).map((w) => {
    if (VERSALER.has(w.toUpperCase())) return w.toUpperCase();
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join("");
}

const DAG = { MONDAY: "mon", TUESDAY: "tue", WEDNESDAY: "wed", THURSDAY: "thu", FRIDAY: "fri", SATURDAY: "sat", SUNDAY: "sun" };
const klock = (s) => (s === "2359" ? "24:00" : `${s.slice(0, 2)}:${s.slice(2)}`);
function tider(p) {
  if (!p.openingHours?.length) return null;
  const ut = { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] };
  for (const o of p.openingHours) if (DAG[o.day] && o.opening && o.closing) ut[DAG[o.day]].push(`${klock(o.opening)}-${klock(o.closing)}`);
  return Object.fromEntries(Object.entries(ut).map(([d, v]) => [d, v.length ? v.join(", ") : "stängt"]));
}

const nya = new Map();
let utanKommun = 0;
for (const p of punkter) {
  const lat = Number(p.latitude), lon = Number(p.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  const kod = kommunFor({ lat, lon, postalCode: p.postalCode });
  const k = kod && kommunPerKod.get(kod);
  if (!k) { utanKommun++; continue; }
  const pnr = p.visitingPostalCode || p.postalCode;
  const o = {
    id: `bring-${p.id}`,
    typ: p.pickupPointType === "LOCKER" ? "paketbox" : "postombud",
    natverk: "Bring",
    namn: snygga(p.name),
    adress: snygga(p.visitingAddress || p.address),
    postnummer: pnr ? `${pnr.slice(0, 3)} ${pnr.slice(3)}` : null,
    ort: snygga(p.visitingCity || p.city),
    kommun: k.namn, kommunkod: k.kommunkod, lan: k.lan,
    lat, lon,
    oppettider: tider(p),
    // Läge och tjänster enligt Bring: står boxen ute eller inne, och tar ombudet emot paket med fraktsedel och returer.
    lage: p.capabilities?.includes("LOCATED_OUTDOORS") ? "ute" : p.capabilities?.includes("LOCATED_INDOORS") ? "inne" : null,
    inlamning: p.capabilities?.includes("DROP_OFF_WITH_LABEL") ?? false,
    retur: p.capabilities?.includes("RETURN_WITH_LABEL") ?? false,
    kalla: "bring-api",
    uppdaterad: hamtad,
  };
  (nya.get(k.kommunkod) ?? nya.set(k.kommunkod, []).get(k.kommunkod)).push(o);
}

// Skriv per kommun: alla gamla platser utom Bring från OSM, plus Brings egen lista.
const dir = path.join(DATA, "ombud");
let bort = 0, totalt = 0;
const koder = new Set([...fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, 4)), ...nya.keys()]);
for (const kod of koder) {
  const f = path.join(dir, `${kod}.json`);
  const gamla = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  const kvar = gamla.filter((o) => !(o.natverk === "Bring" && o.kalla === "osm") && o.kalla !== "bring-api");
  bort += gamla.filter((o) => o.natverk === "Bring" && o.kalla === "osm").length;
  const alla = [...kvar, ...(nya.get(kod) ?? [])];
  totalt += alla.length;
  fs.writeFileSync(f, `[\n${alla.map((o) => JSON.stringify(o)).join(",\n")}\n]\n`); // samma format som övriga datafiler: en plats per rad
}
const n = [...nya.values()].flat();
console.log(`Bring ${hamtad}: ${n.length} platser (${n.filter((o) => o.typ === "postombud").length} ombud, ${n.filter((o) => o.typ === "paketbox").length} paketboxar) i ${nya.size} kommuner. ${utanKommun} utan kommun. Ersatte ${bort} Bring-platser från OSM. Totalt nu ${totalt}.`);
