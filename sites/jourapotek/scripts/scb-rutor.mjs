// Skriver data/rutor.json: SCB:s befolkning per 1 km-ruta (31 dec 2025), en rad per befolkad ruta med rutans mittpunkt
// (WGS84) och folkmängd, grupperad per kommunkod. Kommunsidorna räknar vid bygget hur stor andel av invånarna som bor
// inom 5, 10 och 20 km fågelväg från ett apotek, ett kvällsöppet och ett söndagsöppet apotek (lib/kommunextra.js),
// så att siffrorna följer apoteksdatan natt för natt.
//
//   node scripts/scb-rutor.mjs          (från sites/jourapotek)
//
// Indata (läses lokalt, hämtas inte här): radata/scb/ i repo-roten, nedladdat av sites/skyddsrum/scripts/05-hamta-scb.mjs
// (ägarens godkännande 2026-12-11), gitignorerat:
//   befolkning_1km_2025.gpkg  SCB, Befolkning per 1 km-ruta 2025, CC0. https://geodata.scb.se/geoserver/stat/wfs (stat:befolkning_1km_2025)
//   RegSO_2025.gpkg           SCB, Regionala statistikområden 2025 med kommunkod, CC0. (stat:RegSO_2025)
// Rutans mittpunkt läggs i den kommun vars RegSO-polygon den ligger i; rutor vars mitt hamnar i vatten eller utanför
// läggs i närmaste RegSO-polygons kommun (avstånd till polygonens omskrivande rektangel).
import { DatabaseSync } from "node:sqlite";
import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SAJT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCB = resolve(SAJT, "../../radata/scb");

// ---- GeoPackage-geometri (GP-huvud + WKB) ----
function wkbPolygoner(buf) {
  const flags = buf[3], env = (flags >> 1) & 7, envLen = [0, 32, 48, 48, 64][env] ?? 0;
  let o = 8 + envLen;
  const ut = [];
  const las = () => {
    const le = buf[o] === 1; o += 1;
    const u32 = () => { const v = le ? buf.readUInt32LE(o) : buf.readUInt32BE(o); o += 4; return v; };
    const f64 = () => { const v = le ? buf.readDoubleLE(o) : buf.readDoubleBE(o); o += 8; return v; };
    const typ = u32() % 1000;
    if (typ === 3) {
      const ringar = [];
      for (let r = 0, nr = u32(); r < nr; r++) { const pts = []; for (let i = 0, n = u32(); i < n; i++) pts.push([f64(), f64()]); ringar.push(pts); }
      ut.push(ringar);
    } else if (typ === 6) { for (let i = 0, n = u32(); i < n; i++) las(); }
    else throw new Error(`Okänd geometrityp ${typ}`);
  };
  las();
  return ut;
}
function iRing(x, y, ring) {
  let inne = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}
const iPolygon = (x, y, ringar) => iRing(x, y, ringar[0]) && !ringar.slice(1).some((h) => iRing(x, y, h));

