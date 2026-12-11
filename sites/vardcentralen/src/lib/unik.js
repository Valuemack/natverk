// Egen text per sida (2026-12-08). Kvalitetsspärren hittade 19 mallmeningar på 84 % av sidorna, till exempel
// "Mottagningen har öppet mån–fre 08–17, lör, sön stängt" på 965 sidor. Här byggs enhets- och kommunsidornas
// text i stället av det som faktiskt sticker ut för just den mottagningen eller kommunen, med trösklar mot riket
// (mönstret från brevladornas postombud/oppet.tsx): bara ovanliga fakta blir meningar, och vanliga uppgifter
// (adress, telefon, tider) står som korta data eller i tabeller.
//
// Sidorna i seo-test.json (test och kontroll) ändras inte, så att testet går att utvärdera (FRYST).
// Filen importerar inte site.js eller kommun.js direkt (de laddas i en cirkel via rost.js); katalogen hämtas
// först när en sida byggs, via levande bindning.
import * as SAJT from "../site.js";
import SEO_TEST from "../../seo-test.json";
import D from "../../data/kommundata.json";
import JOUR from "../../data/raw/1177-jour.json";
import NARAKUT from "../../data/raw/1177-narakut.json";
// Jour och närakut ur 1177:s register, utan dubbletter (samma HSA-id kan finnas i båda).
const JOUR_HSA = new Set((JOUR.enheter ?? []).map((j) => j.HsaId));
const NAR_HSA = new Set((NARAKUT.enheter ?? []).map((j) => j.HsaId));
const AKUTREG = [...new Map([...(JOUR.enheter ?? []), ...(NARAKUT.enheter ?? [])].map((j) => [j.HsaId, j])).values()];
import { tolkaIntervall, DAGAR, veckoSammanfattning, avstandKm, kmText, talText, harOppettider } from "@natverk/core/katalog.js";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { kort, telefoner, schemaTillTider } from "./vag1.js";
import { dropinKlass, raderText, oppetKommentarer, DAGKORT, telefonFlera } from "./dropin.js";

// ---- Frysta sidor (seo-test.json) ----
// Grupper som slutar på "-unik" mäter just den här ombyggnaden; deras testsidor ska byggas om, inte frysas.
// 2026-12-11: ägaren avslutade testerna – grupper med "frystTill" fryser inte längre.
export const TESTER_AVSLUTADE = SEO_TEST.every((t) => t.frystTill);
const FRYST = new Set(SEO_TEST.filter((t) => !t.frystTill).flatMap((t) => [...(t.namn.endsWith("-unik") ? [] : t.test), ...t.kontroll]).map((u) => new URL(u).pathname));
export const fryst = (x) => FRYST.has(x.href);
// Skyddade sidor (klick eller plats 1–5 i Search Console, data/skyddade.json): titel, H1, meta och svaret högst upp
// byggs som live, precis som för de frysta sidorna. Nytt innehåll längre ned får de ändå (2026-12-09).
import SKYDD from "../data/skyddade.json";
const SKYDDADE = new Set(Object.keys(SKYDD.sidor));
export const skyddad = (x) => SKYDDADE.has(x.href);
export const last = (x) => fryst(x) || skyddad(x);

// ---- Hjälpare ----
const kat = () => SAJT.KAT;
const VARDAG = DAGAR.slice(0, 5);
const DAGORD = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar", sat: "lördagar", sun: "söndagar" };
const kl = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;
const komma = (x) => x.toFixed(1).replace(".", ",");
const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);
const kortNamn = (e) => e.namn.replace(/,.*$/, "");
const iv = (e, d) => (e.oppettider ? tolkaIntervall(e.oppettider[d]) ?? [] : []);
const oppnar = (e) => { const s = VARDAG.flatMap((d) => iv(e, d).map(([a]) => a)); return s.length ? Math.min(...s) : null; };
const stanger = (e) => { const s = VARDAG.flatMap((d) => iv(e, d).map(([, b]) => b)); return s.length ? Math.max(...s) : null; };
const helg = (e, d) => iv(e, d).length > 0;
const info = (e) => D.enhet[e.extra?.hsa_id] ?? {};
const npe = (e) => info(e).npe ?? null;

