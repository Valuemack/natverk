// Efter stängning i kommunen (2026-12-11, skribentomgång 3): egna beräkningar ur apotekens ordinarie tider,
// kedjornas publicerade helgtider, SCB:s tätorter och kommunernas koordinater. Inga nya källor.
//
// Per kommun räknas fram:
//   - dag för dag (vardag, lördag, söndag): när sista apoteket i kommunen stänger och vilket apotek utanför kommunen
//     som är närmast med öppet längre, med avstånd och väderstreck
//   - morgonen: närmaste apotek som öppnar tidigare än kommunens första
//   - avvikande veckodagar (ett apotek med längre eller kortare öppet en viss vardag) och lunchstängning
//   - kvällstimmar (vardagar efter 18) och helgtimmar (lördag + söndag) med något apotek öppet, mot kommunerna i länet
//   - längst och kortast öppna apotek i kommunen räknat i timmar per vecka
//   - röda dagar: närmaste apotek med publicerat öppet på de stora helgdagarna (juldagen, nyårsdagen m.fl.)
//   - tätorten längst från ett kvällsöppet apotek, med väderstreck
//
// Meningarna väljs som i lib/vinkel.js: varje iakttagelse får en vikt (hur mycket den sticker ut), och en mening står
// bara på sidan om dess normaliserade form (egennamn → X, siffror → #, samma regel som scripts/seo/sidsparr.mjs) står
// på färre än TAK sidor. Varje iakttagelse har flera formuleringar; den första som ryms under taket används, annars
// ingen. Det gör att ingen meningstyp står på mer än cirka 3 % av sajtens sidor.
import { avstandKm } from "@natverk/core/katalog.js";
import { FOLKMANGD } from "@natverk/core/folkmangd.js";
import { dagText } from "@natverk/core/katalog.js";
import {
  UPPDATERAD, MED_TIDER, KOMMUNER, DAGAR, VARDAGAR, HELGDAGAR, senastVardag, tidigastVardag, oppetDag, klSlut, kl, lista, helgStatus, datumText,
} from "../site.js";
import { timmarVecka, timText } from "./kommundjup.js";
import { sammanslagen } from "./sammanslagning.js";
import { medOrt } from "./lika.js";
import { vardcentralerI } from "./vard.js";
import { APOTEK as APOTEK_ALLA, tolkaIntervall } from "../site.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const SIDOR_PA_SAJTEN = 369; // indexerbara sidor 2026-12-11 (sidsparr.mjs)
export const TAK = Math.floor(SIDOR_PA_SAJTEN * 0.03); // 11 sidor per meningsform

