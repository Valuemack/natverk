// Referensdata för läget runt vårdcentralerna (körs för hand, inte i nattbygget):
//  1. SCB:s tätorter 2025 (öppna geodata, CC0): namn, kommun, folkmängd och mittpunkt per tätort, och vilken tätort
//     varje vårdcentral ligger i (punkt i polygon). Gränsfilen läses från ../brevladorna/kalldata/scb/ om den finns,
//     annars hämtas den från SCB:s WFS till data/raw/ (incheckas inte).
//  2. Apotek med tillstånd (Läkemedelsverkets apoteksregister, med koordinater från kedjornas apotekssök och
//     OpenStreetMap), kopierade ur ../apoteken/data/apotek.json (hämtad 2026-11-19): bara namn, adress och läge.
//   node scripts/11-tatorter-apotek.mjs
// Skriver data/ref/tatorter.json och data/ref/apotek.json.
import { readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WFS = "https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=stat:Tatorter_2025&outputFormat=application/json&srsName=EPSG:4326";

let fil = join(ROT, "..", "brevladorna", "kalldata", "scb", "Tatorter_2025.json");
if (!existsSync(fil)) {
  fil = join(ROT, "data", "raw", "scb-tatorter-2025.json");
  if (!existsSync(fil)) writeFileSync(fil, await (await fetch(WFS)).text());
}
const geo = JSON.parse(readFileSync(fil, "utf8"));
const poly = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
const inRing = (p, r) => { let x = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) x = !x; } return x; };
const inPoly = (p, pl) => inRing(p, pl[0]) && !pl.slice(1).some((h) => inRing(p, h));
const T = geo.features.map((f) => {
  const pl = poly(f.geometry);
  const pts = pl.flatMap((q) => q[0]);
  const bb = pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const P = f.properties;
  return { kod: P.kod, namn: P.officielltnamn.replace(/_preliminär beteckning$/, ""), // SCB märker nya namn "_preliminär beteckning"
    kommunkod: P.kod.slice(0, 4), folk: P.befolkning, ha: Math.round(P.landareal_varde), lat: +(pts.reduce((s, p) => s + p[1], 0) / pts.length).toFixed(5), lon: +(pts.reduce((s, p) => s + p[0], 0) / pts.length).toFixed(5), _pl: pl, _bb: bb };
});
const E = JSON.parse(readFileSync(join(ROT, "data", "enheter.json"), "utf8"));
const enheter = Array.isArray(E) ? E : E.enheter;
const vc = {};
for (const e of enheter) {
  if (e.lat == null || !e.extra?.hsa_id) continue;
  const p = [e.lon, e.lat];
  const t = T.find((t) => p[0] >= t._bb[0] && p[0] <= t._bb[2] && p[1] >= t._bb[1] && p[1] <= t._bb[3] && t._pl.some((pl) => inPoly(p, pl)));
  if (t) vc[e.extra.hsa_id] = t.kod;
}
const ut = { kalla: "SCB, Tätorter 2025 (öppna geodata), CC0", ar: 2025, tatorter: T.map(({ _pl, _bb, ...t }) => t), vc };
writeFileSync(join(ROT, "data", "ref", "tatorter.json"), JSON.stringify(ut));
console.log("tätorter", T.length, "vårdcentraler i tätort", Object.keys(vc).length, "av", enheter.length);

const A = JSON.parse(readFileSync(join(ROT, "..", "apoteken", "data", "apotek.json"), "utf8"));
// Alla apotek räknas per kommun. Postnummergeokodade lägen är för grova för avstånd och får inget läge.
const exakt = (a) => a.lat != null && a.koordinat_kalla && a.koordinat_kalla !== "geokodning (postnummer)";
const apotek = (Array.isArray(A) ? A : A.apotek).map((a) => ({ namn: a.namn, adress: [a.gatuadress, a.ort].filter(Boolean).join(", "), kommunkod: a.kommunkod, ...(exakt(a) && { lat: +a.lat.toFixed(5), lon: +a.lon.toFixed(5) }) }));
writeFileSync(join(ROT, "data", "ref", "apotek.json"), JSON.stringify({ kalla: "Läkemedelsverkets register över apotek med tillstånd; läge från apotekskedjornas apotekssök och OpenStreetMap", hamtad: "2026-11-19", apotek }));
console.log("apotek", apotek.length);
