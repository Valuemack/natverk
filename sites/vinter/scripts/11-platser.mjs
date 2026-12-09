// Väljer vilka orter som får en egen sida på snödjupet.se. Två krav (publiceringsspärren):
//   1. Efterfrågan: "snödjup <ort>" finns bland Googles autocomplete-förslag (sparade i seo/autocomplete-*.json,
//      hämtade 2026-12-09). Förslagen visar att folk söker på just den orten.
//   2. Egen data: en SMHI-station med aktuell mätning och 30 års statistik ligger högst MAX_KM från orten.
// Flera orter med samma närmaste station blir EN sida (samma mätning = samma sida, inga dörrsidor).
// Utdata: data/platser.json  [{ slug, namn, stationId, orter: [{ namn, typ, km }], kommun, lan }]
import fs from "node:fs";
import path from "node:path";
import { ROT, DATA, OSM, lasJson, skrivJson, log, slug, avstandM } from "./lib.mjs";

const MAX_KM = 20;
const D = lasJson(path.join(DATA, "vinter.json"));
const seo = path.join(ROT, "seo");
const forslag = new Set();
for (const f of fs.readdirSync(seo).filter((f) => /^autocomplete.*\.json$/.test(f))) {
  for (const lista of Object.values(lasJson(path.join(seo, f)) ?? {})) for (const s of lista ?? []) forslag.add(String(s).toLowerCase().trim());
}
// "snödjup åre idag" → "åre"
const SVANS = /\s+(idag|nu|just nu|smhi|smhi idag|historik|webbkamera|webbkameror|\d{4}|flygplats)$/;
const efterfragade = new Map(); // ort (gemener) → antal förslag
for (const s of forslag) {
  if (!s.startsWith("snödjup ")) continue;
  let o = s.slice(8).trim();
  for (let i = 0; i < 3; i++) o = o.replace(SVANS, "").trim();
  if (o) efterfragade.set(o, (efterfragade.get(o) ?? 0) + 1);
}

const stationer = D.stationer.filter((s) => s.aktuell && s.stat);
// Står två stationer på nästan samma plats (t.ex. manuell och automatisk i Katterjåkk) väljs den som mätte senast
// och har den senaste fullständiga vintern, så att dagens värde och statistiken kommer från samma, levande serie.
const senastVinter = (s) => s.stat.sasonger?.[0]?.s ?? 0;
const narmast = (p) => {
  const l = stationer.map((s) => ({ s, km: avstandM(p.lat, p.lon, s.lat, s.lon) / 1000 })).sort((a, b) => a.km - b.km);
  if (!l.length) return null;
  const nara = l.filter((x) => x.km <= l[0].km + 2);
  return nara.sort((a, b) => b.s.senaste.datum.localeCompare(a.s.senaste.datum) || senastVinter(b.s) - senastVinter(a.s) || a.km - b.km)[0];
};

// Kandidater med koordinater: kommuner (centralort), skidanläggningar (OSM), orter (OSM place), stationer.
const kand = [];
for (const k of D.kommuner) if (k.centrum) kand.push({ namn: k.namn, typ: "kommun", lat: k.centrum.lat, lon: k.centrum.lon, kommun: k.namn, prio: 3 });
for (const k of D.kommuner) for (const a of k.anlaggningar) if (a.lat) kand.push({ namn: a.namn, typ: "skidort", lat: a.lat, lon: a.lon, kommun: k.namn, prio: 1 });
const PLACES = lasJson(path.join(OSM, "data", "raw", "places.json"))?.elements ?? [];
for (const p of PLACES) if (p.tags?.name && ["city", "town", "village"].includes(p.tags.place)) kand.push({ namn: p.tags.name, typ: "ort", lat: p.lat, lon: p.lon, prio: 2 });
for (const s of stationer) kand.push({ namn: s.namn, typ: "station", lat: s.lat, lon: s.lon, kommun: s.kommun, prio: 2 });

