// Egna nyckeltal per kommun, län och riket (ombyggnaden 2026-12-17). Det här är det som 1177 inte visar samlat:
// täthet per invånare, driftform, kvälls- och helgöppet, mödra-/barn-/ungdomsvården i kommunen, närmaste jour,
// närakut och akutsjukhus, avstånd och väntetider, jämfört med länet och riket.
//
// Allt räknas här, en gång per bygge, så att samma siffra blir densamma på kommunsidan, länssidan och startsidan.
// Underlag (alla incheckade, inget läses ur data/raw):
//   - data/enheter.json (1177 Hitta vård, via site.js/KAT): vårdcentraler, driftform, öppettider
//   - data/kommundata.json (scripts/08): BVC, barnmorske- och ungdomsmottagningar, distriktssköterskor per kommun
//   - data/ref/scb-alder.json (SCB BE0101, 31 dec 2024, CC0): folkmängd och barn 0–5 år
//   - src/data/jour-narakut.json (1177:s jour- och närakutregister, scripts/17)
//   - src/data/naromrade.json (1177:s register över akutmottagningar, scripts/12)
//   - src/data/patientdata.json (Vårdbetyg, CC BY 4.0): avstånd bostad–vårdcentral och andel bedömda inom tre dagar
import { KAT } from "../site.js";
import { stat, kommunExtra } from "./kommun.js";
import { alderKommun, alderLan, alderRiket, lanKodFor, tatorterIKommun } from "./lage.js";
import { avstandKm, oppetHelg, sentOppet, harOppettider, DAGAR, tolkaIntervall } from "@natverk/core/katalog.js";
import JN from "../data/jour-narakut.json";
import NO from "../data/naromrade.json";
import P from "../data/patientdata.json";

export const KALLOR_DATUM = {
  jour: (JN.jour?.hamtad ?? "").slice(0, 10),
  narakut: (JN.narakut?.hamtad ?? "").slice(0, 10),
  akut: NO.hamtad?.vardtyper ?? null,
  vardbetyg: P.kallor?.vardbetyg?.hamtad ?? null,
};

const kod = (k) => k.enheter[0]?.extra?.kommunkod ?? null;
const per10k = (n, folk) => (folk ? (n / folk) * 10000 : null);
const andel = (a, b) => (b ? (100 * a) / b : null);

// BVC, barnmorske- och ungdomsmottagningar placeras efter postorten i lib/kommun.js (kommunExtra).
export function narvard(k) {
  const X = kommunExtra(k);
  return { bvc: X.bvc, mvc: X.mvc, umo: X.umo, dsm: X.dsm ?? 0, prov: X.prov ?? 0, jour: X.jour ?? [] };
}

/** Kommunens mittpunkt: största tätortens mitt (SCB), annars medelpunkten av vårdcentralerna. */
export function mittpunkt(k) {
  const t = tatorterIKommun(k).find((r) => !r.annan)?.t;
  if (t?.lat != null) return { lat: t.lat, lon: t.lon, namn: t.namn, typ: "tatort" };
  const m = k.enheter.filter((e) => e.lat != null);
  return m.length ? { lat: m.reduce((s, e) => s + e.lat, 0) / m.length, lon: m.reduce((s, e) => s + e.lon, 0) / m.length, namn: k.namn, typ: "vc" } : null;
}

const JOUR_HSA = new Set((JN.jour?.enheter ?? []).map((j) => j.HsaId));
const NAR_HSA = new Set((JN.narakut?.enheter ?? []).map((j) => j.HsaId));
const AKUTREG = [...new Map([...(JN.jour?.enheter ?? []), ...(JN.narakut?.enheter ?? [])].map((j) => [j.HsaId, j])).values()]
  .filter((j) => j.Latitude != null);
const ortAv = (a) => String(a ?? "").split(",").at(-1)?.replace(/\d{3}\s?\d{2}/, "").trim() || null;

