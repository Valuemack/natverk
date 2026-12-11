// Omgång 3 (2026-12-11): närmaste vårdcentraler fågelvägen med nyckeltal ur 1177:s kontaktkort och patientenkäten.
// Används på mottagnings- och kommunsidor som egen, sidspecifik data längre ned på sidan.
import { avstandKm, oppetHelg, harOppettider } from "@natverk/core/katalog.js";
import { KAT } from "../site.js";
import { info } from "./kommun.js";
import { timmarVecka, stangerSenast, klText, timText } from "./lage.js";

export function narmaste(e, n = 5, ok = () => true) {
  if (e.lat == null) return [];
  return KAT.enheter.filter((y) => y !== e && y.lat != null && ok(y)).map((y) => ({ y, km: avstandKm(e, y) })).sort((a, b) => a.km - b.km).slice(0, n);
}
/** Närmaste mottagningar utanför kommunen, avstånd från kommunens närmaste mottagning. */
export function utanfor(k, n = 4) {
  const m = new Map();
  for (const e of k.enheter) for (const { y, km } of narmaste(e, 12, (y) => y.kommunSlug !== k.slug)) {
    const f = m.get(y); if (!f || km < f.km) m.set(y, { y, km, fran: e });
  }
  return [...m.values()].sort((a, b) => a.km - b.km).slice(0, n);
}
const komma = (x) => x.toFixed(1).replace(".", ",");
export const rad = (y) => ({
  timmar: timText(timmarVecka(y)),
  stanger: klText(stangerSenast(y)),
  lordag: harOppettider(y) ? (oppetHelg(y, "sat") === true ? "ja" : "nej") : "–",
  dropin: y.extra?.dropin === true ? "ja" : "nej",
  till: info(y).npe?.till != null ? komma(info(y).npe.till) : "–",
});
