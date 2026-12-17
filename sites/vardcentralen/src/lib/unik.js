// Egen text per sida (2026-12-08). Kvalitetsspärren hittade 19 mallmeningar på 84 % av sidorna, till exempel
// "Mottagningen har öppet mån–fre 08–17, lör, sön stängt" på 965 sidor. Här byggs enhets- och kommunsidornas
// text i stället av det som faktiskt sticker ut för just den mottagningen eller kommunen, med trösklar mot riket
// (mönstret från brevladornas postombud/oppet.tsx): bara ovanliga fakta blir meningar, och vanliga uppgifter
// (adress, telefon, tider) står som korta data eller i tabeller.
//
// Sidorna i seo-test.json (test och kontroll) ändras inte, så att testet går att utvärdera (FRYST).
// Filen importerar inte site.js eller kommun.js direkt (de laddas i en cirkel via rost.js); katalogen hämtas
// först när en sida byggs, via levande bindning.
import "./jourplats.js"; // Jour och närakut i rätt kommun enligt 1177-adressen (före all användning av datan).
import * as SAJT from "../site.js";
import SEO_TEST from "../../seo-test.json";
import D from "../../data/kommundata.json";
import JN from "../data/jour-narakut.json"; // utdrag ur data/raw (scripts/17-jour-utdrag.mjs), incheckat så att bygget klarar sig utan rådata
const JOUR = JN.jour;
const NARAKUT = JN.narakut;
// Jour och närakut ur 1177:s register, utan dubbletter (samma HSA-id kan finnas i båda).
const JOUR_HSA = new Set((JOUR.enheter ?? []).map((j) => j.HsaId));
const NAR_HSA = new Set((NARAKUT.enheter ?? []).map((j) => j.HsaId));
const AKUTREG = [...new Map([...(JOUR.enheter ?? []), ...(NARAKUT.enheter ?? [])].map((j) => [j.HsaId, j])).values()];
import { tolkaIntervall, DAGAR, veckoSammanfattning, avstandKm, kmText, talText, harOppettider } from "@natverk/core/katalog.js";
import { readFileSync, existsSync } from "node:fs";
import KORT1177 from "../data/kort-1177.json";
import INB from "../data/npe-inbjudna.json"; // utdrag ur data/raw/vardbetyg-vardcentraler.csv (scripts/18) // utdrag ur data/raw/1177-kort (scripts/18-kort-utdrag.mjs), incheckat
import { join } from "node:path";
import { tatorterIKommun } from "./lage.js";
// Granskningen 2026-12-17: meta och svar räknar jouravståndet från samma punkt som nyckeltalskorten (största tätorten,
// som mittpunkt() i nyckeltal.js; den importeras inte här för att undvika en importcirkel via site.js).
const mittTatort = (k) => { const t = tatorterIKommun(k).find((r) => !r.annan)?.t; return t?.lat != null ? { lat: t.lat, lon: t.lon } : kommunMitt(k); };
const jourKommun = (k) => jourNara(mittTatort(k), 1, 1e4)[0] ?? null;
import { kort, telefoner, schemaTillTider, arTest, TEST_KOMMUNER } from "./vag1.js";
import FORSTA from "../data/forsta-sokord.json";
import VISN from "../data/visningar.json";
// Sidor med visningar i Search Console får sitt starkaste fynd före sidor utan, när en meningstyp har fler kandidater än taket.
const visnBonus = (x) => Math.min(1, (VISN.sidor?.[x.href] ?? 0) / 100);
import { dropinKlass, raderText, oppetKommentarer, DAGKORT, telefonFlera } from "./dropin.js";
import { valj } from "./rubrik.js";

