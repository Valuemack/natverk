// Bygger data/laddstationer.json, data/vagar.json och data/meta.json från data/raw/ (01-pbf.mjs eller 01-hamta.mjs).
// Kommun och län sätts med OSM:s kommungränser från ../osm-data/data/raw/admin.json (delad, bara läsning).
//   node scripts/10-bygg.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJSON, writeJSON, log, polygonOf, Grid, distM, distToSegM, parseOpeningHours, normPostcode, normUrl, normPhone } from "../../osm-data/scripts/lib.mjs";

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(ROT, "data", "raw");
const OSMRAW = path.join(ROT, "..", "osm-data", "data", "raw");
const las = (fil) => { const j = readJSON(fil); if (!j) throw new Error(`saknas: ${fil}`); return j; };

const LADD = las(path.join(RAW, "laddning.json"));
const EVAGAR = las(path.join(RAW, "evagar.json"));
const GATOR = readJSON(path.join(RAW, "gator.json")) ?? { elements: [] };
const ADMIN = las(path.join(OSMRAW, "admin.json"));
const PLACES = las(path.join(OSMRAW, "places.json"));
const UPPDATERAD = (LADD.osm_base || LADD.fetched).slice(0, 10);

// ---------------------------------------------------------------- kommun, län, ort
const LAN = ADMIN.elements.filter((e) => e.tags?.admin_level === "4").map((e) => ({ kod: e.tags["ref:SE:scb"], namn: e.tags["name:sv"] || e.tags.name, poly: polygonOf(e) }));
const lanKod = Object.fromEntries(LAN.map((l) => [l.kod, l.namn]));
const KOMMUNER = ADMIN.elements.filter((e) => e.tags?.admin_level === "7").map((e) => ({
  kod: e.tags["ref:scb"] || e.tags.ref,
  namn: e.tags.short_name || (e.tags["name:sv"] || e.tags.name).replace(/ (kommun|stad)$/i, ""),
  poly: polygonOf(e),
}));
for (const k of KOMMUNER) k.lan = lanKod[k.kod?.slice(0, 2)] || null;
function locate(lat, lon) {
  let hit = KOMMUNER.find((k) => k.poly && k.poly.contains(lat, lon));
  if (!hit) {
    let bd = Infinity;
    for (const k of KOMMUNER) if (k.poly?.inBBox(lat, lon, 0.1)) { const d = k.poly.distanceM(lat, lon); if (d < bd) { bd = d; hit = k; } }
    if (bd >= 500) hit = null;
  }
  return hit ? { kommun: hit.namn, kommunkod: hit.kod, lan: hit.lan } : null;
}
const PW = { city: 2, town: 1.5, village: 1, suburb: 1, hamlet: 0.6, quarter: 0.6, neighbourhood: 0.5 };
const HUVUD = new Set(["city", "town", "village", "suburb"]);
const pg = new Grid(0.1);
for (const p of PLACES.elements) if (p.tags?.name && PW[p.tags.place]) pg.add(p.lat, p.lon, { name: p.tags["name:sv"] || p.tags.name, place: p.tags.place, lat: p.lat, lon: p.lon });
function narmasteOrt(lat, lon) {
  let best = null, bs = Infinity;
  for (const p of pg.near(lat, lon, 1)) {
    const d = distM(lat, lon, p.lat, p.lon);
    const s = HUVUD.has(p.place) ? d / PW[p.place] : d < 2000 ? d * 3 : Infinity;
    if (s < bs && d < 12000) { bs = s; best = p; }
  }
  return best?.name ?? null;
}
const fixCase = (s) => (s === s.toUpperCase() || s === s.toLowerCase() ? s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s);

// Gator (för namn på stationer utan namn)
const gg = new Grid(0.003);
for (const w of GATOR.elements) for (let i = 1; i < w.geometry.length; i++) {
  const a = w.geometry[i - 1], b = w.geometry[i];
  gg.add((a.lat + b.lat) / 2, (a.lon + b.lon) / 2, { a, b, name: w.tags.name });
}
function narmasteGata(lat, lon, max = 120) {
  let best = null, bd = Infinity;
  for (const s of gg.near(lat, lon, 1)) { const d = distToSegM(lat, lon, s.a, s.b); if (d < bd && d <= max) { bd = d; best = s.name; } }
  return best;
}