/** Närmaste mottagningar i 1177:s jour- och närakutregister från punkten, fågelvägen. */
export function narmastJour(p, n = 3) {
  if (p?.lat == null) return [];
  return AKUTREG.map((j) => ({ namn: j.Heading, ort: ortAv(j.Address), url: `https://www.1177.se${j.Url}`, km: avstandKm(p, { lat: j.Latitude, lon: j.Longitude }), narakut: NAR_HSA.has(j.HsaId), jour: JOUR_HSA.has(j.HsaId) }))
    .sort((a, b) => a.km - b.km).slice(0, n);
}
/** Närmaste akutmottagning på sjukhus (1177:s register per vårdtyp). */
export function narmastAkut(p) {
  if (p?.lat == null) return null;
  return (NO.akut ?? []).filter((a) => a.lat != null).map((a) => ({ namn: a.namn, ort: a.kommun, url: a.url, km: avstandKm(p, a) })).sort((a, b) => a.km - b.km)[0] ?? null;
}
/** Närmaste ungdomsmottagning (för kommuner utan egen). */
export function narmastUmo(p) {
  if (p?.lat == null) return null;
  return (NO.umo ?? []).filter((a) => a.lat != null).map((a) => ({ namn: a.namn, ort: a.kommun, url: a.url, km: avstandKm(p, a) })).sort((a, b) => a.km - b.km)[0] ?? null;
}
/** Närmaste vårdcentral med lördags- eller söndagsöppet utanför kommunen. */
export function narmastHelg(k, p) {
  if (p?.lat == null) return null;
  return KAT.enheter.filter((e) => e.kommunSlug !== k.slug && e.lat != null && (oppetHelg(e, "sat") === true || oppetHelg(e, "sun") === true))
    .map((e) => ({ e, km: avstandKm(p, e) })).sort((a, b) => a.km - b.km)[0] ?? null;
}

const minuter = (e, f) => { const s = DAGAR.slice(0, 5).flatMap((d) => (tolkaIntervall(e.oppettider?.[d]) ?? []).map((x) => x[f])); return s.length ? (f ? Math.max(...s) : Math.min(...s)) : null; };
export const stangerSenast = (e) => (harOppettider(e) ? minuter(e, 1) : null);
export const oppnarTidigast = (e) => (harOppettider(e) ? minuter(e, 0) : null);

/** Väntetid: andel bedömda inom tre dagar (Vårdbetyg ur Socialstyrelsens statistik), senaste månad och tolv månader bakåt. */
function vantetid(rad) {
  const v = rad?.vtm ?? [];
  if (!v.length) return null;
  const [man, sen] = v.at(-1);
  // Samma månad året innan (granskningen 2026-12-17: at(-12) gav elva månader).
  const [y, mm] = String(man).split("-");
  const ar = v.find(([m]) => m === `${+y - 1}-${mm}`) ?? null;
  return { man, v: sen, forr: ar ? ar[1] : null, forrMan: ar ? ar[0] : null };
}

/** Grundmått för en grupp vårdcentraler och en befolkning. */
function matt(enheter, alder, extra) {
  const S = stat(enheter);
  const tider = enheter.filter(harOppettider);
  const helg = tider.filter((e) => oppetHelg(e, "sat") === true || oppetHelg(e, "sun") === true);
  const kvall18 = tider.filter((e) => (stangerSenast(e) ?? 0) > 18 * 60);
  return {
    n: S.n,
    folk: alder?.tot ?? null,
    barn: alder?.a0_5 ?? null,
    a65: alder?.a65 ?? null,
    per10k: per10k(S.n, alder?.tot),
    privat: S.privat, region: S.region,
    privatAndel: andel(S.privat, S.n),
    nTider: tider.length,
    kvall20: S.kvall.length,
    kvall: kvall18.length, kvallAndel: andel(kvall18.length, tider.length),
    lordag: S.lordag.length, sondag: S.sondag.length,
    helg: helg.length, helgAndel: andel(helg.length, tider.length),
    dropinAndel: S.dropinAndel,
    till: S.till, nNpe: S.nNpe,
    ...extra,
  };
}