/** Veckosammanfattning utan de stängda dagarna ("mån–fre 07–17" i stället för "…, lör, sön stängt"). */
export function oppetText(t) {
  if (!t) return null;
  const o = Object.fromEntries(DAGAR.map((d) => [d, (tolkaIntervall(t[d]) ?? []).length ? t[d] : null]));
  return veckoSammanfattning(o);
}
const telTid = (e, t) => { const p = kort(e)?.Phone?.find((x) => x.Title === t.titel && x.Numbers?.[0]?.National === t.nummer); if (!p) return null; const f = telefonFlera(p.Schedule); return f ? f.kort : oppetText(schemaTillTider(p.Schedule)); };

// ---- Riket (räknas en gång) ----
let _R;
function riket() {
  if (_R) return _R;
  const E = kat().enheter;
  const medTider = E.filter(harOppettider);
  const npeE = E.filter(npe).sort((a, b) => npe(b).till - npe(a).till);
  const rang = new Map(npeE.map((e, i) => [e, i + 1]));
  const medel = (xs, f) => { const v = xs.map((e) => npe(e)?.[f]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  _R = { E, medTider, npeE, rang, medel, till: medel(npeE, "till"), bem: medel(npeE, "bem"), kont: medel(npeE, "kont") };
  return _R;
}
const lanE = new Map();
const iLanet = (lan) => { if (!lanE.has(lan)) lanE.set(lan, kat().enheter.filter((e) => e.lan === lan)); return lanE.get(lan); };

/** Drop-in-schemat ur kontaktkortet på 1177, alla rader med kommentar (lib/dropin.js). */
export const dropinSchema = (e) => dropinKlass(e).alla;
const strikt = (e) => e.extra?.dropin === true && e.extra?.dropin_strikt === true;
/** Kommentar från 1177 till helgens öppettider, t.ex. "endast Lättakuten". */
const helgOm = (e, d) => { const i = d === "sat" ? 5 : 6; const g = oppetKommentarer(e).find((x) => { const [a, b] = x.dagar.split(/–|, /).map((t) => DAGKORT.indexOf(t)); return a === i || (b != null && a <= i && i <= b); }); return g?.om ? g.om.charAt(0).toLowerCase() + g.om.slice(1) : null; };
const helgTid = (e, d) => { const t = oppetText({ [d]: e.oppettider[d] }).replace(/^(lör|sön)\s*/, ""); const om = helgOm(e, d); return om ? `${t} (${om})` : t; };

/** Kommentaren i drop-in-schemat utan upprepningen "drop-in till …": "läkare", "provtagning". */
export const omKort = (om) => { const t = (om ?? "").replace(/^drop[\s-]?in\s*(till|för|på)?\s*/i, "").trim().toLowerCase(); return t && t.length <= 30 ? t : null; };

/** Kortets hämtningsdatum (ÅÅÅÅ-MM-DD) för källraden. */
export function kortDatum(e) {
  const h = e.extra?.hsa_id;
  if (!h) return null;
  const f = join(process.cwd(), "data", "raw", "1177-kort", `${h}.json`);
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")).hamtad ?? "").slice(0, 10) || null : null;
}

// ---- Enhetssidan ----

/** Meningar om det som är ovanligt för mottagningen, med vikt. Trösklarna gör att varje sort bara gäller få sidor. */
function enhetKandidater(e, kommun) {
  const R = riket();
  const k = [];
  const L = iLanet(e.lan).filter(harOppettider);
  const lor = helg(e, "sat"), son = helg(e, "sun");
  if (lor || son) {
    const lanHelg = L.filter((x) => helg(x, "sat") || helg(x, "sun")).length;
    const tider = [lor && `lördagar ${helgTid(e, "sat")}`, son && `söndagar ${helgTid(e, "sun")}`].filter(Boolean);
    k.push({ v: 5, m: lanHelg <= 1
      ? `Det här är den enda vårdcentralen i ${e.lan} som har öppet på helgen: ${lista(tider)}.`
      : `Mottagningen har helgöppet, ${lista(tider)}. I ${e.lan} har ${lanHelg} av ${L.length} vårdcentraler öppet på helgen.` });
  }
  const s = stanger(e);
  if (s != null && s >= 19 * 60) {
    const dagar = VARDAG.filter((d) => iv(e, d).some(([, b]) => b === s));
    k.push({ v: 3 + (s - 19 * 60) / 60, m: `På ${dagar.length === 5 ? "vardagar" : lista(dagar.map((d) => DAGORD[d]))} är det öppet ända till ${kl(s)}.` });
  }
  const o = oppnar(e);
  if (o != null && o <= 7 * 60 && kommun.enheter.length >= 3) {
    const tidigare = kommun.enheter.filter((x) => x !== e && oppnar(x) != null && oppnar(x) <= o).length;
    if (tidigare === 0) k.push({ v: 2.2, m: `Ingen annan av de ${kommun.enheter.length} vårdcentralerna i ${kommun.namn} öppnar så tidigt som klockan ${kl(o)}.` });
  }
  const dagarOppet = VARDAG.filter((d) => iv(e, d).length);
  if (harOppettider(e) && dagarOppet.length > 0 && dagarOppet.length < 5) k.push({ v: 4, m: `Observera att mottagningen bara har öppet ${lista(dagarOppet.map((d) => DAGORD[d]))}.` });
  const glapp = (d) => { const x = [...iv(e, d)].sort((p, q) => p[0] - q[0]); return x.length === 2 && x[0][1] < x[1][0] ? x : null; };
  const lunch = VARDAG.filter((d) => glapp(d));
  if (lunch.length) {
    const [a, b] = glapp(lunch[0]);
    k.push({ v: 1.8, m: `${lunch.length === 5 ? "Varje vardag" : `På ${lista(lunch.map((d) => DAGORD[d]))}`} stänger mottagningen mellan ${kl(a[1])} och ${kl(b[0])}.` });
  }
  if (info(e).ko) k.push({ v: 3.5, m: `När 1177 senast lästes av hade ${kortNamn(e)} kö för nya patienter som vill lista sig.` });
  const n = npe(e);
  // Bara när även felmarginalen (Vårdbetygs ±) håller mottagningen klart över eller under rikssnittet.
  if (n && n.svar >= 30 && n.tillCi != null) {
    const plats = R.rang.get(e), av = R.npeE.length;
    if (plats <= Math.ceil(av * 0.03) && n.till - n.tillCi > R.till) k.push({ v: 4.5, m: `I Nationell patientenkät ${D.npePeriod} fick mottagningen ${komma(n.till)} av 100 för tillgänglighet (felmarginal ±${komma(n.tillCi)}, ${n.svar} svar), bland de 3 procent högsta i landet. Rikssnittet är ${komma(R.till)}.` });
    else if (plats > av - Math.ceil(av * 0.03) && n.till + n.tillCi < R.till) k.push({ v: 3, m: `Tillgängligheten fick ett av landets lägsta betyg i Nationell patientenkät ${D.npePeriod}: ${komma(n.till)} av 100 (felmarginal ±${komma(n.tillCi)}, ${n.svar} svar), mot rikssnittet ${komma(R.till)}.` });
  }
  if (kommun.enheter.length === 1) {
    const nara = R.E.filter((x) => x !== e && x.lat != null && e.lat != null).map((x) => ({ x, km: avstandKm(e, x) })).sort((a, b) => a.km - b.km)[0];
    if (nara && nara.km >= 15) k.push({ v: 3.2 + nara.km / 40, m: `${kortNamn(e)} är ensam i ${kommun.namn} kommun. Vill du välja en annan vårdcentral är ${nara.x.namn} närmast, ${kmText(nara.km)} bort fågelvägen.` });
  }
  // "Bara den här" kräver uttrycklig drop-in till läkare/sjuksköterska här och att ingen annan i kommunen har drop-in alls.
  const dropKommun = kommun.enheter.filter((x) => x.extra?.dropin === true);
  if (strikt(e) && dropKommun.length === 1 && kommun.enheter.length >= 3) k.push({ v: 2.6, m: `Av vårdcentralerna i ${kommun.namn} är det bara den här som tar emot på drop-in till läkare eller sjuksköterska enligt 1177.` });
  return k.sort((a, b) => b.v - a.v);
}

/** Svaret högst upp: adress och drop-in som korta data, sedan högst två ovanliga fakta. */
export function enhetSvar(e, kommun, adress) {
  const delar = [];
  if (adress) delar.push(`${adress}.`);
  // Telefonnumret står i ringknappen direkt under och i tabellen över telefontider.
  const DK = dropinKlass(e);
  if (DK.vard.length) delar.push(`Drop-in: ${raderText(DK.vard)}.`);
  else if (DK.stangd) delar.push("Drop-in är tillfälligt stängd enligt 1177.");
  else if (DK.prov.length) delar.push(`Drop-in bara för provtagning: ${raderText(DK.prov)}.`);
  else if (DK.okand.length) delar.push(`1177 visar drop-in-tider utan angiven inriktning: ${raderText(DK.okand)}.`);
  else if (DK.blodtryck.length) delar.push(`Drop-in bara för blodtryckskontroll: ${raderText(DK.blodtryck)}.`);
  const om = oppetKommentarer(e);
  if (om.length) delar.push(`1177 om öppettiderna: ${raderText(om)}.`);
  const k = enhetKandidater(e, kommun).slice(0, 2).map((x) => x.m);
  return [...delar, ...k].join(" ");
}

export const enhetTitlar = ({ e, titelNamn: n, plats, harOrt, vs }) => strikt(e) && e.extra?.dropin === true
  ? [`${n}${harOrt ? "" : `, ${plats}`} | drop-in, öppettider, telefon`, `${n}${harOrt ? "" : `, ${plats}`} | drop-in och telefon`]
  : [];

export function enhetBesk({ e, vs }) {
  const tel = telefoner(e);
  const t = tel.find((p) => p.titel === "Telefonnummer") ?? tel[0];
  const dr = e.extra?.dropin === true ? dropinKlass(e).vard : [];
  return [
    vs && `Öppet ${oppetText(e.oppettider) || vs}${helgOm(e, "sat") || helgOm(e, "sun") ? ` (helg: ${(helgOm(e, "sat") || helgOm(e, "sun")).toLowerCase()})` : ""}.`,
    t && `Telefon ${t.nummer}${telTid(e, t) ? ` (${telTid(e, t)})` : ""}.`,
    dr.length && `Drop-in ${raderText(dr.slice(0, 1))}.`,
    "Akut: 112.",
  ].filter(Boolean);
}

/** E-tjänsterna i kontaktkortet på 1177, tolkade. null när kortet inte listar några e-tjänster alls. */
export function etjanst(e) {
  const es = (kort(e)?._flags?.eServiceNames ?? []).map((s) => s.replace(/^\d+\.\s*/, "").trim());
  if (!es.length) return null;
  const har = (re) => es.some((s) => re.test(s));
  return {
    boka: har(/^boka tid( direkt)?$|^boka tid (hos|på|till) /i) ? "direkt" : har(/kontakt.*(?<![a-zåäö])boka tid|bokning av tid|tidsbokning/i) ? "meddelande" : null,
    recept: har(/förnya recept|receptförnyelse/i),
    digital: har(/sök vård|chatt|video|online|vårdentré/i),
    vaccin: har(/boka vaccination|vaccination.*boka|boka.*vaccin/i),
  };
}
export const bokaText = (b) => (b === "direkt" ? "Ja, direkt" : b === "meddelande" ? "Via meddelande" : "Nej");

/** Extra faktarader (dt/dd) för enhetssidan. */
export function enhetFaktaRader(e) {
  const I = info(e);
  const T = etjanst(e);
  const rader = [];
  if (T) {
    rader.push({ namn: "Boka tid på 1177", varde: T.boka === "direkt" ? "Ja, direkt i e-tjänsten" : T.boka === "meddelande" ? "Skicka en förfrågan i e-tjänsten" : "Nej, ring mottagningen" });
    rader.push({ namn: "Förnya recept på 1177", varde: T.recept ? "Ja" : "Nej" });
    if (T.digital) rader.push({ namn: "Sök vård digitalt", varde: "Ja, via 1177" });
    if (T.vaccin) rader.push({ namn: "Boka vaccination på 1177", varde: "Ja" });
  }
  if (I.ko) rader.push({ namn: "Kö för listning", varde: "Ja, vid senaste avläsningen" });
  // Närmaste andra mottagning med drop-in-tider: uttryckligen till läkare/sjuksköterska eller utan angiven
  // inriktning på 1177 (granskning 2026-12-08). Vilket slag står i värdet. Bara på sidor utanför testet.
  if (e.extra?.dropin !== true && !e.extra?.dropin_okand && e.lat != null) {
    const n = kat().enheter.filter((x) => x !== e && (strikt(x) || x.extra?.dropin_okand) && x.lat != null).map((x) => ({ x, km: avstandKm(e, x) })).sort((a, b) => a.km - b.km)[0];
    if (n && n.km <= 40) rader.push({ namn: "Närmaste drop-in", varde: { __html: `${n.x.egenSida ? `<a href="${n.x.href}">${n.x.namn}</a>` : n.x.namn}, ${kmText(n.km)} (${strikt(n.x) ? "läkare eller sjuksköterska" : "inriktning ej angiven på 1177"})` } });
  }
  return rader;
}

// Antal tillfrågade i Nationell patientenkät (Vårdbetygs öppna data, samma fil som betygen kommer från via
// scripts/08). Används bara när antalet svar i filen är detsamma som i kommundata.json, så att siffrorna stämmer.
let _inb;
function inbjudna(hsa, svar) {
  if (!_inb) {
    _inb = new Map();
    const f = join(process.cwd(), "data", "raw", "vardbetyg-vardcentraler.csv");
    if (existsSync(f)) {
      const [h, ...r] = readFileSync(f, "utf8").split(/\r?\n/).filter(Boolean).map((x) => x.split(","));
      const i = { hsa: h.indexOf("hsa_id"), inv: h.indexOf("invited"), ans: h.indexOf("answered") };
      // Raden delas på komma; namn med komma förskjuter kolumnerna, så bara rader med rätt antal fält används.
      for (const x of r) if (x.length === h.length) _inb.set(x[i.hsa], { inv: +x[i.inv], ans: +x[i.ans] });
    }
  }
  const v = _inb.get(hsa);
  return v && v.ans === svar && v.inv > 0 && v.inv >= v.ans ? v.inv : null;
}

/** Patientenkäten för mottagningen jämförd med kommunen och riket (tabellrader). */
export function enhetNpe(e, kommun) {
  const n = npe(e);
  if (!n) return null;
  const R = riket();
  const K = kommun.enheter.filter(npe);
  const L = iLanet(e.lan).filter(npe);
  const med = (xs, f) => { const v = xs.map((x) => npe(x)?.[f]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const DIM = [["till", "Tillgänglighet"], ["bem", "Bemötande"], ["kont", "Kontinuitet"], ["del", "Delaktighet"], ["inf", "Information"], ["beh", "Vård och behandling"]];
  return {
    svar: n.svar, inbjudna: inbjudna(e.extra?.hsa_id, n.svar), period: D.npePeriod, ci: n.tillCi ?? null, nKommun: K.length,
    // Placeringen visas bara i ytterlägena och när felmarginalen inte når rikssnittet.
    ytter: (() => { const p = R.rang.get(e), av = R.npeE.length, t = Math.ceil(av * 0.03); if (n.tillCi == null) return null; if (p <= t && n.till - n.tillCi > R.till) return "bland de 3 procent högsta i landet"; if (p > av - t && n.till + n.tillCi < R.till) return "bland de 3 procent lägsta i landet"; return null; })(),
    rader: DIM.filter(([f]) => n[f] != null).map(([f, namn]) => ({ namn, har: n[f], kommun: K.length >= 2 ? med(K, f) : null, lan: med(L, f), riket: med(R.npeE, f) })),
  };
}

/**
 * Närmaste jourmottagningar och närakuter i 1177:s register. Mottagningar som också är vårdcentraler tas med
 * (t.ex. Stensö i Kalmar, Borgholm, Arjeplog) och märks; själva sidans mottagning märks "den här mottagningen".
 */
export function jourNara(p, n = 3, maxKm = 120, egen = null) {
  if (p?.lat == null) return [];
  const vc = new Map(kat().enheter.map((x) => [x.extra?.hsa_id, x]));
  return AKUTREG.filter((j) => j.Latitude != null)
    .map((j) => ({ j, km: avstandKm(p, { lat: j.Latitude, lon: j.Longitude }), vc: vc.get(j.HsaId) ?? null }))
    .filter((x) => x.km <= maxKm).sort((a, b) => a.km - b.km).slice(0, n)
    .map(({ j, km, vc: v }) => ({
      namn: j.Heading, adress: j.Address && j.Address !== "undefined" ? j.Address : null,
      telefon: j.PhoneNumber && j.PhoneNumber !== "1177" ? j.PhoneNumber : null, url: `https://www.1177.se${j.Url}`, km: kmText(km),
      marke: v && egen && v === egen ? "den här mottagningen" : v ? `vårdcentral med ${[JOUR_HSA.has(j.HsaId) && "jour", NAR_HSA.has(j.HsaId) && "närakut"].filter(Boolean).join(" och ")}` : null, href: v?.egenSida ? v.href : null, kommun: v?.kommun ?? null,
    }));
}
export const JOUR_HAMTAD = (JOUR.hamtad ?? "").slice(0, 10);

// ---- Kommunsidan ----

/** Kommunens mittpunkt (medel av mottagningarnas koordinater). */
export const kommunMitt = (k) => { const m = k.enheter.filter((e) => e.lat != null); return m.length ? { lat: m.reduce((s, e) => s + e.lat, 0) / m.length, lon: m.reduce((s, e) => s + e.lon, 0) / m.length } : null; };

let _KR;
function kommunRang() {
  if (_KR) return _KR;
  const med = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const r = kat().kommuner.map((k) => ({ k, v: k.enheter.map(npe).filter(Boolean).map((x) => x.till) })).filter((x) => x.v.length >= 3).map((x) => ({ k: x.k, till: med(x.v) })).sort((a, b) => b.till - a.till);
  _KR = { r, plats: new Map(r.map((x, i) => [x.k, i + 1])) };
  return _KR;
}

function kommunKandidater(k) {
  const R = riket();
  const E = k.enheter;
  const n = E.length;
  const T = E.filter(harOppettider);
  const kand = [];
  const lor = T.filter((e) => helg(e, "sat")), son = T.filter((e) => helg(e, "sun"));
  if (lor.length || son.length) {
    const h = [...new Set([...lor, ...son])];
    const t1 = h.length === 1 ? [helg(h[0], "sat") && `lör ${helgTid(h[0], "sat")}`, helg(h[0], "sun") && `sön ${helgTid(h[0], "sun")}`].filter(Boolean).join(", ") : null;
    kand.push({ v: 5, m: `${h.length === 1 ? `Bara ${h[0].namn} har` : `${lista(h.slice(0, 3).map((e) => `${e.namn}${helgOm(e, "sat") || helgOm(e, "sun") ? ` (${helgOm(e, "sat") || helgOm(e, "sun")})` : ""}`))} har`} öppet på helgen${t1 ? `: ${t1}` : ""}.` });
  }
  const sena = T.filter((e) => (stanger(e) ?? 0) >= 19 * 60).sort((a, b) => stanger(b) - stanger(a));
  if (sena.length) kand.push({ v: 3.5, m: `Längst öppet en vardag har ${sena[0].namn}, till klockan ${kl(stanger(sena[0]))}.` });
  const drop = E.filter((e) => e.extra?.dropin === true);
  if (n >= 3 && drop.length === n) kand.push({ v: 3, m: `Samtliga ${n} tar emot patienter på drop-in, vilket är ovanligt: i hela landet gäller det ${Math.round(100 * R.E.filter((e) => e.extra?.dropin === true).length / R.E.length)} procent.` });
  else if (n >= 4 && drop.length === 1 && strikt(drop[0])) kand.push({ v: 2.8, m: `Vill du komma utan tidsbokning är ${drop[0].namn} det enda alternativet i kommunen.` });
  const KR = kommunRang();
  const p = KR.plats.get(k);
  if (p && p <= 8) kand.push({ v: 4, m: `Patienterna här ger vårdcentralerna högt betyg för tillgänglighet: ${k.namn} hamnar på plats ${p} av ${KR.r.length} kommuner med minst tre vårdcentraler i enkäten (Nationell patientenkät ${D.npePeriod}).` });
  else if (p && p > KR.r.length - 8) kand.push({ v: 3.4, m: `För tillgänglighet ligger ${k.namn} nära botten i Nationell patientenkät ${D.npePeriod}, på plats ${p} av ${KR.r.length} kommuner med minst tre vårdcentraler i enkäten.` });
  const ko = E.filter((e) => info(e).ko);
  if (ko.length) kand.push({ v: 3.2, m: `${ko.length === 1 ? ko[0].namn : lista(ko.slice(0, 3).map((e) => e.namn))} ${ko.length === 1 ? "hade" : "hade alla"} kö för nya patienter vid senaste avläsningen av 1177.` });
  const priv = E.filter((e) => e.extra?.huvudman === "privat").length;
  if (n >= 5 && priv === n) kand.push({ v: 2.5, m: `Alla ${n} drivs av privata vårdgivare på uppdrag av regionen; här finns ingen vårdcentral i regionens egen regi.` });
  if (n === 1 && E[0].lat != null) {
    const nara = R.E.filter((x) => x !== E[0] && x.lat != null).map((x) => ({ x, km: avstandKm(E[0], x) })).sort((a, b) => a.km - b.km)[0];
    if (nara && nara.km >= 20) kand.push({ v: 3 + nara.km / 50, m: `Utanför kommunen är ${nara.x.namn} närmast, ${kmText(nara.km)} bort.` });
  }
  return kand.sort((a, b) => b.v - a.v);
}

/** Svaret högst upp på kommunsidan: högst två ovanliga fakta. Annars kommunens egen jour, annars inget. */
export function kommunSvar(k) {
  const k2 = kommunKandidater(k).slice(0, 2).map((x) => x.m);
  if (k2.length) return k2.join(" ");
  const egen = kommunExtra(k).jour[0];
  // Inget sticker ut: korta fakta i stället för en tom ruta (granskning 2026-12-08). Namnen står i listan under,
  // så här står bara antal, drop-in (bara när det finns) och jour, formulerat efter vad kommunen faktiskt har.
  const E = k.enheter, n = E.length;
  const drop = E.filter(strikt).length, okand = E.filter((e) => e.extra?.dropin_okand).length;
  const j = egen ? null : jourNara(kommunMitt(k), 1)[0];
  const dropDel = drop ? (drop === n ? (n === 1 ? "med drop-in till läkare eller sjuksköterska" : "alla med drop-in till läkare eller sjuksköterska") : `${drop} av dem med drop-in till läkare eller sjuksköterska`)
    : okand ? `${okand === n ? (n === 1 ? "med" : "alla med") : `${okand} av dem med`} drop-in-tider utan angiven inriktning på 1177` : null;
  const egenVc = egen && E.some((e) => e.namn === egen.namn);
  return [
    `I ${k.namn} finns ${n === 1 ? "en vårdcentral" : `${n} vårdcentraler`}${dropDel ? `, ${dropDel}` : ""}.`,
    egen ? (egenVc && n === 1 ? `Den har också ${egen.narakut ? "närakut" : "jour"}.` : `${egen.narakut ? "Närakut" : "Jour"} finns i kommunen: ${egen.namn}.`)
      : j ? `Närmaste jour eller närakut: ${j.namn}, ${j.km}.` : null,
  ].filter(Boolean).join(" ");
}
const kommunExtra = (k) => D.kommun[k.enheter[0]?.extra?.kommunkod] ?? { jour: [] };

export function kommunBesk(k) {
  const drop = k.enheter.filter((e) => e.extra?.dropin === true).length;
  const helgE = k.enheter.filter((e) => helg(e, "sat") || helg(e, "sun"));
  const egen = kommunExtra(k).jour[0];
  const j = egen ? null : jourNara(kommunMitt(k), 1)[0];
  return [
    drop ? `${drop} med drop-in.` : null,
    helgE.length ? `Helgöppet: ${helgE[0].namn}${helgOm(helgE[0], "sat") || helgOm(helgE[0], "sun") ? ` (${helgOm(helgE[0], "sat") || helgOm(helgE[0], "sun")})` : ""}.` : null,
    egen ? `Jour i kommunen: ${egen.namn}.` : j ? `Närmaste jour: ${j.namn}, ${j.km}.` : null,
    "Telefon och tider för varje mottagning.",
  ].filter(Boolean);
}

export const npeAv = info;
export { talText };