// ---------------------------------------------------------------- operatörer
// Normaliserat operatörsnamn (bara fakta: vem som driver stationen). Inga loggor eller färger används.
const OPERATORER = [
  [/tesla/i, "Tesla"], [/ionity/i, "Ionity"], [/circle ?k/i, "Circle K"], [/okq8|q8/i, "OKQ8"], [/preem/i, "Preem"],
  [/st ?1\b/i, "St1"], [/ingo\b/i, "Ingo"], [/\bmer\b|mer sverige|mer sweden/i, "Mer"], [/recharge|fortum/i, "Recharge"],
  [/vattenfall|incharge/i, "Vattenfall InCharge"], [/e\.?on/i, "E.ON Drive"], [/allego/i, "Allego"], [/clever/i, "Clever"],
  [/fastned/i, "Fastned"], [/instavolt/i, "InstaVolt"], [/ellevio/i, "Ellevio"], [/göteborg energi|goteborg energi/i, "Göteborg Energi"],
  [/öresundskraft|oresundskraft/i, "Öresundskraft"], [/skellefteå kraft|skelleftea kraft/i, "Skellefteå Kraft"], [/jämtkraft/i, "Jämtkraft"],
  [/umeå energi/i, "Umeå Energi"], [/mälarenergi|malarenergi/i, "Mälarenergi"], [/tekniska verken/i, "Tekniska verken"],
  [/jönköping energi/i, "Jönköping Energi"], [/kalmar energi/i, "Kalmar Energi"], [/halmstads energi|hem\b/i, "Halmstads Energi och Miljö"],
  [/emobility|e-mobility/i, null], [/monta/i, "Monta"], [/spirii/i, "Spirii"], [/chargenode/i, "ChargeNode"], [/easee/i, "Easee"],
  [/zaptec/i, "Zaptec"], [/aimo/i, "Aimo Park"], [/apcoa/i, "APCOA"], [/qpark|q-park/i, "Q-Park"], [/stockholm parkering/i, "Stockholm Parkering"],
  [/ica\b/i, "ICA"], [/lidl/i, "Lidl"], [/max\b/i, "Max"], [/mcdonald/i, "McDonald's"], [/biltema/i, "Biltema"], [/ikea/i, "IKEA"],
  [/elton/i, "Elton"], [/kempower/i, null], [/plugsurfing/i, null], [/virta/i, "Virta"], [/bee\b/i, "Bee"], [/uniper/i, "Uniper"],
];
function operator(t) {
  const kand = [t.operator, t.brand, t.network, t["operator:short"]].filter(Boolean);
  for (const k of kand) for (const [re, n] of OPERATORER) if (re.test(k)) return n ?? null;
  const op = t.operator || t.network || t.brand;
  return op ? op.trim().replace(/\s+(AB|Sverige AB|Sweden AB)$/i, "") : null;
}

// ---------------------------------------------------------------- kontakter och effekt
const KONTAKTER = {
  ccs: ["socket:type2_combo", "socket:type1_combo", "socket:tesla_supercharger_ccs"],
  typ2: ["socket:type2", "socket:type2_cable"],
  chademo: ["socket:chademo"],
  tesla: ["socket:tesla_supercharger", "socket:tesla_destination"],
  schuko: ["socket:schuko", "socket:typee"],
};
const antal = (v) => { if (v == null) return 0; if (/^yes$/i.test(v)) return 1; const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : 0; };
const kw = (v) => {
  if (!v) return null;
  let max = null;
  for (const del of String(v).split(/[;,]/)) {
    const m = del.match(/([\d.]+)\s*(kw|w|kva)?/i);
    if (!m) continue;
    let x = parseFloat(m[1]); if (!Number.isFinite(x)) continue;
    if (/^w$/i.test(m[2] || "") || (!m[2] && x > 1000)) x /= 1000;
    if (x > 0 && x <= 1000) max = Math.max(max ?? 0, x);
  }
  return max;
};
function laddInfo(t) {
  const kontakter = {}; let maxKw = null, dc = false;
  for (const [typ, nycklar] of Object.entries(KONTAKTER)) {
    let n = 0;
    for (const k of nycklar) {
      n += antal(t[k]);
      const p = kw(t[`${k}:output`]); if (p) maxKw = Math.max(maxKw ?? 0, p);
    }
    if (n) kontakter[typ] = n;
  }
  for (const k of ["charging_station:output", "output", "maxpower", "charging:output"]) { const p = kw(t[k]); if (p) maxKw = Math.max(maxKw ?? 0, p); }
  if (kontakter.ccs || kontakter.chademo || kontakter.tesla) dc = true;
  if (maxKw != null && maxKw >= 40) dc = true;
  if (dc && maxKw != null && maxKw < 40 && !(kontakter.ccs || kontakter.chademo || kontakter.tesla)) dc = false;
  return { kontakter, maxKw: maxKw ? Math.round(maxKw) : null, dc };
}