// ---- Frysta sidor (seo-test.json) ----
// Grupper som slutar på "-unik" mäter just den här ombyggnaden; deras testsidor ska byggas om, inte frysas.
// 2026-12-11: ägaren avslutade testerna – grupper med "frystTill" fryser inte längre.
export const TESTER_AVSLUTADE = SEO_TEST.every((t) => t.frystTill);
const FRYST = new Set(SEO_TEST.filter((t) => !t.frystTill).flatMap((t) => [...(t.namn.endsWith("-unik") ? [] : t.test), ...t.kontroll]).map((u) => new URL(u).pathname));
export const fryst = (x) => FRYST.has(x.href);
// Skyddade sidor (klick eller plats 1–5 i Search Console, data/skyddade.json): titel, H1, meta och svaret högst upp
// byggs som live, precis som för de frysta sidorna. Nytt innehåll längre ned får de ändå (2026-12-09).
import SKYDD from "../data/skyddade.json";
import TOPP from "../data/topp-skyddade.json";
const SKYDDADE = new Set(Object.keys(SKYDD.sidor));
export const skyddad = (x) => SKYDDADE.has(x.href);
// Omgång 3 (2026-12-11): live har byggts om sedan frysningen (t.ex. ny meta på Ektorp), så live är facit för toppen.
// TOPP_SKYDDAD-sidorna byggs därför som övriga sidor i dag (ingen extra frysning) men utan skribentens nya första mening.
export const last = (x) => fryst(x) || skyddad(x);
// Sidor som sökordskartan (2026-12-11) räknar som skyddade (plats 1–5 för en fråga med visningar) men som inte står
// i data/skyddade.json. De byggs som i dag; skribentens nya första mening läggs inte på dem.
export const TOPP_SKYDDAD = new Set(TOPP.sidor);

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
  return (KORT1177.kort[h]?.hamtad ?? "").slice(0, 10) || null;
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
    k.push({ typ: "helg", v: 5, m: lanHelg <= 1
      ? `Det här är den enda vårdcentralen i ${e.lan} som har öppet på helgen: ${lista(tider)}.`
      : `Mottagningen har helgöppet, ${lista(tider)}. I ${e.lan} har ${lanHelg} av ${L.length} vårdcentraler öppet på helgen.` });
  }
  const s = stanger(e);
  if (s != null && s >= 19 * 60) {
    const dagar = VARDAG.filter((d) => iv(e, d).some(([, b]) => b === s));
    k.push({ typ: "sent", v: 3 + (s - 19 * 60) / 60, m: `På ${dagar.length === 5 ? "vardagar" : lista(dagar.map((d) => DAGORD[d]))} är det öppet ända till ${kl(s)}.` });
  }
  const o = oppnar(e);
  if (o != null && o <= 7 * 60 && kommun.enheter.length >= 3) {
    const tidigare = kommun.enheter.filter((x) => x !== e && oppnar(x) != null && oppnar(x) <= o).length;
    if (tidigare === 0) k.push({ typ: "tidigKommun", v: 2.2, m: `Ingen annan av de ${kommun.enheter.length} vårdcentralerna i ${kommun.namn} öppnar så tidigt som klockan ${kl(o)}.` });
  }
  const dagarOppet = VARDAG.filter((d) => iv(e, d).length);
  if (harOppettider(e) && dagarOppet.length > 0 && dagarOppet.length < 5) k.push({ typ: "fadagar", v: 4, m: `Observera att mottagningen bara har öppet ${lista(dagarOppet.map((d) => DAGORD[d]))}.` });
  const glapp = (d) => { const x = [...iv(e, d)].sort((p, q) => p[0] - q[0]); return x.length === 2 && x[0][1] < x[1][0] ? x : null; };
  const lunch = VARDAG.filter((d) => glapp(d));
  if (lunch.length) {
    const [a, b] = glapp(lunch[0]);
    k.push({ typ: "lunch", v: 1.8, m: `${lunch.length === 5 ? "Varje vardag" : `På ${lista(lunch.map((d) => DAGORD[d]))}`} stänger mottagningen mellan ${kl(a[1])} och ${kl(b[0])}.` });
  }
  if (info(e).ko) k.push({ typ: "ko", v: 3.5, m: `När 1177 senast lästes av hade ${kortNamn(e)} kö för nya patienter som vill lista sig.` });
  const n = npe(e);
  // Bara när även felmarginalen (Vårdbetygs ±) håller mottagningen klart över eller under rikssnittet.
  if (n && n.svar >= 30 && n.tillCi != null) {
    const plats = R.rang.get(e), av = R.npeE.length;
    if (plats <= Math.ceil(av * 0.03) && n.till - n.tillCi > R.till) k.push({ typ: "npeTopp", v: 4.5, m: `I Nationell patientenkät ${D.npePeriod} fick mottagningen ${komma(n.till)} av 100 för tillgänglighet (felmarginal ±${komma(n.tillCi)}, ${n.svar} svar), bland de 3 procent högsta i landet. Rikssnittet är ${komma(R.till)}.` });
    else if (plats > av - Math.ceil(av * 0.03) && n.till + n.tillCi < R.till) k.push({ typ: "npeBotten", v: 3, m: `Tillgängligheten fick ett av landets lägsta betyg i Nationell patientenkät ${D.npePeriod}: ${komma(n.till)} av 100 (felmarginal ±${komma(n.tillCi)}, ${n.svar} svar), mot rikssnittet ${komma(R.till)}.` });
  }
  if (kommun.enheter.length === 1) {
    const nara = R.E.filter((x) => x !== e && x.lat != null && e.lat != null).map((x) => ({ x, km: avstandKm(e, x) })).sort((a, b) => a.km - b.km)[0];
    if (nara && nara.km >= 15) k.push({ typ: "ensam", v: 3.2 + nara.km / 40, m: `${kortNamn(e)} är ensam i ${kommun.namn} kommun. Vill du välja en annan vårdcentral är ${nara.x.namn} närmast, ${kmText(nara.km)} bort fågelvägen.` });
  }
  // "Bara den här" kräver uttrycklig drop-in till läkare/sjuksköterska här och att ingen annan i kommunen har drop-in alls.
  const dropKommun = kommun.enheter.filter((x) => x.extra?.dropin === true);
  if (strikt(e) && dropKommun.length === 1 && kommun.enheter.length >= 3) k.push({ typ: "dropEnda", v: 2.6, m: `Av vårdcentralerna i ${kommun.namn} är det bara den här som tar emot på drop-in till läkare eller sjuksköterska enligt 1177.` });
  return k.sort((a, b) => b.v - a.v);
}

// ---- Första meningen (granskning omgång 2, 2026-12-11) ----
// Granskarna underkände "{namn} ligger på/finns på/har adressen/Du hittar … på {adress}": en meningstyp på 56 % av
// sidorna som bara upprepade adressen ur tabellen. Första meningen bär nu mottagningens namn (sökordet) och det
// som sticker ut i dess egen data. Varje meningstyp får stå på högst 3 % av sajtens sidor (räknat per typ, inte per
// ordalydelse): alla sidor tilldelas tillsammans, starkast fynd först, och en sida som inte får någon typ behåller
// adressraden som live. Sidor vars primära sökord frågar efter öppettider, telefon eller drop-in
// (data/forsta-sokord.json) får svaret på just det först.
const cmpS = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const minText = (m) => (m === 30 ? "en halvtimme" : m === 60 ? "en timme" : m === 90 ? "en och en halv timme" : m < 60 ? `${m} minuter` : m % 60 === 0 ? `${m / 60} timmar` : `${komma(m / 60)} timmar`);
const stangerDag = (e, d) => { const x = iv(e, d).map(([, b]) => b); return x.length ? Math.max(...x) : null; };
const _LS = new Map();
function lanS(lan) {
  if (_LS.has(lan)) return _LS.get(lan);
  const L = iLanet(lan).filter(harOppettider);
  const nL = iLanet(lan).filter(npe);
  const r = { n: L.length, oppnar: median(L.map(oppnar)), stanger: median(L.map(stanger)), npe: nL.length >= 5 ? nL.reduce((s, x) => s + npe(x).till, 0) / nL.length : null };
  _LS.set(lan, r);
  return r;
}
const gataNyckel = (s) => (s ?? "").split(",")[0].toLowerCase().replace(/\s+/g, " ").trim();
const regionDriven = (e) => /^Region\b/.test(e.kedja ?? "");

