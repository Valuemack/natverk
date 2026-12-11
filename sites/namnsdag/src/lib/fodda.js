// Födda per dag och per månad (2026-12-11, skribentomgång 1).
// - Datumsidorna: svenskar födda på dagen ur Wikidata (CC0, scripts/18-wikidata-fodda-dag.mjs): personer med svenskt
//   medborgarskap, födelsedatum på dagen (1800 eller senare) och artikel på svenska Wikipedia, ordnade efter antal
//   språkversioner. Personer som redan står i Wikipedias urval under "Födda den …" visas inte två gånger.
// - Månadssidorna: levande födda per månad i hela riket ur SCB (CC0, scripts/17-scb-fodda-manad.mjs), räknat per dag
//   så att månader med olika antal dagar går att jämföra, och de mest omskrivna svenskarna födda i månaden.
// Meningar finns bara där datan sticker ut och väljs med @natverk/core/stickerut.js (högst 3 % av datumsidorna per typ).
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { jamfor, typTak } from "@natverk/core/stickerut.js";
import { DAGAR, MANADER, dagText, lista, tal, delMmdd, ALLA_NAMN, AR, giltigt } from "../site.js";
import { fodda } from "./dagdata.js";

const las = (f, standard) => {
  const p = join(process.cwd(), "data", f);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : standard;
};
const WD = las("wikidata-fodda-dag.json", { dagar: {} });
const SCB = las("scb-fodda-manad.json", { ar: {} });
export const WD_FODDA_HAMTAD = WD.hamtad;
export const SCB_FODDA = { kalla: SCB.kalla, url: SCB.url, hamtad: SCB.hamtad };

// Minst fyra språkversioner på Wikipedia: personen är omskriven utanför svenska Wikipedia. Högst 15 per dag, de mest
// omskrivna (granskning omgång 2: en lång lista var utfyllnad, inte innehåll).
const MIN_SPRAK = 4;
const MAX_PER_DAG = 15;
// Avstämning av födelsedatum (scripts/19-wikidata-fodda-kontroll.mjs): en person visas bara om alla födelsedatum med
// dagprecision i Wikidata ger just den här dagen. Personer som står på flera dagar i underlaget eller vars levnadsår i
// beskrivningen motsäger dödsåret (”1892–1948” men död 1949) tas inte med.
const KONTROLL = las("wikidata-fodda-kontroll.json", { personer: {} });
const DAGAR_PER_ID = new Map();
for (const [k, d] of Object.entries(WD.dagar)) for (const p of d.personer ?? []) DAGAR_PER_ID.set(p.id, (DAGAR_PER_ID.get(p.id) ?? new Set()).add(k));
const levnadsar = (beskr) => (beskr ?? "").match(/\b(1[89]\d\d|20[0-2]\d)\s*[–-]\s*(1[89]\d\d|20[0-2]\d)\b/);
const sakerDag = (p, k) => {
  if ((DAGAR_PER_ID.get(p.id)?.size ?? 1) > 1) return false;
  const d = KONTROLL.personer[p.id];
  if (!d || d.length !== 1 || d[0] !== k) return false;
  const la = levnadsar(p.beskr);
  return !la || (Number(la[1]) === p.fodd && (!p.dod || Number(la[2]) === p.dod));
};
/** true om levnadsåren redan står i beskrivningen (då skrivs inte ”död …” ut en gång till). */
export const harLevnadsar = (p) => Boolean(levnadsar(p.beskr)) || (p.dod && (p.beskr ?? "").includes(String(p.dod)));
const NAMNSDAG = new Map(ALLA_NAMN.filter((n) => giltigt(n, AR)).map((n) => [n.namn, n]));
const fornamnAv = (namn) => namn.split(/[\s-]/)[0];
// Personer vars beskrivning börjar med en annan nationalitet ("estnisk poet …") har svenskt medborgarskap men visas inte
// som svenskar; personer utan beskrivning tas inte med (då går det inte att säga vilka de är).
const annanNation = (beskr) => /^(?!svensk)[a-zåäöé]+(isk|nsk|sk)\b/i.test(beskr ?? "");
// Födda före 1915 utan dödsår i Wikidata tas inte med: uppgiften saknas, och listan får inte se ut att säga att de lever.
const visbar = (p) => p.beskr && !annanNation(p.beskr) && !/^Q\d+$/.test(p.namn) && (p.dod || p.fodd >= 1915);

