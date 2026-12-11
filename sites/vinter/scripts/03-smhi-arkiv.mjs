// Kvalitetskontrollerad historik (SMHI "corrected-archive") per aktiv station → snöstatistik.
// Arkivet uppdateras några gånger per år, så statistiken räknas om högst var 30:e dag per station.
// Bara den beräknade statistiken sparas (inte rådata).
// Utdata: data/raw/smhi-statistik/<id>.json
import path from "node:path";
import { RAW, hamta, lasJson, skrivJson, alderTimmar, log } from "./lib.mjs";

const MAPP = path.join(RAW, "smhi-statistik");
const { stationer } = lasJson(path.join(RAW, "smhi-stationer.json"));
const maxAlderDygn = Number(process.env.MAX_ALDER_DYGN ?? 30);
const NU = new Date();
// Referensperiod: de senaste 30 hela vintersäsongerna (säsong = 1 aug–31 jul).
const SISTA_SASONG = NU.getUTCMonth() >= 7 ? NU.getUTCFullYear() - 1 : NU.getUTCFullYear() - 2; // startår för senaste hela säsong
const FORSTA_SASONG = SISTA_SASONG - 29;

/** Läs SMHI-CSV: rader "YYYY-MM-DD;06:00:00;0.33;G". */
function lasCsv(txt) {
  const ut = new Map();
  for (const rad of txt.split(/\r?\n/)) {
    const m = /^(\d{4}-\d{2}-\d{2});[^;]*;(-?\d+(?:\.\d+)?);([A-Z])/.exec(rad);
    if (m) ut.set(m[1], Number(m[2]));
  }
  return ut;
}

/** Dag i säsongen: 1 aug = 0. */
function sasongsdag(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const start = Date.UTC(m >= 8 ? y : y - 1, 7, 1);
  return Math.round((Date.UTC(y, m - 1, d) - start) / 864e5);
}
const sasongAv = (iso) => { const [y, m] = iso.split("-").map(Number); return m >= 8 ? y : y - 1; };
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

/** Mått ur hela arkivet (2026-12-11): största ökningen av snödjupet på ett dygn, längsta obrutna snötäcke och
 *  snödagar per decennium. Bara dagar i följd räknas (en lucka bryter), och en ökning räknas bara om snön ligger kvar
 *  dagen efter (minst 70 % av djupet) och är högst 100 cm – annars är det troligen ett felvärde. */
