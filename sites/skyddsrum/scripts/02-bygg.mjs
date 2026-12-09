// Bygger data/skyddsrum.json och data/kommuner.json från data/raw/ (01-hamta.mjs).
// Kommun/län: point-in-polygon mot OSM:s kommungränser (sites/osm-data/data/raw/admin.json).
// Ort/stadsdel: närmaste OSM place (city/town/village/suburb) inom 12 km.
// Saknas OSM-råfilerna (t.ex. i CI) återanvänds förra körningens kommun/ort per skyddsrumsnummer,
// och nya skyddsrum får sin närmaste grannes kommun/ort.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Polygon, polygonOf, Grid, distM } from "../../osm-data/scripts/lib.mjs";

const ROT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = join(ROT, "data"), RAW = join(DATA, "raw");
const OSM_RAW = join(ROT, "..", "osm-data", "data", "raw");
const las = (p) => JSON.parse(readFileSync(p, "utf8"));

const raw = las(join(RAW, "skyddsrum-raw.json"));
const fm = las(join(RAW, "folkmangd.json"));
// Namn och län för alla 290 kommuner (även de utan skyddsrum).
const KOMMUNREF = las(join(ROT, "..", "osm-data", "data", "kommuner.json"));
const FORRA_K = existsSync(join(DATA, "kommuner.json")) ? las(join(DATA, "kommuner.json")) : null;
const forra = existsSync(join(DATA, "skyddsrum.json")) ? las(join(DATA, "skyddsrum.json")) : null;

let locate, ortAv;
const MITT = {};
if (existsSync(join(OSM_RAW, "admin.json")) && existsSync(join(OSM_RAW, "places.json"))) {
  const admin = las(join(OSM_RAW, "admin.json"));
  const LAN = admin.elements.filter((e) => e.tags?.admin_level === "4").map((e) => ({ kod: e.tags["ref:SE:scb"], namn: e.tags["name:sv"] || e.tags.name }));
  const lanByKod = Object.fromEntries(LAN.map((l) => [l.kod, l.namn]));
  const KOMMUNER = admin.elements.filter((e) => e.tags?.admin_level === "7").map((e) => ({
    kod: e.tags["ref:scb"] || e.tags.ref,
    namn: e.tags.short_name || (e.tags["name:sv"] || e.tags.name).replace(/ (kommun|stad)$/i, ""),
    poly: polygonOf(e),
  })).filter((k) => k.poly && /^\d{4}$/.test(k.kod ?? ""));
  for (const k of KOMMUNER) {
    k.lan = lanByKod[k.kod.slice(0, 2)];
    // Ungefärlig mittpunkt (mitten av kommunens utbredning) – används för kommuner utan skyddsrum.
    MITT[k.kod] = { lat: +((k.poly.minLat + k.poly.maxLat) / 2).toFixed(4), lon: +((k.poly.minLon + k.poly.maxLon) / 2).toFixed(4) };
  }
  locate = (lat, lon) => {
    let hit = KOMMUNER.find((k) => k.poly.contains(lat, lon));
    if (!hit) {
      let bd = Infinity;
      for (const k of KOMMUNER) if (k.poly.inBBox(lat, lon, 0.1)) { const d = k.poly.distanceM(lat, lon); if (d < bd) { bd = d; hit = k; } }
      if (bd > 3000) hit = null;
    }
    return hit ? { kommun: hit.namn, kommunkod: hit.kod, lan: hit.lan } : null;
  };
  const W = { city: 2, town: 1.5, village: 1, suburb: 1.2, quarter: 0.7, neighbourhood: 0.5 };
  const grid = new Grid(0.1);
  for (const p of las(join(OSM_RAW, "places.json")).elements) {
    if (p.tags?.name && W[p.tags.place]) grid.add(p.lat, p.lon, { namn: p.tags["name:sv"] || p.tags.name, typ: p.tags.place, lat: p.lat, lon: p.lon });
  }
  ortAv = (lat, lon) => {
    let best = null, bs = Infinity;
    for (const p of grid.near(lat, lon, 1)) {
      const d = distM(lat, lon, p.lat, p.lon);
      if (d > 12000) continue;
      // Stadsdelar (suburb) vinner inom tätorten; byar bara när de ligger nära.
      const s = p.typ === "suburb" ? d / 1.6 : ["quarter", "neighbourhood"].includes(p.typ) ? (d < 700 ? d : Infinity) : d / W[p.typ];
      if (s < bs) { bs = s; best = p; }
    }
    return best?.namn ?? null;
  };
  console.log(`OSM: ${KOMMUNER.length} kommuner`);
} else {
  if (!forra) throw new Error("Varken OSM-råfiler eller tidigare skyddsrum.json finns.");
  console.log("OSM-råfiler saknas – återanvänder förra körningens kommuner och orter.");
  const fore = new Map(forra.skyddsrum.map((s) => [s.nr, s]));
  const g = new Grid(0.05);
  for (const s of forra.skyddsrum) g.add(s.lat, s.lon, s);
  const narmast = (lat, lon) => {
    let b = null, bd = Infinity;
    for (let r = 1; r <= 4 && !b; r++) for (const s of g.near(lat, lon, r)) { const d = distM(lat, lon, s.lat, s.lon); if (d < bd) { bd = d; b = s; } }
    return b;
  };
  const K = new Map(forra.skyddsrum.map((s) => [s.kommunkod, s]));
  locate = (lat, lon, nr) => { const s = fore.get(nr) ?? narmast(lat, lon); return s ? { kommun: s.kommun, kommunkod: s.kommunkod, lan: s.lan } : null; };
  ortAv = (lat, lon, nr) => (fore.get(nr) ?? narmast(lat, lon))?.ort ?? null;
  void K;
}