// ---- SWEREF 99 TM -> WGS84 (Gauss–Krüger, Lantmäteriets formler) ----
function tillWgs(n, e) {
  const a = 6378137, f = 1 / 298.257222101, lon0 = 15, k0 = 0.9996, FN = 0, FE = 500000;
  const e2 = f * (2 - f), nn = f / (2 - f), ah = (a / (1 + nn)) * (1 + nn * nn / 4 + nn ** 4 / 64);
  const d1 = nn / 2 - (2 / 3) * nn * nn + (37 / 96) * nn ** 3 - nn ** 4 / 360;
  const d2 = nn * nn / 48 + nn ** 3 / 15 - (437 / 1440) * nn ** 4;
  const d3 = (17 / 480) * nn ** 3 - (37 / 840) * nn ** 4;
  const d4 = (4397 / 161280) * nn ** 4;
  const A = e2, B = (5 * e2 * e2 - e2 ** 3) / 6, C = (104 * e2 ** 3 - 45 * e2 ** 4) / 120, D = (1237 * e2 ** 4) / 1260;
  const xi = (n - FN) / (k0 * ah), eta = (e - FE) / (k0 * ah);
  const xp = xi - d1 * Math.sin(2 * xi) * Math.cosh(2 * eta) - d2 * Math.sin(4 * xi) * Math.cosh(4 * eta) - d3 * Math.sin(6 * xi) * Math.cosh(6 * eta) - d4 * Math.sin(8 * xi) * Math.cosh(8 * eta);
  const ep = eta - d1 * Math.cos(2 * xi) * Math.sinh(2 * eta) - d2 * Math.cos(4 * xi) * Math.sinh(4 * eta) - d3 * Math.cos(6 * xi) * Math.sinh(6 * eta) - d4 * Math.cos(8 * xi) * Math.sinh(8 * eta);
  const phis = Math.asin(Math.sin(xp) / Math.cosh(ep));
  const dl = Math.atan(Math.sinh(ep) / Math.cos(xp));
  const s2 = Math.sin(phis) ** 2;
  const phi = phis + Math.sin(phis) * Math.cos(phis) * (A + B * s2 + C * s2 * s2 + D * s2 ** 3);
  return [(phi * 180) / Math.PI, lon0 + (dl * 180) / Math.PI];
}

// ---- RegSO-polygoner med kommunkod ----
const reg = new DatabaseSync(resolve(SCB, "RegSO_2025.gpkg"), { readOnly: true });
const POLY = reg.prepare("select kommunkod, sp_geometry g from RegSO_2025").all().flatMap((r) => wkbPolygoner(Buffer.from(r.g)).map((p) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { kod: r.kommunkod, p, x0, y0, x1, y1 };
}));
// Rutnät på 20 km för snabb sökning.
const CELL = 20000, idx = new Map();
for (const q of POLY) for (let cx = Math.floor(q.x0 / CELL); cx <= Math.floor(q.x1 / CELL); cx++) for (let cy = Math.floor(q.y0 / CELL); cy <= Math.floor(q.y1 / CELL); cy++) {
  const k = `${cx},${cy}`; (idx.get(k) ?? idx.set(k, []).get(k)).push(q);
}
function kommunFor(x, y) {
  const kand = idx.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? [];
  for (const q of kand) if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && iPolygon(x, y, q.p)) return q.kod;
  let b = null, d = Infinity; // utanför alla polygoner (kust, sjö): närmaste rektangel
  for (const q of POLY) { const dx = Math.max(q.x0 - x, 0, x - q.x1), dy = Math.max(q.y0 - y, 0, y - q.y1), dd = dx * dx + dy * dy; if (dd < d) { d = dd; b = q.kod; } }
  return b;
}

// ---- Rutorna ----
const bef = new DatabaseSync(resolve(SCB, "befolkning_1km_2025.gpkg"), { readOnly: true });
const per = {};
let n = 0, folk = 0, utanfor = 0;
for (const r of bef.prepare("select rutid_scb id, beftotalt b, referenstid t from befolkning_1km_2025 where beftotalt > 0").iterate()) {
  const e = +r.id.slice(0, 6) + 500, nn = +r.id.slice(6) + 500;
  const kod = kommunFor(e, nn); if (!kod) { utanfor++; continue; }
  const [lat, lon] = tillWgs(nn, e);
  (per[kod] ??= []).push([+lat.toFixed(4), +lon.toFixed(4), r.b]);
  n++; folk += r.b;
}
writeFileSync(resolve(SAJT, "data/rutor.json"), JSON.stringify({
  kalla: "SCB, Befolkning per 1 km-ruta 2025-12-31 (CC0), rutorna fördelade på kommun med SCB:s RegSO 2025",
  ar: 2025, rutor: n, folk, kommuner: per,
}));
console.log(`data/rutor.json: ${n} befolkade rutor, ${folk} invånare, ${Object.keys(per).length} kommuner${utanfor ? `, ${utanfor} utan kommun` : ""}.`);