const KOD_LAN = new Map();
const _kommun = new Map();
/** Kommunens nyckeltal. */
export function kommunMatt(k) {
  if (_kommun.has(k)) return _kommun.get(k);
  const kk = kod(k);
  const N = narvard(k);
  const alder = alderKommun(k);
  const p = mittpunkt(k);
  const pd = P.kommuner?.[kk] ?? null;
  const M = matt(k.enheter, alder, {
    bvc: N.bvc.length, mvc: N.mvc.length, umo: N.umo.length, dsm: N.dsm,
    barnPerBvc: N.bvc.length && alder?.a0_5 ? alder.a0_5 / N.bvc.length : null,
    bvcPer1000Barn: alder?.a0_5 ? (1000 * N.bvc.length) / alder.a0_5 : null,
    a65PerVc: alder?.a65 && k.enheter.length ? alder.a65 / k.enheter.length : null,
    jourIKommun: N.jour.length,
    mitt: p,
    jour: narmastJour(p, 3),
    narakut: narmastJour(p, 40).find((j) => j.narakut) ?? null,
    akut: narmastAkut(p),
    umoNara: N.umo.length ? null : narmastUmo(p),
    helgNara: null,
    avst: pd?.avst ?? null,
    vt: vantetid(pd),
  });
  M.helgNara = M.helg === 0 ? narmastHelg(k, p) : null;
  M.jourKm = M.jour[0]?.km ?? null;
  M.akutKm = M.akut?.km ?? null;
  M.o10 = M.avst?.o10 ?? null;
  M.vt3 = M.vt?.v ?? null;
  _kommun.set(k, M);
  return M;
}

const _lan = new Map();
/** Länets nyckeltal (summor över kommunerna, befolkning ur SCB för länet). */
export function lanMatt(lan) {
  if (_lan.has(lan.slug)) return _lan.get(lan.slug);
  const kommuner = KAT.kommuner.filter((k) => k.lanSlug === lan.slug);
  const lk = kommuner[0] ? lanKodFor(kommuner[0]) : null;
  const alder = lk ? alderLan(lk) : null;
  const enheter = kommuner.flatMap((k) => k.enheter);
  const km = kommuner.map(kommunMatt);
  const summa = (f) => km.reduce((s, x) => s + (x[f] ?? 0), 0);
  const pd = lk ? P.lan?.[lk] : null;
  const M = matt(enheter, alder, {
    bvc: summa("bvc"), mvc: summa("mvc"), umo: summa("umo"), dsm: summa("dsm"),
    bvcPer1000Barn: alder?.a0_5 ? (1000 * summa("bvc")) / alder.a0_5 : null,
    a65PerVc: alder?.a65 && enheter.length ? alder.a65 / enheter.length : null,
    jourIKommun: kommuner.filter((k) => narvard(k).jour.length).length,
    avst: pd?.avst ?? null,
    vt: vantetid(pd),
    kommuner: kommuner.length,
  });
  M.o10 = M.avst?.o10 ?? null;
  M.vt3 = M.vt?.v ?? null;
  if (lk) KOD_LAN.set(lk, lan);
  _lan.set(lan.slug, M);
  return M;
}