// ---------- Små hjälpare ----------
const ORDTAL = ["noll", "ett", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
const ordtal = (n) => (n <= 12 ? ORDTAL[n] : n.toLocaleString("sv-SE"));
const Stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const kmT = (km) => (km < 10 ? `${km.toFixed(1).replace(".", ",")} km` : `${Math.round(km)} km`);
const tal = (n) => Math.round(n).toLocaleString("sv-SE");
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
/** Tidsskillnad i ord: "en timme", "två och en halv timme", "45 minuter". */
function langd(min) {
  const h = Math.floor(min / 60), r = min % 60;
  if (h === 0) return `${min} minuter`;
  if (r === 0) return h === 1 ? "en timme" : `${ordtal(h)} timmar`;
  if (r === 30) return h === 1 ? "en och en halv timme" : `${ordtal(h)} och en halv timme`;
  return `${timText(min / 60)} timmar`;
}
/** Väderstreck från p till q: "norrut", "åt sydväst" … */
const STRECK = ["norrut", "åt nordost", "österut", "åt sydost", "söderut", "åt sydväst", "västerut", "åt nordväst"];
export function riktning(p, q) {
  const r = Math.PI / 180, f1 = p.lat * r, f2 = q.lat * r, dl = (q.lon - p.lon) * r;
  const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
  const b = ((Math.atan2(y, x) / r) + 360) % 360;
  return STRECK[Math.round(b / 45) % 8];
}
const gen = (s) => (/[sxz]$/i.test(s) ? s : `${s}s`);
const namnK = (a, k) => (a.kommun === k.namn ? a.namn : medOrt(a));

// Samma normalisering och meningsdelning som scripts/seo/sidsparr.mjs och _sida.mjs.
const VERSAL = /^[A-ZÅÄÖÉÜ]/;
const normal = (s) => s.split(/\s+/).map((w, i) => (i > 0 && VERSAL.test(w) ? "X" : w)).join(" ")
  .toLowerCase().replace(/\d+([.,:]\d+)*/g, "#").replace(/x( x)+/g, "x").replace(/[^\p{L}#x ]/gu, "").replace(/\s+/g, " ").trim();
const dela = (t) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const raknas = (m) => m.split(/\s+/).filter(Boolean).length >= 6 && m.split(" ").filter((w) => w !== "x" && w !== "#" && w.length > 1).length >= 4;
const nycklar = (text) => dela(text).filter((m) => m.split(/\s+/).length >= 6).map(normal).filter(raknas);

// ---------- Hjälp för öppettider ----------
const egnaAv = (k) => new Set(k.apotek);
/** Närmaste apotek utanför kommunen som uppfyller villkoret. */
function narmastUte(k, villkor, maxKm = 200) {
  if (k.lat == null) return null;
  const egna = egnaAv(k);
  let b = null, d = Infinity;
  for (const a of MED_TIDER) {
    if (a.lat == null || egna.has(a) || !villkor(a)) continue;
    const x = avstandKm(k, a); if (x < d) { d = x; b = a; }
  }
  return b && d <= maxKm ? { a: b, km: d, mot: riktning(k, b) } : null;
}
const sistDag = (ap, d) => { const o = ap.filter((a) => oppetDag(a, d)); return o.length ? o.reduce((b, a) => (a.stanger[d] > b.stanger[d] ? a : b)) : null; };
/** Minuter efter 18.00 med minst ett apotek öppet en viss dag. */
function minEfter(ap, d, fran = 18 * 60) {
  const iv = ap.flatMap((a) => a.iv[d] ?? []).map(([x, y]) => [Math.max(x, fran), y]).filter(([x, y]) => y > x).sort((p, q) => p[0] - q[0]);
  let s = 0, slut = -1;
  for (const [x, y] of iv) { if (x >= slut) { s += y - x; slut = y; } else if (y > slut) { s += y - slut; slut = y; } }
  return s;
}
function minDag(ap, d) { return minEfter(ap, d, 0); }
const harLunch = (a) => VARDAGAR.some((d) => (a.iv[d]?.length ?? 0) >= 2);

// ---------- Nyckeltal per kommun och län ----------
const SIDOR = KOMMUNER.filter((k) => !sammanslagen(`/${k.slug}/`));
const MATT = new Map(KOMMUNER.filter((k) => k.medTider.length && !k.medTider.some((a) => a.dygnet)).map((k) => [k, {
  kvall: VARDAGAR.reduce((s, d) => s + minEfter(k.medTider, d), 0) / 60,
  helg: (minDag(k.medTider, "sat") + minDag(k.medTider, "sun")) / 60,
}]));
const LAN_K = new Map();
for (const k of MATT.keys()) (LAN_K.get(k.lan) ?? LAN_K.set(k.lan, []).get(k.lan)).push(k);
function placering(k, nyckel) {
  const l = LAN_K.get(k.lan) ?? []; const v = MATT.get(k)?.[nyckel];
  if (v == null || l.length < 4) return null;
  const varden = l.map((x) => MATT.get(x)[nyckel]);
  return { v, plats: varden.filter((x) => x > v).length + 1, av: l.length, lika: varden.filter((x) => x === v).length - 1, med: median(varden) };
}

// Röda dagar där få apotek har öppet: närmaste med publicerat öppet (kedjornas avvikande tider, sparade varje natt).
const RODA = HELGDAGAR.filter((h) => ["juldagen", "nyarsdagen", "trettondedag-jul", "annandag-jul", "langfredagen", "pask", "annandag-pask"].includes(h.slug))
  .map((h) => ({ h, oppna: helgStatus(h.nasta).filter((x) => x.oppet && x.a.lat != null) }))
  .filter((x) => x.oppna.length > 0 && x.oppna.length <= 40).slice(0, 3);

// ---------- Invånare och avstånd (SCB:s befolkning per 1 km-ruta 2025, data/rutor.json från scripts/scb-rutor.mjs) ----------
// För varje befolkad ruta: fågelvägen från rutans mitt till närmaste apotek, kvällsöppna apotek (öppet till 20 eller
// senare en vardag) och söndagsöppna apotek. Bara gränserna 5, 10 och 20 km behövs, så sökningen sker i ett rutnät.
const RUT = (() => { const p = resolve(process.cwd(), "data/rutor.json"); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; })();
export const RUTOR_KALLA = RUT?.kalla ?? null;
const GRANS = [5, 10, 20];
const KAT = {
  alla: (a) => true,
  kvall: (a) => senastVardag(a) >= 20 * 60,
  son: (a) => oppetDag(a, "sun"),
};
const hink = (lat, lon) => `${Math.floor(lat / 0.2)},${Math.floor(lon / 0.5)}`;
const INDEX = Object.fromEntries(Object.entries(KAT).map(([namn, f]) => {
  const m = new Map();
  for (const a of MED_TIDER) if (a.lat != null && f(a)) (m.get(hink(a.lat, a.lon)) ?? m.set(hink(a.lat, a.lon), []).get(hink(a.lat, a.lon))).push(a);
  return [namn, m];
}));
function inom20(lat, lon, kat) {
  const by = Math.floor(lat / 0.2), bx = Math.floor(lon / 0.5); let d = Infinity;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const a of INDEX[kat].get(`${by + i},${bx + j}`) ?? []) { const x = avstandKm({ lat, lon }, a); if (x < d) d = x; }
  return d;
}
const tomt = () => ({ folk: 0, ...Object.fromEntries(Object.keys(KAT).map((k) => [k, GRANS.map(() => 0)])) });
const lagg = (s, bef, avst) => { s.folk += bef; for (const k of Object.keys(KAT)) GRANS.forEach((g, i) => { if (avst[k] <= g) s[k][i] += bef; }); };
const RUT_K = new Map(), RUT_L = new Map(), RUT_R = tomt();
if (RUT) for (const k of KOMMUNER) {
  const kod = k.apotek.find((a) => a.kommunkod)?.kommunkod; const rut = kod && RUT.kommuner[kod]; if (!rut) continue;
  const s = tomt();
  for (const [lat, lon, bef] of rut) {
    const avst = Object.fromEntries(Object.keys(KAT).map((kat) => [kat, inom20(lat, lon, kat)]));
    lagg(s, bef, avst);
  }
  RUT_K.set(k, s);
  const l = RUT_L.get(k.lan) ?? tomt(); l.folk += s.folk; for (const kat of Object.keys(KAT)) s[kat].forEach((v, i) => { l[kat][i] += v; RUT_R[kat][i] += v; }); RUT_L.set(k.lan, l);
  RUT_R.folk += s.folk;
}
const pc = (x, n) => (n ? Math.round((100 * x) / n) : 0);
/** Tabellen "invånare och avstånd": andel av invånarna inom 5/10/20 km, för kommunen, länet och riket. */
export function avstandBef(k) {
  const s = RUT_K.get(k); if (!s || !s.folk) return null;
  const L = RUT_L.get(k.lan);
  const rad = (etikett, x, i) => ({ etikett, alla: pc(x.alla[i], x.folk), kvall: pc(x.kvall[i], x.folk), son: pc(x.son[i], x.folk) });
  return { folk: s.folk, rader: [...GRANS.map((g, i) => rad(`${k.namn}, inom ${g} km`, s, i)), rad("Länet, inom 10 km", L, 1), rad("Riket, inom 10 km", RUT_R, 1)] };
}

// ---------- Iakttagelser per kommun ----------
// Varje funktion ger null eller { vikt, rad?, varianter: [text …] }. Texterna är fulla meningar med kommunens egna
// uppgifter. Formuleringarna skiljer sig åt i ordningen och i vad de lyfter fram, inte bara i namnen.
function iakttagelser(k) {
  const ap = k.medTider, N = k.namn;
  if (!ap.length || ap.some((a) => a.dygnet)) return { lista: [], rader: [] };
  const ut = [], rader = [];

  // 1. Vardagskvällen
  const sv = ap.reduce((b, a) => (senastVardag(a) > senastVardag(b) ? a : b));
  const vSen = senastVardag(sv);
  const fler = ap.filter((a) => senastVardag(a) === vSen).length;
  const altV = narmastUte(k, (a) => senastVardag(a) >= vSen + 60, 400);
  rader.push({ dag: "Vardagar", sist: `${klSlut(vSen)}${fler > 1 ? ` (${ordtal(fler)} apotek)` : `, ${sv.namn}`}`, alt: altV });
  if (altV) {
    const t2 = klSlut(senastVardag(altV.a)), extra = langd(senastVardag(altV.a) - vSen);
    const vikt = 1 + (senastVardag(altV.a) - vSen) / 120 + (altV.km > 40 ? 0.5 : 0);
    const n = namnK(altV.a, k);
    ut.push({ id: "kvall", vikt, varianter: [
      `Efter ${klSlut(vSen)} på vardagar är ${n} närmast med längre öppet. Det ligger ${kmT(altV.km)} ${altV.mot} och stänger ${t2}, alltså ${extra} senare än ${fler > 1 ? "apoteken" : sv.namn} i ${N}.`,
      `Den som missar ${klSlut(vSen)} en vardag får åka ${altV.mot}: ${n}, ${kmT(altV.km)} fågelvägen, har öppet till ${t2}.`,
      `${kmT(altV.km)} ${altV.mot} om ${N} ligger ${n}, som håller öppet ${extra} längre än något apotek i kommunen en vanlig vardag.`,
      `Vardagskvällar vinner man ${extra} genom att åka ${altV.mot} till ${n} (${kmT(altV.km)}), som stänger ${t2}.`,
      `Sista apoteket i ${N} stänger ${klSlut(vSen)} måndag till fredag. Vill du handla senare än så är ${n} närmast, ${kmT(altV.km)} ${altV.mot}, öppet till ${t2}.`,
      `Kvällsöppet saknas i ${N} efter ${klSlut(vSen)}, men ${altV.km < 30 ? "inte långt bort" : "längre bort"} håller ${n} öppet till ${t2} (${kmT(altV.km)} ${altV.mot}).`,
    ] });
  }

  // 2. Lördag och söndag
  const rot = (xs, n) => [...xs.slice(n % xs.length), ...xs.slice(0, n % xs.length)];
  for (const [d, dag, dagar, forskj] of [["sat", "Lördag", "lördagar", 0], ["sun", "Söndag", "söndagar", 2]]) {
    const s = sistDag(ap, d);
    const alt = s ? narmastUte(k, (a) => (a.stanger[d] ?? 0) >= s.stanger[d] + 120, 400) : narmastUte(k, (a) => oppetDag(a, d), 400);
    rader.push({ dag, sist: s ? `${klSlut(s.stanger[d])}, ${s.namn}` : "alla stängda", alt });
    if (!alt) continue;
    const n = namnK(alt.a, k), tid = dagText(alt.a.oppettider[d]).toLowerCase();
    if (!s) {
      ut.push({ id: d, vikt: 1.2 + alt.km / 40, varianter: rot([
        `På ${dagar} har inget apotek i ${N} öppet. Närmast är ${n}, ${kmT(alt.km)} ${alt.mot}, med öppet ${tid}.`,
        `Ett öppet apotek en ${dag.toLowerCase()} kräver en resa ${alt.mot} från ${N}: ${n} ligger ${kmT(alt.km)} bort och har öppet ${tid}.`,
        `${Stor(dagar)} är ${N} utan öppet apotek, så närmaste alternativ blir ${n}, ${kmT(alt.km)} ${alt.mot} (${tid}).`,
        `${n} är det apotek med ${dag.toLowerCase()}söppet som ligger närmast ${N}, ${kmT(alt.km)} ${alt.mot}. Där är det öppet ${tid}.`,
        `Stängt i hela ${N} på ${dagar}, och ${alt.km < 30 ? "närmaste öppna ligger nära" : "närmaste öppna ligger en bit bort"}: ${n}, ${kmT(alt.km)} ${alt.mot}, ${tid}.`,
        `${dag}söppet apotek finns inte i ${N}. Kör du ${alt.mot} ${kmT(alt.km)} kommer du till ${n}, som har öppet ${tid}.`,
      ], forskj) });
    } else {
      const extra = langd(alt.a.stanger[d] - s.stanger[d]);
      ut.push({ id: d, vikt: 0.8 + (alt.a.stanger[d] - s.stanger[d]) / 180, varianter: rot([
        `${Stor(dagar)} stänger sista apoteket i ${N} ${klSlut(s.stanger[d])}. ${n}, ${kmT(alt.km)} ${alt.mot}, har öppet ${extra} längre, ${tid}.`,
        `Behövs apotek efter ${klSlut(s.stanger[d])} en ${dag.toLowerCase()} ligger ${n} närmast, ${kmT(alt.km)} ${alt.mot}, med öppet ${tid}.`,
        `En ${dag.toLowerCase()}seftermiddag i ${N} är kort: efter ${klSlut(s.stanger[d])} är ${n} närmast, ${kmT(alt.km)} ${alt.mot}.`,
        `På ${dagar} går det att handla i ${N} till ${klSlut(s.stanger[d])}, och sedan är ${n} närmast med öppet ${tid}, ${kmT(alt.km)} ${alt.mot}.`,
      ], forskj) });
    }
  }

  // 3. Morgonen
  const tidig = Math.min(...ap.map(tidigastVardag));
  if (Number.isFinite(tidig) && tidig >= 9 * 60) {
    const alt = narmastUte(k, (a) => tidigastVardag(a) <= tidig - 60, 80);
    if (alt) {
      const n = namnK(alt.a, k), t = kl(tidigastVardag(alt.a));
      ut.push({ id: "morgon", vikt: 0.6 + (tidig - tidigastVardag(alt.a)) / 120, varianter: [
        `Inget apotek i ${N} öppnar före ${kl(tidig)} på vardagar. ${n}, ${kmT(alt.km)} ${alt.mot}, öppnar redan ${t}.`,
        `Morgontid är ${n} ett alternativ: det öppnar ${t} på vardagar och ligger ${kmT(alt.km)} ${alt.mot} om ${N}, där första apoteket öppnar ${kl(tidig)}.`,
        `Före ${kl(tidig)} är alla apotek i ${N} stängda en vardag. Tidigare öppnar ${n} (${t}), ${kmT(alt.km)} ${alt.mot}.`,
      ] });
    }
  }

  // 4. Avvikande vardag (ett apotek har längre eller kortare öppet en viss dag)
  for (const a of ap) {
    const st = VARDAGAR.filter((d) => oppetDag(a, d)).map((d) => [d, a.stanger[d]]);
    if (st.length < 4) continue;
    const vanlig = median(st.map(([, t]) => t));
    const avv = st.filter(([, t]) => Math.abs(t - vanlig) >= 60);
    if (avv.length !== 1) continue;
    const [d, t] = avv[0]; const dn = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar" }[d];
    const langre = t > vanlig;
    ut.push({ id: `avvikande-${a.id}`, grupp: "avvikande", vikt: 0.9 + Math.abs(t - vanlig) / 120, varianter: [
      `På ${dn} har ${a.namn} öppet till ${klSlut(t)}, ${langd(Math.abs(t - vanlig))} ${langre ? "längre" : "kortare"} än övriga vardagar då det stänger ${klSlut(vanlig)}.`,
      `${Stor(dn)} skiljer sig hos ${a.namn}: ${langre ? "kvällsöppet" : "stängt redan"} ${klSlut(t)} i stället för ${klSlut(vanlig)}.`,
    ] });
  }

  // 5. Lunchstängning
  for (const a of ap.filter(harLunch)) {
    const d = VARDAGAR.find((x) => (a.iv[x]?.length ?? 0) >= 2); const [[, s1], [s2]] = a.iv[d];
    const alla = VARDAGAR.filter((x) => (a.iv[x]?.length ?? 0) >= 2).length;
    ut.push({ id: `lunch-${a.id}`, grupp: "lunch", vikt: 1.1, varianter: [
      `Mitt på dagen stänger ${a.namn} mellan ${kl(s1)} och ${kl(s2)}${alla === 5 ? " alla vardagar" : ` ${ordtal(alla)} vardagar i veckan`}${ap.length > 1 ? ", medan övriga apotek i kommunen har öppet" : ""}.`,
      `Räkna med lunchstängt hos ${a.namn}, ${kl(s1)}–${kl(s2)}${alla === 5 ? " måndag till fredag" : ` på ${ordtal(alla)} av veckans vardagar`}.`,
    ] });
  }

  // 6. Kvällstimmar och helgtimmar mot länet
  for (const [nyckel, vad] of [["kvall", "efter 18 på vardagar"], ["helg", "på lördag och söndag"]]) {
    const p = placering(k, nyckel); if (!p || p.v === 0) continue;
    const topp = p.plats === 1, botten = p.plats + p.lika === p.av;
    if (!topp && !botten && Math.abs(p.v - p.med) < 4) continue;
    const vikt = topp || botten ? 1.4 : 0.7 + Math.abs(p.v - p.med) / 10;
    const lage = topp ? (p.lika ? "delad förstaplats" : "flest i länet") : botten ? (p.lika ? "delad sistaplats" : "minst i länet") : p.v > p.med ? "mer än mittenkommunen" : "mindre än mittenkommunen";
    ut.push({ id: nyckel, vikt, varianter: [
      `Räknat i timmar ${vad} har ${N} något apotek öppet ${timText(p.v)} timmar i veckan, ${lage}. Mittenkommunen i ${k.lan} har ${timText(p.med)}.`,
      `${Stor(vad)} har minst ett apotek i ${N} öppet ${timText(p.v)} timmar per vecka (${lage}, plats ${p.plats} av ${p.av} i ${k.lan}).`,
      `Plats ${p.plats} av ${p.av} kommuner i ${k.lan}: så hamnar ${N} räknat på timmar med öppet apotek ${vad}, ${timText(p.v)} mot ${timText(p.med)} i mittenkommunen.`,
    ] });
  }

  // 7. Längst och kortast öppet apotek i kommunen
  if (ap.length >= 2) {
    const t = ap.map((a) => ({ a, h: timmarVecka(a) })).sort((x, y) => y.h - x.h || x.a.namn.localeCompare(y.a.namn, "sv"));
    const [max, min] = [t[0], t.at(-1)];
    if (max.h - min.h >= 8 && t.filter((x) => x.h === max.h).length === 1) {
      const kvot = max.h / min.h;
      ut.push({ id: "timmar", vikt: 0.6 + kvot / 2, varianter: [
        `Flest timmar i veckan har ${max.a.namn}, ${timText(max.h)}. ${min.a.namn} har ${timText(min.h)}, ${kvot >= 1.9 ? "ungefär hälften så mycket" : `${timText(max.h - min.h)} timmar mindre`}.`,
        `Mellan apoteken i ${N} skiljer det ${timText(max.h - min.h)} timmar i veckan: ${max.a.namn} har öppet ${timText(max.h)} timmar och ${min.a.namn} ${timText(min.h)}.`,
        `${max.a.namn} är det apotek i ${N} som har öppet flest timmar, ${timText(max.h)} i veckan, mot ${timText(min.h)} för ${min.a.namn}.`,
      ] });
    }
  }

  // 8. Röda dagar med få öppna apotek i landet
  const egnaStatus = (h) => { const st = helgStatus(h.nasta, ap); return st.length > 0 && st.every((x) => !x.oppet); };
  for (const { h, oppna } of RODA) {
    if (k.lat == null) continue;
    const egna = oppna.filter((x) => x.a.kommun === N);
    if (egna.length) {
      const x = egna.sort((p, q) => q.stanger - p.stanger)[0];
      ut.push({ id: `rod-${h.slug}`, grupp: "rod", vikt: 2.5, varianter: [
        `På ${h.namn.toLowerCase()} ${datumText(h.nasta)} har ${x.a.namn} publicerat öppet ${x.tid.toLowerCase()}, som ett av bara ${ordtal(oppna.length)} apotek i landet med publicerade öppettider den dagen.`,
      ] });
      continue;
    }
    const n = oppna.map((x) => ({ x, km: avstandKm(k, x.a) })).sort((p, q) => p.km - q.km)[0];
    if (!n || n.km > 250) continue;
    const mot = riktning(k, n.x.a);
    ut.push({ id: `rod-${h.slug}`, grupp: "rod", vikt: 0.5 + Math.min(1.5, n.km / 150), varianter: [
      `${h.namn} ${datumText(h.nasta)} har bara ${ordtal(oppna.length)} apotek i landet publicerat öppet. Närmast ${N} är ${medOrt(n.x.a)}, ${kmT(n.km)} ${mot}, ${n.x.tid.toLowerCase()}.`,
      `För ${h.namn.toLowerCase()} är ${medOrt(n.x.a)} närmaste apotek med publicerat öppet, ${kmT(n.km)} ${mot} om ${N} (${n.x.tid.toLowerCase()}).`,
      `Den ${datumText(h.nasta)}, ${h.namn.toLowerCase()}, ligger närmaste öppna apotek ${kmT(n.km)} ${mot}: ${medOrt(n.x.a)}, ${n.x.tid.toLowerCase()}.`,
      `${n.km < 40 ? "Inte långt bort" : n.km < 100 ? "En bit bort" : "Långt bort"} finns det enda alternativet på ${h.namn.toLowerCase()}: ${medOrt(n.x.a)} har publicerat öppet ${n.x.tid.toLowerCase()} och ligger ${kmT(n.km)} ${mot} om ${N}.`,
      `${egnaStatus(h) ? `Apoteken i ${N} har stängt på ${h.namn.toLowerCase()} enligt kedjornas publicerade tider. ` : ""}Den som behöver medicin ${datumText(h.nasta)} får åka ${mot}, ${kmT(n.km)}, till ${medOrt(n.x.a)} (${n.x.tid.toLowerCase()}).`,
      `Räkna med ${n.km < 40 ? "en kort" : n.km < 100 ? "en längre" : "en lång"} resa på ${h.namn.toLowerCase()}: närmaste apotek som har publicerat öppet den dagen är ${medOrt(n.x.a)}, ${kmT(n.km)} ${mot}.`,
    ] });
  }

  // 9. Tätorten längst från kvällsöppet
  // Inte centralorten (största tätorten): den täcks av meningen om vardagskvällen.
  const tat = [...TATORTER(k)].sort((p, q) => q.bef - p.bef).slice(1).filter((t) => t.bef >= 200);
  const lang = tat.map((t) => ({ t, x: narmastPunkt(t, (a) => senastVardag(a) >= 20 * 60) })).filter((r) => r.x && r.x.km >= 15)
    .sort((p, q) => q.t.bef * q.x.km - p.t.bef * p.x.km)[0];
  if (lang) {
    const { t, x } = lang;
    ut.push({ id: "tatort", vikt: 0.5 + Math.min(2, (t.bef * x.km) / 40000), varianter: [
      `Från ${t.namn}, med ${tal(t.bef)} invånare, är det ${kmT(x.km)} ${x.mot} till närmaste apotek som har öppet till 20 eller senare, ${medOrt(x.a)}.`,
      `I ${t.namn} (${tal(t.bef)} invånare) ligger närmaste kvällsöppna apotek ${kmT(x.km)} ${x.mot}, ${medOrt(x.a)} med öppet till ${klSlut(senastVardag(x.a))}.`,
    ] });
  }
  // 9b. Tätorten längst från söndagsöppet (annan än centralorten)
  const langS = tat.map((t) => ({ t, x: narmastPunkt(t, (a) => oppetDag(a, "sun")) })).filter((r) => r.x && r.x.km >= 25 && r.t !== lang?.t)
    .sort((p, q) => q.t.bef * q.x.km - p.t.bef * p.x.km)[0];
  if (langS) {
    const { t, x } = langS;
    ut.push({ id: "tatort-son", vikt: 0.4 + Math.min(1.5, (t.bef * x.km) / 50000), varianter: [
      `En söndag har den som bor i ${t.namn} ${kmT(x.km)} ${x.mot} till närmaste öppna apotek, ${medOrt(x.a)}.`,
      `${t.namn} ligger ${kmT(x.km)} från ett söndagsöppet apotek; närmast är ${medOrt(x.a)} ${x.mot} därifrån.`,
    ] });
  }

  // 9c. De två närmaste grannkommunerna: avstånd, väderstreck och hur länge de har öppet jämfört med här
  for (const g of GRANNAR(k)) {
    const gs = Math.max(0, ...g.k.medTider.map(senastVardag)); if (!gs) continue;
    const diff = gs - vSen, gSon = g.k.medTider.some((a) => oppetDag(a, "sun")), hSon = ap.some((a) => oppetDag(a, "sun"));
    const om = diff >= 60 ? `${langd(diff)} längre än här` : diff <= -60 ? `${langd(-diff)} kortare än här` : "ungefär lika länge som här";
    const son = gSon && !hSon ? ", och där finns söndagsöppet" : !gSon && hSon ? ", men där är det stängt på söndagar" : "";
    ut.push({ id: `granne-${g.k.slug}`, grupp: "granne", vikt: 0.35 + Math.abs(diff) / 240 + (son ? 0.3 : 0), varianter: [
      `Grannkommunen ${g.k.namn} ligger ${kmT(g.km)} ${g.mot} och har ${ordtal(g.k.apotek.length)} apotek med öppet till ${klSlut(gs)} på vardagar, ${om}${son}.`,
      `${kmT(g.km)} ${g.mot} finns ${g.k.namn}, där sista apoteket stänger ${klSlut(gs)} på vardagar (${om})${son}.`,
      `I ${g.k.namn}, ${kmT(g.km)} ${g.mot} om ${N}, har ${g.k.apotek.length === 1 ? "apoteket" : `de ${ordtal(g.k.apotek.length)} apoteken`} öppet till ${klSlut(gs)}${son}.`,
    ] });
  }

  // 9d. Invånarna och avståndet (SCB-rutor). Nio mått (något apotek, kvällsöppet, söndagsöppet × 5/10/20 km), vart och
  // ett med jämförelse mot länet. Formuleringen följer läget: nästan alla / ingen / färre eller fler än i länet.
  const R = RUT_K.get(k), L = RUT_L.get(k.lan);
  if (R && R.folk >= 500 && L) {
    const VAD = { alla: ["ett apotek", "något apotek"], kvall: ["ett kvällsöppet apotek", "ett apotek med öppet till 20 eller senare"], son: ["ett söndagsöppet apotek", "ett apotek som har öppet på söndagar"] };
    GRANS.forEach((g, i) => {
      for (const kat of Object.keys(KAT)) {
        const p = pc(R[kat][i], R.folk), lp = pc(L[kat][i], L.folk), d = p - lp;
        if (Math.abs(d) < 8 && p > 3 && p < 97) continue; // säger inget nytt
        const [v1, v2] = VAD[kat];
        const lage = p === 0 ? "ingen" : p >= 97 ? "alla" : d >= 8 ? "fler" : "färre";
        const jmf = lage === "fler" ? `fler än i ${k.lan} (${lp} procent)` : lage === "färre" ? `färre än i ${k.lan} (${lp} procent)` : `mot ${lp} procent i ${k.lan}`;
        // Ungefärligt bråk i ord ("var tredje", "tre av fyra"), bara när andelen ligger nära.
        const BRAK = [[10, "var tionde"], [20, "var femte"], [25, "var fjärde"], [33, "var tredje"], [50, "hälften"], [67, "två av tre"], [75, "tre av fyra"], [80, "fyra av fem"], [90, "nio av tio"]];
        const br = BRAK.find(([x]) => Math.abs(p - x) <= 2)?.[1];
        const T = {
          ingen: [`Ingen av ${gen(N)} invånare bor inom ${g} km fågelväg från ${v1}; i ${k.lan} gör ${lp} procent det.`,
            `Inom ${g} km från ${v2} bor ingen i ${N}, medan ${lp} procent av länets invånare har det så nära.`,
            `Ingen bor inom ${g} km från ${v1} i ${N}. Länets siffra är ${lp} procent.`],
          alla: [`Nästan alla i ${N}, ${p} procent, har ${v1} inom ${g} km fågelväg, ${jmf}.`,
            `I ${N} bor i stort sett hela befolkningen inom ${g} km från ${v2} (${p} procent, ${jmf}).`,
            `${Stor(v1)} inom ${g} km har ${p} procent av invånarna i ${N}; länets andel är ${lp} procent.`],
          fler: [`${p} procent av invånarna i ${N} har ${v1} inom ${g} km, ${jmf}.`,
            `Räknat på SCB:s rutor bor ${p} procent i ${N} inom ${g} km från ${v2}, en större andel än länets ${lp} procent.`,
            `Inom ${g} km från ${v1} bor ${p} procent av ${gen(N)} invånare, klart över länet.`,
            `${br ? `${Stor(br)} i ${N}` : `${p} procent i ${N}`} har ${v1} inom ${g} km. Det är ${d} procentenheter mer än i länet som helhet.`,
            `Avståndet till ${v1} är kortare än i länet för många i ${N}: ${p} procent bor inom ${g} km, mot ${lp} procent i ${k.lan}.`],
          farre: [`Bara ${p} procent av invånarna i ${N} har ${v1} inom ${g} km, ${jmf}.`,
            `${p} procent i ${N} bor inom ${g} km från ${v2}. Länet ligger högre, på ${lp} procent.`,
            `Inom ${g} km från ${v1} bor ${p} procent av ${gen(N)} invånare, under länets ${lp} procent.`,
            `${br ? `${Stor(br)} i ${N}` : `${p} procent i ${N}`} har ${v1} inom ${g} km. Det är ${-d} procentenheter färre än i länet som helhet.`,
            `Avståndet till ${v1} är längre än i länet för många i ${N}: ${p} procent bor inom ${g} km, mot ${lp} procent i ${k.lan}.`],
        }[lage === "färre" ? "farre" : lage];
        ut.push({ id: `rut-${kat}-${g}`, grupp: "rut", vikt: 0.5 + Math.abs(d) / 20 + (lage === "ingen" ? 0.8 : 0), varianter: T });
      }
    });
    const langtFolk = R.folk - R.alla[2];
    if (langtFolk >= 50) ut.push({ id: "rut-langt", grupp: "rut", vikt: 0.5 + Math.min(1.5, pc(langtFolk, R.folk) / 15), varianter: [
      `Omkring ${tal(Math.round(langtFolk / 10) * 10)} invånare i ${N}, ${pc(langtFolk, R.folk)} procent, bor mer än 20 km fågelväg från närmaste apotek.`,
      `Mer än 20 km till ett apotek har ungefär ${tal(Math.round(langtFolk / 10) * 10)} av ${gen(N)} invånare (${pc(langtFolk, R.folk)} procent).`,
      `${langtFolk >= 1000 ? "Flera tusen" : langtFolk >= 300 ? "Några hundra" : "Ett femtiotal eller fler"} i ${N} har längre än 20 km till närmaste apotek, sammanlagt ungefär ${tal(Math.round(langtFolk / 10) * 10)} personer.`,
    ] });
  }

  // 9e. Varje apotek (högst fyra): närmaste andra apotek, med väderstreck – om det här har slut på en vara eller stängt.
  for (const a of ap.filter((x) => x.lat != null).slice(0, 4)) {
    let b = null, d = Infinity;
    for (const x of MED_TIDER) { if (x === a || x.lat == null) continue; const km = avstandKm(a, x); if (km < d) { d = km; b = x; } }
    if (!b || d < 0.3) continue;
    const mot = riktning(a, b), langre = senastVardag(b) - senastVardag(a);
    const om = langre >= 60 ? `, och det har öppet ${langd(langre)} längre på vardagar` : langre <= -60 ? `, men det stänger ${langd(-langre)} tidigare på vardagar` : "";
    ut.push({ id: `par-${a.id}`, grupp: "par", vikt: 0.3 + Math.min(1, d / 40) + Math.abs(langre) / 400, varianter: [
      `Från ${a.namn} är närmaste andra apotek ${namnK(b, k)}, ${kmT(d)} ${mot}${om}.`,
      `${kmT(d)} ${mot} om ${a.namn} ligger ${namnK(b, k)}, det apotek som är närmast${om}.`,
      `Har ${a.namn} stängt eller saknar en vara är ${namnK(b, k)} närmast, ${kmT(d)} ${mot}${om}.`,
    ] });
  }

  // 9f. Apoteksombud (Läkemedelsverket)
  const omb = ombudI(k);
  if (omb.length) {
    const orter = [...new Set(omb.map((o) => o.ort))];
    ut.push({ id: "ombud-antal", grupp: "ombud", vikt: 0.9 + omb.length / 4, varianter: [
      `Receptläkemedel kan också hämtas ut hos ${omb.length === 1 ? "ett apoteksombud" : `${ordtal(omb.length)} apoteksombud`} i ${N}: ${lista(omb.slice(0, 5).map((o) => `${o.namn} (${o.ort})`))}${omb.length > 5 ? " med flera" : ""}.`,
      `Läkemedelsverkets register tar upp ${ordtal(omb.length)} ${omb.length === 1 ? "apoteksombud" : "apoteksombud"} i ${N}, i ${lista(orter.slice(0, 5))}. Där lämnas beställda läkemedel ut, men det är inget fullständigt apotek.`,
      `${omb.length > k.apotek.length ? `Fler ombud än apotek: ${N} har ${ordtal(omb.length)} apoteksombud och ${ordtal(k.apotek.length)} apotek.` : `Utöver ${k.apotek.length === 1 ? "apoteket" : "apoteken"} finns ${omb.length === 1 ? "ett apoteksombud" : `${ordtal(omb.length)} apoteksombud`} i ${N}, bland annat i ${orter[0]}.`}`,
    ] });
    const l = omb.find((o) => o.nar && o.nar.km >= 8);
    if (l) ut.push({ id: "ombud-langt", grupp: "ombud", vikt: 0.8 + Math.min(2, l.nar.km / 30), varianter: [
      `${l.namn} i ${l.ort} är apoteksombud sedan ${l.fran?.slice(0, 4) ?? "okänt år"}, och därifrån är det ${kmT(l.nar.km)} ${l.nar.mot} till närmaste apotek, ${medOrt(l.nar.a)}.`,
      `I ${l.ort} är ${l.namn} ombud för ${l.agare ?? l.apotek}. Närmaste apotek ligger ${kmT(l.nar.km)} ${l.nar.mot}: ${medOrt(l.nar.a)}.`,
      `Från ombudet i ${l.ort} (${l.namn}) är det ${kmT(l.nar.km)} ${l.nar.mot} till ett apotek, ${medOrt(l.nar.a)}.`,
    ] });
  }

  // 9g. Receptfria läkemedel utanför apotek (Läkemedelsverket)
  const otc = otcI(k);
  if (otc) {
    const utan = otc.orter.filter((o) => !o.apotek);
    if (otc.antal === 0) ut.push({ id: "otc", grupp: "otc", vikt: 1.2, varianter: [
      `Ingen butik eller bensinstation i ${N} är anmäld till Läkemedelsverket för att sälja receptfria läkemedel. När apoteket har stängt finns alltså inget sådant alternativ i kommunen.`,
    ] });
    else {
      ut.push({ id: "otc", grupp: "otc", vikt: 0.9 + otc.antal / 20, varianter: [
        `${Stor(ordtal(otc.antal))} butiker och bensinstationer i ${N} är anmälda till Läkemedelsverket för att sälja vissa receptfria läkemedel${utan.length ? `, och ${utan.reduce((s, o) => s + o.antal, 0) === 1 ? "en" : ordtal(utan.reduce((s, o) => s + o.antal, 0))} av dem ligger i orter utan apotek` : ""}.`,
        `När apoteket har stängt säljer ${ordtal(otc.antal)} anmälda försäljningsställen i ${N} vissa receptfria läkemedel, enligt Läkemedelsverkets register${otc.orter.length > 1 ? `, flest i ${otc.orter[0].ort} (${ordtal(otc.orter[0].antal)})` : ""}.`,
        `Receptfritt utanför apoteket: Läkemedelsverket har ${ordtal(otc.antal)} försäljningsställen i ${N} i sitt register, fördelade på ${ordtal(otc.orter.length)} ${otc.orter.length === 1 ? "ort" : "orter"}.`,
      ] });
      if (utan.length) ut.push({ id: "otc-utan", grupp: "otc", vikt: 0.8 + utan.length / 4, varianter: [
        `I ${lista(utan.slice(0, 4).map((o) => o.ort))} finns inget apotek, men receptfria läkemedel säljs hos ${lista(utan.slice(0, 3).flatMap((o) => o.namn.slice(0, 1)))}${utan.length > 3 ? " med flera" : ""}.`,
        `Orter i ${N} utan apotek men med receptfritt i butik: ${lista(utan.slice(0, 5).map((o) => `${o.ort} (${o.namn[0]}${o.antal > 1 ? ` och ${o.antal === 2 ? "en" : ordtal(o.antal - 1)} till` : ""})`))}.`,
      ] });
    }
  }

  // 9g2. Fler mått ur registren: macker bland försäljningsställena, täthet mot länet, senaste anmälan, ombudens apotek
  const folkK = FOLKMANGD[N];
  if (otc && otc.antal > 0) {
    const alla = otc.orter.flatMap((o) => o.namn.map((namn) => ({ namn, ort: o.ort })));
    const mack = alla.filter((x) => /(^|[\s-])(OKQ8|Circle K|Preem|St1|Ingo|Tanka|Shell|Statoil|Bensin|Din-X|Qstar|Gulf)($|[\s&,-])/i.test(x.namn));
    if (mack.length && mack.length < alla.length) ut.push({ id: "otc-mack", grupp: "otc", vikt: 0.6 + mack.length / alla.length, varianter: [
      `${Stor(ordtal(mack.length))} av försäljningsställena i ${N} är bensinstationer: ${lista(mack.slice(0, 3).map((x) => `${x.namn} i ${x.ort}`))}${mack.length > 3 ? " med flera" : ""}.`,
      `Bland ställena med receptfritt i ${N} finns ${mack.length === 1 ? "en bensinstation" : `${ordtal(mack.length)} bensinstationer`}, ${lista(mack.slice(0, 3).map((x) => x.namn))}${mack.length > 3 ? " med flera" : ""}; resten är butiker.`,
    ] });
    const lanK = KOMMUNER.filter((x) => x.lan === k.lan);
    const lanOtc = lanK.reduce((s2, x) => s2 + (OTC.kommuner[x.namn]?.length ?? 0), 0), lanFolk = lanK.reduce((s2, x) => s2 + (FOLKMANGD[x.namn] ?? 0), 0);
    if (folkK && lanFolk) {
      const t = (otc.antal / folkK) * 10000, tl = (lanOtc / lanFolk) * 10000, kv = t / tl;
      if (kv >= 1.5 || kv <= 0.6) ut.push({ id: "otc-tat", grupp: "otc", vikt: 0.5 + Math.abs(Math.log(kv)), varianter: [
        `Per 10 000 invånare har ${N} ${timText(t)} försäljningsställen för receptfria läkemedel, ${kv >= 1.5 ? "tätare" : "glesare"} än ${k.lan} med ${timText(tl)}.`,
        `Räknat per invånare finns ${kv >= 1.5 ? "fler" : "färre"} butiker med receptfritt i ${N} än i länet: ${timText(t)} mot ${timText(tl)} per 10 000 invånare.`,
      ] });
    }
    const ny = [...(OTC.kommuner[N] ?? [])].filter((x) => x.fran && x.fran <= UPPDATERAD).sort((p2, q) => (p2.fran < q.fran ? 1 : -1))[0];
    if (ny && ny.fran >= "2024-01-01") ut.push({ id: "otc-ny", grupp: "otc", vikt: 0.45, varianter: [
      `Senast anmält i ${N} är ${ny.namn} i ${ny.ort}, som får sälja receptfria läkemedel sedan ${ny.fran}.`,
      `${ny.namn} (${ny.ort}) är nyast bland ställena med receptfritt i ${N}, med försäljning från ${ny.fran}.`,
    ] });
  }
  if (omb.length >= 2) {
    const per = new Map(); for (const o of omb) per.set(o.agare ?? o.apotek, (per.get(o.agare ?? o.apotek) ?? 0) + 1);
    const [ag, n2] = [...per].sort((p2, q) => q[1] - p2[1])[0];
    ut.push({ id: "ombud-agare", grupp: "ombud", vikt: 0.45, varianter: [
      `${n2 === omb.length ? `Alla ${ordtal(omb.length)} ombuden` : `${Stor(ordtal(n2))} av ${ordtal(omb.length)} ombud`} i ${N} är knutna till ${ag}.`,
      `Ombuden i ${N} sköts ${n2 === omb.length ? "alla" : "till största delen"} för ${ag} (${ordtal(n2)} av ${ordtal(omb.length)}).`,
    ] });
  }

  // 9h. TLV:s glesbygdsbidrag 2024
  for (const g of glesbygdI(k)) {
    if (!g.a) { ut.push({ id: `tlv-${g.ort}`, grupp: "tlv", vikt: 2, varianter: [
      `Apoteket i ${g.ort} fick ${tal(g.kr)} kronor i glesbygdsbidrag från TLV för 2024 men stängdes för gott ${g.nedlagt ? `den ${+g.nedlagt.slice(8)} augusti 2024` : "under 2024"}, enligt TLV:s återrapportering.`,
    ] }); continue; }
    const t = g.timmar;
    // Apoteksgruppens glesbygdsapotek drivs i dag av Kronans Apotek (tillstånd 2025); bidraget 2024 gick till Apoteksgruppen.
    if (g.kedja !== g.a.kedja) g.a = { ...g.a, namn: `${g.a.namn} (2024 drivet av ${g.kedja})` };
    ut.push({ id: `tlv-${g.ort}`, grupp: "tlv", vikt: 2 + g.kr / 500000, varianter: [
      `${g.a.namn} får statligt glesbygdsbidrag: ${tal(g.kr)} kronor för verksamhetsåret 2024 enligt TLV${t ? `, som också noterar att öppettiderna gått från ${timText(t[0])} timmar i veckan 2021 till ${timText(t[2])} timmar 2024` : ""}.`,
      `TLV betalade ${tal(g.kr)} kronor i glesbygdsbidrag för 2024 till ${g.a.namn}${t ? `. Apoteket hade öppet ${timText(t[2])} timmar i veckan 2024, mot ${timText(t[0])} timmar 2021` : ", ett av 51 apotek i landet som fick stödet"}.`,
      `Ett av landets 51 glesbygdsapotek med statligt stöd ligger i ${N}: ${g.a.namn}, som fick ${tal(g.kr)} kronor för 2024 enligt TLV.`,
      `${tal(g.kr)} kronor – så mycket fick ${g.a.namn} i glesbygdsbidrag för 2024, enligt TLV:s återrapportering${t ? ` (öppet ${timText(t[2])} timmar i veckan 2024)` : ""}.`,
      `Glesbygdsbidraget från TLV gick 2024 till ${g.a.namn} med ${tal(g.kr)} kronor${g.kr > 400000 ? ", ett av de högre beloppen bland landets 51 bidragsapotek" : g.kr < 150000 ? ", ett av de lägre beloppen bland landets 51 bidragsapotek" : ""}.`,
      `I ${N} får ${g.a.namn} statens stöd till apotek i glesbygd, ${tal(g.kr)} kronor för 2024${t ? `; öppettiden var då ${timText(t[2])} timmar i veckan mot ${timText(t[0])} timmar 2021` : ""}.`,
    ] });
  }

  // 10. Kedjorna i kommunen mot länet
  if (k.apotek.length >= 2) {
    const per = new Map(); for (const a of k.apotek) per.set(a.kedja ?? "Fristående", (per.get(a.kedja ?? "Fristående") ?? 0) + 1);
    const [kedja, n] = [...per].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1))[0];
    const lanAp = APOTEK_ALLA.filter((a) => a.lan === k.lan), lanN = lanAp.filter((a) => (a.kedja ?? "Fristående") === kedja).length;
    const andel = n / k.apotek.length, lanAndel = lanN / lanAp.length;
    if (per.size === 1 && k.apotek.length >= 3) {
      ut.push({ id: "kedja", vikt: 0.7 + k.apotek.length / 6, varianter: [
        `Alla ${ordtal(k.apotek.length)} apotek i ${N} tillhör ${kedja}. I ${k.lan} som helhet har kedjan ${Math.round(lanAndel * 100)} procent av apoteken.`,
        `${N} är en ${kedja}-kommun: ${ordtal(k.apotek.length)} apotek av ${ordtal(k.apotek.length)} drivs av kedjan, mot ${Math.round(lanAndel * 100)} procent i ${k.lan}.`,
      ] });
    } else if (andel >= 0.6 && andel - lanAndel >= 0.25) {
      ut.push({ id: "kedja", vikt: 0.5 + (andel - lanAndel), varianter: [
        `${Stor(ordtal(n))} av ${ordtal(k.apotek.length)} apotek i ${N} hör till ${kedja}, en klart större andel än i ${k.lan} (${Math.round(lanAndel * 100)} procent).`,
        `${kedja} dominerar i ${N} med ${ordtal(n)} av ${ordtal(k.apotek.length)} apotek. I länet är kedjans andel ${Math.round(lanAndel * 100)} procent.`,
      ] });
    } else if (per.size >= 4) {
      ut.push({ id: "kedja", vikt: 0.4 + per.size / 8, varianter: [
        `${Stor(ordtal(per.size))} olika kedjor har apotek i ${N}: ${lista([...per].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1)).map(([x, c]) => `${x} (${ordtal(c)})`))}.`,
      ] });
    }
  }

  // 11. Nyaste tillståndet i Läkemedelsverkets register
  const nya = k.apotek.filter((a) => a.tillstandFran && a.tillstandFran >= "2023-01-01").sort((p, q) => (p.tillstandFran < q.tillstandFran ? 1 : -1));
  if (nya.length && nya.length < k.apotek.length) {
    const a = nya[0];
    ut.push({ id: "tillstand", vikt: 0.45, varianter: [
      `Nyast i registret är ${a.namn}, vars nuvarande tillstånd gäller från ${a.tillstandFran}${a.tillstandshavare ? ` med ${a.tillstandshavare} som tillståndshavare` : ""}.`,
      `${a.namn} fick sitt nuvarande tillstånd ${a.tillstandFran}, senast av apoteken i ${N} enligt Läkemedelsverket.`,
    ] });
  }

  // 12. Vårdcentralerna på kvällen
  const vc = vardcentralerI(k).map((v) => {
    const iv = VARDAGAR.map((d) => [d, tolkaIntervall(v.oppettider?.[d])]).filter(([, x]) => x?.length);
    const sen = iv.map(([d, x]) => [d, Math.max(...x.map(([, b]) => b))]).sort((p, q) => q[1] - p[1])[0];
    return sen ? { v, d: sen[0], t: sen[1] } : null;
  }).filter(Boolean).sort((p, q) => q.t - p.t || (p.v.namn < q.v.namn ? -1 : 1));
  if (vc[0] && vc[0].t >= 18 * 60) {
    const x = vc[0], dn = { mon: "måndagar", tue: "tisdagar", wed: "onsdagar", thu: "torsdagar", fri: "fredagar" }[x.d];
    const efter = x.t - vSen;
    ut.push({ id: "vard", vikt: 0.5 + Math.max(0, efter) / 120, varianter: [
      `Längst kvällsöppen vårdcentral i ${N} är ${x.v.namn}, till ${klSlut(x.t)} på ${dn}${efter > 0 ? `, ${langd(efter)} efter att sista apoteket stängt` : ""}.`,
      `På ${dn} har ${x.v.namn} öppet till ${klSlut(x.t)}${efter > 0 ? `. Får du ett recept där sent finns inget öppet apotek i ${N} efteråt` : ""}.`,
    ] });
  }
  return { lista: ut, rader };
}