export function arkivmatt(serie) {
  const d = [...serie.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const dag = (iso) => Date.parse(iso) / 864e5;
  let okning = null, tacke = null, lopp = null;
  const okningPerVinter = new Map(), tackePerVinter = new Map();
  const vinter = new Map(); // säsong -> { vinterdagar, mandagar, snodagar }
  for (let i = 0; i < d.length; i++) {
    const [iso, v] = d[i], s = sasongAv(iso), man = Number(iso.slice(5, 7)) - 1;
    let w = vinter.get(s); if (!w) vinter.set(s, (w = { vinterdagar: 0, mandagar: Array(12).fill(0), snodagar: 0 }));
    w.mandagar[man]++; if (man >= 9 || man <= 3) w.vinterdagar++; if (v >= 0.01) w.snodagar++;
    const foreg = d[i - 1], nasta = d[i + 1];
    const iFoljd = foreg && dag(iso) - dag(foreg[0]) === 1;
    if (iFoljd) {
      const o = v - foreg[1];
      const haller = nasta && dag(nasta[0]) - dag(iso) === 1 && nasta[1] >= 0.7 * v;
      if (o >= 0.01 && o <= 1.0 && haller) {
        if (!okning || o > okning.m) okning = { m: o, datum: iso };
        if (!okningPerVinter.has(s) || o > okningPerVinter.get(s)) okningPerVinter.set(s, o);
      }
    }
    if (v >= 0.01) {
      if (lopp && iFoljd && foreg[1] >= 0.01) { lopp.dagar++; lopp.till = iso; }
      else lopp = { dagar: 1, fran: iso, till: iso, s };
      if (!tacke || lopp.dagar > tacke.dagar) tacke = { ...lopp };
      if ((tackePerVinter.get(lopp.s) ?? 0) < lopp.dagar) tackePerVinter.set(lopp.s, lopp.dagar);
    } else lopp = null;
  }
  // Samma täckningskrav som statistiken: 170 vinterdagar och 20 dagar i var och en av dec–mars.
  const goda = [...vinter.entries()].filter(([, w]) => w.vinterdagar >= 170 && [11, 0, 1, 2].every((m) => w.mandagar[m] >= 20));
  const perDec = new Map();
  for (const [s, w] of goda) { const dc = Math.floor(s / 10) * 10; if (!perDec.has(dc)) perDec.set(dc, []); perDec.get(dc).push(w.snodagar); }
  const godaS = goda.map(([s]) => s);
  const medOkning = godaS.map((s) => okningPerVinter.get(s)).filter((x) => x != null);
  const medTacke = godaS.map((s) => tackePerVinter.get(s) ?? 0);
  return {
    storstaOkning: okning ? { cm: Math.round(okning.m * 100), datum: okning.datum } : null,
    okningMedianCm: medOkning.length >= 5 ? Math.round(median(medOkning) * 100) : null,
    langstaTacke: tacke ? { dagar: tacke.dagar, fran: tacke.fran, till: tacke.till } : null,
    tackeMedianDagar: medTacke.length >= 5 ? Math.round(median(medTacke)) : null,
    vintrarArkiv: goda.length,
    decennier: [...perDec.entries()].filter(([, a]) => a.length >= 5).sort((a, b) => a[0] - b[0])
      .map(([dc, a]) => ({ dec: dc, vintrar: a.length, snodagar: Math.round(median(a)) })),
  };
}

export function statistik(serie) {
  const perManad = Array.from({ length: 12 }, () => ({ dagar: 0, snodagar: 0, djup: [] }));
  // Halvmånader (0 = 1–15 jan, 1 = 16–31 jan …): andel dagar med snö och mediandjup alla dagar.
  const halv = Array.from({ length: 24 }, () => ({ dagar: 0, sno: 0, djup: [] }));
  // Topp 5 snödjup i hela arkivet, högst ett per vinter.
  const maxPerSasong = new Map();
  const sasonger = new Map();
  let rekord = null;
  for (const [iso, v] of serie) {
    const s = sasongAv(iso);
    if (!rekord || v > rekord.m) rekord = { m: v, datum: iso };
    { const sa = sasongAv(iso); const x = maxPerSasong.get(sa); if (!x || v > x.m) maxPerSasong.set(sa, { m: v, datum: iso }); }
    if (s < FORSTA_SASONG || s > SISTA_SASONG) continue;
    const man = Number(iso.slice(5, 7)) - 1;
    let ss = sasonger.get(s);
    if (!ss) sasonger.set(s, (ss = { dagar: 0, vinterdagar: 0, snodagar: 0, forsta: null, sista: null, forstaIso: null, sistaIso: null, max: 0, maxIso: null, jul: null, punkter: {}, mandagar: Array(12).fill(0), varden: [], d10: 0, d25: 0, d50: 0, f10: null, f10Iso: null }));
    const hb = man * 2 + (Number(iso.slice(8, 10)) > 15 ? 1 : 0);
    ss.varden.push([man, hb, v]);
    ss.dagar++;
    ss.mandagar[man]++;
    if (man >= 9 || man <= 3) ss.vinterdagar++;
    if (v >= 0.01) {
      ss.snodagar++;
      const sd = sasongsdag(iso);
      if (ss.forsta == null || sd < ss.forsta) { ss.forsta = sd; ss.forstaIso = iso; }
      if (ss.sista == null || sd > ss.sista) { ss.sista = sd; ss.sistaIso = iso; }
    }
    if (v > ss.max) { ss.max = v; ss.maxIso = iso; }
    // Dagar med minst 10, 25 och 50 cm, och första morgonen med minst 10 cm (för tabellerna om djup snö).
    if (v >= 0.095) { ss.d10++; const sd = sasongsdag(iso); if (ss.f10 == null || sd < ss.f10) { ss.f10 = sd; ss.f10Iso = iso; } }
    if (v >= 0.245) ss.d25++;
    if (v >= 0.495) ss.d50++;
    if (iso.endsWith("-12-24")) ss.jul = v;
    // Snödjupet den 1:a och 15:e i varje vintermånad (oktober–maj), för tabellen vinter för vinter.
    if ((iso.endsWith("-01") || iso.endsWith("-15")) && (man >= 9 || man <= 4)) ss.punkter[iso.slice(5)] = Math.round(v * 100);
  }
  // Bara säsonger med god täckning räknas: minst 170 av vinterns 212 dagar (oktober–april) mätta OCH minst 20 mätta dagar
  // i var och en av december, januari, februari och mars (annars blir en vinter utan midvintermätningar en "snöfri" vinter).
  // Många fjäll- och manuella stationer mäter bara under snösäsongen, så sommardagarna krävs inte.
  const goda = [...sasonger.entries()].filter(([, s]) => s.vinterdagar >= 170 && [11, 0, 1, 2].every((m) => s.mandagar[m] >= 20));
  // Månads- och halvmånadsnormaler räknas bara på de goda vintrarna.
  for (const [, s] of goda) for (const [man, hb, v] of s.varden) {
    const pm = perManad[man]; pm.dagar++; if (v >= 0.01) { pm.snodagar++; pm.djup.push(v); }
    halv[hb].dagar++; halv[hb].djup.push(v); if (v >= 0.01) halv[hb].sno++;
  }
  const medSno = goda.filter(([, s]) => s.forsta != null);
  const typiskDag = medSno.length >= Math.max(3, goda.length / 2);
  const julAr = goda.filter(([, s]) => s.jul != null);
  const med10 = goda.filter(([, s]) => s.f10 != null);
  return {
    period: [FORSTA_SASONG, SISTA_SASONG + 1],
    antalSasonger: goda.length,
    manad: perManad.map((pm) => pm.dagar >= 60 ? {
      andelSno: Math.round((pm.snodagar / pm.dagar) * 100),
      medianDjupCm: pm.djup.length ? Math.round(median(pm.djup) * 100) : 0,
      dagar: pm.dagar,
    } : null),
    snodagarPerSasong: goda.length ? Math.round(median(goda.map(([, s]) => s.snodagar))) : null,
    forstaSnodag: typiskDag ? median(goda.map(([, s]) => s.forsta).filter((x) => x != null)) : null,
    sistaSnodag: typiskDag ? median(goda.map(([, s]) => s.sista).filter((x) => x != null)) : null,
    medianMaxCm: goda.length ? Math.round(median(goda.map(([, s]) => s.max)) * 100) : null,
    dagar10: goda.length ? Math.round(median(goda.map(([, s]) => s.d10))) : null,
    dagar25: goda.length ? Math.round(median(goda.map(([, s]) => s.d25))) : null,
    dagar50: goda.length ? Math.round(median(goda.map(([, s]) => s.d50))) : null,
    // Typiskt datum för första morgonen med minst 10 cm: bara om minst hälften av vintrarna nådde 10 cm.
    forsta10Dag: med10.length >= Math.max(3, goda.length / 2) ? median(med10.map(([, s]) => s.f10)) : null,
    vintrar10: med10.length,
    vitJul: julAr.length >= 10 ? { andel: Math.round((julAr.filter(([, s]) => s.jul >= 0.01).length / julAr.length) * 100), ar: julAr.length,
      senaste: julAr.sort((a, b) => b[0] - a[0]).slice(0, 10).map(([s, x]) => [s, Math.round(x.jul * 100)]) } : null,
    rekord: rekord ? { cm: Math.round(rekord.m * 100), datum: rekord.datum } : null,
    sasonger: goda.sort((a, b) => b[0] - a[0]).map(([s, x]) => ({ s, dagar: x.dagar, snodagar: x.snodagar, maxCm: Math.round(x.max * 100), maxDatum: x.maxIso, forsta: x.forstaIso, sista: x.sistaIso, julCm: x.jul == null ? null : Math.round(x.jul * 100), p: x.punkter, d10: x.d10, d25: x.d25, d50: x.d50, f10: x.f10Iso })),
    halvmanad: halv.map((h) => h.dagar >= 60 ? { andelSno: Math.round((h.sno / h.dagar) * 100), medianCm: Math.round(median(h.djup) * 100), p90Cm: Math.round([...h.djup].sort((a, b) => a - b)[Math.floor(h.djup.length * 0.9)] * 100), dagar: h.dagar } : null),
    toppArkiv: [...maxPerSasong.values()].sort((a, b) => b.m - a.m).slice(0, 5).map((x) => ({ cm: Math.round(x.m * 100), datum: x.datum })),
    sasongerArkiv: maxPerSasong.size,
    ...arkivmatt(serie),
  };
}

let hamtade = 0, fel = 0;
for (const s of stationer) {
  const fil = path.join(MAPP, `${s.id}.json`);
  // Sparad statistik från före 2026-12-09 saknar dagar10 m.fl. och räknas om en gång.
  // Sparad statistik från före 2026-12-11 saknar arkivmåtten (storstaOkning m.fl.) och räknas om en gång.
  if (alderTimmar(fil) < maxAlderDygn * 24 && "dagar10" in (lasJson(fil) ?? {}) && "storstaOkning" in (lasJson(fil) ?? {})) continue;
  try {
    const txt = await hamta(`https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/8/station/${s.id}/period/corrected-archive/data.csv`, { text: true });
    const serie = txt ? lasCsv(txt) : new Map();
    skrivJson(fil, { id: s.id, hamtad: new Date().toISOString(), arkivFran: [...serie.keys()][0] ?? null, arkivTill: [...serie.keys()].at(-1) ?? null, ...statistik(serie) });
    hamtade++;
    if (hamtade % 25 === 0) log(`${hamtade} stationer`);
  } catch (e) {
    fel++;
    log(`fel ${s.id} ${s.namn}: ${e.message}`);
  }
}
log(`klart: ${hamtade} beräknade, ${fel} fel (period ${FORSTA_SASONG}/${FORSTA_SASONG + 1}–${SISTA_SASONG}/${SISTA_SASONG + 1})`);
