// Frågor längst ned på enhets- och kommunsidor (2026-12-10). Förut stod "Vilken adress har X?" på 43 % och
// "Hur många bibliotek har X?" på 32 % av sajtens sidor – samma fråga som upprepade uppgifter ovanför.
// Nu räknas kandidatfrågor fram för hela sajten (mönster: djup.js och brevladornas postombud/oppet.tsx). Varje
// frågetyp står bara på de sidor där uppgiften sticker ut mest, högst cirka 3 % av sidorna av samma slag, och en sida
// får högst två frågor. Sidor utan någon fråga får ingen Vanliga frågor-ruta alls. Inga sidor får frågor som inte
// hade en ruta förut (enhetssidor med gatuadress och kommunsidor hade det alla).
import { DAGAR, tolkaIntervall, oppetHelg, dagText, avstandKm, talText } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";
import { fullVecka, senast, klock, narhetFor, hallTyp, huvudbiblioteket, avst, tatortFor } from "./djup.js";
import { kbRad, AR } from "./kb.js";

const NAMN = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar", sat: "lördagar", sun: "söndagar" };
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const md = (f) => (/^\d{2}-\d{2}$/.test(f) ? `${+f.slice(3)} ${MAN[+f.slice(0, 2) - 1]}` : f);
const lista = (x) => (x.length <= 1 ? x.join("") : `${x.slice(0, -1).join(", ")} och ${x.at(-1)}`);
const iv = (e, d) => tolkaIntervall(e.oppettider?.[d]);
const tid = (v) => dagText(v).replace(/^0(\d)/, "$1").replace(/–0(\d)/g, "–$1");
const SIDOR = KAT.enheter.filter((e) => e.egenSida && e.gatuadress);
const TAK_E = Math.max(3, Math.floor(SIDOR.length * 0.03));
const TAK_K = Math.max(3, Math.floor(KAT.kommuner.length * 0.03));
const kommunAv = (e) => KAT.kommuner.find((k) => k.slug === e.kommunSlug);
const lanAv = (k) => KAT.lan.find((l) => l.slug === k.lanSlug);