// Närmaste grannkommunerna (kommunernas mittpunkter), med väderstreck.
const GRANNAR = (k) => (k.lat == null ? [] : KOMMUNER.filter((g) => g !== k && g.lat != null && g.medTider.length)
  .map((g) => ({ k: g, km: avstandKm(k, g), mot: riktning(k, g) })).sort((p, q) => p.km - q.km).slice(0, 2));
// Tätorter (SCB 2025, samma fil som fördjupningen).
const TAT = (() => { const p = resolve(process.cwd(), "data/tatorter.json"); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).tatorter : {}; })();
const TATORTER = (k) => { const kod = k.apotek.find((a) => a.kommunkod)?.kommunkod; return (kod && TAT[kod]) || []; };
function narmastPunkt(p, villkor) {
  let b = null, d = Infinity;
  for (const a of MED_TIDER) { if (a.lat == null || !villkor(a)) continue; const x = avstandKm(p, a); if (x < d) { d = x; b = a; } }
  return b ? { a: b, km: d, mot: riktning(p, b) } : null;
}

// ---------- Läkemedelsverkets register och TLV:s glesbygdsbidrag (ägarens godkännande 2026-12-11) ----------
// data/lv-ombud.json och data/lv-otc.json: scripts/lv-register.mjs (nattligt). data/tlv-glesbygd.json: scripts/tlv-glesbygd.mjs.
const lasD = (f) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null; };
const OMBUD = lasD("data/lv-ombud.json"), OTC = lasD("data/lv-otc.json"), TLV = lasD("data/tlv-glesbygd.json");
export const LV_HAMTAD = OMBUD?.hamtad ?? OTC?.hamtad ?? null;
export const TLV_KALLA = TLV ? { kalla: TLV.kalla, url: TLV.url } : null;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ordrent = (s) => (s ?? "").toLowerCase().trim();
/** Postortens läge: tätorten med samma namn i kommunen (SCB), annars ingen position. */
const ortPunkt = (k, ort) => TATORTER(k).find((t) => ordrent(t.namn) === ordrent(ort)) ?? null;
const harApotekIOrt = (k, ort) => k.apotek.some((a) => ordrent(a.ort) === ordrent(ort) || new RegExp(`(^|\\s)${esc(ort)}($|[\\s,])`, "i").test(a.namn));
/** Ombud i kommunen med postortens avstånd till närmaste apotek. */
export function ombudI(k) {
  return (OMBUD?.ombud ?? []).filter((o) => o.kommun === k.namn).map((o) => {
    const p = ortPunkt(k, o.ort); const n = p ? narmastPunkt(p, () => true) : null;
    return { ...o, nar: n && !harApotekIOrt(k, o.ort) ? n : null, apotekIOrt: harApotekIOrt(k, o.ort) };
  }).sort((p, q) => (q.nar?.km ?? -1) - (p.nar?.km ?? -1) || (p.namn < q.namn ? -1 : 1));
}
/** Försäljningsställen för receptfria läkemedel per postort. */
export function otcI(k) {
  const xs = OTC?.kommuner?.[k.namn]; if (!xs) return null;
  const per = new Map(); for (const x of xs) (per.get(x.ort) ?? per.set(x.ort, []).get(x.ort)).push(x);
  return { antal: xs.length, orter: [...per].map(([ort, l]) => ({ ort, antal: l.length, namn: l.map((x) => x.namn).sort((a, b) => a.localeCompare(b, "sv")), apotek: harApotekIOrt(k, ort) }))
    .sort((p, q) => q.antal - p.antal || p.ort.localeCompare(q.ort, "sv")) };
}
const ORT_KOMMUN = { Horndal: "Avesta" }; // nedlagt (TLV), finns inte i registret längre
/** Apotek i kommunen som fick glesbygdsbidrag 2024. */
export function glesbygdI(k) {
  if (!TLV) return [];
  return TLV.apotek.map((g) => {
    const re = new RegExp(`(^|\\s)${esc(g.ort)}($|[\\s,])`, "i");
    const a = k.apotek.find((x) => (ordrent(x.ort) === ordrent(g.ort) || re.test(x.namn)) && (x.kedja === g.kedja || (g.kedja === "Apoteksgruppen" && x.kedja === "Kronans Apotek")));
    if (a) return { ...g, a };
    if (ORT_KOMMUN[g.ort] === k.namn) return { ...g, a: null, nedlagt: TLV.nedlagt.find((n) => n.ort === g.ort)?.datum ?? null };
    return null;
  }).filter(Boolean);
}