// ---------------------------------------------------------------- bygg stationer
const ut = [];
const stat = { totalt: LADD.elements.length, utanforSverige: 0, privata: 0, ejBil: 0 };
for (const el of LADD.elements) {
  const t = el.tags || {};
  const c = el.lat != null ? { lat: el.lat, lon: el.lon } : el.center;
  if (!c) continue;
  if (/^(private|no)$/.test(t.access || "")) { stat.privata++; continue; }
  const info = laddInfo(t);
  const bilKontakt = Object.keys(info.kontakter).some((k) => k !== "schuko");
  // Laddare för lastbilar (namn eller operatör med "lastbil") hör inte till en sajt för elbilsladdning.
  if (/lastbil/i.test(`${t.name ?? ""} ${t.operator ?? ""} ${t.network ?? ""}`)) { stat.ejBil++; continue; }
  if (t.motorcar === "no" || ((t.bicycle === "yes" || t.scooter === "yes" || t.motorcycle === "yes") && t.motorcar !== "yes" && !bilKontakt)) { stat.ejBil++; continue; }
  const loc = locate(c.lat, c.lon);
  if (!loc) { stat.utanforSverige++; continue; }
  const ort = t["addr:city"] ? fixCase(t["addr:city"].trim()) : narmasteOrt(c.lat, c.lon);
  const gata = t["addr:street"] ? [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ") : null;
  const op = operator(t);
  const narGata = gata ? null : narmasteGata(c.lat, c.lon);
  const platsOrd = t["addr:street"] || narGata || ort || loc.kommun;
  const egetNamn = t.name && !/^(laddstation|laddstolpe|charging station|ladestasjon|elbilsladdning|laddplats)$/i.test(t.name.trim()) ? t.name.trim() : null;
  let namn = egetNamn;
  if (!namn) {
    const bas = op ? (op === "Tesla" && info.dc ? "Tesla Supercharger" : op) : "Laddstation";
    namn = `${bas} ${platsOrd}`;
  } else if (op && !namn.toLowerCase().includes(op.toLowerCase().split(" ")[0]) && namn.length < 28) {
    namn = `${namn} (${op})`;
  }
  const uttag = Math.max(antal(t.capacity), Object.values(info.kontakter).reduce((s, n) => s + n, 0)) || null;
  ut.push({
    id: `osm-${el.type}-${el.id}`,
    namn,
    kedja: op,
    typ: info.dc ? "snabbladdare" : "normalladdning",
    gatuadress: gata,
    postnummer: normPostcode(t["addr:postcode"]),
    ort,
    kommun: loc.kommun,
    lan: loc.lan,
    lat: +c.lat.toFixed(6),
    lon: +c.lon.toFixed(6),
    telefon: normPhone(t.phone || t["contact:phone"]),
    webb: normUrl(t.website || t["contact:website"]),
    oppettider: t.opening_hours === "24/7" ? Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, "00:00-24:00"])) : parseOpeningHours(t.opening_hours),
    extra: {
      kommunkod: loc.kommunkod,
      kontakter: info.kontakter,
      maxKw: info.maxKw,
      dc: info.dc,
      uttag,
      avgift: t.fee === "yes" ? true : t.fee === "no" ? false : null,
      kund: t.access === "customers",
      dygnetRunt: t.opening_hours === "24/7",
      betalning: Object.entries(t).filter(([k, v]) => k.startsWith("payment:") && v === "yes").map(([k]) => k.slice(8)),
      app: Object.entries(t).filter(([k, v]) => k.startsWith("authentication:") && v === "yes").map(([k]) => k.slice(15)),
      parkeringsavgift: t["parking:fee"] === "yes" ? true : t["parking:fee"] === "no" ? false : null,
      gataNara: narGata,
      osmNamn: t.name || null,
      opening_hours_osm: t.opening_hours || null,
    },
    kallor: ["OpenStreetMap"],
    uppdaterad: UPPDATERAD,
  });
}