// Namnet med orten när den står efter kommat i 1177-namnet ("Närhälsan Ängabo vårdcentral, Alingsås" → "… i Alingsås"),
// så att hela sökordet (kartan härleder det ur det fulla namnet) står i första meningen.
const namnOrt = (e) => { const n = kortNamn(e), o = e.namn.match(/,\s*([^,]+)$/)?.[1]?.trim(); return o && !n.toLowerCase().includes(o.toLowerCase()) ? `${n} i ${o}` : n; };
function forstaKandidater(e, kommun) {
  const n = namnOrt(e), k = [], L = lanS(e.lan), R = riket(), N = kommun.enheter.length;
  const add = (typ, v, m) => k.push({ typ, v, m });
  const fo = FORSTA[e.href];
  const ot = harOppettider(e) ? oppetText(e.oppettider) : null;
  const tel = telefoner(e);
  const t = tel.find((p) => p.titel === "Telefonnummer") ?? tel[0];
  const DK = dropinKlass(e);
  // Sökordet frågar efter öppettider, telefon eller drop-in: svaret först (Nydala, Tullinge, Odensbacken m.fl.).
  if (ot) add("tider", fo === "tider" ? 20 : 0.15, `${n} har öppet ${ot}${e.gatuadress ? ` på ${e.gatuadress}` : ""}.`);
  if (t) { const tt = telTid(e, t); add("telefon", fo === "telefon" ? 20 : 0.1, `Telefonnumret till ${n} är ${t.nummer}${tt ? `, och linjen är öppen ${tt}` : ""}.`); }
  if (DK.vard.length && (fo === "dropin" || strikt(e))) add("dropin", fo === "dropin" ? 20 : 1.3, `Utan bokad tid kan du komma till ${n} ${raderText(DK.vard)}, enligt 1177.`);
  else if (fo === "dropin" && e.extra?.dropin === false) add("dropinNej", 20, `${n} har ingen drop-in enligt 1177, så besök bokas per telefon eller i e-tjänsten.`);
  // Helg och kvällar.
  const lor = helg(e, "sat"), son = helg(e, "sun");
  if (lor || son) {
    const lanHelg = iLanet(e.lan).filter(harOppettider).filter((x) => helg(x, "sat") || helg(x, "sun")).length;
    const tider = [lor && `lördagar ${helgTid(e, "sat")}`, son && `söndagar ${helgTid(e, "sun")}`].filter(Boolean);
    if (lanHelg <= 1) add("helgEnda", 6, `${n} är den enda vårdcentralen i ${e.lan} som har öppet på helgen: ${lista(tider)}.`);
    else add("helg", 5, `Även på helgen tar ${n} emot patienter, ${lista(tider)}, vilket ${lanHelg} av ${L.n} vårdcentraler i ${e.lan} gör.`);
  }
  const o = oppnar(e), s = stanger(e);
  if (s != null && s >= 19 * 60) {
    const dagar = VARDAG.filter((d) => iv(e, d).some(([, b]) => b === s));
    add("sent", 3 + (s - 19 * 60) / 60, `Till klockan ${kl(s)} kan du komma till ${n} ${dagar.length === 5 ? "alla vardagar" : `på ${lista(dagar.map((d) => DAGORD[d]))}`}${L.stanger != null ? `, medan hälften av vårdcentralerna i ${e.lan} stänger senast ${kl(L.stanger)}` : ""}.`);
  } else if (s != null && L.stanger != null && s - L.stanger >= 30) {
    add("senStangning", 1.1 + (s - L.stanger) / 120, `Som längst har ${n} öppet till ${kl(s)} en vardag, medan hälften av vårdcentralerna i ${e.lan} stänger senast ${kl(L.stanger)}.`);
  } else if (s != null && L.stanger != null && L.stanger - s >= 60) {
    add("tidigStangning", 1 + (L.stanger - s) / 120, `${n} stänger senast ${kl(s)} på vardagarna, ${minText(L.stanger - s)} tidigare än mittvärdet ${kl(L.stanger)} för vårdcentralerna i ${e.lan}.`);
  }
  if (o != null && o <= 7 * 60 && N >= 3 && !kommun.enheter.some((x) => x !== e && oppnar(x) != null && oppnar(x) <= o)) add("tidigKommun", 2.2, `Klockan ${kl(o)} öppnar ${n}, tidigast av de ${N} vårdcentralerna i ${kommun.namn}.`);
  else if (o != null && L.oppnar != null && L.oppnar - o >= 30) add("tidigLan", 1.2 + (L.oppnar - o) / 120, `${n} öppnar redan ${kl(o)} på vardagar; mittvärdet för vårdcentralerna i ${e.lan} är ${kl(L.oppnar)}.`);
  else if (o != null && L.oppnar != null && o - L.oppnar >= 60) add("senOppning", 1 + (o - L.oppnar) / 120, `Ingen vardag öppnar ${n} före ${kl(o)}, ${minText(o - L.oppnar)} senare än mittvärdet ${kl(L.oppnar)} i ${e.lan}.`);
  const fre = stangerDag(e, "fri"), mt = VARDAG.slice(0, 4).map((d) => stangerDag(e, d)).filter((x) => x != null);
  if (fre != null && mt.length === 4 && Math.min(...mt) - fre >= 60) add("fredag", 0.9 + (Math.min(...mt) - fre) / 120, `På fredagar stänger ${n} redan ${kl(fre)}, minst ${minText(Math.min(...mt) - fre)} tidigare än övriga vardagar.`);
  const dagarOppet = VARDAG.filter((d) => iv(e, d).length);
  if (harOppettider(e) && dagarOppet.length > 0 && dagarOppet.length < 5) add("fadagar", 4, `${n} har bara öppet ${lista(dagarOppet.map((d) => DAGORD[d]))}.`);
  const glapp = (d) => { const x = [...iv(e, d)].sort((p, q) => p[0] - q[0]); return x.length === 2 && x[0][1] < x[1][0] ? x : null; };
  const lunch = VARDAG.filter((d) => glapp(d));
  if (lunch.length) { const [a, b] = glapp(lunch[0]); add("lunch", 1.8, `${n} håller stängt mellan ${kl(a[1])} och ${kl(b[0])} ${lunch.length === 5 ? "varje vardag" : `på ${lista(lunch.map((d) => DAGORD[d]))}`}.`); }
  if (info(e).ko) add("ko", 3.5, `${n} hade kö för nya patienter som vill lista sig när 1177 senast lästes av.`);
  // Patientenkäten, bara när felmarginalen inte når jämförelsevärdet.
  const p = npe(e);
  if (p && p.svar >= 30 && p.tillCi != null) {
    const plats = R.rang.get(e), av = R.npeE.length, t3 = Math.ceil(av * 0.03);
    const enk = `Nationell patientenkät ${D.npePeriod}`;
    if (plats <= t3 && p.till - p.tillCi > R.till) add("npeTopp", 4.5, `${n} fick ${komma(p.till)} av 100 för tillgänglighet i ${enk}, bland de 3 procent högsta i landet (felmarginal ±${komma(p.tillCi)}, ${p.svar} svar).`);
    else if (plats > av - t3 && p.till + p.tillCi < R.till) add("npeBotten", 3, `Patienterna gav ${n} ett av landets lägsta betyg för tillgänglighet i ${enk}: ${komma(p.till)} av 100 (felmarginal ±${komma(p.tillCi)}, ${p.svar} svar).`);
    else if (L.npe != null && p.till - p.tillCi > L.npe) add("npeOverLan", 1.5 + (p.till - p.tillCi - L.npe) / 20, `Patienterna ger ${n} ${komma(p.till)} av 100 för tillgänglighet, klart över snittet ${komma(L.npe)} i ${e.lan} även med felmarginalen ±${komma(p.tillCi)} (${enk}).`);
    else if (L.npe != null && p.till + p.tillCi < L.npe) add("npeUnderLan", 1.4 + (L.npe - p.till - p.tillCi) / 20, `För tillgänglighet får ${n} ${komma(p.till)} av 100 i ${enk}, under snittet ${komma(L.npe)} i ${e.lan} även med felmarginalen ±${komma(p.tillCi)}.`);
    else add("npe", 0.3, `I ${enk} gav ${p.svar} patienter ${n} ${komma(p.till)} av 100 för tillgänglighet.`);
    const K = kommun.enheter.filter((x) => npe(x)).sort((a, b) => npe(b).till - npe(a).till);
    if (K.length >= 3 && K[0] === e && p.till - npe(K[1]).till >= 5) add("npeBastKommun", 1.6, `${n} får högst betyg för tillgänglighet av vårdcentralerna i ${kommun.namn} i ${enk}, ${komma(p.till)} av 100.`);
    if (K.length >= 3 && K.at(-1) === e && npe(K.at(-2)).till - p.till >= 5) add("npeSamstKommun", 1.2, `Lägst betyg för tillgänglighet i ${kommun.namn} får ${n}: ${komma(p.till)} av 100 i ${enk}.`);
  }
  // Läget: ensam i kommunen, ensam på orten, granne eller långt till nästa.
  const nara = R.E.filter((x) => x !== e && x.lat != null && e.lat != null).map((x) => ({ x, km: avstandKm(e, x) })).sort((a, b) => a.km - b.km)[0];
  if (nara && N === 1) {
    if (nara.km >= 15) add("ensam", 3.2 + nara.km / 40, `Närmaste vårdcentral utanför ${kommun.namn} ligger ${kmText(nara.km)} från ${n}: ${nara.x.namn}.`);
    else add("ensamNara", 1, `${n} är kommunens enda vårdcentral, men ${nara.x.namn} i ${nara.x.kommun} ligger bara ${kmText(nara.km)} bort.`);
  } else if (nara && nara.km < 0.6) add("granne", 0.9, `${kmText(nara.km)} från ${n} ligger nästa vårdcentral, ${nara.x.namn}.`);
  else if (nara && nara.km >= 8) add("avlagsen", 1.2 + nara.km / 40, `${n} har ${kmText(nara.km)} fågelvägen till närmaste andra vårdcentral, ${nara.x.namn}.`);
  if (e.ort && e.ort !== kommun.namn && N >= 2 && kommun.enheter.filter((x) => x.ort === e.ort).length === 1) add("ortEnda", 1, `I ${e.ort} är ${n} den enda vårdcentralen; de andra i ${kommun.namn} kommun ligger på andra orter.`);
  const dropKommun = kommun.enheter.filter((x) => x.extra?.dropin === true);
  if (strikt(e) && dropKommun.length === 1 && N >= 3) add("dropEnda", 2.6, `${n} är den enda vårdcentralen i ${kommun.namn} som tar emot på drop-in till läkare eller sjuksköterska enligt 1177.`);
  if (JOUR_HSA.has(e.extra?.hsa_id) || NAR_HSA.has(e.extra?.hsa_id)) add("jour", 2, `Utöver vårdcentralen har ${n} även ${NAR_HSA.has(e.extra?.hsa_id) ? "närakut" : "jourmottagning"} enligt 1177:s register.`);
  // Driften.
  const kedjaLan = e.kedja ? iLanet(e.lan).filter((x) => x.kedja === e.kedja).length : 0;
  const reg = kommun.enheter.filter(regionDriven).length;
  if (N >= 3 && regionDriven(e) && reg === 1) add("endaRegion", 1.1, `${n} är den enda av vårdcentralerna i ${kommun.namn} som ${e.kedja} driver i egen regi.`);
  else if (N >= 3 && e.extra?.huvudman === "privat" && kommun.enheter.filter((x) => x.extra?.huvudman === "privat").length === 1) add("endaPrivat", 1.1, `Bland vårdcentralerna i ${kommun.namn} är ${n} den enda som drivs privat${e.kedja ? ` (${e.kedja})` : ""}.`);
  if (e.kedja && !regionDriven(e) && kedjaLan >= 3) add("kedja", 0.8, `${n} är en av ${kedjaLan} vårdcentraler som ${e.kedja} driver i ${e.lan}.`);
  else if (e.kedja && !regionDriven(e) && kedjaLan === 1 && e.kedja !== kortNamn(e)) add("kedjaEnda", 0.85, `${e.kedja} driver ${n} som sin enda vårdcentral i ${e.lan}.`);
  if (e.kedja && regionDriven(e)) add("regionDrift", 0.25, `${e.kedja} driver ${n} i egen regi.`);
  else if (e.kedja && e.extra?.huvudman === "privat") add("privatDrift", 0.3, `${n} drivs av ${e.kedja} inom regionens vårdval.`);
  // E-tjänster och telefonlinjer i kontaktkortet.
  const T = etjanst(e);
  if (kort(e) && !T) add("ingenEtj", 0.7, `${n} erbjuder inga e-tjänster via 1177, enligt mottagningens kontaktkort.`);
  if (T?.boka === "direkt") add("bokaDirekt", 0.6, `Tid hos ${n} kan du boka direkt i 1177:s e-tjänst, utan att ringa.`);
  if (T?.vaccin) add("vaccinBoka", 0.65, `Vaccination hos ${n} bokas i e-tjänsten på 1177.`);
  if (tel.length >= 3) add("telLinjer", 0.5, `${n} har ${tel.length} olika telefonlinjer på 1177, bland annat ${lista(tel.slice(0, 2).map((x) => x.titel.toLowerCase()))}.`);
  // BVC, barnmorska och ungdomsmottagning på samma adress (1177:s register, data/kommundata.json).
  const X = D.kommun[e.extra?.kommunkod];
  const g = gataNyckel(e.gatuadress);
  if (X && g && /\d/.test(g)) {
    const typer = [["barnavårdscentral", X.bvc], ["barnmorskemottagning", X.mvc], ["ungdomsmottagning", X.umo]].filter(([, l]) => (l ?? []).some((m) => gataNyckel(m.adress) === g)).map(([t]) => t);
    if (typer.length) add("sammaHus", 1 + typer.length / 10, `I samma hus som ${n}, på ${e.gatuadress}, finns också ${lista(typer)} enligt 1177.`);
  }
  if (N >= 2) add("antalKommun", 0.2, `${n} är en av ${N} vårdcentraler i ${kommun.namn}.`);
  return k.sort((a, b) => b.v - a.v || cmpS(a.typ, b.typ));
}

