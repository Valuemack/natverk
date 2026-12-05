// Siffror som räknas ur butikernas ordinarie öppettider vid bygget. Varje sida räknar på sina egna butiker.
import { DAGAR, DAGNAMN } from "@natverk/core/katalog.js";
import { intervall, kandaTider, timmarPerVecka, klockText } from "./urval.js";

const vanligast = (xs) => {
  const m = new Map();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? null;
};
const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
// Dygnet-runt-värden (obemannade bodar i kartdata) får inte styra "vanligast öppnar/stänger".
const heldag = (e, d) => intervall(e, d).some(([a, b]) => b - a >= 16 * 60);

export function profil(butiker) {
  const T = butiker.filter(kandaTider);
  const oppen = (e, d) => intervall(e, d).length > 0;
  const vardagKvall = (e) => DAGAR.slice(0, 5).some((d) => intervall(e, d).some(([, b]) => b > 18 * 60 && b < 24 * 60));
  return {
    alla: butiker.length,
    medTider: T.length,
    lordag: T.filter((e) => oppen(e, "sat")).length,
    sondag: T.filter((e) => oppen(e, "sun")).length,
    kvall: T.filter(vardagKvall).length,
    mandagStangt: T.filter((e) => !oppen(e, "mon")).length,
    timmar: median(T.map(timmarPerVecka)),
    dagarIVeckan: median(T.map((e) => DAGAR.filter((d) => oppen(e, d)).length)),
    dagar: DAGAR.map((d) => {
      const O = T.filter((e) => oppen(e, d));
      const V = O.filter((e) => !heldag(e, d));
      const start = V.map((e) => intervall(e, d)[0][0]);
      const slut = V.map((e) => intervall(e, d).at(-1)[1]);
      return {
        d, namn: DAGNAMN[d], oppna: O.length,
        oppnar: start.length ? klockText(vanligast(start)) : null,
        stanger: slut.length ? klockText(vanligast(slut)) : null,
        senast: slut.length ? klockText(Math.max(...slut)) : null,
      };
    }),
  };
}

export const procent = (a, b) => (b ? Math.round((100 * a) / b) : 0);

/** Butikerna med flest öppettimmar per vecka (bara de med kända tider). */
export const mestOppet = (butiker, n = 3) => butiker.filter(kandaTider).map((e) => ({ e, t: timmarPerVecka(e) })).sort((a, b) => b.t - a.t).slice(0, n);

/** Butiker som har öppet en viss dag. */
export const oppnaPa = (butiker, d) => butiker.filter((e) => intervall(e, d).length > 0);
