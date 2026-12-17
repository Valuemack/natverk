// Statistik per kommun, län och hela landet för kommunsidorna (data/kommundata.json från scripts/08).
// Allt räknas en gång per bygge; kommunsidorna jämför sedan kommunen med länet och riket.
import "./jourplats.js"; // Jour och närakut i rätt kommun enligt 1177-adressen (före all användning av datan).
import D from "../../data/kommundata.json";
import NO from "../data/naromrade.json";
import { oppetHelg, sentOppet, tolkaIntervall, DAGAR, harOppettider } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";
import { etjanst } from "./unik.js";

export { D };
const hsa = (e) => e.extra?.hsa_id;
// Boka tid, förnya recept och digital vård tolkas på ett ställe, etjanst() i lib/unik.js, så att kommunsidor,
// startsidan och mottagningssidorna visar samma sak (2026-12-09; kommundata.json:s fält var snävare, t.ex. räknades
// bara e-tjänsten "Boka tid" och inte "Boka tid direkt").
const _info = new Map();
export const info = (e) => {
  if (!_info.has(e)) {
    const d = D.enhet[hsa(e)] ?? { npe: null, boka: null, recept: null, digital: null, journal: null, ko: false };
    const t = etjanst(e);
    _info.set(e, { ...d, boka: t?.boka === "direkt", recept: !!t?.recept, digital: !!t?.digital });
  }
  return _info.get(e);
};

/** Tidigaste öppning en vardag (minuter) – null om tider saknas. */
export const forstaOppning = (e) => {
  if (!e.oppettider) return null;
  const s = DAGAR.slice(0, 5).flatMap((d) => (tolkaIntervall(e.oppettider[d]) ?? []).map(([a]) => a));
  return s.length ? Math.min(...s) : null;
};
export const minText = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;

const medel = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Nyckeltal för en grupp vårdcentraler. Andelar i procent (heltal), betyg som medel 0–100. */
export function stat(enheter) {
  const n = enheter.length;
  const tider = enheter.filter(harOppettider);
  const npe = enheter.map((e) => info(e).npe).filter(Boolean);
  const andel = (xs, av = n) => (av ? Math.round((100 * xs.length) / av) : null);
  return {
    n,
    privat: enheter.filter((e) => e.extra?.huvudman === "privat").length,
    region: enheter.filter((e) => e.extra?.huvudman === "region").length,
    privatAndel: andel(enheter.filter((e) => e.extra?.huvudman === "privat")),
    dropin: enheter.filter((e) => e.extra?.dropin === true),
    dropinProv: enheter.filter((e) => e.extra?.dropin === false && e.extra?.dropin_endast_provtagning),
    dropinAndel: andel(enheter.filter((e) => e.extra?.dropin === true)),
    nTider: tider.length,
    lordag: tider.filter((e) => oppetHelg(e, "sat") === true),
    sondag: tider.filter((e) => oppetHelg(e, "sun") === true),
    kvall: tider.filter(sentOppet),
    helgAndel: andel(tider.filter((e) => oppetHelg(e, "sat") === true || oppetHelg(e, "sun") === true), tider.length),
    boka: enheter.filter((e) => info(e).boka),
    bokaAndel: andel(enheter.filter((e) => info(e).boka)),
    digital: enheter.filter((e) => info(e).digital),
    ko: enheter.filter((e) => info(e).ko),
    nNpe: npe.length,
    till: medel(npe.map((x) => x.till)),
    bem: medel(npe.map((x) => x.bem).filter((x) => x != null)),
    kont: medel(npe.map((x) => x.kont).filter((x) => x != null)),
    svar: npe.reduce((s, x) => s + x.svar, 0),
  };
}

export const RIKET = stat(KAT.enheter);
const lanCache = new Map();
export const lanStat = (lanNamn) => {
  if (!lanCache.has(lanNamn)) lanCache.set(lanNamn, stat(KAT.enheter.filter((e) => e.lan === lanNamn)));
  return lanCache.get(lanNamn);
};

/** Rangordning av kommunerna (med minst 3 vårdcentraler i enkäten) efter tillgänglighet, 1 = högst. */
const rang = KAT.kommuner.map((k) => ({ k, s: stat(k.enheter) })).filter((x) => x.s.nNpe >= 3).sort((a, b) => b.s.till - a.s.till);
export const tillRang = (k) => { const i = rang.findIndex((x) => x.k === k); return i < 0 ? null : { plats: i + 1, av: rang.length }; };

// BVC, barnmorske- och ungdomsmottagningar per kommun (ombyggnaden 2026-12-17). Härledningen i kommundata.json lade
// mottagningarna i kommun efter 1177:s koordinat, och den hamnar ibland i grannkommunen (Ale ungdomsmottagning i
// Älvängen räknades till Kungälv, Ales BVC saknades helt). Nu placeras de efter postorten i besöksadressen när orten
// bara finns i en kommun i katalogen, annars efter 1177:s kommun. Underlag: src/data/naromrade.json (1177:s register
// per vårdtyp, hela landet). Gäller alla sidor, så att antalen är desamma överallt.
const ortTillKommun = new Map();
for (const e of KAT.enheter) if (e.ort) { const o = e.ort.toLowerCase(); (ortTillKommun.get(o) ?? ortTillKommun.set(o, new Set()).get(o)).add(e.kommun); }
const kodFranNamn = new Map(KAT.kommuner.map((k) => [k.namn, k.enheter[0]?.extra?.kommunkod]));
const postort = (a) => String(a ?? "").split(",").at(-1)?.replace(/\d{3}\s?\d{2}/g, "").trim().toLowerCase() || null;
const VARDTYP = { bvc: NO.bvc ?? [], mvc: NO.mvc ?? [], umo: NO.umo ?? [] };
const PER_KOMMUN = new Map();
for (const [typ, lista] of Object.entries(VARDTYP)) for (const m of lista) {
  const o = postort(m.adress), ks = o && ortTillKommun.get(o);
  const kommun = ks && ks.size === 1 ? [...ks][0] : m.kommun;
  const kk = kodFranNamn.get(kommun);
  if (!kk) continue;
  const rad = PER_KOMMUN.get(kk) ?? PER_KOMMUN.set(kk, { bvc: [], mvc: [], umo: [] }).get(kk);
  rad[typ].push({ namn: m.namn, adress: m.adress, url: m.url, lat: m.lat ?? null, lon: m.lon ?? null });
}
for (const r of PER_KOMMUN.values()) for (const typ of Object.keys(r)) r[typ].sort((a, b) => (a.namn < b.namn ? -1 : a.namn > b.namn ? 1 : 0));
const _extra = new Map();
export const kommunExtra = (k) => {
  const kk = k.enheter[0]?.extra?.kommunkod;
  if (!_extra.has(kk)) {
    const d = D.kommun[kk] ?? { bvc: [], mvc: [], umo: [], prov: 0, dsm: 0, jour: [] };
    const v = PER_KOMMUN.get(kk) ?? { bvc: [], mvc: [], umo: [] };
    _extra.set(kk, { ...d, bvc: v.bvc, mvc: v.mvc, umo: v.umo });
  }
  return _extra.get(kk);
};
export const NPE_PERIOD = D.npePeriod;
