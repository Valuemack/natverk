// Läget runt vårdcentralerna (2026-12-09): tätort och folkmängd (SCB), närmaste apotek (Läkemedelsverkets register),
// åldersfördelning per kommun (SCB) och öppettiderna jämförda med kommunen, länet och riket.
// Referensdata i data/ref/ (scripts/09-scb-alder.mjs och 11-tatorter-apotek.mjs). Allt räknas en gång per bygge.
// Importerar site.js som namnrymd (levande bindning), eftersom rost.js -> unik.js -> site.js laddas i en cirkel.
import * as SAJT from "../site.js";
import T from "../../data/ref/tatorter.json";
import A from "../../data/ref/apotek.json";
import ALDER from "../../data/ref/scb-alder.json";
import { avstandKm, kmText, talText, tolkaIntervall, DAGAR, harOppettider } from "@natverk/core/katalog.js";

const kat = () => SAJT.KAT;
export const TATORT_AR = T.ar;
export const APOTEK_HAMTAD = A.hamtad;
export const ALDER_AR = ALDER.ar;

// ---- Tätorter ----
const TAT = new Map(T.tatorter.map((t) => [t.kod, t]));
/** Tätorten som mottagningen ligger i (punkt i SCB:s tätortsgräns), eller null. */
// Saknar mottagningen läge, eller ligger den strax utanför gränsen (t.ex. Ljusdal – Ramsjö utan koordinat, Nättraby,
// Skillingaryd), räknas den till tätorten i samma kommun som heter som besöksadressens ort.
const TAT_NAMN = new Map(T.tatorter.map((t) => [`${t.kommunkod}|${t.namn.toLowerCase()}`, t]));
// Med läge krävs att mottagningen ligger högst 3 km från tätortens mitt (Rötviken har postorten Föllinge men ligger långt bort).
export const tatortFor = (e) => {
  const t = TAT.get(T.vc[e.extra?.hsa_id]);
  if (t) return t;
  const n = e.ort && e.extra?.kommunkod ? TAT_NAMN.get(`${e.extra.kommunkod}|${e.ort.toLowerCase()}`) : null;
  return n && (e.lat == null || avstandKm(e, n) <= 3) ? n : null;
};
let _iTat;
/** Mottagningarna per tätortskod. */
export function vcITatort(kod) {
  if (!_iTat) { _iTat = new Map(); for (const e of kat().enheter) { const t = tatortFor(e); if (t) (_iTat.get(t.kod) ?? _iTat.set(t.kod, []).get(t.kod)).push(e); } }
  return _iTat.get(kod) ?? [];
}
const kommunkod = (k) => k.enheter[0]?.extra?.kommunkod ?? null;
/** Tätorterna i kommunen, störst först, med antal mottagningar i tätorten och närmaste mottagning från mitten. */
export function tatorterIKommun(k) {
  const kod = kommunkod(k);
  if (!kod) return [];
  // Tätorter som SCB räknar till en annan kommun (t.ex. Stockholms tätort i Tyresö) tas med när någon av kommunens
  // vårdcentraler ligger i dem; raden visar då vilken kommun SCB räknar tätorten till.
  const andra = new Set(k.enheter.map(tatortFor).filter((t) => t && t.kommunkod !== kod));
  return T.tatorter.filter((t) => t.kommunkod === kod || andra.has(t)).sort((a, b) => b.folk - a.folk).map((t) => ({ ...tatortRad(t), annan: t.kommunkod !== kod ? kommunNamnFranKod(t.kommunkod) : null }));
}
function tatortRad(t) {
  const i = vcITatort(t.kod);
  let n = kat().enheter.filter((e) => e.lat != null).map((e) => ({ e, km: avstandKm(t, e) })).sort((a, b) => a.km - b.km)[0] ?? null;
  // En mottagning i tätorten utan läge (t.ex. Ljusdal – Ramsjö) går före en närmaste mottagning utanför tätorten.
  const utanLage = i.find((e) => e.lat == null);
  if (utanLage && (!n || !i.includes(n.e))) n = { e: utanLage, km: null };
  // Vårdcentraler i tätorten som ligger i en annan kommun (Malmö tätort når in i Burlöv), per kommun.
  const andraKommuner = [...i.reduce((m, e) => (e.extra?.kommunkod !== t.kommunkod ? m.set(e.kommun, (m.get(e.kommun) ?? 0) + 1) : m), new Map())];
  return { t, antal: i.length, andraKommuner, per: i.length ? Math.round(t.folk / i.length / 100) * 100 : null, nara: n };
}
let _utanTopp;
/** De 9 kommuner (cirka 3 procent) vars största tätort utan egen vårdcentral är störst i landet. */
export function utanToppKommun(k) {
  if (!_utanTopp) {
    const r = kat().kommuner.map((x) => ({ x, u: tatorterIKommun(x).find((r) => !r.annan && r.antal === 0 && r.nara && r.nara.km != null) })).filter((y) => y.u).sort((a, b) => b.u.t.folk - a.u.t.folk).slice(0, 9);
    _utanTopp = new Map(r.map((y) => [y.x, y.u]));
  }
  return _utanTopp.get(k) ?? null;
}
let _lanTat = new Map();
/** Länets största tätorter utan egen vårdcentral innanför tätortsgränsen. */
export function lanTatorterUtan(lanKod, n = 10) {
  if (!_lanTat.has(lanKod)) _lanTat.set(lanKod, T.tatorter.filter((t) => t.kommunkod.slice(0, 2) === lanKod && !vcITatort(t.kod).length).sort((a, b) => b.folk - a.folk).slice(0, n).map(tatortRad));
  return _lanTat.get(lanKod);
}
export const kommunNamnFranKod = (kod) => kat().kommuner.find((k) => kommunkod(k) === kod)?.namn ?? null;

