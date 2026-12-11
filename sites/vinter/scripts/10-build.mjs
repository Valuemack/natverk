// Slår ihop SMHI-snödjup, snöstatistik och OSM-spår till data/vinter.json som sajten byggs från.
//   node scripts/10-build.mjs
import fs from "node:fs";
import path from "node:path";
import { polygonOf, Grid } from "../../osm-data/scripts/lib.mjs";
import { RAW, DATA, OSM, lasJson, skrivJson, log, slug, avstandM } from "./lib.mjs";

const IDAG = new Date().toISOString().slice(0, 10);
const dagarSedan = (iso) => Math.round((Date.parse(IDAG) - Date.parse(iso)) / 864e5);

const KLIMAT = lasJson(path.join(RAW, "smhi-klimat.json"), { stationer: {} }).stationer;

// ---------------------------------------------------------------- kommuner och län (OSM-gränser från osm-data)
const ADMIN = lasJson(path.join(OSM, "data", "raw", "admin.json"));
if (!ADMIN) throw new Error("osm-data/data/raw/admin.json saknas");
const LANPOLY = ADMIN.elements.filter((e) => e.tags?.admin_level === "4").map((e) => ({ kod: e.tags["ref:SE:scb"], namn: e.tags["name:sv"] || e.tags.name, poly: polygonOf(e) }));
const lanByKod = Object.fromEntries(LANPOLY.map((l) => [l.kod, l.namn]));
const KOMMUNER = ADMIN.elements.filter((e) => e.tags?.admin_level === "7").map((e) => ({
  kod: e.tags["ref:scb"] || e.tags.ref,
  namn: e.tags.short_name || (e.tags["name:sv"] || e.tags.name).replace(/ (kommun|stad)$/i, ""),
  befolkning: Number(e.tags.population) || null,
  poly: polygonOf(e),
}));
for (const k of KOMMUNER) { k.lan = lanByKod[k.kod.slice(0, 2)] ?? null; k.slug = slug(k.namn); }
function hittaKommun(lat, lon) {
  let hit = KOMMUNER.find((k) => k.poly?.contains(lat, lon));
  if (!hit) {
    let bd = Infinity;
    for (const k of KOMMUNER) if (k.poly?.inBBox(lat, lon, 0.15)) { const d = k.poly.distanceM(lat, lon); if (d < bd) { bd = d; hit = k; } }
    if (bd > 5000) hit = null;
  }
  return hit;
}

// Förenklade länsgränser för den statiska snökartan (Douglas–Peucker, ~1 km).
function forenkla(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(dx, dy) || 1e-12);
    if (d > max) { max = d; idx = i; }
  }
  return max > tol ? [...forenkla(pts.slice(0, idx + 1), tol).slice(0, -1), ...forenkla(pts.slice(idx), tol)] : [a, b];
}
const lanKarta = ADMIN.elements.filter((e) => e.tags?.admin_level === "4").map((e) => ({
  namn: e.tags["name:sv"] || e.tags.name,
  linjer: (e.members ?? []).filter((m) => m.type === "way" && m.role === "outer" && m.geometry?.length > 1)
    .map((m) => forenkla(m.geometry.filter(Boolean).map((p) => [+p.lon.toFixed(3), +p.lat.toFixed(3)]), 0.012))
    .filter((l) => l.length > 1),
}));