// Dubbletter: samma operatör inom 40 m slås ihop (nod + yta för samma plats är vanligt).
const dg = new Grid(0.002);
const borta = new Set();
for (const s of ut.sort((a, b) => (b.extra.uttag ?? 0) - (a.extra.uttag ?? 0))) {
  // Teslas Supercharger-platser ligger ofta inlagda två gånger (nod + yta, eller gammal och ny post) en bit isär.
  const sc = (x) => x.kedja === "Tesla" || /supercharger/i.test(x.namn ?? "");
  const dubb = dg.near(s.lat, s.lon, 3).find((x) => { const d = distM(x.lat, x.lon, s.lat, s.lon); return (d < 40 && (x.kedja ?? "") === (s.kedja ?? "") && x.extra.dc === s.extra.dc) || (d < 300 && sc(x) && sc(s)); });
  if (dubb) {
    borta.add(s.id);
    for (const [k, n] of Object.entries(s.extra.kontakter)) dubb.extra.kontakter[k] = Math.max(dubb.extra.kontakter[k] ?? 0, n);
    dubb.extra.maxKw = Math.max(dubb.extra.maxKw ?? 0, s.extra.maxKw ?? 0) || null;
    dubb.extra.dc ||= s.extra.dc; dubb.kedja ||= s.kedja;
    dubb.gatuadress ||= s.gatuadress;
    continue;
  }
  dg.add(s.lat, s.lon, s);
}
const stationer = ut.filter((s) => !borta.has(s.id)).sort((a, b) => a.kommun.localeCompare(b.kommun, "sv") || a.namn.localeCompare(b.namn, "sv"));
log(`stationer: ${stationer.length} (råa ${stat.totalt}, privata ${stat.privata}, ej bil ${stat.ejBil}, utanför ${stat.utanforSverige}, dubbletter ${borta.size})`);

// ---------------------------------------------------------------- Europavägar: snabbladdare längs vägen
const VAGAR = [
  { ref: "4", namn: "E4", strack: "Helsingborg – Stockholm – Haparanda", start: (p) => p.lat },
  // E6 bryts i OSM-grafen mellan Lund och Landskrona, så kortaste väg går runt via norra änden. E6 går hela vägen
  // söderut–norrut, så avståndet räknas i stället längs en mittlinje av vägens punkter sorterade på latitud.
  { ref: "6", namn: "E6", strack: "Trelleborg – Malmö – Göteborg – Svinesund", start: (p) => p.lat, linje: "lat" },
  // Sträckan Stockholm–Kapellskär hänger inte ihop med resten i OSM-underlaget, så sidan täcker Töcksfors–Stockholm.
  { ref: "18", namn: "E18", strack: "Töcksfors – Karlstad – Örebro – Stockholm", start: (p) => p.lon },
  // E20 delar sträckning med E6 från Malmö till Göteborg och får där samma mittlinje; norr om latitud 57,69 kortaste väg i grafen.
  { ref: "20", namn: "E20", strack: "Malmö – Göteborg – Örebro – Stockholm", start: (p) => p.lat, linje: "lat", latTill: 57.69 },
];
class Heap {
  constructor() { this.a = []; }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}