// Extra fält ur MCF:s skyddsrumskarta (01-hamta.mjs), kopplade på skyddsrumsnummer.
const KARTA = existsSync(join(RAW, "skyddsrum-karta.json")) ? new Map(las(join(RAW, "skyddsrum-karta.json")).rader.map((r) => [r.nr, r])) : new Map();
const dag = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : null);
const ut = [];
let utanfor = 0;
for (const o of raw.objekt) {
  const loc = locate(o.lat, o.lon, o.nr);
  if (!loc) { utanfor++; continue; }
  ut.push({
    nr: o.nr, fastighet: o.fastighet, platser: o.platser, begransad: o.status === "7" || o.statustyp !== "Skyddsrum",
    special: o.variant === "Special", lat: o.lat, lon: o.lon, ...loc, ort: ortAv(o.lat, o.lon, o.nr),
  });
  const kr = KARTA.get(o.nr);
  if (kr) Object.assign(ut.at(-1), { adress: kr.adress, tatort: kr.tatort && kr.tatort !== "dummy value" ? kr.tatort : null, regel: kr.regel && kr.regel !== "Uppgift saknas" ? kr.regel : null,
    luft: kr.luft && kr.luft !== "Uppgift saknas" ? kr.luft : null, begrFran: dag(kr.begrFran), begrTom: dag(kr.begrTom) });
}
ut.sort((a, b) => a.kommunkod.localeCompare(b.kommunkod) || (a.ort ?? "").localeCompare(b.ort ?? "", "sv") || a.nr.localeCompare(b.nr));

// Kommunsammanställning
const kommuner = {};
for (const s of ut) {
  const k = (kommuner[s.kommunkod] ??= { kommunkod: s.kommunkod, namn: s.kommun, lan: s.lan, antal: 0, platser: 0, begransade: 0 });
  k.antal++; k.platser += s.platser; if (s.begransad) k.begransade++;
}
for (const [kod, n] of Object.entries(fm.folkmangd)) {
  const ref = KOMMUNREF.find((k) => k.kommunkod === kod);
  kommuner[kod] ??= { kommunkod: kod, namn: ref?.namn ?? null, lan: ref?.lan ?? null, antal: 0, platser: 0, begransade: 0 };
  kommuner[kod].folkmangd = n;
  const m = MITT[kod] ?? FORRA_K?.kommuner.find((x) => x.kommunkod === kod)?.mitt;
  if (m) kommuner[kod].mitt = m;
}
const lista = Object.values(kommuner).sort((a, b) => a.kommunkod.localeCompare(b.kommunkod));

const datum = (raw.objekt[0]?.version ?? "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
writeFileSync(join(DATA, "skyddsrum.json"), JSON.stringify({
  kalla: "Myndigheten för civilt försvar (MCF, tidigare MSB): register över skyddsrum, INSPIRE-nedladdningstjänst",
  registerdatum: datum, kartaKopplade: ut.filter((x) => x.tatort !== undefined).length, hamtad: raw.hamtad.slice(0, 10), skyddsrum: ut,
}));
writeFileSync(join(DATA, "kommuner.json"), JSON.stringify({ folkmangdAr: fm.ar, kommuner: lista }, null, 1));
console.log(`skyddsrum: ${ut.length} (utanför kommuner: ${utanfor}), platser ${ut.reduce((a, s) => a + s.platser, 0)}, kommuner med skyddsrum ${lista.filter((k) => k.antal).length}`);
