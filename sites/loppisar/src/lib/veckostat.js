// Öppettidsstatistik som räknas fram ur butiksregistret vid bygget. Används av startsidan och kedjesidorna,
// så att varje sida visar siffror för just sina butiker (inga fasta texter).
import { DAGAR, DAGNAMN, tolkaIntervall } from "@natverk/core/katalog.js";
import { riktigaTider } from "../grind.js";

const klock = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}.${String(min % 60).padStart(2, "0")}`;
const typvarde = (xs) => {
  const m = new Map();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? null;
};
// Dygnet-runt-värden (00–24, t.ex. obemannade bytesbodar i öppna kartdata) räknas som öppet men påverkar inte
// "vanligast/senast stänger" – annars skulle två butiker styra hela kolumnen.
const intervall = (e, d) => tolkaIntervall(e.oppettider?.[d]) ?? [];
const dygnet = (e, d) => intervall(e, d).some(([a, b]) => b - a >= 16 * 60);

/** Per veckodag: antal öppna butiker, vanligaste öppnings- och stängningstid, tidigast öppnar och senast stänger. */
export function veckoprofil(enheter) {
  const T = enheter.filter(riktigaTider);
  return {
    medTider: T.length,
    dagar: DAGAR.map((d) => {
      const oppna = T.filter((e) => intervall(e, d).length > 0);
      const vanliga = oppna.filter((e) => !dygnet(e, d));
      const start = vanliga.map((e) => intervall(e, d)[0][0]);
      const slut = vanliga.map((e) => intervall(e, d).at(-1)[1]);
      return {
        d, namn: DAGNAMN[d], oppna: oppna.length,
        oppnar: start.length ? klock(typvarde(start)) : null,
        stanger: slut.length ? klock(typvarde(slut)) : null,
        tidigast: start.length ? klock(Math.min(...start)) : null,
        senast: slut.length ? klock(Math.max(...slut)) : null,
      };
    }),
  };
}

/** Den halvtimme på en viss dag då flest butiker har öppet samtidigt. */
export function flestSamtidigt(enheter, d) {
  const T = enheter.filter(riktigaTider);
  let bast = { tid: null, antal: 0 };
  for (let t = 6 * 60; t < 22 * 60; t += 30) {
    const n = T.filter((e) => intervall(e, d).some(([a, b]) => a <= t && b >= t + 30)).length;
    if (n > bast.antal) bast = { tid: `${klock(t)}–${klock(t + 30)}`, antal: n };
  }
  return bast;
}

/** Veckodagen då flest butiker har öppet. */
export const bastaDag = (profil) => [...profil.dagar].sort((a, b) => b.oppna - a.oppna)[0];