// ---------- Urval över hela sajten ----------
// Starkaste iakttagelsen först (över alla sidor). En sida får högst MAX meningar, högst två per grupp (avvikande
// vardag, lunch, röda dagar). En formulering används bara om alla dess meningar står på färre än TAK sidor.
const MAX = 30;
const ALLA = new Map(SIDOR.map((k) => [k, iakttagelser(k)]));
const VALDA = (() => {
  const kand = [...ALLA].flatMap(([k, { lista }]) => lista.map((x) => ({ k, ...x })))
    .sort((p, q) => q.vikt - p.vikt || (p.k.slug < q.k.slug ? -1 : p.k.slug > q.k.slug ? 1 : 0) || (p.id < q.id ? -1 : 1));
  const antal = new Map(), perSida = new Map(), former = new Map();
  // En formulering som någon av de 20 närmaste kommunerna redan har används inte (grannsidor liknar varandra mest).
  // Dessutom kommuner bland de 60 närmaste med lika många apotek, eftersom deras sidor har samma uppbyggnad.
  const nara = new Map(SIDOR.map((k) => {
    const n = k.lat == null ? [] : SIDOR.filter((g) => g !== k && g.lat != null).map((g) => [g, avstandKm(k, g)]).sort((p, q) => p[1] - q[1]);
    return [k, new Set([...n.slice(0, 20), ...n.slice(20, 60).filter(([g]) => g.apotek.length === k.apotek.length)].map(([g]) => g))];
  }));
  // TLV:s glesbygdsbidrag gäller bara ett fyrtiotal kommuner och är så kommunspecifikt att det får en andra chans
  // med bara de sex närmaste kommunerna spärrade; taket på 11 sidor per form gäller alltid.
  const naraLiten = new Map(SIDOR.map((k) => [k, new Set(k.lat == null ? [] : SIDOR.filter((g) => g !== k && g.lat != null)
    .map((g) => [g, avstandKm(k, g)]).sort((p, q) => p[1] - q[1]).slice(0, 6).map(([g]) => g))]));
  const ANDRA = new Set(["tlv"]);
  for (const x of kand) {
    const sida = perSida.get(x.k) ?? [];
    if (sida.length >= MAX || (x.grupp && sida.filter((y) => y.grupp === x.grupp).length >= (x.grupp === "rod" ? 3 : x.grupp === "rut" ? 10 : x.grupp === "par" ? 3 : x.grupp === "otc" ? 5 : x.grupp === "ombud" ? 4 : x.grupp === "tlv" ? 2 : 2))) continue;
    const forsok = ANDRA.has(x.grupp) ? [...x.varianter.map((t) => [t, nara]), ...x.varianter.map((t) => [t, naraLiten])] : x.varianter.map((t) => [t, nara]);
    for (const [text, spar] of forsok) {
      const ns = nycklar(text);
      if (ns.some((n) => (antal.get(n) ?? 0) >= TAK || [...(former.get(n) ?? [])].some((g) => spar.get(x.k).has(g)))) continue;
      for (const n of ns) { antal.set(n, (antal.get(n) ?? 0) + 1); (former.get(n) ?? former.set(n, new Set()).get(n)).add(x.k); }
      sida.push({ id: x.id, grupp: x.grupp, vikt: x.vikt, text }); perSida.set(x.k, sida);
      break;
    }
  }
  return perSida;
})();