let _riket;
export function riketMatt() {
  if (_riket) return _riket;
  const km = KAT.kommuner.map(kommunMatt);
  const summa = (f) => km.reduce((s, x) => s + (x[f] ?? 0), 0);
  const alder = alderRiket();
  const M = matt(KAT.enheter, alder, {
    bvc: summa("bvc"), mvc: summa("mvc"), umo: summa("umo"), dsm: summa("dsm"),
    bvcPer1000Barn: alder?.a0_5 ? (1000 * summa("bvc")) / alder.a0_5 : null,
    a65PerVc: alder?.a65 ? alder.a65 / KAT.enheter.length : null,
    avst: P.riket?.avst ?? null,
    vt: vantetid(P.riket),
    kommuner: KAT.kommuner.length,
    utanUmo: km.filter((x) => x.umo === 0).length,
    utanHelg: km.filter((x) => x.helg === 0 && x.nTider > 0).length,
  });
  M.o10 = M.avst?.o10 ?? null;
  M.vt3 = M.vt?.v ?? null;
  _riket = M;
  return M;
}

// ---- Måtten som läsaren kan byta mellan i jämförelsen med länet ----
// hog: true = högre värde är "mer" av något positivt för tillgången (används bara för ordningen i listan).
export const MATT = [
  { id: "tathet", namn: "Vårdcentraler per 10 000 invånare", kort: "per 10 000 inv.", f: "per10k", dec: 1, hog: true },
  { id: "privat", namn: "Andel privata vårdcentraler", kort: "privata", f: "privatAndel", dec: 0, enhet: " %", hog: true },
  { id: "helg", namn: "Andel med helgöppet", kort: "helgöppna", f: "helgAndel", dec: 0, enhet: " %", hog: true },
  { id: "kvall", namn: "Andel öppna efter kl. 18 minst en vardag", kort: "kvällsöppna", f: "kvallAndel", dec: 0, enhet: " %", hog: true },
  { id: "bvc", namn: "Barnavårdscentraler per 1 000 barn 0–5 år", kort: "BVC per 1 000 barn", f: "bvcPer1000Barn", dec: 1, hog: true },
  { id: "avst", namn: "Andel invånare med mer än 10 km till vårdcentral", kort: "över 10 km", f: "o10", dec: 1, enhet: " %", hog: false },
  { id: "vantetid", namn: "Andel bedömda inom tre dagar", kort: "inom 3 dagar", f: "vt3", dec: 0, enhet: " %", hog: true },
  { id: "jour", namn: "Avstånd till närmaste jour eller närakut", kort: "km till jour", f: "jourKm", dec: 0, enhet: " km", hog: false },
];

export const fmt = (x, dec = 0) => (x == null || !Number.isFinite(x) ? "–" : x.toFixed(dec).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " "));
export const fmtM = (m, x) => (x == null || !Number.isFinite(x) ? "–" : `${fmt(x, m.dec)}${m.enhet ?? ""}`);

/** Kommunerna i länet ordnade efter måttet (största först), utan kommuner som saknar värde. */
export function lanOrdning(lanSlug, m) {
  return KAT.kommuner.filter((k) => k.lanSlug === lanSlug).map((k) => ({ k, v: kommunMatt(k)[m.f] }))
    .filter((r) => r.v != null && Number.isFinite(r.v)).sort((a, b) => b.v - a.v || (a.k.namn < b.k.namn ? -1 : 1));
}
/** Kommunens plats i länet för måttet: { plats, av } (1 = högst värde). */
export function platsILan(k, m) {
  const o = lanOrdning(k.lanSlug, m);
  const i = o.findIndex((r) => r.k === k);
  return i < 0 ? null : { plats: i + 1, av: o.length };
}
/** Kommunens plats i riket. */
const _riksOrdning = new Map();
export function platsIRiket(k, m) {
  if (!_riksOrdning.has(m.id)) _riksOrdning.set(m.id, KAT.kommuner.map((x) => ({ k: x, v: kommunMatt(x)[m.f] })).filter((r) => r.v != null && Number.isFinite(r.v)).sort((a, b) => b.v - a.v || (a.k.namn < b.k.namn ? -1 : 1)));
  const o = _riksOrdning.get(m.id);
  const i = o.findIndex((r) => r.k === k);
  return i < 0 ? null : { plats: i + 1, av: o.length };
}