// Orter (för kommunens centrum och spårens närmaste ort)
const PLACES = lasJson(path.join(OSM, "data", "raw", "places.json"))?.elements ?? [];
const VIKT = { city: 3, town: 2, village: 1, suburb: 0.8, hamlet: 0.4 };
const ortGrid = new Grid(0.1);
for (const p of PLACES) if (p.tags?.name && VIKT[p.tags.place]) ortGrid.add(p.lat, p.lon, { namn: p.tags["name:sv"] || p.tags.name, typ: p.tags.place, lat: p.lat, lon: p.lon });
function narmasteOrt(lat, lon, maxKm = 15) {
  let best = null, bs = Infinity;
  for (const o of ortGrid.near(lat, lon, 2)) {
    const d = avstandM(lat, lon, o.lat, o.lon) / 1000;
    if (d > maxKm) continue;
    const s = d / VIKT[o.typ];
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}
// Kommunens centrum: centralorten (ort med kommunens namn, eller största orten i kommunen).
for (const k of KOMMUNER) {
  const i = PLACES.filter((p) => p.tags?.name && (p.tags.place === "city" || p.tags.place === "town" || p.tags.place === "village") && k.poly?.inBBox(p.lat, p.lon) && k.poly.contains(p.lat, p.lon));
  const sammaNamn = i.find((p) => p.tags.name === k.namn);
  const storst = [...i].sort((a, b) => (VIKT[b.tags.place] - VIKT[a.tags.place]) || ((Number(b.tags.population) || 0) - (Number(a.tags.population) || 0)))[0];
  const c = sammaNamn ?? storst ?? (k.poly ? { lat: (k.poly.minLat + k.poly.maxLat) / 2, lon: (k.poly.minLon + k.poly.maxLon) / 2, tags: { name: k.namn } } : null);
  k.centrum = c ? { lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5), ort: c.tags?.name ?? k.namn } : null;
}

// ---------------------------------------------------------------- SMHI-stationer
const { stationer: ST } = lasJson(path.join(RAW, "smhi-stationer.json"));
/** "Alingsås D" → "Alingsås", "Kiruna Flygplats" behålls, "Stockholm-Observatoriekullen A" → "Stockholm-Observatoriekullen". */
const snyggNamn = (n) => n.replace(/\s+(A|D|Aut|Mo|M|Sol|Kvarn)$/i, "").replace(/\s+A\s*$/, "").trim();
const anvanda = new Set();
const stationer = [];
for (const s of ST) {
  const senasteFil = lasJson(path.join(RAW, "smhi-senaste", `${s.id}.json`));
  const stat = lasJson(path.join(RAW, "smhi-statistik", `${s.id}.json`));
  const varden = (senasteFil?.varden ?? []).filter(([, v]) => v != null && v >= 0 && v < 6);
  const sista = varden.at(-1) ?? null;
  const k = hittaKommun(s.lat, s.lon);
  if (!k) continue; // utanför Sverige
  const namn = snyggNamn(s.namn);
  let sl = slug(namn);
  if (anvanda.has(sl)) sl = `${sl}-${s.id}`;
  anvanda.add(sl);
  const ort = narmasteOrt(s.lat, s.lon, 20);
  // Säsongen hittills (från 1 aug) ur latest-months.
  const sasongStart = `${new Date().getUTCMonth() >= 7 ? new Date().getUTCFullYear() : new Date().getUTCFullYear() - 1}-08-01`;
  const sasong = varden.filter(([d]) => d >= sasongStart);
  const forstaSno = sasong.find(([, v]) => v >= 0.01)?.[0] ?? null;
  const maxS = sasong.reduce((m, [d, v]) => (v > m.v ? { d, v } : m), { d: null, v: 0 });
  stationer.push({
    id: s.id, namn, smhiNamn: s.namn, slug: sl, agare: s.agare, fran: s.fran ?? null,
    // Temperatur, meteorologisk vinter, nederbörd och positioner (05-smhi-klimat.mjs), bara för ortssidornas stationer.
    klimat: KLIMAT[s.id] ?? null,
    lat: +s.lat.toFixed(4), lon: +s.lon.toFixed(4), hojd: Math.round(s.hojd),
    kommun: k.namn, kommunSlug: k.slug, kommunkod: k.kod, lan: k.lan,
    ort: ort?.namn ?? null,
    senaste: sista ? { datum: sista[0], cm: Math.round(sista[1] * 100) } : null,
    aktuell: !!sista && dagarSedan(sista[0]) <= 3,
    serie: varden.slice(-130).map(([d, v]) => [d, Math.round(v * 100)]),
    sasong: { forstaSno, maxCm: Math.round(maxS.v * 100), maxDatum: maxS.d, snodagar: sasong.filter(([, v]) => v >= 0.01).length, matdagar: sasong.length },
    stat: stat && stat.antalSasonger >= 5 ? {
      period: stat.period, antalSasonger: stat.antalSasonger, manad: stat.manad, snodagarPerSasong: stat.snodagarPerSasong,
      forstaSnodag: stat.forstaSnodag, sistaSnodag: stat.sistaSnodag, medianMaxCm: stat.medianMaxCm, vitJul: stat.vitJul,
      rekord: stat.rekord, sasonger: stat.sasonger, arkivFran: stat.arkivFran,
      halvmanad: stat.halvmanad ?? null, dagar10: stat.dagar10 ?? null, dagar25: stat.dagar25 ?? null, dagar50: stat.dagar50 ?? null,
      forsta10Dag: stat.forsta10Dag ?? null, vintrar10: stat.vintrar10 ?? null, toppArkiv: stat.toppArkiv ?? null, sasongerArkiv: stat.sasongerArkiv ?? null,
      storstaOkning: stat.storstaOkning ?? null, okningMedianCm: stat.okningMedianCm ?? null, langstaTacke: stat.langstaTacke ?? null,
      tackeMedianDagar: stat.tackeMedianDagar ?? null, vintrarArkiv: stat.vintrarArkiv ?? null, decennier: stat.decennier ?? null,
    } : null,
  });
}
log(`stationer: ${stationer.length} (${stationer.filter((s) => s.aktuell).length} med mätning senaste 3 dygnen, ${stationer.filter((s) => s.stat).length} med statistik)`);