const nyckel = (p) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
const vagData = [];
for (const v of VAGAR) {
  const re = new RegExp(`(^|;)\\s*E ?${v.ref}\\s*(;|$)`);
  const delar = EVAGAR.elements.filter((w) => re.test(w.tags.ref || "") && w.geometry.length > 1);
  const noder = new Map(); // nyckel -> {p, kanter: [[nyckel, m]]}
  const nod = (p) => { const k = nyckel(p); if (!noder.has(k)) noder.set(k, { p, kanter: [] }); return k; };
  for (const w of delar) for (let i = 1; i < w.geometry.length; i++) {
    const a = nod(w.geometry[i - 1]), b = nod(w.geometry[i]);
    const m = distM(w.geometry[i - 1].lat, w.geometry[i - 1].lon, w.geometry[i].lat, w.geometry[i].lon);
    noder.get(a).kanter.push([b, m]); noder.get(b).kanter.push([a, m]);
  }
  if (!noder.size) { log(`E${v.ref}: ingen geometri`); continue; }
  // Snäpp ihop lösa ändar (vägdelar som inte delar nod) inom 60 m så grafen hänger ihop.
  const ng = new Grid(0.002);
  for (const [k, n] of noder) ng.add(n.p.lat, n.p.lon, k);
  for (const [k, n] of noder) if (n.kanter.length === 1) {
    for (const k2 of ng.near(n.p.lat, n.p.lon, 1)) {
      if (k2 === k) continue; const n2 = noder.get(k2); const d = distM(n.p.lat, n.p.lon, n2.p.lat, n2.p.lon);
      if (d < 60) { n.kanter.push([k2, d]); n2.kanter.push([k, d]); }
    }
  }
  // Vägdelar med glapp (rondeller utan ref, broar, trafikplatser) ger flera komponenter.
  // Koppla varje lös ände till närmaste nod i en annan komponent inom 4 km, tills grafen hänger ihop.
  for (let varv = 0; varv < 6; varv++) {
    const komp = new Map(); let nr = 0;
    for (const k of noder.keys()) {
      if (komp.has(k)) continue;
      const stack = [k]; komp.set(k, nr);
      while (stack.length) { const x = stack.pop(); for (const [y] of noder.get(x).kanter) if (!komp.has(y)) { komp.set(y, nr); stack.push(y); } }
      nr++;
    }
    if (nr === 1) break;
    const grov = new Grid(0.02);
    for (const [k, n] of noder) grov.add(n.p.lat, n.p.lon, k);
    let kopplade = 0;
    for (const [k, n] of noder) {
      if (n.kanter.length > 1) continue;
      let best = null, bd = Infinity;
      for (const k2 of grov.near(n.p.lat, n.p.lon, 2)) {
        if (komp.get(k2) === komp.get(k)) continue;
        const n2 = noder.get(k2); const d = distM(n.p.lat, n.p.lon, n2.p.lat, n2.p.lon);
        if (d < bd) { bd = d; best = k2; }
      }
      if (best && bd < 4000) { n.kanter.push([best, bd]); noder.get(best).kanter.push([k, bd]); kopplade++; }
    }
    log(`E${v.ref}: varv ${varv + 1}, ${nr} komponenter, ${kopplade} kopplingar`);
    if (!kopplade) break;
  }
  // Det som fortfarande ligger separat: koppla varje mindre komponent till den största via närmaste nodpar (max 10 km).
  {
    const komp = new Map(); const storlek = []; let nr = 0;
    for (const k of noder.keys()) {
      if (komp.has(k)) continue;
      const stack = [k]; komp.set(k, nr); let n = 0;
      while (stack.length) { const x = stack.pop(); n++; for (const [y] of noder.get(x).kanter) if (!komp.has(y)) { komp.set(y, nr); stack.push(y); } }
      storlek.push(n); nr++;
    }
    const huvud = storlek.indexOf(Math.max(...storlek));
    const hg = new Grid(0.02);
    for (const [k, n] of noder) if (komp.get(k) === huvud) hg.add(n.p.lat, n.p.lon, k);
    const basta = new Map(); // komponent -> [d, k, k2]
    for (const [k, n] of noder) {
      const c = komp.get(k); if (c === huvud) continue;
      for (const k2 of hg.near(n.p.lat, n.p.lon, 5)) {
        const n2 = noder.get(k2); const d = distM(n.p.lat, n.p.lon, n2.p.lat, n2.p.lon);
        if (d < (basta.get(c)?.[0] ?? Infinity)) basta.set(c, [d, k, k2]);
      }
    }
    let kopp = 0;
    for (const [, [d, k, k2]] of basta) if (d < 10000) { noder.get(k).kanter.push([k2, d]); noder.get(k2).kanter.push([k, d]); kopp++; }
    for (const [k] of [...noder]) if (komp.get(k) !== huvud && !((basta.get(komp.get(k))?.[0] ?? Infinity) < 10000)) noder.delete(k);
    log(`E${v.ref}: ${nr} komponenter, största ${storlek[huvud]} noder, ${kopp} kopplade till den`);
  }
  // Startnod: vägens södra (eller västra) ände. Avstånd längs vägen = kortaste väg i grafen från starten.
  let startK = null, sv = Infinity;
  for (const [k, n] of noder) { const s = v.start(n.p); if (s < sv) { sv = s; startK = k; } }
  const dist = new Map([[startK, 0]]); const h = new Heap(); h.push([0, startK]);
  if (v.linje === "lat") {
    // Mittlinje: medelpunkt per 0,01 grad latitud (≈1,1 km), avstånd = summan av sträckorna mellan medelpunkterna.
    const band = new Map();
    const syd = (n) => !v.latTill || n.p.lat < v.latTill;
    for (const [, n] of noder) { if (!syd(n)) continue; const b = Math.round(n.p.lat * 100); const x = band.get(b) ?? { lat: 0, lon: 0, n: 0 }; x.lat += n.p.lat; x.lon += n.p.lon; x.n++; band.set(b, x); }
    const nycklar = [...band.keys()].sort((a, b) => a - b); const kum = new Map(); let sum = 0, forra = null;
    for (const b of nycklar) { const x = band.get(b); const p = { lat: x.lat / x.n, lon: x.lon / x.n }; if (forra) sum += distM(forra.lat, forra.lon, p.lat, p.lon); kum.set(b, sum); forra = p; }
    for (const [k, n] of noder) if (syd(n)) dist.set(k, kum.get(Math.round(n.p.lat * 100)));
    h.a.length = 0;
    if (v.latTill) {
      // Norr om gränsen: kortaste väg i grafen från gränsnoderna, som redan har sitt avstånd längs mittlinjen.
      for (const [k, n] of noder) if (syd(n) && n.p.lat > v.latTill - 0.01) h.push([dist.get(k), k]);
      for (const [k, n] of noder) if (!syd(n)) dist.delete(k);
    }
  }
  while (h.size) {
    const [d, k] = h.pop(); if (d > dist.get(k)) continue;
    for (const [k2, m] of noder.get(k).kanter) { if (v.linje === "lat" && dist.has(k2) && !v.latTill) continue; const nd = d + m; if (nd < (dist.get(k2) ?? Infinity)) { dist.set(k2, nd); h.push([nd, k2]); } }
  }
  const langdKm = Math.round(Math.max(...dist.values()) / 1000);
  const vg = new Grid(0.02);
  for (const [k, n] of noder) if (dist.has(k)) vg.add(n.p.lat, n.p.lon, { p: n.p, d: dist.get(k) });
  const lista = [];
  for (const s of stationer) {
    if (!s.extra.dc) continue;
    let best = null, bd = Infinity;
    for (const x of vg.near(s.lat, s.lon, 1)) { const d = distM(s.lat, s.lon, x.p.lat, x.p.lon); if (d < bd) { bd = d; best = x; } }
    if (best && bd <= 2000) lista.push({ id: s.id, km: Math.round(best.d / 100) / 10, avstandVag: Math.round(bd), maxKw: s.extra.maxKw });
  }
  lista.sort((a, b) => a.km - b.km);
  vagData.push({ ref: v.ref, namn: v.namn, slug: `e${v.ref}`, strack: v.strack, langdKm, stationer: lista });
  log(`${v.namn}: ${delar.length} vägdelar, ${langdKm} km, ${lista.length} snabbladdare inom 2 km`);
}

fs.mkdirSync(path.join(ROT, "data"), { recursive: true });
writeJSON(path.join(ROT, "data", "laddstationer.json"), stationer);
writeJSON(path.join(ROT, "data", "vagar.json"), vagData);
writeJSON(path.join(ROT, "data", "meta.json"), {
  uppdaterad: UPPDATERAD, osm_base: LADD.osm_base, kalla: LADD.source ?? "overpass", statistik: { ...stat, dubbletter: borta.size, stationer: stationer.length },
  attribution: "© OpenStreetMap-bidragsgivare (ODbL)",
}, true);
log("klart");
