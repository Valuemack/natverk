// Hämtar gällande naturreservat, nationalparker och kulturreservat från Naturvårdsverkets
// Naturvårdsregistret (öppet REST-API, ingen nyckel) plus syften och bbox (extent) per område.
// Max 1 anrop/sekund. Cachar per område i data/raw/nvr/, så en avbruten körning fortsätter.
//   node scripts/02-naturvardsregistret.mjs [--utan-extent] [--extent]   (extent = bbox, 1 anrop extra per område)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const CACHE = path.join(RAW, "nvr");
const BAS = "https://geodata.naturvardsverket.se/naturvardsregistret/rest/v3";
const UA = "Mozilla/5.0 (compatible; friluft-katalog/1.0)";
const TYPER = { NR: "Naturreservat", NP: "Nationalpark", KR: "Kulturreservat" };
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
let senast = 0;
async function hamta(url, typ = "json") {
  const v = 1050 - (Date.now() - senast); if (v > 0) await vanta(v);
  for (let f = 0; f < 4; f++) {
    senast = Date.now();
    try {
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60_000) });
      if (r.status === 204 || r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return typ === "json" ? await r.json() : await r.text();
    } catch (e) { log(`  fel (${e.message}), försök ${f + 1}`); await vanta(5000 * (f + 1)); }
  }
  throw new Error("gav upp: " + url);
}

fs.mkdirSync(CACHE, { recursive: true });
const omraden = [];
for (const [kod, namn] of Object.entries(TYPER)) {
  const lista = (await hamta(`${BAS}/omrade/nolinks?beslutsstatus=${encodeURIComponent("Gällande")}&skyddstypkod=${kod}&limit=20000`)) ?? [];
  log(`${namn}: ${lista.length}`);
  for (const o of lista) omraden.push(o);
}

// SWEREF 99 TM (EPSG:3006) -> WGS84, Gauss–Krüger-formler (Lantmäteriet).
function sweref(x /* nord */, y /* öst */) {
  const a = 6378137, f = 1 / 298.257222101, lon0 = 15 * Math.PI / 180, k0 = 0.9996, FN = 0, FE = 500000;
  const e2 = f * (2 - f), n = f / (2 - f), ah = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
  const d1 = n / 2 - 2 * n * n / 3 + 37 * n ** 3 / 96 - n ** 4 / 360, d2 = n * n / 48 + n ** 3 / 15 - 437 * n ** 4 / 1440;
  const d3 = 17 * n ** 3 / 480 - 37 * n ** 4 / 840, d4 = 4397 * n ** 4 / 161280;
  const As = e2 + e2 ** 2 + e2 ** 3 + e2 ** 4, Bs = -(7 * e2 ** 2 + 17 * e2 ** 3 + 30 * e2 ** 4) / 6, Cs = (224 * e2 ** 3 + 889 * e2 ** 4) / 120, Ds = -(4279 * e2 ** 4) / 1260;
  const xi = (x - FN) / (k0 * ah), eta = (y - FE) / (k0 * ah);
  const xp = xi - d1 * Math.sin(2 * xi) * Math.cosh(2 * eta) - d2 * Math.sin(4 * xi) * Math.cosh(4 * eta) - d3 * Math.sin(6 * xi) * Math.cosh(6 * eta) - d4 * Math.sin(8 * xi) * Math.cosh(8 * eta);
  const ep = eta - d1 * Math.cos(2 * xi) * Math.sinh(2 * eta) - d2 * Math.cos(4 * xi) * Math.sinh(4 * eta) - d3 * Math.cos(6 * xi) * Math.sinh(6 * eta) - d4 * Math.cos(8 * xi) * Math.sinh(8 * eta);
  const phis = Math.asin(Math.sin(xp) / Math.cosh(ep)), dl = Math.atan(Math.sinh(ep) / Math.cos(xp));
  const s = Math.sin(phis), phi = phis + s * Math.cos(phis) * (As + Bs * s * s + Cs * s ** 4 + Ds * s ** 6);
  return { lat: +(phi * 180 / Math.PI).toFixed(5), lon: +((lon0 + dl) * 180 / Math.PI).toFixed(5) };
}
const tal = (w) => (w || "").match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];

const utan = process.argv.includes("--utan-extent");
let i = 0;
for (const o of omraden) {
  const fil = path.join(CACHE, `${o.id}.json`);
  if (fs.existsSync(fil)) { Object.assign(o, JSON.parse(fs.readFileSync(fil, "utf8"))); continue; }
  if (utan) continue;
  const ext = process.argv.includes("--extent") ? await hamta(`${BAS}/omrade/${o.id}/${encodeURIComponent("Gällande")}/extentAsWkt`, "text") : null;
  const syften = (await hamta(`${BAS}/omrade/${o.id}/${encodeURIComponent("Gällande")}/syften`)) ?? [];
  const t = tal(ext); // POLYGON ((öst nord, ...)) – min/max
  let bbox = null, mitt = null;
  if (t.length >= 8) {
    const ost = t.filter((_, k) => k % 2 === 0), nord = t.filter((_, k) => k % 2 === 1);
    const sv = sweref(Math.min(...nord), Math.min(...ost)), ne = sweref(Math.max(...nord), Math.max(...ost));
    bbox = [sv.lat, sv.lon, ne.lat, ne.lon];
    mitt = sweref((Math.min(...nord) + Math.max(...nord)) / 2, (Math.min(...ost) + Math.max(...ost)) / 2);
  }
  const extra = { bbox, mitt, syften: syften.map((s) => ({ namn: s.namn ?? null, beskrivning: s.beskrivning ?? null })).filter((s) => s.namn || s.beskrivning) };
  fs.writeFileSync(fil, JSON.stringify(extra));
  Object.assign(o, extra);
  if (++i % 100 === 0) log(`  ${i} områden hämtade`);
}
fs.writeFileSync(path.join(RAW, "nvr.json"), JSON.stringify({ hamtad: new Date().toISOString(), kalla: "Naturvårdsverket, Naturvårdsregistret (REST v3)", data: omraden }));
log(`klart: ${omraden.length} områden`);
