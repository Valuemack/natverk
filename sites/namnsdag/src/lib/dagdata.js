// Fördjupad data per kalenderdag för datumsidorna: helgdagar och flaggdagar (beräknade enligt lag
// (1989:253) och förordning (1982:270)), FN:s internationella dagar (un.org), födda (svenska
// Wikipedia, CC BY-SA 4.0) och nedräkning till jul och nyår.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { helgdagarAr, flaggdagarAr } from "../../../rodadagar/src/lib/helgdagar.js";
import { AR, datum, plusDagar, iso, mmddAv, delMmdd, dagarMellan, nastaDatum } from "../site.js";

const las = (f, standard) => {
  const p = join(process.cwd(), "data", f);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : standard;
};
const FN = las("fn-dagar.json", { dagar: {} });
const FODDA = las("wikipedia-datum.json", { dagar: {} });
export const FN_KALLA = { namn: FN.kalla, url: FN.url, hamtad: FN.hamtad };
export const FODDA_KALLA = { namn: FODDA.kalla, licens: FODDA.licens, hamtad: FODDA.hamtad };
// Wikitexten innehåller HTML-entiteter (t.ex. "18&nbsp;000") som annars visas bokstavligt på sidan.
const avkoda = (s) => (s ?? "").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
// En händelse som delats vid en förkortad mellaninitial ("George C.", "John F.", "Alexander L.") eller vid ett
// ordningstal efter "besegra" ("besegra 1." av "1. FFC Frankfurt") är inte ett ordagrant citat utan ett avbrutet.
// Sådana rader visas inte. Romerska siffror ("Karl I.", "Pius X.") och tal som "Windows 95." är hela meningar.
const avbruten = (t) => /\s[A-ZÅÄÖ][a-zåäöé]+\s[A-HJ-UWYZÅÄÖ]\.$/.test(t) || /\bbesegra(?:r|de)?\s\d\.$/.test(t);

/** FN:s internationella dagar på datumet: [{ sv, en, url }] */
export const fnDagar = (k) => FN.dagar[k] ?? [];
/** Födda på datumet enligt svenska Wikipedia: { url, fodda: [{ ar, namn, beskr }] } eller null. */
// Avstämning mot Wikidata (scripts/19-wikidata-fodda-kontroll.mjs): rader där personens födelsedatum i Wikidata är en
// annan dag tas bort (Wikipedias datumartikel hade t.ex. Peder Winstrup som född den 28 december, dagen han dog).
const KONTROLL = las("wikidata-fodda-kontroll.json", { wikipedia: {} });
const fodelsedagFel = (k, namn) => {
  const w = KONTROLL.wikipedia?.[avkoda(namn).replace(/\u00a0/g, " ")];
  return Boolean(w?.dagar?.length) && !w.dagar.includes(k);
};
export const fodda = (k) => {
  const d = FODDA.dagar[k];
  if (!d?.fodda?.length) return null;
  const rader = d.fodda.filter((x) => !fodelsedagFel(k, x.namn));
  if (!rader.length) return null;
  // Länkmål som "Curt Lindström (tränare)" visas utan förtydligandet; avslutande punkt tas bort.
  return { ...d, fodda: rader.map((x) => ({ ...x, namn: avkoda(x.namn).replace(/\s*\([^)]*\)$/, ""), beskr: avkoda(x.beskr).replace(/\.$/, "") })) };
};

// Riksdagsval hålls andra söndagen i september vart fjärde år (2026, 2030 …) och är allmän flaggdag.
const riksdagsval = (y) => ((y - 2026) % 4 === 0 ? plusDagar(datum(y, 9, 8), (7 - datum(y, 9, 8).getUTCDay()) % 7) : null);

/** Helgdagar, helgaftnar och flaggdagar per år för de kommande åren: Map(iso → [{ namn, typ }]) */
const HANDELSER = new Map();
for (let y = AR; y <= AR + 6; y++) {
  const lagg = (dt, namn, typ) => { const k = iso(dt); (HANDELSER.get(k) ?? HANDELSER.set(k, []).get(k)).push({ namn, typ }); };
  for (const h of helgdagarAr(y)) lagg(h.datum, h.namn, h.typ === "rod" ? "röd dag" : "helgafton");
  for (const f of flaggdagarAr(y)) lagg(f.datum, f.namn, "flaggdag");
  const val = riksdagsval(y);
  if (val) lagg(val, "Dag för val till riksdagen", "flaggdag");
}
/** Alla helgdagar, helgaftnar och flaggdagar AR–AR+6 i datumordning: [{ iso, namn, typ }] (typ: röd dag/helgafton/flaggdag). */
export const HANDELSE_LISTA = [...HANDELSER].flatMap(([k, xs]) => xs.map((x) => ({ iso: k, ...x }))).sort((a, b) => a.iso.localeCompare(b.iso));
/** Vad som infaller ett visst datum ett visst år: { rod, afton, flagg: [namn] } */
export function handelser(dt) {
  const h = HANDELSER.get(iso(dt)) ?? [];
  const namn = (t) => [...new Set(h.filter((x) => x.typ === t).map((x) => x.namn))];
  return { rod: namn("röd dag"), afton: namn("helgafton"), flagg: namn("flaggdag") };
}

/** Dag nummer på året och antal dagar kvar till julafton och nyårsafton, räknat från nästa förekomst. */
export function nedrakning(k) {
  const dt = nastaDatum(k);
  if (!dt) return null;
  const y = dt.getUTCFullYear();
  const dagNr = dagarMellan(datum(y, 1, 1), dt) + 1;
  const arsDagar = dagarMellan(datum(y, 1, 1), datum(y + 1, 1, 1));
  const jul = dagarMellan(dt, datum(y, 12, 24));
  return { dt, y, dagNr, arsDagar, kvar: arsDagar - dagNr, jul: jul >= 0 ? jul : null, nyar: dagarMellan(dt, datum(y, 12, 31)) };
}

/** Helg- och flaggdagar som bara vissa år infaller på datumet (påsk, pingst, midsommar, val …): [{ ar, namn, typ }] */
export function rorligaPa(k) {
  const { m, d } = delMmdd(k);
  const per = [];
  for (let y = AR; y <= AR + 6; y++) {
    const dt = datum(y, m, d);
    if (mmddAv(dt) === k) per.push({ y, h: HANDELSER.get(iso(dt)) ?? [] });
  }
  const varjeAr = (namn) => per.every((x) => x.h.some((h) => h.namn === namn));
  return per.flatMap((x) => x.h.filter((h) => !varjeAr(h.namn)).map((h) => ({ ar: x.y, namn: h.namn, typ: h.typ })));
}

/** Historiska händelser på datumet enligt svenska Wikipedia (avsnittet Händelser): [{ ar, text }]. */
// Testgruppen historia-egen-text-2026-12-09: händelserna återberättade med egna ord (data/historia-egen.json).
const EGEN = las("historia-egen.json", { dagar: {} });
/** true om datumets händelser är återberättade med egna ord i stället för citerade ur Wikipedia. */
export const egenHistoria = (k) => Boolean(EGEN.dagar[k]?.length);
export const historia = (k) => (EGEN.dagar[k] ?? (FODDA.dagar[k]?.handelser ?? []).map((x) => ({ ...x, text: avkoda(x.text) })).filter((x) => !avbruten(x.text)));
/** Inledningen till Wikipedias artikel om helgdagen, för dagar utan namn i almanackan: { titel, url, text } eller null. */
export const helgWiki = (k) => FODDA.dagar[k]?.helg ?? null;