// ---------------------------------------------------------------- OSM: spår och backar
const P = lasJson(path.join(RAW, "pister.json"), { vagar: [], relationer: [] });
const ja = (v) => v === "yes" || v === "24/7" || v === "automatic" || v === "limited";
const arElljus = (t) => ja(t.lit) || ja(t["piste:lit"]) || /elljus|eljus/i.test(t.name ?? "");
const LIFT = new Set(["chair_lift", "drag_lift", "t-bar", "j-bar", "platter", "gondola", "cable_car", "mixed_lift", "magic_carpet", "rope_tow"]);
const perKommun = new Map();
const kk = (k) => {
  let x = perKommun.get(k.kod);
  if (!x) perKommun.set(k.kod, (x = { nordicM: 0, elljusM: 0, downhillM: 0, backar: 0, liftar: 0, spar: new Map(), anlaggningar: [], liftLista: [], prep: {}, svar: {}, backSvar: {} }));
  return x;
};
// OSM-taggar för preparering och svårighet, grupperade (piste:grooming, piste:difficulty).
const prepTyp = (g) => { if (!g) return null; const v = g.toLowerCase(); const k = /classic/.test(v), s = /skat/.test(v); return k && s ? "bada" : k ? "klassisk" : s ? "skate" : /backcountry|scooter|snowmobile/.test(v) ? "oppreparerat" : null; };
const svarTyp = (d) => ({ novice: "latt", easy: "latt", "1": "latt", intermediate: "medel", advanced: "svar", difficult: "svar", "3": "svar", expert: "svar" })[d] ?? null;
const backTyp = (d) => ({ novice: "gron", easy: "bla", intermediate: "rod", advanced: "svart", expert: "svart", freeride: "offpist" })[d] ?? null;
const iRelation = new Set(P.relationer.flatMap((r) => r.vagar ?? []));
// Sträckor: kommun per glesad punkt så att långa leder fördelas rätt mellan kommuner.
for (const w of P.vagar) {
  const t = w.tags;
  if (t.landuse === "winter_sports") {
    if (!t.name || !w.center) continue;
    const k = hittaKommun(w.center.lat, w.center.lon); if (!k) continue;
    kk(k).anlaggningar.push({ namn: t.name, lat: w.center.lat, lon: w.center.lon, webb: t.website ?? null });
    continue;
  }
  if (LIFT.has(t.aerialway)) {
    const c = w.center; if (!c) continue;
    const k = hittaKommun(c.lat, c.lon); if (!k) continue;
    kk(k).liftar++; kk(k).liftLista.push({ lat: c.lat, lon: c.lon, typ: t.aerialway, namn: t.name ?? null });
    continue;
  }
  if (!w.pts?.length) continue;
  const typ = t["piste:type"] ?? (/(elljus|eljus|motionsspår|skidspår|längdspår|skidled)/i.test(t.name ?? "") ? "namnspar" : null);
  if (!typ || typ === "sled" || typ === "skitour") continue;
  const n = w.pts.length, del = w.len_m / Math.max(1, n);
  const andel = new Map();
  for (const [la, lo] of w.pts) { const k = hittaKommun(la, lo); if (k) andel.set(k, (andel.get(k) ?? 0) + del); }
  const elljus = arElljus(t);
  for (const [k, m] of andel) {
    const x = kk(k);
    if (typ === "nordic") { x.nordicM += m; if (elljus) x.elljusM += m; const g = prepTyp(t["piste:grooming"]); if (g) x.prep[g] = (x.prep[g] ?? 0) + m; const sv = svarTyp(t["piste:difficulty"]); if (sv) x.svar[sv] = (x.svar[sv] ?? 0) + m; }
    else if (typ === "downhill") { x.downhillM += m; }
    else if (typ === "namnspar" && elljus) { x.elljusM += m; }
  }
  if (typ === "downhill") { const k = hittaKommun(w.center.lat, w.center.lon); if (k) { kk(k).backar++; const sv = backTyp(t["piste:difficulty"]); if (sv) kk(k).backSvar[sv] = (kk(k).backSvar[sv] ?? 0) + 1; } }
  // Namngivna spår (ej del av namngiven relation): grupperas per namn och kommun.
  if (t.name && !iRelation.has(w.id) && (typ === "nordic" || typ === "namnspar")) {
    const k = hittaKommun(w.center.lat, w.center.lon); if (!k) continue;
    const nyckel = t.name.trim();
    const s = kk(k).spar.get(nyckel) ?? { namn: nyckel, m: 0, elljus: false, preparerat: null, lat: w.center.lat, lon: w.center.lon, skidspar: false };
    s.m += w.len_m; s.elljus ||= elljus; s.skidspar ||= typ === "nordic";
    s.preparerat ??= t["piste:grooming"] ?? null;
    kk(k).spar.set(nyckel, s);
  }
}
for (const r of P.relationer) {
  const t = r.tags;
  if (t.landuse === "winter_sports") {
    if (!t.name || !r.center) continue;
    const k = hittaKommun(r.center.lat, r.center.lon); if (!k) continue;
    kk(k).anlaggningar.push({ namn: t.name, lat: r.center.lat, lon: r.center.lon, webb: t.website ?? null });
    continue;
  }
  if (t["piste:type"] !== "nordic" || !t.name || !r.center || !r.len_m) continue;
  const k = hittaKommun(r.center.lat, r.center.lon); if (!k) continue;
  const x = kk(k);
  const s = x.spar.get(t.name) ?? { namn: t.name, m: 0, elljus: false, preparerat: null, lat: r.center.lat, lon: r.center.lon, skidspar: true };
  s.m = Math.max(s.m, r.len_m); s.elljus ||= arElljus(t); s.preparerat ??= t["piste:grooming"] ?? null;
  x.spar.set(t.name, s);
}
// Liftar till närmaste anläggning (inom 3 km).
for (const x of perKommun.values()) {
  for (const a of x.anlaggningar) a.liftar = 0;
  for (const l of x.liftLista) {
    let best = null, bd = 3000;
    for (const a of x.anlaggningar) { const d = avstandM(l.lat, l.lon, a.lat, a.lon); if (d < bd) { bd = d; best = a; } }
    if (best) best.liftar++;
  }
}