/** Sidorna som får en ny första mening (inte frysta, skyddade eller skyddade enligt sökordskartan). */
const forstaSida = (e) => e.egenSida && !e.sammanslagen && !last(e) && !TOPP_SKYDDAD.has(e.href);
let _F;
/** Tilldelar varje sida en meningstyp: girigt efter vikt, sedan omflyttning (utökande vägar) så att fler sidor får en. */
function forstaTilldelning() {
  if (_F) return _F;
  const alla = kat().enheter.filter((e) => e.egenSida && !e.sammanslagen);
  const tak = Math.max(1, Math.floor(0.03 * (alla.length + kat().kommuner.length)));
  const kommunAv = new Map(kat().kommuner.flatMap((k) => k.enheter.map((e) => [e, k])));
  const E = alla.filter(forstaSida).sort((a, b) => cmpS(a.href, b.href));
  const kand = new Map(E.map((e) => [e, forstaKandidater(e, kommunAv.get(e))]));
  const tilld = new Map(), perTyp = new Map();
  const lista2 = (t) => (perTyp.has(t) ? perTyp.get(t) : perTyp.set(t, []).get(t));
  const satt = (e, c) => { const f = tilld.get(e); if (f) { const l = lista2(f.typ); l.splice(l.indexOf(e), 1); } tilld.set(e, c); lista2(c.typ).push(e); };
  const par = E.flatMap((e) => kand.get(e).map((c) => ({ e, c }))).sort((a, b) => b.c.v + visnBonus(b.e) - a.c.v - visnBonus(a.e) || cmpS(a.e.href, b.e.href) || cmpS(a.c.typ, b.c.typ));
  for (const { e, c } of par) if (!tilld.has(e) && lista2(c.typ).length < tak) satt(e, c);
  // Sidor med starka fynd (vikt ≥ 3) eller sökordssvar flyttas inte.
  const flytta = (e, sett) => {
    for (const c of kand.get(e)) {
      if (c.typ === tilld.get(e)?.typ || sett.has(c.typ)) continue;
      sett.add(c.typ);
      const l = lista2(c.typ);
      if (l.length < tak) { satt(e, c); return true; }
      for (const o of [...l]) if (tilld.get(o).v < 3 && flytta(o, sett)) { satt(e, c); return true; }
    }
    return false;
  };
  for (const e of E) if (!tilld.has(e)) flytta(e, new Set());
  _F = { tilld, tak, perTyp, E };
  return _F;
}
/** Statistik för granskning: antal sidor per meningstyp och sidor utan. */
export const forstaStatistik = () => { const F = forstaTilldelning(); return { tak: F.tak, sidor: F.E.length, utan: F.E.filter((e) => !F.tilld.has(e)).map((e) => e.href), perTyp: Object.fromEntries([...F.perTyp].map(([t, l]) => [t, l.length])) }; };
/** Sidans första mening ({typ, m}) eller null. */
export const forstaMening = (e) => (forstaSida(e) ? forstaTilldelning().tilld.get(e) ?? null : null);