const perStation = new Map();
const utanStation = [];
// Länder och regioner som råkar heta som en svensk by räknas inte ("snödjup danmark" avser landet).
const INTE_ORT = new Set(["danmark", "norge", "finland", "sverige", "europa", "japan", "italien", "österrike", "schweiz", "frankrike", "alperna", "fjällen", "dalarna", "jämtland", "lappland", "norrland", "skåne", "uppland", "härjedalen", "ångermanland", "norrbotten", "västerbotten", "järna"]);
for (const [ort, antal] of efterfragade) {
  if (INTE_ORT.has(ort)) continue;
  // Exakt namn (gemener). Skidorter matchas även på första ordet ("idre fjäll" ↔ "Idre Fjäll", "stöten" ↔ "Stöten i Sälen").
  const traff = kand.filter((c) => c.namn.toLowerCase() === ort || (c.typ === "skidort" && c.namn.toLowerCase().split(/[ /]/)[0] === ort))
    .sort((a, b) => b.prio - a.prio);
  if (!traff.length) continue; // utländsk ort eller annan fråga ("snödjup karta")
  const c = traff[0];
  const n = narmast(c);
  const visning = c.typ === "skidort" && c.namn.toLowerCase() !== ort ? ort.replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase()) : c.namn;
  if (!n || n.km > MAX_KM) { utanStation.push({ namn: visning, typ: c.typ, km: n ? Math.round(n.km) : null, station: n?.s.namn ?? null }); continue; }
  const g = perStation.get(n.s.id) ?? { stationId: n.s.id, orter: [] };
  if (!g.orter.some((o) => o.namn === visning)) g.orter.push({ namn: visning, typ: c.typ, km: Math.round(n.km * 10) / 10, forslag: antal, lat: +c.lat.toFixed(4), lon: +c.lon.toFixed(4) });
  perStation.set(n.s.id, g);
}

const anvanda = new Set();
const platser = [];
for (const g of perStation.values()) {
  const s = D.stationer.find((x) => x.id === g.stationId);
  // Sidans namn: kommunen om stationen ligger i den, annars orten som stationen heter, annars närmaste efterfrågade ort.
  const ordn = (o) => (o.typ === "kommun" && o.namn === s.kommun ? 0 : o.namn === s.namn ? 1 : o.typ === "kommun" ? 2 : 3) * 1000 + o.km;
  g.orter.sort((a, b) => ordn(a) - ordn(b));
  const namn = g.orter[0].namn;
  let sl = slug(namn);
  if (anvanda.has(sl) || ["lan", "om", "integritet", "matstationer", "vit-jul", "forsta-snon", "snodjupsrekord", "skidorter", "skidspar", "data"].includes(sl)) sl = `${sl}-${slug(s.kommun)}`;
  anvanda.add(sl);
  // Större kommuner som mäts av samma station nämns i titeln (t.ex. Malmö på Lunds sida).
  const bef = (n) => D.kommuner.find((k) => k.namn === n)?.befolkning ?? 0;
  // Bara om stationen ligger nära (högst 10 km) och ingen annan aktiv station, med eller utan statistik, ligger närmare.
  const narmastAktiv = (o) => D.stationer.filter((x) => x.aktuell).map((x) => ({ x, km: avstandM(o.lat, o.lon, x.lat, x.lon) / 1000 })).sort((a, b) => a.km - b.km)[0]?.x.id;
  const aven = g.orter.slice(1).filter((o) => o.typ === "kommun" && bef(o.namn) > bef(namn) && o.km <= 10 && narmastAktiv(o) === s.id).sort((a, b) => bef(b.namn) - bef(a.namn)).map((o) => o.namn).slice(0, 1);
  platser.push({ slug: sl, namn, aven, stationId: s.id, kommun: s.kommun, lan: s.lan, orter: g.orter });
}
platser.sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
skrivJson(path.join(DATA, "platser.json"), { skapad: new Date().toISOString().slice(0, 10), maxKm: MAX_KM, platser, utanStation }, true);
log(`efterfrågade svenska orter: ${platser.reduce((t, p) => t + p.orter.length, 0) + utanStation.length}, sidor: ${platser.length}, utan station inom ${MAX_KM} km: ${utanStation.length}`);
