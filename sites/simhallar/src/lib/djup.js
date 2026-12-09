// simhallar.se: siffror för de utbyggda avsnitten (2026-12-09) på bad-, kommun- och länssidor. Allt räknas här, en gång,
// så att samma uppgift visas lika på alla sidor (öppettimmar, placeringar, hållplatser, jul och nyår).
// Källor: badens publicerade tider (data/simhallar.json via KAT), data/narhet.json (scripts/30-narhet.mjs: OpenStreetMap
// och Wikidata) och data/jul-nyar-2026.json (scripts/seo/jul-nyar.mjs).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { DAGAR, tolkaIntervall, harOppettider, avstandKm, talText } from "@natverk/core/katalog.js";
import { KAT, harFacilitet } from "../site.js";
import { median, pris, bassanger, ar50, simBassangTemp } from "./bad.js";

const las = (f, std) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std; };
export const NARHET = las("data/narhet.json", { bad: {} });
export const JUL = las("data/jul-nyar-2026.json", { bad: [] });

// ---------- Tider ----------
const kl = (min) => { const m = min % (24 * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`; };
export const klText = (min) => (min == null ? null : min >= 24 * 60 ? "24.00" : kl(min));
/** Öppettimmar per vecka, tidigaste öppning, senaste stängning, antal öppna dagar och kvällar (stänger 20 eller senare). */
export function tidStat(e) {
  if (!harOppettider(e)) return null;
  let min = 0, dagar = 0, kvallar = 0, tidigast = null, tidigastVardag = null, senast = null, helg = 0;
  for (const [i, d] of DAGAR.entries()) {
    const iv = tolkaIntervall(e.oppettider[d]);
    if (iv == null) return null; // en dag utan tolkbar tid: statistiken blir missvisande
    if (!iv.length) continue;
    dagar++;
    if (i >= 5) helg++;
    for (const [a, b] of iv) {
      min += b - a;
      if (tidigast == null || a < tidigast) tidigast = a;
      if (i < 5 && (tidigastVardag == null || a < tidigastVardag)) tidigastVardag = a;
      if (senast == null || b > senast) senast = b;
    }
    if (iv.some(([, b]) => b >= 20 * 60)) kvallar++;
  }
  if (!dagar || min >= 7 * 24 * 60) return null;
  return { timmar: Math.round(min / 6) / 10, dagar, kvallar, helg, tidigast, tidigastVardag, senast };
}
const MED_TID = KAT.enheter.map((e) => ({ e, t: tidStat(e) })).filter((x) => x.t);
export const TID_STAT = new Map(MED_TID.map((x) => [x.e, x.t]));
export const TID_RIKS = {
  antal: MED_TID.length,
  timmar: median(MED_TID.map((x) => x.t.timmar * 10)) / 10,
  sondag: MED_TID.filter((x) => tolkaIntervall(x.e.oppettider.sun)?.length).length,
};
// Placering 1 = flest timmar. Lika värden får samma placering.
const plats = (lista, v, storst = true) => 1 + lista.filter((x) => (storst ? x > v : x < v)).length;
export const timRang = (e) => { const t = TID_STAT.get(e); return t ? plats(MED_TID.map((x) => x.t.timmar), t.timmar) : null; };
export const lanTid = (lan) => {
  const x = MED_TID.filter((m) => m.e.lan === lan);
  return { antal: x.length, timmar: x.length ? median(x.map((m) => m.t.timmar * 10)) / 10 : null, lista: x };
};
export const timText = (h) => `${String(h).replace(".", ",")} timmar`;

// ---------- Närhet (OpenStreetMap, Wikidata) ----------
export const narhet = (e) => NARHET.bad[e.id] ?? null;
const MANAD = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
export const datumText = (d) => (d ? `${Number(d.slice(8, 10))} ${MANAD[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : "");
export const OSM_DATUM = { hallplatser: NARHET.osmHallplatser, parkering: NARHET.osmParkering };
export const mText = (m) => (m < 1000 ? `${m} m` : `${String(Math.round(m / 100) / 10).replace(".", ",")} km`);
export const TRAFIK = { buss: "Buss", "tåg": "Tåg", "spårvagn": "Spårvagn", tunnelbana: "Tunnelbana" };

// ---------- Jul och nyår 2026/27 (badens egna tider) ----------
export const JUL_DAGAR = [
  { k: "d23", namn: "Dagen före julafton", datum: "ons 23 dec" },
  { k: "d24", namn: "Julafton", datum: "tors 24 dec" },
  { k: "d25", namn: "Juldagen", datum: "fre 25 dec" },
  { k: "d26", namn: "Annandag jul", datum: "lör 26 dec" },
  { k: "d31", namn: "Nyårsafton", datum: "tors 31 dec" },
  { k: "d01", namn: "Nyårsdagen", datum: "fre 1 jan" },
  { k: "d06", namn: "Trettondedag jul", datum: "ons 6 jan" },
];
const JUL_ID = new Map(JUL.bad.map((b) => [b.id, b]));
export const jul = (e) => JUL_ID.get(e.id) ?? null;

// ---------- Närmaste andra bad med en viss facilitet ----------
const MED_LAGE = KAT.enheter.filter((e) => e.lat != null);
export const narmastMed = (e, villkor, maxKm = 150) => MED_LAGE.filter((x) => x !== e && x.id !== e.id && villkor(x))
  .map((x) => ({ e: x, km: avstandKm(e, x) })).filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km)[0] ?? null;
export const SAKNAS = [
  ["rutschkana", "Rutschkana", (x) => harFacilitet(x, "rutschkana")],
  ["varmbassang", "Varmvattenbassäng", (x) => harFacilitet(x, "varmbassang")],
  ["bastu", "Bastu", (x) => harFacilitet(x, "bastu")],
  ["hopptorn", "Hopptorn", (x) => harFacilitet(x, "hopptorn")],
  ["babysim", "Babysim", (x) => harFacilitet(x, "babysim")],
];
export const inomKm = (e, km) => (e.lat == null ? null : MED_LAGE.filter((x) => x !== e && avstandKm(e, x) <= km).length);

// ---------- Det som sticker ut: kandidatmeningar med trösklar mot riket ----------
// Varje meningstyp får stå på högst cirka 3 % av sajtens sidor: bara de bad där värdet är mest extremt i landet
// (mönster: brevladornas postombud/oppet.tsx). En sida får högst två meningar, de mest utmärkande först.
const SIDOR = KAT.enheter.filter((e) => e.egenSida).length + KAT.kommuner.length + KAT.lan.length;
const TAK = Math.max(1, Math.floor(SIDOR * 0.03));
const egna = KAT.enheter.filter((e) => e.egenSida);
const typer = [
  { typ: "langst", varde: (e) => TID_STAT.get(e)?.timmar, hog: true,
    text: (e, v, r) => `${e.namn} har ${timText(v)} öppet i veckan, plats ${r} av ${TID_RIKS.antal} bad med publicerade tider (mittvärde ${timText(TID_RIKS.timmar)}).` },
  { typ: "tidigast", varde: (e) => TID_STAT.get(e)?.tidigastVardag, hog: false,
    text: (e, v) => `Badet öppnar redan ${klText(v)} en vardag, tidigare än nästan alla bad i landet.` },
  { typ: "senast", varde: (e) => TID_STAT.get(e)?.senast, hog: true,
    text: (e, v) => `Med stängning ${klText(v)} hör ${e.namn} till de bad i Sverige som har öppet längst på kvällen.` },
  { typ: "billigast", varde: (e) => pris(e), hog: false,
    text: (e, v, r, n) => `Vuxenentrén på ${v === 0 ? "0 kr (gratis)" : `${v} kr`} är bland de lägsta i landet: plats ${r} av ${n} bad med publicerat pris.` },
  { typ: "dyrast", varde: (e) => pris(e), hog: true,
    text: (e, v, r, n) => `Med ${v} kr för en vuxen är entrén en av de högsta i landet (plats ${r} av ${n} räknat från dyrast).` },
  { typ: "varmast", varde: (e) => Math.max(...bassanger(e).filter(simBassangTemp).map((b) => b.temp_c)), hog: true,
    text: (e, v) => `En bassäng här håller ${String(v).replace(".", ",")} grader, bland de varmaste i landet bland bad som anger temperatur.` },
  { typ: "ensamt", varde: (e) => (e.lat == null ? null : narmastMed(e, () => true, 1000)?.km), hog: true,
    text: (e, v) => `Närmaste andra bad ligger ${Math.round(v)} km bort, så ${e.namn} är ett av de mest avlägsna baden i landet.` },
  { typ: "aldst", varde: (e) => { const a = narhet(e)?.wikidata?.ar; return a ? -Number(a) : null; }, hog: true,
    text: (e, v) => `Enligt Wikidata öppnade ${e.namn} ${-v}, vilket gör det till ett av de äldsta baden här med känt öppningsår.` },
];
const UTMARKT = new Map();
for (const t of typer) {
  const v = egna.map((e) => ({ e, v: t.varde(e) })).filter((x) => x.v != null && Number.isFinite(x.v));
  if (v.length < 30) continue; // för få jämförbara bad för att säga något om riket
  v.sort((a, b) => (t.hog ? b.v - a.v : a.v - b.v));
  const tak = Math.min(TAK, Math.floor(v.length * 0.05));
  const alla = KAT.enheter.map((e) => t.varde(e)).filter((x) => x != null && Number.isFinite(x));
  for (const [i, x] of v.slice(0, tak).entries()) {
    const r = plats(alla, x.v, t.hog);
    // Delar badet värdet med många (t.ex. öppnar 06.00) sticker det inte ut: alla med samma eller mer extremt värde
    // måste rymmas inom taket.
    if (alla.filter((y) => (t.hog ? y >= x.v : y <= x.v)).length > tak) continue;
    (UTMARKT.get(x.e) ?? UTMARKT.set(x.e, []).get(x.e)).push({ typ: t.typ, styrka: i / tak, text: t.text(x.e, x.v, r, alla.length) });
  }
}
/** Högst två meningar om det som sticker ut på badet, eller []. */
export const utmarkt = (e) => (UTMARKT.get(e) ?? []).sort((a, b) => a.styrka - b.styrka).slice(0, 2).map((x) => x.text);
export const UTMARKT_ANTAL = Object.fromEntries(typer.map((t) => [t.typ, [...UTMARKT.values()].flat().filter((x) => x.typ === t.typ).length]));
export { talText, ar50 };