/** Svaret högst upp: första meningen (namnet och det som sticker ut), drop-in som korta data, sedan högst två ovanliga fakta. */
export function enhetSvar(e, kommun, adress) {
  const F = TOPP_SKYDDAD.has(e.href) ? null : forstaMening(e);
  // Ingen meningstyp kvar under taket: adressraden som på live.
  const delar = [F ? F.m : adress ? `${adress}.` : null].filter(Boolean);
  // Telefonnumret står i ringknappen direkt under och i tabellen över telefontider.
  const DK = dropinKlass(e);
  if (F?.typ === "dropin") { /* drop-in-tiderna står redan i första meningen */ }
  else if (DK.vard.length) delar.push(`Drop-in: ${raderText(DK.vard)}.`);
  else if (DK.stangd) delar.push("Drop-in är tillfälligt stängd enligt 1177.");
  else if (DK.prov.length) delar.push(`Drop-in bara för provtagning: ${raderText(DK.prov)}.`);
  else if (DK.okand.length) delar.push(`1177 visar drop-in-tider utan angiven inriktning: ${raderText(DK.okand)}.`);
  else if (DK.blodtryck.length) delar.push(`Drop-in bara för blodtryckskontroll: ${raderText(DK.blodtryck)}.`);
  const om = oppetKommentarer(e);
  if (om.length) delar.push(`1177 om öppettiderna: ${raderText(om)}.`);
  // Samma fynd står inte två gånger (helgEnda/helg, npeTopp m.fl. har samma typ i båda listorna).
  const sammaFynd = { helgEnda: "helg" };
  const k = enhetKandidater(e, kommun).filter((x) => !F || (x.typ !== F.typ && x.typ !== sammaFynd[F.typ])).slice(0, 2).map((x) => x.m);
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
function inbjudna(hsa, svar) {
  // Incheckat utdrag (scripts/18-kort-utdrag.mjs), så att bygget utan data/raw ger samma sidor.
  const v = INB.inb[hsa];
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
    ytter: (() => { const p = R.rang.get(e), av = R.npeE.length, t = Math.ceil(av * 0.03); if (n.tillCi == null) return null; if (p <= t && n.till - n.tillCi > R.till) return "Topp 3 % i landet"; if (p > av - t && n.till + n.tillCi < R.till) return "Botten 3 % i landet"; return null; })(),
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
    kand.push({ typ: "helg", v: 5, m: `${h.length === 1 ? `Bara ${h[0].namn} har` : `${lista(h.slice(0, 3).map((e) => `${e.namn}${helgOm(e, "sat") || helgOm(e, "sun") ? ` (${helgOm(e, "sat") || helgOm(e, "sun")})` : ""}`))} har`} öppet på helgen${t1 ? `: ${t1}` : ""}.` });
  }
  const sena = T.filter((e) => (stanger(e) ?? 0) >= 19 * 60).sort((a, b) => stanger(b) - stanger(a));
  if (sena.length) kand.push({ typ: "sent", v: 3.5, m: `Längst öppet en vardag har ${sena[0].namn}, till klockan ${kl(stanger(sena[0]))}.` });
  const drop = E.filter((e) => e.extra?.dropin === true);
  if (n >= 3 && drop.length === n) kand.push({ typ: "allDrop", v: 3, m: `Samtliga ${n} tar emot patienter på drop-in, vilket är ovanligt: i hela landet gäller det ${Math.round(100 * R.E.filter((e) => e.extra?.dropin === true).length / R.E.length)} procent.` });
  else if (n >= 4 && drop.length === 1 && strikt(drop[0])) kand.push({ typ: "dropEnda", v: 2.8, m: `Vill du komma utan tidsbokning är ${drop[0].namn} det enda alternativet i kommunen.` });
  const KR = kommunRang();
  const p = KR.plats.get(k);
  if (p && p <= 8) kand.push({ typ: "npeHog", v: 4, m: `Patienterna här ger vårdcentralerna högt betyg för tillgänglighet: ${k.namn} hamnar på plats ${p} av ${KR.r.length} kommuner med minst tre vårdcentraler i enkäten (Nationell patientenkät ${D.npePeriod}).` });
  else if (p && p > KR.r.length - 8) kand.push({ typ: "npeLag", v: 3.4, m: `För tillgänglighet ligger ${k.namn} nära botten i Nationell patientenkät ${D.npePeriod}, på plats ${p} av ${KR.r.length} kommuner med minst tre vårdcentraler i enkäten.` });
  const ko = E.filter((e) => info(e).ko);
  if (ko.length) kand.push({ typ: "ko", v: 3.2, m: `${ko.length === 1 ? ko[0].namn : lista(ko.slice(0, 3).map((e) => e.namn))} ${ko.length === 1 ? "hade" : "hade alla"} kö för nya patienter vid senaste avläsningen av 1177.` });
  const priv = E.filter((e) => e.extra?.huvudman === "privat").length;
  if (n >= 5 && priv === n) kand.push({ typ: "allPriv", v: 2.5, m: `Alla ${n} drivs av privata vårdgivare på uppdrag av regionen; här finns ingen vårdcentral i regionens egen regi.` });
  if (n === 1 && E[0].lat != null) {
    const nara = R.E.filter((x) => x !== E[0] && x.lat != null).map((x) => ({ x, km: avstandKm(E[0], x) })).sort((a, b) => a.km - b.km)[0];
    if (nara && nara.km >= 20) kand.push({ typ: "ensamLangt", v: 3 + nara.km / 50, m: `Utanför kommunen är ${nara.x.namn} närmast, ${kmText(nara.km)} bort.` });
  }
  return kand.sort((a, b) => b.v - a.v);
}

