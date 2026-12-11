// Räknar fram små, härledda värden ur SCB:s öppna data (CC0) i radata/scb/ (hämtas med 05-hamta-scb.mjs) och
// skyddsrumsregistret. Skriver data/scb.json. Rådata stannar i radata/ och committas aldrig.
//
// Metod (står också på /om/):
// - Varje befolkad 1 km-ruta (SCB, 31 december 2025) läggs i den kommun och det statistikområde (RegSO 2025) där
//   rutans mitt ligger. Rutor vars mitt ligger utanför alla områden (vatten, kust) läggs i närmaste område.
// - Avståndet är fågelvägen från rutans mitt till närmaste skyddsrum i registret, i hela landet (inte bara kommunens).
//   Upplösningen är 1 km, så avstånd under 1 km redovisas inte som egen klass.
// - Skyddsrummen läggs i det statistikområde där deras läge ligger.
// Kör: node sites/skyddsrum/scripts/06-scb-harled.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const SAJT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RA = resolve(SAJT, "../../radata/scb");
if (!existsSync(resolve(RA, "befolkning_1km_2025.gpkg"))) { console.log("radata/scb saknas – kör 05-hamta-scb.mjs. Behåller data/scb.json."); process.exit(0); }

// ---- Skyddsrum till SWEREF 99 TM (EPSG:3006): Gauss–Krüger, GRS80, medelmeridian 15°, skala 0,9996, 500 000 m öst ----
function tm(lat, lon) {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), k0 = 0.9996, l0 = (15 * Math.PI) / 180;
  const n = f / (2 - f), A = (a / (1 + n)) * (1 + (n * n) / 4 + n ** 4 / 64);
  const b1 = n / 2 - (2 * n * n) / 3 + (5 * n ** 3) / 16, b2 = (13 * n * n) / 48 - (3 * n ** 3) / 5, b3 = (61 * n ** 3) / 240;
  const p = (lat * Math.PI) / 180, L = (lon * Math.PI) / 180 - l0;
  const As = e2, Bs = (5 * e2 * e2 - e2 ** 3) / 6, Cs = (104 * e2 ** 3 - 45 * e2 ** 4) / 120;
  const s = Math.sin(p), ps = p - s * Math.cos(p) * (As + Bs * s * s + Cs * s ** 4);
  const xi = Math.atan(Math.tan(ps) / Math.cos(L)), eta = Math.atanh(Math.cos(ps) * Math.sin(L));
  const N = k0 * A * (xi + b1 * Math.sin(2 * xi) * Math.cosh(2 * eta) + b2 * Math.sin(4 * xi) * Math.cosh(4 * eta) + b3 * Math.sin(6 * xi) * Math.cosh(6 * eta));
  const E = k0 * A * (eta + b1 * Math.cos(2 * xi) * Math.sinh(2 * eta) + b2 * Math.cos(4 * xi) * Math.sinh(4 * eta) + b3 * Math.cos(6 * xi) * Math.sinh(6 * eta)) + 500000;
  return [E, N];
}
const SR = JSON.parse(readFileSync(resolve(SAJT, "data/skyddsrum.json"), "utf8")).skyddsrum.map((s) => { const [x, y] = tm(s.lat, s.lon); return { kod: s.kommunkod, ort: s.ort, p: s.platser, x, y }; });

// ---- GeoPackage-geometri (GPKG-huvud + WKB) ----
function wkbPolygoner(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const flaggor = buf[3], env = [0, 32, 48, 48, 64][(flaggor >> 1) & 7];
  let o = 8 + env;
  const polys = [];
  const las = () => {
    const le = buf[o] === 1; o += 1;
    const typ = dv.getUint32(o, le) % 1000; o += 4;
    if (typ === 3) {
      const nr = dv.getUint32(o, le); o += 4; const ringar = [];
      for (let r = 0; r < nr; r++) { const np = dv.getUint32(o, le); o += 4; const ring = new Float64Array(np * 2); for (let i = 0; i < np * 2; i++) { ring[i] = dv.getFloat64(o, le); o += 8; } ringar.push(ring); }
      polys.push(ringar);
    } else if (typ === 6) { const np = dv.getUint32(o, le); o += 4; for (let i = 0; i < np; i++) las(); }
    else throw new Error("okänd geometrityp " + typ);
  };
  las();
  return polys;
}
const iRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const iPoly = (x, y, polys) => polys.some((p) => iRing(x, y, p[0]) && !p.slice(1).some((h) => iRing(x, y, h)));