/** Svenskar födda på dagen (k = "MM-DD"): { antal, visade, personer: [{ namn, fodd, dod, beskr, url, sl }] } eller null. */
export function svenskarFodda(k) {
  const d = WD.dagar[k];
  if (!d?.personer?.length) return null;
  const wiki = new Set((fodda(k)?.fodda ?? []).map((x) => x.namn));
  const sett = new Set();
  const personer = d.personer.filter((p) => {
    if (p.sl < MIN_SPRAK || wiki.has(p.namn) || sett.has(p.namn) || !visbar(p) || !sakerDag(p, k)) return false;
    sett.add(p.namn);
    return true;
  }).slice(0, MAX_PER_DAG).sort((a, b) => a.fodd - b.fodd || (a.namn < b.namn ? -1 : 1));
  return personer.length ? { antal: d.antal, visade: personer.length, personer } : null;
}

// ---- Meningar som sticker ut på datumsidorna ------------------------------------------------------------------
const ANTAL = DAGAR.map((k) => WD.dagar[k]?.antal).filter((x) => Number.isFinite(x));
function kandidater(k) {
  const d = WD.dagar[k];
  if (!d) return [];
  const ut = [];
  const dt = dagText(k);
  // Född på sin egen namnsdag: förnamnet har namnsdag samma dag i dagens almanacka.
  const egna = (d.personer ?? []).filter((p) => p.sl >= MIN_SPRAK && visbar(p) && sakerDag(p, k) && NAMNSDAG.get(fornamnAv(p.namn))?.datum === k);
  if (egna.length) {
    const p = egna[0];
    const fn = fornamnAv(p.namn);
    ut.push({
      typ: "egenNamnsdag", vikt: Math.min(1.5, p.sl / 20),
      text: egna.length > 1
        ? `${lista(egna.slice(0, 3).map((x) => `${x.namn} (${x.fodd})`))} föddes alla på sin egen namnsdag, eftersom ${lista([...new Set(egna.slice(0, 3).map((x) => fornamnAv(x.namn)))])} har namnsdag den ${dt}.`
        : `${p.namn}, född ${p.fodd}, kom till världen på sin egen namnsdag: ${fn} har namnsdag den ${dt}.`,
    });
  }
  // Ovanligt många eller få omskrivna svenskar födda på dagen, jämfört med årets alla dagar.
  const j = jamfor(d.antal, { riket: ANTAL }, { hog: "flest", lag: "färst" });
  const r = j.nivaer?.riket;
  if (r && r.percentil >= 0.97) {
    ut.push({ typ: "mangaFodda", vikt: j.vikt, text: `Den ${dt} hör till årets dagar med flest födda svenskar på Wikipedia: ${tal(d.antal)} personer, mot ${tal(Math.round(r.median))} en vanlig dag. Bara ${r.rang - 1} ${r.rang - 1 === 1 ? "dag har" : "dagar har"} fler.` });
  } else if (r && r.percentil <= 0.03 && d.antal > 0) {
    ut.push({ typ: "faFodda", vikt: j.vikt, text: `Den ${dt} hör till årets dagar med färst födda svenskar på Wikipedia: ${tal(d.antal)} personer, mot ${tal(Math.round(r.median))} en vanlig dag.` });
  }
  return ut;
}
const TAK = typTak(DAGAR, kandidater, { andel: 0.03, nyckel: (k) => k });
/** Högst två meningar för dagen, bara de typer som dagen har rätt till enligt taket. */
export const foddaMeningar = (k) => TAK.valj(k, { antal: 2 }).map((x) => x.text);

// ---- Månadssidorna --------------------------------------------------------------------------------------------
const AREN = Object.keys(SCB.ar).map(Number).sort((a, b) => a - b);
const SENAST = AREN.at(-1);
const dagarI = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const perDag = (y, m) => SCB.ar[y][m - 1] / dagarI(y, m);
const VISA_AR = [1851, 1900, 1950, 1975, 2000, 2010, 2020, SENAST].filter((y, i, a) => SCB.ar[y] && a.indexOf(y) === i);

