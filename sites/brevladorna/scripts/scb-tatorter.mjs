// Kopplar SCB:s tätorter och småorter 2025 (öppna geodata, licens CC0) till brevlådorna och ombuden.
// Skriver src/content/brevsidor/data/tatorter.json, som kommunsidorna använder i avsnittet om tätorterna.
//
//   node scripts/scb-tatorter.mjs
//
// Indata (laddas ned till kalldata/scb/, som inte checkas in):
//   https://geodata.scb.se/geoserver/stat/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=stat:Tatorter_2025&outputFormat=application/json&srsName=EPSG:4326
//   samma adress med stat:Smaorter_2025
// Kommunkoden är de fyra första tecknen i SCB:s ortkod (t.ex. 1885TB107 -> 1885).
// En låda räknas till en tätort om den står innanför tätortens gräns. Avstånd mäts fågelvägen från tätortens mittpunkt
// (medelpunkten av gränsens hörn) till närmaste låda utanför, och avrundas till hela hundratal meter.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROT, "src/content/brevsidor/data");
const SCB = path.join(ROT, "kalldata/scb");

const lasMapp = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const lador = lasMapp(path.join(DATA, "brevlador"));
const ombud = lasMapp(path.join(DATA, "ombud"));

const rad = Math.PI / 180;
const km = (a, b) => {
  const dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

function polygoner(geom) {
  if (geom.type === "Polygon") return [geom.coordinates];
  if (geom.type === "MultiPolygon") return geom.coordinates;
  return [];
}
function innanfor(p, ring) {
  let in_ = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) in_ = !in_;
  }
  return in_;
}
function forbered(f) {
  const polys = polygoner(f.geometry);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, sx = 0, sy = 0, n = 0;
  for (const poly of polys) for (const [x, y] of poly[0]) {
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    sx += x; sy += y; n++;
  }
  const inne = (p) => p[0] >= minX && p[0] <= maxX && p[1] >= minY && p[1] <= maxY &&
    polys.some((poly) => innanfor(p, poly[0]) && !poly.slice(1).some((hal) => innanfor(p, hal)));
  return { kod: f.properties.kod, kommunkod: f.properties.kod.slice(0, 4), namn: (f.properties.officielltnamn ?? "").replace(/_?\s*preliminär beteckning\s*$/i, "").trim() || null, bef: f.properties.befolkning ?? 0, mitt: [sx / n, sy / n], inne };
}

const tatorter = JSON.parse(fs.readFileSync(path.join(SCB, "Tatorter_2025.json"), "utf8")).features.map(forbered);
const smaorter = JSON.parse(fs.readFileSync(path.join(SCB, "Smaorter_2025.json"), "utf8")).features.map(forbered);

const sistaTid = (v) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean).sort().pop() : null);
const punkter = lador.map((b) => ({ kommun: b.kommunkod, p: [b.lon, b.lat], daglig: !!b.daglig, tid: sistaTid(b.tomning?.vardag), lor: !!b.tomning?.lordag, adress: b.adress ?? b.plats ?? null, ort: b.ort ?? null }));
const dagliga = punkter.filter((x) => x.daglig);
const ombudP = ombud.map((o) => ({ kommun: o.kommunkod, p: [o.lon, o.lat], typ: o.typ, natverk: o.natverk, adress: o.adress ?? o.namn ?? null, ort: o.ort ?? null, namn: o.namn ?? null }));
// Brings lista är fullständig (hämtad från Bring), så närmaste ställe räknas bara bland Brings platser.
const bringP = ombudP.filter((x) => x.natverk === "Bring");

function narmast(mitt, bland) {
  let bast = null, d = Infinity;
  for (const x of bland) { const k = km(mitt, x.p); if (k < d) { d = k; bast = x; } }
  return bast ? { km: Math.round(d * 10) / 10, adress: bast.adress, ort: bast.ort } : null;
}

const perKommun = {};
const lagg = (kod) => (perKommun[kod] ??= { tatorter: [], smaorter: { antal: 0, bef: 0, medLada: 0, befMedLada: 0 } });

// Lådorna räknas per kommun: en tätort som sträcker sig över kommungränsen (t.ex. Göteborg in i Mölndal) tas med i
// grannkommunen också, märkt delvis, med bara de lådor och ombud som står i den kommunen. Invånarna gäller då hela tätorten.
const kommunAvLada = lador.map((b) => b.kommunkod);
const kommunAvOmbud = ombud.map((o) => o.kommunkod);
for (const t of tatorter) {
  const iAlla = [], oAlla = [];
  punkter.forEach((x, i) => { if (t.inne(x.p)) iAlla.push([x, kommunAvLada[i]]); });
  ombudP.forEach((x, i) => { if (t.inne(x.p)) oAlla.push([x, kommunAvOmbud[i]]); });
  const kommuner = new Set([t.kommunkod, ...iAlla.map(([, k]) => k)]);
  for (const kod of kommuner) {
    const i = iAlla.filter(([, k]) => k === kod).map(([x]) => x);
    const o = oAlla.filter(([, k]) => k === kod).map(([x]) => x);
    const delvis = kod !== t.kommunkod;
    if (delvis && !i.length) continue;
    const d = i.filter((x) => x.daglig);
    const tider = i.map((x) => x.tid).filter(Boolean).sort();
    lagg(kod).tatorter.push({
      kod: t.kod, namn: t.namn, bef: t.bef, delvis,
      lador: i.length, dagliga: d.length, lordag: i.filter((x) => x.lor).length,
      sen: tider.at(-1) ?? null,
      ombud: o.length, paketskap: o.filter((x) => x.typ === "paketbox").length,
      bring: o.filter((x) => x.natverk === "Bring").length,
      narmastBring: o.some((x) => x.natverk === "Bring") ? null : narmast(t.mitt, bringP.filter((x) => x.kommun === kod)) ?? narmast(t.mitt, bringP),
      // Närmaste låda räknas inom kommunen, som tabellen över orter utan daglig låda på samma sida (annars kan svaret ligga
      // på andra sidan en sjö eller ett sund). Har kommunen ingen daglig låda alls tas närmaste i landet.
      narmastLada: i.length ? null : narmast(t.mitt, punkter.filter((x) => x.kommun === kod)) ?? narmast(t.mitt, punkter),
      narmastDaglig: d.length ? null : narmast(t.mitt, dagliga.filter((x) => x.kommun === kod)) ?? narmast(t.mitt, dagliga),
    });
  }
}
for (const s of smaorter) {
  const k = lagg(s.kommunkod).smaorter;
  const har = punkter.some((x) => s.inne(x.p));
  k.antal++; k.bef += s.bef;
  if (har) { k.medLada++; k.befMedLada += s.bef; }
}
for (const k of Object.values(perKommun)) k.tatorter.sort((a, b) => Number(a.delvis) - Number(b.delvis) || b.bef - a.bef);

const ut = { kalla: "SCB, Statistiska tätorter och småorter 2025 (CC0)", referensdag: "2025-12-31", hamtad: new Date().toISOString().slice(0, 10), kommuner: perKommun };
fs.writeFileSync(path.join(DATA, "tatorter.json"), JSON.stringify(ut));
const alla = Object.values(perKommun).flatMap((k) => k.tatorter);
console.log(`${alla.length} tätorter i ${Object.keys(perKommun).length} kommuner. Utan låda: ${alla.filter((t) => !t.lador).length}. Utan daglig låda: ${alla.filter((t) => !t.dagliga).length}.`);
console.log(`Lådor i någon tätort: ${punkter.filter((x) => tatorter.some((t) => t.inne(x.p))).length} av ${punkter.length}.`);