// ---- RegSO ----
const dbR = new DatabaseSync(resolve(RA, "RegSO_2025.gpkg"), { readOnly: true });
const REG = dbR.prepare('select regsokod, regsonamn, kommunkod, lanskod, sp_geometry from "RegSO_2025"').all().map((r) => {
  const polys = wkbPolygoner(r.sp_geometry);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of polys) for (let i = 0; i < p[0].length; i += 2) { x0 = Math.min(x0, p[0][i]); x1 = Math.max(x1, p[0][i]); y0 = Math.min(y0, p[0][i + 1]); y1 = Math.max(y1, p[0][i + 1]); }
  return { kod: r.regsokod, namn: r.regsonamn, kommun: r.kommunkod, lan: r.lanskod, polys, bb: [x0, y0, x1, y1] };
});
dbR.close();
const BEF_REG = {};
for (const l of readFileSync(resolve(RA, "TAB6574-RegSO-2025.csv"), "utf8").split("\n").slice(1)) { const m = l.match(/"(\w+)_RegSO2025".*,(\d+)\s*$/); if (m) BEF_REG[m[1]] = +m[2]; }
const HINK = 10000, hinkar = new Map();
for (const r of REG) for (let gx = Math.floor(r.bb[0] / HINK); gx <= Math.floor(r.bb[2] / HINK); gx++) for (let gy = Math.floor(r.bb[1] / HINK); gy <= Math.floor(r.bb[3] / HINK); gy++) { const k = gx + ":" + gy; if (!hinkar.has(k)) hinkar.set(k, []); hinkar.get(k).push(r); }
function regAv(x, y) {
  const kand = hinkar.get(Math.floor(x / HINK) + ":" + Math.floor(y / HINK)) ?? [];
  for (const r of kand) if (x >= r.bb[0] && x <= r.bb[2] && y >= r.bb[1] && y <= r.bb[3] && iPoly(x, y, r.polys)) return r;
  return null;
}
function narmasteReg(x, y) { // för rutor vars mitt ligger i vatten: närmaste områdeshörn
  let bast = null, bd = 1e18;
  for (let rad = 0; rad <= 3 && !bast; rad++) for (let gx = -rad; gx <= rad; gx++) for (let gy = -rad; gy <= rad; gy++) for (const r of hinkar.get((Math.floor(x / HINK) + gx) + ":" + (Math.floor(y / HINK) + gy)) ?? []) for (const p of r.polys) for (let i = 0; i < p[0].length; i += 2) { const d = (p[0][i] - x) ** 2 + (p[0][i + 1] - y) ** 2; if (d < bd) { bd = d; bast = r; } }
  return bast;
}

// ---- Skyddsrum i hinkar för närmaste-sökning, och i RegSO ----
const SH = 5000, srHink = new Map();
for (const s of SR) { const k = Math.floor(s.x / SH) + ":" + Math.floor(s.y / SH); if (!srHink.has(k)) srHink.set(k, []); srHink.get(k).push(s); }
function narmastKm(x, y, kommun) {
  const gx = Math.floor(x / SH), gy = Math.floor(y / SH);
  let alla = Infinity, egna = Infinity;
  for (let rad = 0; rad <= 40; rad++) {
    for (let dx = -rad; dx <= rad; dx++) for (let dy = -rad; dy <= rad; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
      for (const s of srHink.get(gx + dx + ":" + (gy + dy)) ?? []) { const d = Math.hypot(s.x - x, s.y - y); if (d < alla) alla = d; if (s.kod === kommun && d < egna) egna = d; }
    }
    const grans = rad * SH; // allt utanför ringen ligger minst så långt bort
    if (alla <= grans && egna <= grans) break;
  }
  return [alla / 1000, egna / 1000];
}
const regSr = new Map();
for (const s of SR) { const r = regAv(s.x, s.y); if (!r) continue; if (!regSr.has(r.kod)) regSr.set(r.kod, []); regSr.get(r.kod).push(s); }

// ---- Rutorna ----
const GR = [1, 2, 5, 10, 20];
const O65 = ["ald65_69", "ald70_74", "ald75_79", "ald80_84", "ald85_89", "ald90_94", "ald95_99", "ald100w"], U15 = ["ald0_4", "ald5_9", "ald10_14"];
const ny = () => ({ bef: 0, rutor: 0, inom: Object.fromEntries(GR.map((g) => [g, 0])), egna: Object.fromEntries(GR.map((g) => [g, 0])), o65: 0, o65inom2: 0, u15: 0, u15inom2: 0, avst: [] });
const K = {}, L = {}, RS = {}, RIKET = ny();
let ivatten = 0, ivattenBef = 0;
const dbG = new DatabaseSync(resolve(RA, "befolkning_1km_2025.gpkg"), { readOnly: true });
for (const c of dbG.prepare(`select rutid_scb, beftotalt, ${[...O65, ...U15].join(", ")} from befolkning_1km_2025 where beftotalt > 0`).iterate()) {
  const id = c.rutid_scb, x = +id.slice(0, 6) + 500, y = +id.slice(6) + 500;
  let r = regAv(x, y);
  if (!r) { r = narmasteReg(x, y); ivatten++; ivattenBef += c.beftotalt; }
  if (!r) continue;
  const [d, de] = narmastKm(x, y, r.kommun);
  const o65 = O65.reduce((a, k) => a + (c[k] ?? 0), 0), u15 = U15.reduce((a, k) => a + (c[k] ?? 0), 0);
  for (const m of [(K[r.kommun] ??= ny()), (L[r.lan] ??= ny()), (RS[r.kod] ??= ny()), RIKET]) {
    m.bef += c.beftotalt; m.rutor++;
    for (const g of GR) { if (d <= g) m.inom[g] += c.beftotalt; if (de <= g) m.egna[g] += c.beftotalt; }
    m.o65 += o65; m.u15 += u15; if (d <= 2) { m.o65inom2 += o65; m.u15inom2 += u15; }
    m.avst.push([d, c.beftotalt]);
  }
}
dbG.close();
const ut = (m) => {
  m.avst.sort((a, b) => a[0] - b[0]);
  let acc = 0, median = null, p90 = null;
  for (const [d, n] of m.avst) { acc += n; if (median === null && acc >= m.bef / 2) median = d; if (p90 === null && acc >= m.bef * 0.9) { p90 = d; break; } }
  const andel = (o) => Object.fromEntries(GR.map((g) => [g, +(o[g] / m.bef).toFixed(4)]));
  const langst = m.avst.length ? m.avst.at(-1)[0] : null;
  return { bef: m.bef, rutor: m.rutor, inom: andel(m.inom), inomEgna: andel(m.egna), medianKm: +median.toFixed(2), p90Km: +p90.toFixed(1), langstKm: +langst.toFixed(1),
    o65: m.o65, o65inom2: m.o65 ? +(m.o65inom2 / m.o65).toFixed(4) : null, u15: m.u15, u15inom2: m.u15 ? +(m.u15inom2 / m.u15).toFixed(4) : null };
};

