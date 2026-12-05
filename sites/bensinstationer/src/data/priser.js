// Prisdatan som hela sajten bygger på:
//   data/listpriser.json  – kedjornas publicerade listpriser idag (scripts/fetch-priser.mjs)
//   data/dagspriser.json  – en rad per dag sedan insamlingen började (scripts/historik.mjs)
//   data/eu.json          – EU-kommissionens Weekly Oil Bulletin, veckopris per land sedan 2005 (scripts/fetch-eu.mjs)
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { MANADER, idagStockholm, iso } from "@natverk/core/datum.js";
import { slug } from "@natverk/core/katalog.js";
import { periodFor, punkt, MOMS } from "./fakta.js";

const las = (f) => JSON.parse(readFileSync(resolve(process.cwd(), f), "utf8"));
export const BYGGDAG = iso(idagStockholm());

// ---------- Formatering (siffror visas alltid med två decimaler och svensk decimalkomma) ----------
const nf = (d) => new Intl.NumberFormat("sv-SE", { minimumFractionDigits: d, maximumFractionDigits: d });
export const tal = (v, d = 2) => (v == null || Number.isNaN(v) ? "–" : nf(d).format(v).replace(/ /g, " "));
export const kr = (v, d = 2) => (v == null ? "–" : `${tal(v, d)} kr`);
export const tecken = (v, d = 2) => (v == null ? "–" : `${v > 0.0049 ? "+" : v < -0.0049 ? "−" : "±"}${tal(Math.abs(v), d)}`);
export const pct = (v, d = 0) => (v == null ? "–" : `${tal(v * 100, d)} %`);
export const heltal = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const dag = (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${MANADER[m - 1]} ${y}`; };
export const dagKort = (s) => { const [, m, d] = s.split("-").map(Number); return `${d} ${MANADER[m - 1].slice(0, 3)}`; };
export const manad = (ym) => { const [y, m] = ym.split("-").map(Number); return `${MANADER[m - 1]} ${y}`; };
export const dagarMellan = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const medel = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

// ---------- Drivmedlen med listpris ----------
export const BRANSLEN = [
  { k: "bensin95", namn: "Bensin 95", kort: "95", enhet: "kr/l", skatt: "bensin" },
  { k: "bensin98", namn: "Bensin 98", kort: "98", enhet: "kr/l", skatt: "bensin" },
  { k: "diesel", namn: "Diesel", kort: "Diesel", enhet: "kr/l", skatt: "diesel" },
  { k: "e85", namn: "Etanol E85", kort: "E85", enhet: "kr/l", skatt: null },
  { k: "hvo100", namn: "HVO100", kort: "HVO100", enhet: "kr/l", skatt: null },
  { k: "biogas", namn: "Fordonsgas", kort: "Gas", enhet: "kr/kg", skatt: null },
];
export const bransle = (k) => BRANSLEN.find((b) => b.k === k);

// ---------- Listpriserna ----------
export const LP = las("data/listpriser.json");
export const LP_DAG = LP.datum;
export const KEDJOR_LP = LP.kedjor.filter((c) => !c.inaktuell);
export const snitt = (k) => LP.snitt?.[k]?.pris ?? null;
export const kedjans = (kedja, k) => LP.kedjor.find((c) => c.kedja === kedja)?.priser?.[k] ?? null;
/** Lägsta och högsta listpris för ett drivmedel bland kedjorna. */
export function spann(k) {
  const v = KEDJOR_LP.map((c) => ({ kedja: c.kedja, pris: c.priser?.[k]?.pris })).filter((x) => x.pris != null).sort((a, b) => a.pris - b.pris);
  if (!v.length) return null;
  return { lagst: v[0].pris, hogst: v.at(-1).pris, billigast: v.filter((x) => x.pris === v[0].pris).map((x) => x.kedja), alla: v };
}
/** Senaste "gäller från" bland kedjorna för ett drivmedel. */
export const senastAndrad = (k) => KEDJOR_LP.map((c) => c.priser?.[k]?.galler_fran).filter(Boolean).sort().at(-1) ?? null;

// ---------- Egen daglig historik ----------
export const DAGAR = (existsSync(resolve(process.cwd(), "data/dagspriser.json")) ? las("data/dagspriser.json").dagar : [])
  .filter((d) => d.datum <= LP_DAG).sort((a, b) => a.datum.localeCompare(b.datum));
/** Närmast föregående dag i historiken med ett pris för drivmedlet. */
export function fore(k, d = LP_DAG) {
  const f = DAGAR.filter((x) => x.datum < d && x.snitt?.[k] != null).at(-1);
  return f ? { datum: f.datum, pris: f.snitt[k], andring: snitt(k) != null ? snitt(k) - f.snitt[k] : null } : null;
}

// ---------- Skatten i dagens listpris ----------
/** Dagens snittlistpris uppdelat i punktskatter, moms och resten (produkt, frakt, marginal). Bara bensin och diesel. */
export function delar(k, pris = snitt(k), datum = LP_DAG) {
  const typ = bransle(k)?.skatt;
  const p = periodFor(datum);
  if (pris == null || !typ || !p) return null;
  const s = p[typ];
  const moms = pris - pris / (1 + MOMS.sats);
  const rest = pris - moms - punkt(s);
  return { pris, energi: s.energi, co2: s.co2, punkt: punkt(s), moms, rest, skatt: punkt(s) + moms, andel: (punkt(s) + moms) / pris, period: p };
}

// ---------- EU:s veckopriser ----------
export const EU = las("data/eu.json");
const SE = EU.lander.SE.serie;
const kurs = new Map(SE.map((r) => [r[0], r[5]])); // EUR per SEK samma vecka
/** Sveriges veckor i kr/l: 95 och diesel med och utan skatt, samt SEK per EUR. */
export const VECKOR = SE.filter((r) => r[1] && r[5]).map((r) => ({
  datum: r[0], b95: r[1] / r[5], diesel: r[2] ? r[2] / r[5] : null, b95utan: r[3] ? r[3] / r[5] : null, dieselutan: r[4] ? r[4] / r[5] : null, sekEur: 1 / r[5],
}));
export const VECKA = VECKOR.at(-1);
export const VECKA_FORE = VECKOR.at(-2);
export const veckaFor = (d) => VECKOR.filter((v) => v.datum <= d).at(-1) ?? null;
/** Veckan ett år före en viss vecka (närmast 364 dagar bakåt). */
export const aretFore = (v = VECKA) => VECKOR.filter((x) => x.datum <= iso(new Date(Date.parse(`${v.datum}T00:00:00Z`) - 364 * 864e5))).at(-1);
export const sistaVeckor = (n) => VECKOR.slice(-n);

/** Skatteandel en vecka enligt EU-serien (pris med och utan skatt). */
export function veckoSkatt(v, typ = "b95") {
  const med = v[typ], utan = v[`${typ}utan`];
  if (!med || !utan) return null;
  const moms = med - med / (1 + MOMS.sats);
  return { pris: med, utan, moms, punkt: med / (1 + MOMS.sats) - utan, andel: (med - utan) / med };
}

export const AREN = [...new Set(VECKOR.map((v) => Number(v.datum.slice(0, 4))))];
/** Ett år ur EU-serien: medel, lägsta/högsta vecka, medel utan skatt, kronkurs och månader. */
export function ar(y) {
  const v = VECKOR.filter((x) => x.datum.startsWith(`${y}-`));
  if (!v.length) return null;
  const ext = (k, min) => v.filter((x) => x[k] != null).reduce((a, b) => ((min ? b[k] < a[k] : b[k] > a[k]) ? b : a));
  const m = (k) => medel(v.map((x) => x[k]).filter((x) => x != null));
  const manader = [...new Set(v.map((x) => x.datum.slice(0, 7)))].map((ym) => {
    const w = v.filter((x) => x.datum.startsWith(ym));
    return { ym, b95: medel(w.map((x) => x.b95)), diesel: medel(w.map((x) => x.diesel).filter((x) => x != null)), veckor: w.length };
  });
  return {
    ar: y, veckor: v.length, helt: v.length >= 48 || y < Number(VECKA.datum.slice(0, 4)),
    b95: m("b95"), diesel: m("diesel"), b95utan: m("b95utan"), dieselutan: m("dieselutan"), sekEur: m("sekEur"),
    lag: ext("b95", true), hog: ext("b95", false), dlag: ext("diesel", true), dhog: ext("diesel", false), manader,
  };
}
export const ARSDATA = AREN.map(ar);

// ---------- Länderna ----------
export const LANDER = Object.entries(EU.lander).map(([kod, l]) => ({ kod, namn: l.namn, slug: slug(l.namn) }));
/** Ett lands pris en viss vecka, omräknat till kronor med samma veckas kurs. */
export function landPris(kod, datum = VECKA.datum) {
  const r = (EU.lander[kod]?.serie ?? []).filter((x) => x[0] <= datum && x[1]).at(-1);
  const k = r && kurs.get(r[0]);
  if (!r || !k) return null;
  return { datum: r[0], b95: r[1] / k, diesel: r[2] ? r[2] / k : null, b95utan: r[3] ? r[3] / k : null, dieselutan: r[4] ? r[4] / k : null, b95eur: r[1], dieseleur: r[2] };
}
export const landSerie = (kod, n = 53) => (EU.lander[kod]?.serie ?? []).filter((r) => r[1] && kurs.get(r[0])).slice(-n)
  .map((r) => ({ x: r[0], b95: r[1] / kurs.get(r[0]), diesel: r[2] ? r[2] / kurs.get(r[0]) : null }));