// ---------------------------------------------------------------- per kommun
const kommuner = KOMMUNER.filter((k) => k.kod).map((k) => {
  const x = perKommun.get(k.kod);
  const egna = stationer.filter((s) => s.kommunkod === k.kod);
  const nara = k.centrum ? stationer.filter((s) => s.aktuell)
    .map((s) => ({ s, km: avstandM(k.centrum.lat, k.centrum.lon, s.lat, s.lon) / 1000 }))
    .sort((a, b) => a.km - b.km).slice(0, 6).map(({ s, km }) => ({ id: s.id, km: Math.round(km) })) : [];
  // Referensstation för statistik: närmaste station med statistik inom 40 km.
  const ref = k.centrum ? stationer.filter((s) => s.stat)
    .map((s) => ({ s, km: avstandM(k.centrum.lat, k.centrum.lon, s.lat, s.lon) / 1000 }))
    .sort((a, b) => a.km - b.km)[0] : null;
  const spar = x ? [...x.spar.values()].filter((s) => s.m >= 300).map((s) => ({
    namn: s.namn, km: +(s.m / 1000).toFixed(1), elljus: s.elljus, skidspar: s.skidspar, preparerat: s.preparerat,
    ort: narmasteOrt(s.lat, s.lon, 15)?.namn ?? null, lat: +s.lat.toFixed(5), lon: +s.lon.toFixed(5),
  })).sort((a, b) => b.km - a.km) : [];
  return {
    kod: k.kod, namn: k.namn, slug: k.slug, lan: k.lan, befolkning: k.befolkning, centrum: k.centrum,
    stationer: egna.map((s) => s.id), nara, ref: ref && ref.km <= 40 ? { id: ref.s.id, km: Math.round(ref.km) } : null,
    sparKm: x ? +(x.nordicM / 1000).toFixed(1) : 0,
    elljusKm: x ? +(x.elljusM / 1000).toFixed(1) : 0,
    backarKm: x ? +(x.downhillM / 1000).toFixed(1) : 0,
    backar: x?.backar ?? 0, liftar: x?.liftar ?? 0,
    // Längdspår per preparering och svårighet (km) och nedfarter per färg (antal), ur OSM-taggarna.
    sparPrep: x ? Object.fromEntries(Object.entries(x.prep).map(([k, m]) => [k, +(m / 1000).toFixed(1)])) : {},
    sparSvar: x ? Object.fromEntries(Object.entries(x.svar).map(([k, m]) => [k, +(m / 1000).toFixed(1)])) : {},
    backarSvar: x ? x.backSvar : {},
    anlaggningar: x ? x.anlaggningar.map((a) => ({ namn: a.namn, liftar: a.liftar, lat: +a.lat.toFixed(5), lon: +a.lon.toFixed(5), ort: narmasteOrt(a.lat, a.lon, 20)?.namn ?? null, webb: a.webb })).sort((a, b) => b.liftar - a.liftar) : [],
    spar,
  };
}).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));

