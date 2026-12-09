// SEO-våg 1 (SEO-plan-nummer-ett.md, spår A): testsidorna i seo-test.json skräddarsys med fakta; kontrollsidorna
// rörs inte. Allt här används bara när sidan finns i testgruppen, så att kontrollsidornas HTML är oförändrad.
//
// Källor (se data/LICENS-OCH-KALLOR.txt):
//   data/isof-namn.json                    Isof:s namnsidor (typ, tidigast belagt, starkaste tidsperiod, finlandssvensk dag)
//   data/wikipedia-namnsdagshistorik.json  almanackans historia per dag (svenska Wikipedias datumartiklar)
//   data/vag1-fakta.json                   redaktionens egna formuleringar, med källa per påstående
//   data/scb-topp.json                     SCB topp 100 bland folkbokförda 1999–2021 (via lib/statistik.js)
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ALLA_NAMN, SCB_ALLA, giltigt, delMmdd, MANADER } from "../site.js";
import { BEFOLKNING } from "./statistik.js";

const las = (f, std) => {
  const p = join(process.cwd(), f);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : std;
};
const TEST = las("seo-test.json", []).find((t) => t.namn === "namnsdag-v1") ?? { test: [], kontroll: [] };
const vag = (u) => new URL(u).pathname;
/** Slugs för namnsidorna i testgruppen. */
export const VAG1_NAMN = new Set(TEST.test.map(vag).map((p) => p.match(/^\/namn\/([^/]+)\/$/)?.[1]).filter(Boolean));
/** Dagar (mm-dd) för datumsidorna i testgruppen. */
export const VAG1_DAGAR = new Set(TEST.test.map(vag).map((p) => p.match(/^\/(\d+)-([a-z]+)\/$/)).filter(Boolean)
  .map((m) => `${String(MANADER.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`));

const dagNyckel = (m) => `${String(MANADER.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
/** Kontrollsidorna i testgruppen: ska inte ändras (de renderas som före omskrivningen 2026-12-03). */
export const KONTROLL_NAMN = new Set(TEST.kontroll.map(vag).map((p) => p.match(/^\/namn\/([^/]+)\/$/)?.[1]).filter(Boolean));
export const KONTROLL_DAGAR = new Set(TEST.kontroll.map(vag).map((p) => p.match(/^\/(\d+)-([a-z]+)\/$/)).filter(Boolean).map(dagNyckel));

const ISOF = las("data/isof-namn.json", { namn: {} });
// Wikitexten innehåller "&nbsp;" (t.ex. "10&nbsp;000") som annars visas bokstavligt på sidan.
const HIST = JSON.parse(JSON.stringify(las("data/wikipedia-namnsdagshistorik.json", { dagar: {} })).replace(/&nbsp;/g, "\u00a0"));
const FAKTA = las("data/vag1-fakta.json", { namn: {}, dagar: {}, kallor: {} });
export const ISOF_HAMTAD = ISOF.hamtad;
export const HIST_HAMTAD = HIST.hamtad;
export const HIST_KALLA = HIST.kalla;

/** Isof:s faktafält för ett almanacksnamn (utan brödtexten, som inte får återges). */
export function isof(namn) {
  const x = ISOF.namn[namn];
  if (!x) return null;
  const { text, ...falt } = x;
  const tvatta = (s) => s?.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+([,.])/g, "$1").replace(/\.$/, "").trim() || null;
  const MAN = MANADER.join("|");
  const fd = falt.finland?.match(new RegExp(`^(\\d{1,2} (?:${MAN}))`))?.[1] ?? null;
  return {
    ...falt,
    // Isof-sidan för Hannele har en fotnotssiffra framför årtalet ("11899" = not 1, år 1899).
    tidigast: tvatta(falt.tidigast?.replace(/\s*Starkaste tidsperiod.*$/, "").replace(/^1(1[0-9]{3})$/, "$1")),
    starkast: tvatta(falt.starkast ?? falt.tidigast?.match(/Starkaste tidsperiod\s*(.*)$/)?.[1]),
    finland: fd,
  };
}
/** Almanackans historia för en dag: { url, nuvarande, noter, perioder, finland, finlandFran } */
export const historikDag = (k) => HIST.dagar[k] ?? null;
/** Redaktionens faktatexter för ett namn eller en dag. */
export const faktaNamn = (namn) => FAKTA.namn?.[namn] ?? null;
export const faktaDag = (k) => FAKTA.dagar?.[k] ?? null;
/** Källa för en faktatext: { namn, url } ur listan i vag1-fakta.json. */
export const kalla = (id) => FAKTA.kallor?.[id] ?? null;

/** Placering bland de 100 vanligaste tilltalsnamnen för folkbokförda (SCB, 1999–2021, liknande stavningar sammanslagna). */
export function befolkningsPlats(namn) {
  for (const kon of ["K", "M"]) {
    const rader = Object.keys(BEFOLKNING[kon]).map(Number).sort((a, b) => a - b).map((ar) => {
      const i = BEFOLKNING[kon][ar].findIndex(([n]) => n === namn);
      return i < 0 ? { ar, plats: null, antal: null } : { ar, plats: i + 1, antal: BEFOLKNING[kon][ar][i][1] };
    });
    if (rader.some((r) => r.plats)) return { kon, rader };
  }
  return null;
}

/** Placering bland namnen med namnsdag samma månad, efter antal bärare 2020. */
export function manadsPlats(namn, datum) {
  const { m } = delMmdd(datum);
  const b = (n) => { const a = SCB_ALLA[n]; return a ? a[0] + a[1] : 0; };
  const lista = ALLA_NAMN.filter((n) => giltigt(n) && delMmdd(n.datum).m === m).map((n) => ({ namn: n.namn, antal: b(n.namn) })).sort((x, y) => y.antal - x.antal);
  const i = lista.findIndex((x) => x.namn === namn);
  return i < 0 ? null : { plats: i + 1, av: lista.length, forst: lista[0] };
}

/** Placering bland tilltalsnamn som oftast bärs av samma kön (SCB 2020) och samma mått år 2000 (båda könen). */
const KON_RANG = { K: null, M: null };
export function konsPlats(namn) {
  const a = SCB_ALLA[namn];
  if (!a || a[0] + a[1] === 0) return null;
  const kon = a[0] >= a[1] ? "K" : "M";
  const i = kon === "K" ? 0 : 1;
  KON_RANG[kon] ??= Object.entries(SCB_ALLA).filter(([, x]) => x[i] > 0 && x[i] >= x[1 - i]).sort((x, y) => y[1][i] - x[1][i]).map(([n]) => n);
  const plats = KON_RANG[kon].indexOf(namn) + 1;
  return plats ? { kon, plats, av: KON_RANG[kon].length } : null;
}
let RANG2000 = null;
/** Placering bland alla tilltalsnamn år 2000 (båda könen, SCB). */
export function plats2000(namn) {
  RANG2000 ??= new Map(Object.entries(SCB_ALLA).filter(([, x]) => x[4] > 0).sort((x, y) => y[1][4] - x[1][4]).map(([n], i) => [n, i + 1]));
  return RANG2000.get(namn) ?? null;
}