// Första meningen på kommunsidan (granskning omgång 2): sökordet ("vårdcentral(er)" + kommunen) och antalet i samma
// mening som det som sticker ut, i stället för "I X finns N vårdcentraler" först (en meningstyp på 22 % av sidorna).
// Samma tak som på mottagningssidorna: högst 3 % av sidorna per meningstyp.
function kommunForstaKandidater(k) {
  const R = riket(), E = k.enheter, N = E.length, T = E.filter(harOppettider), ut = [];
  const add = (typ, v, m) => ut.push({ typ, v, m });
  const vc = N === 1 ? `den enda vårdcentralen i ${k.namn}` : `de ${N} vårdcentralerna i ${k.namn}`;
  const e0 = E[0], n0 = e0 ? kortNamn(e0) : null;
  const helgE = [...new Set([...T.filter((e) => helg(e, "sat")), ...T.filter((e) => helg(e, "sun"))])];
  if (helgE.length) {
    const h = helgE[0], hn = kortNamn(h);
    const t1 = [helg(h, "sat") && `lör ${helgTid(h, "sat")}`, helg(h, "sun") && `sön ${helgTid(h, "sun")}`].filter(Boolean).join(", ");
    add("helg", 5, N === 1 ? `${hn}, ${vc}, har öppet även på helgen: ${t1}.`
      : helgE.length === 1 ? `Bara ${hn} av ${vc} har öppet på helgen: ${t1}.`
      : `${helgE.length} av ${vc} har öppet på helgen, bland dem ${lista(helgE.slice(0, 3).map(kortNamn))}.`);
  }
  const sena = T.filter((e) => (stanger(e) ?? 0) >= 19 * 60).sort((a, b) => stanger(b) - stanger(a) || cmpS(a.namn, b.namn));
  if (sena.length) add("sent", 3.5, N === 1 ? `${kortNamn(sena[0])}, ${vc}, har öppet till klockan ${kl(stanger(sena[0]))} en vardag.` : `Längst öppet av ${vc} har ${kortNamn(sena[0])}, till klockan ${kl(stanger(sena[0]))} en vardag.`);
  else if (T.length >= 2) { const m = Math.max(...T.map(stanger)); add("ingenSen", 0.7, `Ingen av ${vc} har öppet efter klockan ${kl(m)} en vardag.`); }
  const drop = E.filter((e) => e.extra?.dropin === true);
  if (N >= 3 && drop.length === N) add("allDrop", 3, `Alla ${N} vårdcentraler i ${k.namn} tar emot på drop-in, något bara ${Math.round(100 * R.E.filter((e) => e.extra?.dropin === true).length / R.E.length)} procent av landets vårdcentraler gör.`);
  else if (N >= 4 && drop.length === 1 && strikt(drop[0])) add("dropEnda", 2.8, `Utan tidsbokning kan du bara gå till ${kortNamn(drop[0])} av ${vc}.`);
  else if (N >= 2 && drop.filter(strikt).length > 0 && drop.length < N) add("dropAndel", 0.55, `${drop.filter(strikt).length} av ${vc} har drop-in till läkare eller sjuksköterska enligt 1177.`);
  const KR = kommunRang(), p = KR.plats.get(k);
  if (p && p <= 8) add("npeHog", 4, `Vårdcentralerna i ${k.namn} får högt betyg för tillgänglighet: plats ${p} av ${KR.r.length} kommuner i Nationell patientenkät ${D.npePeriod}.`);
  else if (p && p > KR.r.length - 8) add("npeLag", 3.4, `För tillgänglighet hamnar vårdcentralerna i ${k.namn} nära botten, på plats ${p} av ${KR.r.length} kommuner i Nationell patientenkät ${D.npePeriod}.`);
  const nE = E.filter((e) => npe(e)).sort((a, b) => npe(b).till - npe(a).till || cmpS(a.namn, b.namn));
  if (nE.length >= 2) add("npeBast", 0.45, `Högst betyg för tillgänglighet bland vårdcentralerna i ${k.namn} får ${kortNamn(nE[0])}, ${komma(npe(nE[0]).till)} av 100 i Nationell patientenkät ${D.npePeriod}.`);
  const ko = E.filter((e) => info(e).ko);
  if (ko.length) add("ko", 3.2, N === 1 ? `${n0}, ${vc}, hade kö för nya patienter vid senaste avläsningen av 1177.` : `${lista(ko.slice(0, 3).map(kortNamn))} av ${vc} hade kö för nya patienter vid senaste avläsningen av 1177.`);
  const priv = E.filter((e) => e.extra?.huvudman === "privat").length;
  const region = E.find(regionDriven)?.kedja ?? "regionen";
  if (N >= 5 && priv === N) add("allPriv", 2.5, `Alla ${N} vårdcentraler i ${k.namn} drivs av privata vårdgivare på uppdrag av regionen.`);
  else if (N >= 3 && priv === 0 && E.every(regionDriven)) add("allRegion", 0.9, `Alla ${N} vårdcentraler i ${k.namn} drivs av ${region} i egen regi.`);
  else if (N >= 2 && priv > 0 && priv < N) add("privAndel", 0.6, `${priv} av ${vc} drivs privat, resten av ${region}.`);
  const kedjor = new Map(); for (const e of E) if (e.kedja && !regionDriven(e)) kedjor.set(e.kedja, (kedjor.get(e.kedja) ?? 0) + 1);
  const [kd, kc] = [...kedjor].sort((a, b) => b[1] - a[1] || cmpS(a[0], b[0]))[0] ?? [];
  if (N >= 3 && kc >= 2 && kc * 2 >= N) add("kedja", 0.8, `${kd} driver ${kc} av ${vc}.`);
  if (N === 1 && e0?.lat != null) {
    const nara = R.E.filter((x) => x !== e0 && x.lat != null).map((x) => ({ x, km: avstandKm(e0, x) })).sort((a, b) => a.km - b.km)[0];
    if (nara && nara.km >= 20) add("ensamLangt", 3 + nara.km / 50, `${n0} är ${vc}, och närmast utanför kommunen ligger ${kortNamn(nara.x)}, ${kmText(nara.km)} bort.`);
    else add("ensam", 0.3, `${n0}${e0.gatuadress ? ` på ${e0.gatuadress}` : ""} är ${vc}.`);
    if (harOppettider(e0)) add("ensamTider", 0.25, `${n0}, ${vc}, har öppet ${oppetText(e0.oppettider)}.`);
    const t0 = telefoner(e0)[0];
    if (t0) add("ensamTel", 0.2, `Den enda vårdcentralen i ${k.namn} är ${n0}, som har telefon ${t0.nummer}.`);
    if (e0.kedja) add("ensamDrift", 0.22, `${e0.kedja} driver ${vc}, ${n0}.`);
  }
  const forsta = T.filter((e) => oppnar(e) != null).sort((a, b) => oppnar(a) - oppnar(b) || cmpS(a.namn, b.namn));
  if (N >= 2 && forsta.length >= 2 && oppnar(forsta[0]) <= 7.5 * 60 && oppnar(forsta[0]) < oppnar(forsta[1])) add("tidigast", 0.9, `Tidigast av vårdcentralerna i ${k.namn} öppnar ${kortNamn(forsta[0])}, klockan ${kl(oppnar(forsta[0]))}.`);
  const b = E.filter((e) => etjanst(e)?.boka === "direkt").length;
  if (N >= 2 && b > 0) add("boka", 0.5, `Tid direkt i 1177:s e-tjänst kan du boka hos ${b} av ${vc}.`);
  const orter = [...new Set(E.map((e) => e.ort).filter(Boolean))].sort(cmpS);
  if (N >= 3 && orter.length >= 3) add("orter", 0.6, `${vc[0].toUpperCase()}${vc.slice(1)} ligger på ${orter.length} orter: ${lista(orter.length > 4 ? [...orter.slice(0, 4), "fler"] : orter)}.`);
  const egen = kommunExtra(k).jour[0];
  if (egen && !E.some((e) => e.namn === egen.namn)) add("jourEgen", 1.2, `Förutom ${N === 1 ? "sin vårdcentral" : `sina ${N} vårdcentraler`} har ${k.namn} ${egen.narakut ? "närakut" : "jour"} på ${egen.namn}.`);
  const X = kommunExtra(k), nb = (X.bvc ?? []).length, nm = (X.mvc ?? []).length;
  if (nb + nm > 0) add("bvcAntal", 0.4, `Utöver ${N === 1 ? "vårdcentralen" : `de ${N} vårdcentralerna`} i ${k.namn} listar 1177 ${nb === 1 ? "en barnavårdscentral" : `${nb} barnavårdscentraler`} och ${nm === 1 ? "en barnmorskemottagning" : `${nm} barnmorskemottagningar`}.`);
  if (k.folk && N >= 2) add("tathet", 0.2, `${k.namn} har ${N} vårdcentraler på ${talText(k.folk)} invånare, en per ${talText(Math.round(k.folk / N))}.`);
  return ut.sort((a, b) => b.v - a.v || cmpS(a.typ, b.typ));
}
const kommunForstaSida = (k) => !last(k) && !TOPP_SKYDDAD.has(k.href) && !TEST_KOMMUNER.has(k.slug);
let _KF;
function kommunTilldelning() {
  if (_KF) return _KF;
  const alla = kat().enheter.filter((e) => e.egenSida && !e.sammanslagen);
  const tak = Math.max(1, Math.floor(0.03 * (alla.length + kat().kommuner.length)));
  const K = kat().kommuner.filter(kommunForstaSida).sort((a, b) => cmpS(a.href, b.href));
  const kand = new Map(K.map((k) => [k, kommunForstaKandidater(k)]));
  const tilld = new Map(), perTyp = new Map();
  const l2 = (t) => (perTyp.has(t) ? perTyp.get(t) : perTyp.set(t, []).get(t));
  const satt = (k, c) => { const f = tilld.get(k); if (f) { const l = l2(f.typ); l.splice(l.indexOf(k), 1); } tilld.set(k, c); l2(c.typ).push(k); };
  for (const { k, c } of K.flatMap((k) => kand.get(k).map((c) => ({ k, c }))).sort((a, b) => b.c.v + visnBonus(b.k) - a.c.v - visnBonus(a.k) || cmpS(a.k.href, b.k.href) || cmpS(a.c.typ, b.c.typ))) if (!tilld.has(k) && l2(c.typ).length < tak) satt(k, c);
  const flytta = (k, sett) => {
    for (const c of kand.get(k)) {
      if (c.typ === tilld.get(k)?.typ || sett.has(c.typ)) continue;
      sett.add(c.typ);
      const l = l2(c.typ);
      if (l.length < tak) { satt(k, c); return true; }
      for (const o of [...l]) if (tilld.get(o).v < 3 && flytta(o, sett)) { satt(k, c); return true; }
    }
    return false;
  };
  for (const k of K) if (!tilld.has(k)) flytta(k, new Set());
  _KF = { tilld, tak, perTyp, K };
  return _KF;
}
export const kommunForstaStatistik = () => { const F = kommunTilldelning(); return { tak: F.tak, sidor: F.K.length, utan: F.K.filter((k) => !F.tilld.has(k)).map((k) => k.href), perTyp: Object.fromEntries([...F.perTyp].map(([t, l]) => [t, l.length])) }; };