// ---- E-tjänster ----
import { kort } from "./vag1.js";
// Namnvarianter som betyder samma sak slås ihop ("Av- eller omboka tid", "Avboka eller omboka tid", "Av/omboka tid").
const FYLL = new Set(["oss", "för", "att", "eller", "och", "på", "i", "till", "din", "dig", "mig", "min", "mitt", "med", "hos", "av", "om", "direkt", "här", "en", "ett", "vi"]);
const SYN = { avboka: "omboka", kontakta: "kontakt", bokning: "boka", beställ: "beställa", begär: "beställa", synpunkter: "synpunkt", klagomål: "synpunkt", journalkopia: "journal", utskrift: "journal", förnyelse: "förnya" };
// Tillägg inom parentes ("(görs i Min vård Gävleborg)") tas bort innan namnen räknas och slås ihop (granskning 2026-12-09).
export const etjRen = (s) => s.replace(/^\d+\.\s*/, "").replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
export const etjNyckel = (s) => [...new Set(etjRen(s).toLowerCase().replace(/[^a-zåäöé0-9]+/g, " ").trim().split(" ").filter((w) => w && !FYLL.has(w)).map((w) => SYN[w] ?? w))].sort().join(" ");
export const etjNamn = (e) => { const m = new Map(); for (const s of kort(e)?._flags?.eServiceNames ?? []) { const t = etjRen(s); const k = etjNyckel(t); if (k && !m.has(k)) m.set(k, t); } return m; };
let _etj, _etjLan;
function etjRakna() {
  if (_etj) return;
  _etj = new Map(); _etjLan = new Map();
  for (const e of kat().enheter) for (const k of etjNamn(e).keys()) {
    _etj.set(k, (_etj.get(k) ?? 0) + 1);
    const l = (_etjLan.get(e.lan) ?? _etjLan.set(e.lan, new Map()).get(e.lan)); l.set(k, (l.get(k) ?? 0) + 1);
  }
}
/** Hur många vårdcentraler i landet som har e-tjänsten (efter sammanslagning av namnvarianter). */
export function etjFrekvens(k) { etjRakna(); return _etj.get(k) ?? 0; }
/** Andel av länets vårdcentraler med kontaktkort som har e-tjänsten. */
export function etjLanAndel(k, lan) { etjRakna(); const n = kat().enheter.filter((e) => e.lan === lan && etjNamn(e).size).length; return n ? (_etjLan.get(lan)?.get(k) ?? 0) / n : 0; }

// ---- Apotek ----
/** De närmaste apoteken med avstånd fågelvägen. */
export function apotekNara(p, n = 3) {
  if (p?.lat == null) return [];
  return A.apotek.filter((a) => a.lat != null).map((a) => ({ a, km: avstandKm(p, a) })).sort((x, y) => x.km - y.km).slice(0, n);
}
export const apotekInom = (p, km) => (p?.lat == null ? 0 : A.apotek.filter((a) => a.lat != null && avstandKm(p, a) <= km).length);
export const apotekILan = (lanKod) => A.apotek.filter((a) => !lanKod || a.kommunkod?.startsWith(lanKod)).length;
export const apotekIKommun = (k) => { const kod = kommunkod(k); return kod ? A.apotek.filter((a) => a.kommunkod === kod).length : 0; };

// ---- Ålder (SCB) ----
const aldrar = (kod) => ALDER.region[kod] ?? null;
export const alderKommun = (k) => aldrar(kommunkod(k));
export const alderLan = (lanKod) => aldrar(lanKod);
export const alderRiket = () => aldrar("00");
export const lanKodFor = (k) => kommunkod(k)?.slice(0, 2) ?? null;
export const andel = (x, f) => (x ? (100 * x[f]) / x.tot : null);

// ---- Öppettider ----
const iv = (e, d) => (e.oppettider ? tolkaIntervall(e.oppettider[d]) ?? [] : []);
/** Öppna timmar per vecka enligt ordinarie tider (null utan tider). */
export const timmarVecka = (e) => (harOppettider(e) ? DAGAR.reduce((s, d) => s + iv(e, d).reduce((t, [a, b]) => t + Math.max(0, b - a), 0), 0) / 60 : null);
const VARDAG = DAGAR.slice(0, 5);
export const oppnarTidigast = (e) => { const s = VARDAG.flatMap((d) => iv(e, d).map(([a]) => a)); return s.length ? Math.min(...s) : null; };
export const stangerSenast = (e) => { const s = VARDAG.flatMap((d) => iv(e, d).map(([, b]) => b)); return s.length ? Math.max(...s) : null; };
export const median = (xs) => { const v = xs.filter((x) => x != null).sort((a, b) => a - b); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
const medCache = new Map();
/** Medianer för en grupp (nyckel för cache) – timmar per vecka, tidigaste öppning och senaste stängning en vardag. */
export function tidMedian(nyckel, enheter) {
  if (!medCache.has(nyckel)) {
    const m = enheter.filter(harOppettider);
    medCache.set(nyckel, { n: m.length, timmar: median(m.map(timmarVecka)), oppnar: median(m.map(oppnarTidigast)), stanger: median(m.map(stangerSenast)) });
  }
  return medCache.get(nyckel);
}
export const klText = (m0) => { if (m0 == null) return "–"; const m = Math.round(m0); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}${m % 60 ? `.${String(m % 60).padStart(2, "0")}` : ""}`; };
export const timText = (h) => (h == null ? "–" : `${String(Math.round(h * 2) / 2).replace(".", ",")} h`);
export { kmText, talText };