/** SCB:s födda i månaden m (1–12): tabellrader, rekordår och meningar som sticker ut. */
export function manadFodda(m) {
  if (!SENAST) return null;
  const rad = (y) => {
    const varden = Array.from({ length: 12 }, (_, i) => perDag(y, i + 1));
    const v = perDag(y, m);
    return { ar: y, antal: SCB.ar[y][m - 1], perDag: v, plats: varden.filter((x) => x > v).length + 1, andel: SCB.ar[y][m - 1] / SCB.ar[y].reduce((s, x) => s + x, 0) };
  };
  const rader = VISA_AR.map(rad);
  const nu = rader.at(-1);
  const rekord = AREN.reduce((a, y) => (SCB.ar[y][m - 1] > SCB.ar[a][m - 1] ? y : a), AREN[0]);
  const mnamn = MANADER[m - 1];
  // Hur ofta har månaden varit årets mest (eller minst) barnrika per dag sedan 1851?
  const forst = AREN.filter((y) => rad(y).plats === 1).length;
  const sist = AREN.filter((y) => rad(y).plats === 12).length;
  const allaNu = Array.from({ length: 12 }, (_, i) => perDag(SENAST, i + 1));
  const j = jamfor(nu.perDag, { riket: allaNu }, { hog: "flest", lag: "färst" });
  const meningar = [];
  const snitt = SCB.ar[SENAST].reduce((s, x) => s + x, 0) / (dagarI(SENAST, 2) === 29 ? 366 : 365);
  if (nu.plats <= 3) meningar.push(`Räknat per dag föddes ${nu.plats === 1 ? "flest" : nu.plats === 2 ? "näst flest" : "tredje flest"} barn i Sverige i ${mnamn} ${SENAST}: i snitt ${tal(Math.round(nu.perDag))} om dagen, mot ${tal(Math.round(snitt))} för året som helhet.`);
  else if (nu.plats >= 10) meningar.push(`${mnamn.charAt(0).toUpperCase() + mnamn.slice(1)} hör till de månader då minst barn föds. ${SENAST} föddes i snitt ${tal(Math.round(nu.perDag))} barn om dagen, mot ${tal(Math.round(snitt))} för året som helhet – plats ${nu.plats} av 12.`);
  else meningar.push(`I ${mnamn} ${SENAST} föddes ${tal(nu.antal)} barn i Sverige, i snitt ${tal(Math.round(nu.perDag))} om dagen. Det är plats ${nu.plats} av årets tolv månader, nära årets snitt på ${tal(Math.round(snitt))} om dagen.`);
  if (forst >= 10) meningar.push(`Sedan 1851 har ${mnamn} varit årets mest barnrika månad (per dag) ${forst} gånger${sist ? ` och den minst barnrika ${sist} ${sist === 1 ? "gång" : "gånger"}` : ""}.`);
  else if (sist >= 10) meningar.push(`Sedan 1851 har ${mnamn} varit årets minst barnrika månad (per dag) ${sist} gånger${forst ? ` och den mest barnrika ${forst} ${forst === 1 ? "gång" : "gånger"}` : ""}.`);
  meningar.push(`Flest barn födda i ${mnamn} var det ${rekord}, med ${tal(SCB.ar[rekord][m - 1])}${rekord !== SENAST ? `, ${procentSkillnad(SCB.ar[rekord][m - 1], nu.antal)} fler än ${SENAST}` : ""}.`);
  return { rader, rekord, senast: SENAST, meningar, vikt: j.vikt };
}
const procentSkillnad = (a, b) => `${Math.round((100 * (a - b)) / b)} procent`;

/** De mest omskrivna svenskarna (flest språkversioner) födda i månaden m: [{ k, namn, fodd, dod, beskr, url, sl }]. */
export function manadKanda(m, antal = 12) {
  const ut = [];
  for (const k of DAGAR.filter((kk) => delMmdd(kk).m === m)) for (const p of WD.dagar[k]?.personer ?? []) if (visbar(p) && sakerDag(p, k)) ut.push({ k, ...p });
  const sett = new Set();
  return ut.sort((a, b) => b.sl - a.sl || a.fodd - b.fodd || (a.namn < b.namn ? -1 : 1)).filter((p) => (sett.has(p.namn) ? false : sett.add(p.namn))).slice(0, antal);
}