// Dubbla kommunslugs (finns inte i Sverige idag, men säkra).
const ks = new Set();
for (const k of kommuner) { if (ks.has(k.slug)) k.slug = `${k.slug}-${k.kod}`; ks.add(k.slug); }
for (const s of stationer) s.kommunSlug = kommuner.find((k) => k.kod === s.kommunkod)?.slug ?? s.kommunSlug;

const ut = {
  meta: {
    byggd: new Date().toISOString(),
    smhiSenaste: stationer.map((s) => s.senaste?.datum).filter(Boolean).sort().at(-1) ?? null,
    osmDatum: P.osm_datum ?? null,
    statistikPeriod: stationer.find((s) => s.stat)?.stat.period ?? null,
  },
  stationer, kommuner, lanKarta,
};
skrivJson(path.join(DATA, "vinter.json"), ut);
log(`kommuner: ${kommuner.length}, med skidspår ${kommuner.filter((k) => k.sparKm > 0).length}, med elljusspår ${kommuner.filter((k) => k.elljusKm > 0).length}, med backar ${kommuner.filter((k) => k.backar > 0).length}`);
log(`spår totalt ${kommuner.reduce((a, k) => a + k.sparKm, 0).toFixed(0)} km, elljus ${kommuner.reduce((a, k) => a + k.elljusKm, 0).toFixed(0)} km`);
