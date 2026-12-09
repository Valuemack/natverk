// Lika tider: när flera apotek stänger samtidigt får texten inte peka ut ett av dem som "sist".
import { klSlut, lista } from "../site.js";

/** Grupp med senast stängning: { tid, antal, forsta[] } ur rader och en funktion som ger stängningsminut. */
export function sistGrupp(rader, stanger) {
  if (!rader.length) return null;
  const max = Math.max(...rader.map(stanger));
  const lika = rader.filter((r) => stanger(r) === max);
  return { min: max, tid: klSlut(max), antal: lika.length, lika };
}

/**
 * "Apotek X i K, till 22.00" när ett apotek är ensamt sist, annars "3 apotek har öppet till 22.00, bland annat A och B".
 * namn(r) ger visningsnamnet för en rad.
 */
export function sistText(g, namn, { prefix = "längst öppet har" } = {}) {
  if (!g) return "";
  if (g.antal === 1) return `${prefix} ${namn(g.lika[0])}, till ${g.tid}`;
  return `${g.antal} apotek har öppet till ${g.tid}${g.antal <= 2 ? ": " : ", bland annat "}${lista(g.lika.slice(0, 2).map(namn))}`;
}

/** Tabellcell: "Namn, 10–17" eller "Namn m.fl. (3 st), 10–17". */
export const sistCell = (g, namn, tid) => (!g ? null : g.antal === 1 ? `${namn(g.lika[0])}, ${tid(g.lika[0])}` : `${g.antal} apotek till ${g.tid}, bland annat ${namn(g.lika[0])}`);

/** Apotekets namn med kommun, utan att orten står två gånger: "Kronans Apotek Boden", annars "namn i kommun" eller "namn (kommun)". */
export const medOrt = (a, form = "i") => (a.namn.toLowerCase().includes(a.kommun.toLowerCase()) ? a.namn : form === "()" ? `${a.namn} (${a.kommun})` : `${a.namn} i ${a.kommun}`);
