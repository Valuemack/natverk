// SCB:s tätorter 2025 (öppna geodata, licens CC0) i förenklad form för kommun- och lekplatssidorna.
// Skriver data/tatorter.json: kod, namn, kommunkod, folkmängd, mittpunkt och förenklade gränser.
// Bygget avgör sedan själv vilka lekplatser som ligger innanför varje tätort, så filen behöver inte göras om
// när lekplatsdatan uppdateras.
//
//   node scripts/scb-tatorter.mjs [sökväg till Tatorter_2025.json]
//
// Indata (samma fil som brevladorna redan har hämtat till sites/brevladorna/kalldata/scb/, som inte checkas in):
//   https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=stat:Tatorter_2025&outputFormat=application/json&srsName=EPSG:4326
// SCB märker nya tätorter med "_preliminär beteckning" i namnet; tillägget tas bort.
// Kommunkoden är de fyra första tecknen i SCB:s ortkod (t.ex. 1885TB107 -> 1885).
// Gränserna förenklas med Douglas–Peucker (ungefär 50–90 meter) och avrundas till fem decimaler; det räcker för att
// avgöra om en lekplats ligger i tätorten men inte för exakta gränsfall.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IN = process.argv[2] ?? path.resolve(ROT, "../brevladorna/kalldata/scb/Tatorter_2025.json");
const TOL = 0.0008;

function dp(pts, tol) {
  if (pts.length <= 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-12;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r5 = (x) => Math.round(x * 1e5) / 1e5;
const polygoner = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);

const fc = JSON.parse(fs.readFileSync(IN, "utf8"));
const ut = [];
for (const f of fc.features) {
  const p = f.properties;
  const ringar = [];
  let sx = 0, sy = 0, n = 0;
  for (const poly of polygoner(f.geometry)) {
    // Bara yttre ringar: hål i tätorter är ofta sjöar eller industriområden och påverkar inte lekplatserna nämnvärt.
    const ring = poly[0];
    for (const [x, y] of ring) { sx += x; sy += y; n++; }
    // Ringen är sluten (första punkten = sista), så den delas i två halvor som förenklas var för sig.
    const mitt = Math.floor(ring.length / 2);
    const enkel = [...dp(ring.slice(0, mitt + 1), TOL).slice(0, -1), ...dp(ring.slice(mitt), TOL)].map(([x, y]) => [r5(x), r5(y)]);
    if (enkel.length >= 4) ringar.push(enkel);
  }
  if (!ringar.length) continue;
  ut.push({ kod: p.kod, namn: p.officielltnamn.replace(/_preliminär beteckning$/, ""), kommunkod: p.kod.slice(0, 4), bef: p.befolkning, lat: r5(sy / n), lon: r5(sx / n), ringar });
}
ut.sort((a, b) => a.kod.localeCompare(b.kod));
const fil = { kalla: "SCB, Statistiska tätorter 2025 (öppna geodata, CC0)", url: "https://www.scb.se/hitta-statistik/statistik-efter-amne/miljo/markanvandning/tatorter/", referensdag: "2025-12-31", hamtad: "2026-12-08", tatorter: ut };
fs.writeFileSync(path.join(ROT, "data/tatorter.json"), JSON.stringify(fil));
console.log(`${ut.length} tätorter, ${ut.reduce((s, t) => s + t.ringar.reduce((a, r) => a + r.length, 0), 0)} punkter`);
