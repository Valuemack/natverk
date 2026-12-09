// simhallar.se: siffror som kommunsidorna och guiderna bygger på. Allt räknas fram ur data/simhallar.json
// (via KAT, med prisrättelser) och data/simskola.json (scripts/20-simskola.mjs). Ingen text här – texten finns i rost.js
// och i guiderna.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { avstandKm, grannkommuner, talText } from "@natverk/core/katalog.js";
import { KAT, harFacilitet } from "../site.js";

export const PUBLICERAD = "2026-11-30";
export const tal = (n) => talText(n);
export const median = (xs) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
export const pris = (e, k = "vuxen") => e.extra?.priser?.[k] ?? null;
export const kod = (k) => k.enheter.find((e) => e.extra?.kommunkod)?.extra.kommunkod ?? null;

// ---------- Entré ----------
export const MED_PRIS = KAT.enheter.filter((e) => pris(e) != null);
export const RIKS = {
  vuxen: median(MED_PRIS.map((e) => pris(e))),
  barn: median(KAT.enheter.map((e) => pris(e, "barn"))),
  pensionar: median(KAT.enheter.map((e) => pris(e, "pensionar"))),
  familj: median(KAT.enheter.map((e) => pris(e, "familj"))),
  antal: MED_PRIS.length,
  kommuner: new Set(MED_PRIS.map((e) => e.kommun)).size,
};
export const typMedian = (typ) => median(MED_PRIS.filter((e) => e.typ === typ).map((e) => pris(e)));
export const lanMedian = (lan) => {
  const x = MED_PRIS.filter((e) => e.lan === lan);
  return { median: median(x.map((e) => pris(e))), antal: x.length };
};
/** Närmaste bad med publicerat vuxenpris utanför kommunen. */
export const narmastPris = (k, n = 3) => (k.lat == null ? [] : MED_PRIS.filter((e) => e.kommun !== k.namn && e.lat != null)
  .map((e) => ({ e, km: avstandKm(k, e) })).sort((a, b) => a.km - b.km).slice(0, n));
/** Grannkommuner med lägsta vuxenpris. */
export const grannPriser = (k) => grannkommuner(k, KAT.kommuner, 6)
  .map((g) => ({ k: g, p: Math.min(...g.enheter.map((e) => pris(e)).filter((x) => x != null)) }))
  .filter((x) => Number.isFinite(x.p));

// ---------- Bassänger ----------
const KORT_BASSANG = /bubbel|barn|plask|spa|varm|relax|jacuzzi|undervisning|lek|pluppen|rehab/i;
export const ar50 = (b) => /50/.test(b.namn ?? "") ? !KORT_BASSANG.test(b.namn) : b.langd_m === 50 && !KORT_BASSANG.test(b.namn ?? "");
export const ar25 = (b) => !ar50(b) && (/25/.test(b.namn ?? "") || b.langd_m === 25) && !KORT_BASSANG.test(b.namn ?? "");
export const har50 = (e) => (e.extra?.bassanger ?? []).some(ar50);
export const bassanger = (e) => (e.extra?.bassanger ?? []).filter((b) => b.namn);
// Bassänger att bada i (inte bubbelpooler, jacuzzi, spa eller relaxkällor) – samma urval överallt där "varmast" visas.
export const simBassangTemp = (b) => !!b.temp_c && !/bubbel|spa|jacuzzi|relax|källa/i.test(b.namn);
export const varmast = (lista) => lista.flatMap((e) => bassanger(e).filter(simBassangTemp).map((b) => ({ e, b })))
  .sort((a, b) => b.b.temp_c - a.b.temp_c)[0] ?? null;
export const BAD_50 = KAT.enheter.filter(har50);

// ---------- Faciliteter ----------
export const FAC_KOLUMNER = [
  ["motionssim", "Motionssim"], ["rutschkana", "Rutschkana"], ["hopptorn", "Hopptorn"], ["varmbassang", "Varmbassäng"],
  ["babysim", "Babysim"], ["simskola", "Simskola"], ["bastu", "Bastu"], ["utomhusbassang", "Utomhus"],
];
export const harFac = harFacilitet;
export const arAventyr = (e) => e.typ === "äventyrsbad" || harFacilitet(e, "rutschkana") || harFacilitet(e, "aventyrsbad");

// ---------- Simskola ----------
const las = (f) => { const p = resolve(process.cwd(), f); return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : { kommuner: {} }; };
export const SIMSKOLA = las("data/simskola.json");
export const simskolaRader = (k) => SIMSKOLA.kommuner[kod(k)]?.rader ?? [];
/** Billigaste barnkurs för kommuninvånare (eller null). */
export const simskolaBarn = (k) => {
  const r = simskolaRader(k).filter((x) => x.grupp === "barn" && !x.ickeKommuninvanare);
  return r.length ? r.reduce((a, b) => (b.pris < a.pris ? b : a)) : null;
};
export const SIMSKOLA_KOMMUNER = KAT.kommuner.filter((k) => simskolaRader(k).length);
export const SIMSKOLA_RIKS = {
  barn: median(KAT.kommuner.map((k) => simskolaBarn(k)?.pris)),
  baby: median(KAT.kommuner.map((k) => Math.min(...simskolaRader(k).filter((x) => x.grupp === "baby").map((x) => x.pris))).filter(Number.isFinite)),
  vuxen: median(KAT.kommuner.map((k) => Math.min(...simskolaRader(k).filter((x) => x.grupp === "vuxen").map((x) => x.pris))).filter(Number.isFinite)),
  antal: SIMSKOLA_KOMMUNER.length,
  datum: SIMSKOLA.skapad,
};
