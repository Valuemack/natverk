// Egen data för guiderna om att skänka: när och var organisationernas butiker går att besöka (och därmed lämna gåvor,
// eftersom Röda Korset, PMU och Stockholms Stadsmission skriver att gåvor lämnas under butikens öppettider) och hur
// välgörenhetsbutikerna fördelar sig per län. Räknas fram vid bygget ur butiksregistret.
import { DAGAR, tolkaIntervall } from "@natverk/core/katalog.js";
import { riktigaTider } from "../grind.js";
import { orgNyckel, ORG } from "./organisationer.js";
import { sondagsoppen, lordagsoppen, timmarVecka } from "./butik.js";
import { KAT } from "../site.js";

const VARDAG = DAGAR.slice(0, 5);
/** Öppet efter kl. 18 minst en vardag. */
export const kvallsoppen = (e) => riktigaTider(e) && VARDAG.some((d) => (tolkaIntervall(e.oppettider[d]) ?? []).some(([, b]) => b > 18 * 60));
/** Antal vardagar med öppet. */
const vardagar = (e) => VARDAG.filter((d) => (tolkaIntervall(e.oppettider[d]) ?? []).length > 0).length;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

/** Öppettidsprofil per organisation (bara organisationer med minst 3 butiker med kända tider). */
export function tidsprofil() {
  const per = new Map();
  for (const e of KAT.enheter) {
    const k = orgNyckel(e);
    if (!k) continue;
    if (!per.has(k)) per.set(k, []);
    per.get(k).push(e);
  }
  return [...per].map(([k, E]) => {
    const T = E.filter(riktigaTider);
    return {
      k, namn: ORG[k]?.namn ?? k, antal: E.length, medTider: T.length,
      lordag: pct(T.filter(lordagsoppen).length, T.length),
      sondag: pct(T.filter(sondagsoppen).length, T.length),
      kvall: pct(T.filter(kvallsoppen).length, T.length),
      timmar: median(T.map(timmarVecka)),
      vardagar: median(T.map(vardagar)),
    };
  }).filter((x) => x.medTider >= 3).sort((a, b) => b.antal - a.antal);
}

/** Välgörenhetsbutiker per län: totalt, andel av alla butiker och största organisation. */
export function lanFordelning() {
  return KAT.lan.map((l) => {
    const E = KAT.enheter.filter((e) => e.lan === l.namn);
    const V = E.filter((e) => e.valgorenhet);
    const orgs = new Map();
    for (const e of V) { const k = orgNyckel(e) ?? e.kedja ?? "Lokal förening"; orgs.set(k, (orgs.get(k) ?? 0) + 1); }
    const topp = [...orgs].sort((a, b) => b[1] - a[1]);
    const folk = l.folk ?? null;
    return {
      lan: l, alla: E.length, valg: V.length, andel: pct(V.length, E.length), orgs: orgs.size,
      topp: topp[0] ? { namn: ORG[topp[0][0]]?.namn.replace(/ \(f\.d\..*\)/, "") ?? topp[0][0], antal: topp[0][1] } : null,
      perValg: folk && V.length ? Math.round(folk / V.length / 1000) * 1000 : null,
    };
  }).sort((a, b) => b.valg - a.valg);
}

/** Totalsiffror för hela landet. */
export function riket() {
  const V = KAT.enheter.filter((e) => e.valgorenhet);
  const T = V.filter(riktigaTider);
  return { alla: KAT.enheter.length, valg: V.length, medTider: T.length, sondag: T.filter(sondagsoppen).length, lordag: T.filter(lordagsoppen).length, kvall: T.filter(kvallsoppen).length };
}