// ---- Enhetssidor ------------------------------------------------------------------------------------------------
// v = hur mycket uppgiften sticker ut; högst v väljs. Svaren innehåller bara uppgifter som finns i sajtens data.
const ENHET = {
  // Söndagsöppet där få i länet har det.
  sondag: (e) => {
    if (oppetHelg(e, "sun") !== true || e.extra?.tillfalligt_stangt) return null;
    const l = lanAv(kommunAv(e));
    const iLanet = l ? l.kommuner.flatMap((k) => k.enheter).filter((x) => oppetHelg(x, "sun") === true).length : 0;
    return { v: 1 / Math.max(1, iLanet), fraga: `Har ${e.namn} öppet på söndagar?`,
      svar: `Ja, ordinarie söndagstid är ${tid(e.oppettider.sun)}.${l && iLanet <= 3 ? ` ${iLanet === 1 ? "Det är det enda biblioteket" : `Det är ett av ${iLanet} bibliotek`} i ${l.namn} med söndagsöppet i våra uppgifter.` : ""}` };
  },
  // Sena kvällar.
  sent: (e) => {
    if (!fullVecka(e)) return null;
    const s = senast(e);
    if (s < 20 * 60) return null;
    const dagar = DAGAR.filter((d) => (iv(e, d) ?? []).some(([, b]) => b === s));
    return { v: s, fraga: `Hur sent har ${e.namn} öppet?`, svar: `Som längst till ${klock(s)}, på ${lista(dagar.map((d) => NAMN[d]))}.` };
  },
  // Meröppet med tider i text.
  meroppet: (e) => {
    const t = e.extra?.meroppet === true && typeof e.extra.meroppet_tider === "string" ? e.extra.meroppet_tider : null;
    if (!t) return null;
    const k = kommunAv(e);
    const andra = k.enheter.filter((x) => x !== e && x.extra?.meroppet === true).length;
    return { v: 1 / (1 + andra) + t.length / 1000, fraga: `När är det meröppet på ${e.namn}?`,
      svar: `${t.replace(/\.$/, "")}.${andra === 0 && k.enheter.length > 1 ? ` Det är det enda biblioteket i ${k.namn} med meröppet i våra uppgifter.` : ""}` };
  },
  // Hållplats precis utanför.
  hallplats: (e) => {
    const h = (narhetFor(e).hall ?? [])[0];
    if (!h || h.m > 120) return null;
    return { v: 1000 - h.m, fraga: `Vilken hållplats ligger närmast ${e.namn}?`, svar: `${h.namn} (${hallTyp(h.typ)}), ungefär ${h.m} meter bort enligt OpenStreetMap.` };
  },
  // Filial långt från huvudbiblioteket.
  avstand: (e) => {
    const k = kommunAv(e);
    const hb = huvudbiblioteket(k);
    if (!hb || hb === e || e.lat == null || hb.lat == null) return null;
    const km = avstandKm(e, hb);
    if (km < 15) return null;
    return { v: km, fraga: `Hur långt är det från ${e.namn} till huvudbiblioteket?`, svar: `${hb.namn} ligger ${avst(km)} bort fågelvägen.` };
  },
  // Kombinerat folk- och skolbibliotek med känd skola.
  skola: (e) => {
    const kb = narhetFor(e).kb ?? {};
    if (!kb.skol || !kb.skola) return null;
    const t = tatortFor(e);
    return { v: t ? 1e6 - t.bef : 1e6, fraga: `Är ${e.namn} också ett skolbibliotek?`, svar: `Ja, det är ett kombinerat folk- och skolbibliotek tillsammans med ${kb.skola}, enligt KB.` };
  },
  // Andra säsongstider (sommar/vinter) med period.
  sasong: (e) => {
    const x = e.extra ?? {};
    const s = x.oppettider_sasong === "vinter" ? x.oppettider_sommar : null;
    if (!s?.tider || !/^\d{2}-\d{2}$/.test(s.fran ?? "") || !/^\d{2}-\d{2}$/.test(s.till ?? "")) return null;
    const stangt = DAGAR.filter((d) => tolkaIntervall(s.tider[d])?.length === 0).length;
    return { v: stangt, fraga: `Har ${e.namn} andra tider på sommaren?`, svar: `Ja, enligt OpenStreetMap gäller sommartider från ${md(s.fran)} till ${md(s.till)}${stangt ? `, med ${stangt === 7 ? "stängt hela veckan" : `stängt ${stangt} ${stangt === 1 ? "dag" : "dagar"} i veckan`}` : ""}.` };
  },
};

