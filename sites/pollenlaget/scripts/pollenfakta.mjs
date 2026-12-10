// Räknar fram ortsfakta ur Naturhistoriska riksmuseets uppmätta dygnsvärden (samma råsvar som pollenkalendern,
// sites/api-data/data/raw/pollen-count/<år>.json, som hämtades en gång via det öppna API:t och cachas lokalt).
// Hämtar inget från nätet. Skriver bara aggregatet till src/data/pollenfakta.json, så att bygget i CI inte behöver råfilerna.
//
// Körning (från natverk-roten): node sites/pollenlaget/scripts/pollenfakta.mjs
// Licens: uppmätta halter är CC BY-SA 4.0. Aggregatet är ett bearbetat verk och sprids under samma licens.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HAR = dirname(fileURLToPath(import.meta.url));
const DATA = join(HAR, "..", "..", "api-data", "data");
const regioner = JSON.parse(readFileSync(join(DATA, "pollen-regioner.json"), "utf8")).filter((r) => !r.hela_landet);
const { typer } = JSON.parse(readFileSync(join(DATA, "pollen-typer.json"), "utf8"));
// Pollenslag som räknas som allergiframkallande: allt med prognos utom gran och tall (sprider mycket pollen men ger sällan besvär).
const ALLERGI = typer.filter((t) => t.har_prognoser && !["gran", "tall"].includes(t.slug));
const typAvId = new Map(typer.map((t) => [t.id, t]));
const regAvId = new Map(regioner.map((r) => [r.id, r]));

const AR = [];
const rader = [];
for (let ar = 2020; ar <= new Date().getFullYear(); ar++) {
  const f = join(DATA, "raw", "pollen-count", `${ar}.json`);
  if (!existsSync(f)) continue;
  const r = JSON.parse(readFileSync(f, "utf8"));
  if (!r.length) continue;
  AR.push(ar);
  rader.push(...r);
}

// ort -> datum -> [{typ, v}]
const perOrt = new Map();
for (const [datum, regId, polId, v] of rader) {
  const reg = regAvId.get(regId), typ = typAvId.get(polId);
  if (!reg || !typ) continue;
  if (!perOrt.has(reg.slug)) perOrt.set(reg.slug, new Map());
  const d = perOrt.get(reg.slug);
  if (!d.has(datum)) d.set(datum, []);
  d.get(datum).push({ typ, v });
}