/** Svaret högst upp på kommunsidan: första meningen med sökordet och fyndet, sedan högst två ovanliga fakta. */
export function kommunSvar(k) {
  const F = kommunForstaSida(k) ? kommunTilldelning().tilld.get(k) ?? null : null;
  const k2 = kommunKandidater(k).filter((x) => !F || x.typ !== F.typ).slice(0, 2).map((x) => x.m);
  if (F) return [F.m, ...k2].join(" ");
  if (k2.length) return k2.join(" ");
  const egen = kommunExtra(k).jour[0];
  // Inget sticker ut: korta fakta i stället för en tom ruta (granskning 2026-12-08). Namnen står i listan under,
  // så här står bara antal, drop-in (bara när det finns) och jour, formulerat efter vad kommunen faktiskt har.
  const E = k.enheter, n = E.length;
  const drop = E.filter(strikt).length, okand = E.filter((e) => e.extra?.dropin_okand).length;
  const j = egen ? null : jourKommun(k); // samma punkt och register som korten (granskningen 2026-12-17)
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
  const j = egen ? null : jourKommun(k); // samma punkt och register som korten (granskningen 2026-12-17)
  return [
    drop ? `${drop} med drop-in.` : null,
    helgE.length ? `Helgöppet: ${helgE[0].namn}${helgOm(helgE[0], "sat") || helgOm(helgE[0], "sun") ? ` (${helgOm(helgE[0], "sat") || helgOm(helgE[0], "sun")})` : ""}.` : null,
    egen ? `Jour i kommunen: ${egen.namn}.` : j ? `Närmaste jour: ${j.namn}, ${j.km}.` : null,
    "Telefon och tider för varje mottagning.",
  ].filter(Boolean);
}

export const npeAv = info;
export { talText };