// Rubriken följer det som väger tyngst på sidan.
const RUBRIK = {
  kvall: (N) => `Kvällstid i ${N}`, sat: (N) => `Lördag i ${N}`, sun: (N) => `Söndag i ${N}`, morgon: (N) => `Morgnar i ${N}`,
  helg: (N) => `Helgtimmar i ${N}`, timmar: (N) => `Längst öppet i ${N}`, tatort: (N) => `Långt till kvällsöppet`,
  rod: (N) => `Röda dagar runt ${N}`, kedja: (N) => `Kedjorna i ${N}`, tillstand: (N) => `Apoteken i ${N}`, vard: (N) => `Kvällsvård i ${N}`, avvikande: (N) => `Veckodagarna i ${N}`, lunch: (N) => `Lunchstängt i ${N}`, granne: (N) => `Grannarna till ${N}`, rut: (N) => `Avstånd till apotek i ${N}`, "tatort-son": (N) => `Söndag i tätorterna`, par: (N) => `Närmaste apotek i ${N}`,
};

/** Avsnittet för kommunsidan: rubrik, stycken (meningarna i viktordning, två–tre per stycke) och tabellraderna. */
export function efterStangning(k) {
  const allaValda = VALDA.get(k) ?? [];
  const EGNA = new Set(["rut", "ombud", "otc", "tlv"]);
  const valda = allaValda.filter((x) => !EGNA.has(x.grupp));
  const lv = allaValda.filter((x) => ["tlv", "ombud", "otc"].includes(x.grupp)).sort((p, q) => ["tlv", "ombud", "otc"].indexOf(p.grupp) - ["tlv", "ombud", "otc"].indexOf(q.grupp)).map((x) => x.text);
  const rut = allaValda.filter((x) => x.grupp === "rut").map((x) => x.text);
  const { rader } = ALLA.get(k) ?? { rader: [] };
  if (!allaValda.length && !rader.some((r) => r.alt) && !avstandBef(k)) return null;
  const forsta = valda[0];
  const rubrik = forsta ? (RUBRIK[forsta.grupp ?? forsta.id] ?? RUBRIK.kvall)(k.namn) : `Efter stängning i ${k.namn}`;
  const stycken = [];
  for (let i = 0; i < valda.length; i += 3) stycken.push(valda.slice(i, i + 3).map((x) => x.text).join(" "));
  return { rubrik, stycken, rader: rader.filter((r) => r.alt || r.sist), avstand: avstandBef(k), rut, lv, ombud: ombudI(k), otc: otcI(k), glesbygd: glesbygdI(k) };
}

/** För granskning: hur många sidor varje meningsform står på (ska vara högst TAK). */
export const formerPerSida = () => {
  const m = new Map();
  for (const xs of VALDA.values()) for (const x of xs) for (const n of nycklar(x.text)) m.set(n, (m.get(n) ?? 0) + 1);
  return m;
};
/** För granskning: antal kandidater och valda meningar per sida. */
export const kandidatStat = (k) => ({ kand: (ALLA.get(k)?.lista ?? []).length, valda: (VALDA.get(k) ?? []).length, ids: (ALLA.get(k)?.lista ?? []).map((x) => x.id + ((VALDA.get(k) ?? []).some((y) => y.id === x.id) ? "+" : "-")) });