const klass = (t, v) => { const g = t.gransvarden; return v > g.hog ? 4 : v > g.mattlig ? 3 : v > g.lag ? 2 : v > 0 ? 1 : 0; };
const orter = {};
for (const reg of regioner) {
  const dagar = perOrt.get(reg.slug);
  if (!dagar) continue;
  const perAr = {};
  const manad = Array.from({ length: 12 }, () => 0); // dagar med höga halter per månad, summerat över åren
  const manadAr = Array.from({ length: 12 }, () => new Set()); // år med mätningar den månaden
  const forsta = {}; // typ -> år -> första datum med minst måttliga halter
  const sistaHog = {}; // år -> sista dagen med höga halter (allergiframkallande slag)
  let varst = null; // dagen med högst klass och högst kvot mot gränsen för höga halter
  const ambrosiaHoga = []; // dagar med höga halter av ambrosia
  const dagsTopp = []; // varje dags högsta kvot mot gränsen för höga halter (för ortens värsta dagar)
  for (const [datum, lista] of [...dagar].sort(([a], [b]) => a.localeCompare(b))) {
    const ar = +datum.slice(0, 4), m = +datum.slice(5, 7) - 1;
    const a = (perAr[ar] ??= { matdagar: 0, hoga: 0, mattliga: 0, hogaSlag: {} });
    a.matdagar++;
    manadAr[m].add(ar);
    const allergi = lista.filter((x) => ALLERGI.includes(x.typ));
    const hoga = allergi.filter((x) => klass(x.typ, x.v) >= 3);
    if (hoga.length) {
      a.hoga++; manad[m]++; sistaHog[ar] = { datum, slag: hoga.map((x) => x.typ.slug) };
      for (const x of hoga) a.hogaSlag[x.typ.slug] = (a.hogaSlag[x.typ.slug] ?? 0) + 1;
      if (hoga.some((x) => x.typ.slug === "malortsambrosia")) ambrosiaHoga.push(datum);
    }
    if (allergi.some((x) => klass(x.typ, x.v) >= 2)) a.mattliga++;
    const dt = allergi.map((x) => ({ datum, pollen: x.typ.namn, varde: x.v, kvot: x.v / x.typ.gransvarden.mattlig })).sort((p, q) => q.kvot - p.kvot)[0];
    if (dt && dt.kvot > 1) dagsTopp.push(dt);
    for (const x of allergi) {
      if (klass(x.typ, x.v) >= 2) ((forsta[x.typ.slug] ??= {})[ar] ??= datum);
      const kvot = x.v / x.typ.gransvarden.mattlig;
      if (!varst || kvot > varst.kvot) varst = { kvot, datum, pollen: x.typ.namn, slug: x.typ.slug, varde: x.v };
    }
  }
  // Mätperioden per år: första och sista dagen med mätvärden (alla slag, även svampsporer).
  const matperiod = {};
  for (const datum of [...dagar.keys()].sort()) { const p = (matperiod[datum.slice(0, 4)] ??= { forsta: datum, sista: datum }); p.sista = datum; }
  // Toppdagen per pollenslag (alla år): högsta dygnsvärdet och dess datum.
  const slagTopp = {};
  for (const [datum, lista] of dagar) for (const x of lista) {
    if (!x.typ.har_prognoser) continue;
    const t = slagTopp[x.typ.slug];
    if (!t || x.v > t.varde) slagTopp[x.typ.slug] = { datum, varde: x.v };
  }
  // Svampsporer (bara mätningar, inga prognoser): per slag och år antal mätdagar, dagar med sporer och dagar över NRM:s gräns
  // för måttliga halter. Ett år med färre än 20 dagar med sporer räknas inte som mätår: då har slaget i regel inte analyserats
  // (värdena står som 0), till exempel Alternaria i Kristianstad och Bräkne-Hoby 2024.
  const SPOR_MIN_DAGAR = 20;
  const sporRad = {};
  for (const [datum, lista] of dagar) for (const x of lista) {
    if (x.typ.har_prognoser) continue;
    (((sporRad[x.typ.slug] ??= { typ: x.typ, ar: {} }).ar[datum.slice(0, 4)]) ??= []).push({ datum, v: x.v });
  }
  const sporer = {};
  for (const [slug, { typ, ar }] of Object.entries(sporRad)) {
    const s = { namn: typ.namn, ar: {}, uteslutna: [], topp: null, manad: Array(12).fill(0) };
    for (const [a, l] of Object.entries(ar)) {
      const med = l.filter((x) => x.v > 0).length;
      if (med < SPOR_MIN_DAGAR) { s.uteslutna.push(a); continue; }
      const over = l.filter((x) => x.v > typ.gransvarden.mattlig);
      s.ar[a] = { matdagar: l.length, med, over: over.length };
      for (const x of over) s.manad[+x.datum.slice(5, 7) - 1]++;
      for (const x of l) if (!s.topp || x.v > s.topp.varde) s.topp = { datum: x.datum, varde: x.v };
    }
    if (Object.keys(s.ar).length) sporer[slug] = s;
  }
  // Vårens första pollen (2026-12-10): per år och slag (hassel, al) första dagen med minst ett pollenkorn (hela året), och antal dagar
  // med minst måttliga halter (över gränsen för låga) i januari, februari och mars. Underlag för ortsidornas vintertabell.
  const varStart = {};
  for (const [datum, lista] of [...dagar].sort(([a], [b]) => a.localeCompare(b))) {
    const m = +datum.slice(5, 7);
    for (const x of lista) {
      if (!["hassel", "al"].includes(x.typ.slug)) continue;
      const s = ((varStart[datum.slice(0, 4)] ??= {})[x.typ.slug] ??= { forsta: null, jan: 0, feb: 0, mar: 0 });
      if (x.v > 0 && !s.forsta) s.forsta = datum;
      if (klass(x.typ, x.v) >= 2 && m <= 3) s[["jan", "feb", "mar"][m - 1]]++;
    }
  }
  // Mätdagar per år och månad: visar mätuppehåll (Malmö saknar nästan hela april och maj 2024).
  const tackning = {};
  for (const datum of dagar.keys()) (tackning[datum.slice(0, 4)] ??= Array(12).fill(0))[+datum.slice(5, 7) - 1]++;
  orter[reg.slug] = {
    matperiod,
    tackning,
    varStart,
    slagTopp,
    sporer,
    namn: reg.namn,
    ar: Object.fromEntries(Object.entries(perAr).map(([ar, a]) => [ar, { ...a, sistaHog: sistaHog[ar]?.datum ?? null, sistaHogSlag: sistaHog[ar]?.slag ?? [] }])),
    // Snitt per år: dagar med höga halter i varje månad (bara år med mätningar den månaden räknas).
    manad: manad.map((n, i) => (manadAr[i].size ? Math.round((n / manadAr[i].size) * 10) / 10 : null)),
    forstaMattlig: forsta,
    ambrosiaHoga,
    varstaDagar: dagsTopp.sort((p, q) => q.kvot - p.kvot).slice(0, 5).map((x) => ({ datum: x.datum, pollen: x.pollen, varde: x.varde, ggrHog: Math.round(x.kvot * 10) / 10 })),
    varstaDag: varst && { datum: varst.datum, pollen: varst.pollen, slug: varst.slug, varde: varst.varde, ggrHog: Math.round(varst.kvot * 10) / 10 },
  };
}

// Rekorddagarna per pollenslag i hela underlaget: de tio högsta dygnsvärdena, högst ett per ort och dag.
const rekord = {};
for (const [slug, dagar] of perOrt) for (const [datum, lista] of dagar) for (const x of lista) {
  if (!x.typ.har_prognoser || !(x.v > 0)) continue;
  (rekord[x.typ.slug] ??= []).push({ ort: slug, datum, varde: x.v });
}
for (const k of Object.keys(rekord)) rekord[k] = rekord[k].sort((a, b) => b.varde - a.varde || a.datum.localeCompare(b.datum)).slice(0, 10);

writeFileSync(join(HAR, "..", "src", "data", "pollenfakta.json"), JSON.stringify({
  rekord,
  _meta: {
    skapad: new Date().toISOString().slice(0, 10),
    kalla: "Palynologiska laboratoriet, Naturhistoriska riksmuseet (uppmätta dygnsvärden, api.pollenrapporten.se)",
    licens: "CC BY-SA 4.0 (bearbetat verk av uppmätta halter)",
    ar: AR,
    allergislag: ALLERGI.map((t) => t.slug),
    metod: "Höga halter = dygnsvärde över NRM:s gräns för måttliga halter för pollenslaget. Måttliga = över gränsen för låga halter. Gran och tall räknas inte. Dagar med tekniskt fel saknas i underlaget.",
  },
  orter,
}, null, 1));
console.log(`Klart: ${Object.keys(orter).length} orter, år ${AR.join(", ")}`);