// ---- Kommuntabeller (TAB628: folkmängd 2002/2025, landareal, täthet; TAB6897: i/utanför tätort; småorter) ----
const js = (f) => JSON.parse(readFileSync(resolve(RA, f), "utf8"));
const t628 = js("TAB628-2025.json"), t6897 = js("TAB6897-2025.json");
const varde = (j, koord) => { const dims = j.id; let i = 0; dims.forEach((d, n) => { i = i * j.size[n] + j.dimension[d].category.index[koord[d]]; }); return j.value[i]; };
const SMA = {};
for (const f of js("Smaorter-2025.json").features) { const k = f.properties.kod.slice(0, 4); (SMA[k] ??= { antal: 0, bef: 0 }); SMA[k].antal++; SMA[k].bef += f.properties.befolkning ?? 0; }
const kommuner = {};
for (const [kod, m] of Object.entries(K).sort()) {
  const v628 = (c, t) => varde(t628, { Region: kod, Kon: "1+2", ContentsCode: c, Tid: t });
  const v6897 = (typ) => varde(t6897, { Region: kod, TypOmr: typ, ContentsCode: "000004UF", Tid: "2025" });
  kommuner[kod] = { ...ut(m), folk2002: v628("BE0101U2", "2002"), folk2025: v628("BE0101U2", "2025"), areal: v628("BE0101U3", "2025"), tathet: v628("BE0101U1", "2025"),
    iTatort: v6897("IT"), utanTatort: v6897("UT"), smaorter: SMA[kod]?.antal ?? 0, smaortBef: SMA[kod]?.bef ?? 0 };
}
const lan = Object.fromEntries(Object.entries(L).sort().map(([k, m]) => [k, ut(m)]));

// ---- Statistikområden: bara kommuner med stadsdels- eller ortsidor ----
process.chdir(SAJT);
const site = await import(new URL("../src/site.js", import.meta.url).href);
const medOrtsidor = new Set([...site.ORTER, ...site.KOMMUNER.flatMap((k) => k.orter.filter((o) => o.sammanslagen))].map((o) => o.kommun?.kommunkod).filter(Boolean));
const regso = {};
for (const r of REG) {
  if (!medOrtsidor.has(r.kommun)) continue;
  const sr = regSr.get(r.kod) ?? [];
  const orter = {};
  for (const s of sr) if (s.ort) orter[s.ort] = (orter[s.ort] ?? 0) + 1;
  const g = RS[r.kod] ? ut(RS[r.kod]) : null;
  (regso[r.kommun] ??= []).push({ kod: r.kod, namn: r.namn, bef: BEF_REG[r.kod] ?? null, antal: sr.length, platser: sr.reduce((a, s) => a + s.p, 0), orter,
    inom1: g?.inom[1] ?? null, inom2: g?.inom[2] ?? null, o65: g?.o65 ?? null });
}

writeFileSync(resolve(SAJT, "data/scb.json"), JSON.stringify({
  kalla: "SCB: befolkning per 1 km-ruta 31 december 2025, regionala statistikområden (RegSO) 2025 med folkmängd (TAB6574), TAB628, TAB6897 och småorter 2025. Licens CC0.",
  ar: 2025, metod: "fågelväg från rutans mitt till närmaste skyddsrum i registret; 1 km-rutor",
  rutorIVatten: ivatten, befIVatten: ivattenBef,
  riket: ut(RIKET), lan, kommuner, regso,
}));
console.log(`rutor: riket ${RIKET.bef} invånare i ${RIKET.rutor} rutor; ${ivatten} rutor (${ivattenBef} inv) lagda i närmaste område; kommuner ${Object.keys(kommuner).length}; regso-kommuner ${Object.keys(regso).length}`);