// ---- Kommunsidor --------------------------------------------------------------------------------------------------
const KOMMUN = {
  // Antalet: bara de största biblioteksnäten.
  antal: (k) => (k.enheter.length >= 10 ? { v: k.enheter.length, fraga: `Hur många bibliotek har ${k.namn}?`,
    svar: `${k.enheter.length} folkbibliotek i KB:s biblioteksdatabas${(() => { const o = new Set(k.enheter.map((e) => e.ort).filter(Boolean)); return o.size > 1 ? `, på ${o.size} orter` : ""; })()}.` } : null),
  // Ett enda bibliotek med söndagsöppet bland flera.
  sondag: (k) => {
    if (k.enheter.length < 3 || k.enheter.some((x) => oppetHelg(x, "sun") === null)) return null;
    const s = k.enheter.filter((x) => oppetHelg(x, "sun") === true);
    if (s.length !== 1) return null;
    return { v: k.enheter.length, fraga: `Vilket bibliotek i ${k.namn} har öppet på söndagar?`, svar: `Bara ${s[0].namn}, ${tid(s[0].oppettider.sun)}.` };
  },
  // Senast öppet i kommunen.
  sent: (k) => {
    const t = k.enheter.filter(fullVecka);
    if (t.length < 3) return null;
    const max = Math.max(...t.map(senast));
    if (max < 20 * 60) return null;
    const vilka = t.filter((e) => senast(e) === max).map((e) => e.namn);
    return { v: max + t.length / 100, fraga: `Vilket bibliotek i ${k.namn} stänger senast?`, svar: `${lista(vilka)}, som har öppet till ${klock(max)}.` };
  },
  // Bokbuss enligt KB.
  bokbuss: (k) => {
    const r = kbRad(k.namn);
    if (!r?.bokbussar || !r.bokbusshallplatser) return null;
    return { v: r.bokbusshallplatser, fraga: `Har ${k.namn} bokbuss?`, svar: `Ja, ${r.bokbussar === 1 ? "en bokbuss" : `${r.bokbussar} bokbussar`} med ${talText(r.bokbusshallplatser)} hållplatser enligt KB:s statistik för ${AR}.` };
  },
  // Obemannade utlåningsställen enligt KB.
  utlaning: (k) => {
    const r = kbRad(k.namn);
    if (!r?.obemannade) return null;
    return { v: r.obemannade, fraga: `Finns det fler ställen att låna böcker i ${k.namn}?`, svar: `Utöver biblioteken redovisar kommunen ${talText(r.obemannade)} obemannade utlåningsställen till KB för ${AR}.` };
  },
  // Flera bibliotek med meröppet.
  meroppet: (k) => {
    const m = k.enheter.filter((e) => e.extra?.meroppet === true);
    if (m.length < 3) return null;
    return { v: m.length, fraga: `Vilka bibliotek i ${k.namn} har meröppet?`, svar: `${lista(m.map((e) => e.namn))}.` };
  },
};

const valj = (typer, sidor, tak) => {
  const ut = new Map();
  for (const [typ, f] of Object.entries(typer)) {
    const kand = sidor.map((s) => ({ s, x: f(s) })).filter((y) => y.x).sort((a, b) => b.x.v - a.x.v).slice(0, tak);
    kand.forEach(({ s, x }, i) => (ut.get(s.href) ?? ut.set(s.href, []).get(s.href)).push({ typ, r: i / kand.length, fraga: x.fraga, svar: x.svar }));
  }
  return ut;
};
const VAL_E = valj(ENHET, SIDOR, TAK_E);
const VAL_K = valj(KOMMUN, KAT.kommuner, TAK_K);
const topp2 = (v) => (v ?? []).sort((a, b) => a.r - b.r).slice(0, 2).map(({ fraga, svar }) => ({ fraga, svar }));

// Sidor utan koordinater har varken närhetslistor eller läge (11 av 581, under 2 %). Där står adressfrågan kvar om
// ingen annan fråga valts, så att de redan mycket korta sidorna inte blir kortare.
const UTAN_LAGE = new Set(SIDOR.filter((e) => e.lat == null && !VAL_E.has(e.href)).map((e) => e.href));
if (UTAN_LAGE.size > TAK_E) throw new Error(`[fragor] adressfrågan som reserv på ${UTAN_LAGE.size} sidor, tak ${TAK_E}`);
// 2026-12-11 (granskning): sidor som inte hade någon frågeruta (och därmed inget FAQPage-schema) live får ingen nu
// heller – ny FAQPage är förbjuden. Frågan står inte på någon annan sida i stället.
const UTAN_FAQ_LIVE = new Set(["/malmo/malmo-stadsbibliotek/", "/oxelosund/oxelosunds-bibliotek/"]);
/** Frågor för en enhetssida (0–2). */
export const enhetFragor = (e) => UTAN_FAQ_LIVE.has(e.href) ? [] : (UTAN_LAGE.has(e.href)
  ? [{ fraga: `Vilken adress har ${e.namn}?`, svar: `${e.gatuadress}${e.ort ? `, ${e.ort}` : ""}.` }]
  : topp2(VAL_E.get(e.href)));
/** Frågor för en kommunsida (0–2). */
export const kommunFragor = (k) => topp2(VAL_K.get(k.href));
