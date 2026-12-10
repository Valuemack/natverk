// Datumsidornas avsnitt "Är <datum> en röd dag eller flaggdag?" (2026-12-10): svaret i första meningen och en tabell
// med de helgdagar och flaggdagar som ligger närmast datumet, plus namnsdagen för personerna under "Födda den …".
// Allt räknas ur lag (1989:253) om allmänna helgdagar, förordning (1982:270) om allmänna flaggdagar (via dagdata.js)
// och namnlängden (Isof). Inga meningar per sida utöver svaret: resten är tabellceller med sidans egna datum.
import { HANDELSE_LISTA, handelser } from "./dagdata.js";
import { franIso as franIsoDatum } from "@natverk/core/datum.js";
import { ALLA_NAMN, AR, iso, dagText, lista, veckodag, dagarMellan, giltigt } from "../site.js";

const versal = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fras = (s) => (/^(Sveriges|Kristi|Gustav|Nobel|FN)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
// Helgaftnar som semesterlagen (1977:480) likställer med söndag.
const SOM_SONDAG = new Set(["Midsommarafton", "Julafton", "Nyårsafton"]);

/**
 * Första meningen i avsnittet: svaret på "Är <datum> en röd dag?" för nästa gång datumet infaller.
 * rorliga = rorligaPa(k) (dagar som bara vissa år infaller på datumet).
 */
export function rodSvar(dt, nasta, rorliga) {
  if (!nasta) return null;
  const y = nasta.getUTCFullYear();
  const h = handelser(nasta);
  const flaggUtom = h.flagg.filter((f) => !h.rod.includes(f));
  const ibland = rorliga.length > 0 && rorliga.some((x) => x.ar === y);
  const ar = ibland ? `${y}` : "varje år";
  if (h.rod.length) return `Ja. Den ${dt} ${ar === "varje år" ? "är varje år" : `${y} är`} ${lista(h.rod.map(fras))}, en allmän helgdag (röd dag) enligt lagen om allmänna helgdagar${h.flagg.some((f) => h.rod.includes(f)) || flaggUtom.length ? " och dessutom allmän flaggdag" : ""}.`;
  if (h.afton.length) {
    const a = h.afton[0];
    const sondag = SOM_SONDAG.has(a);
    return `Nej. ${versal(fras(a))} ${ibland ? `${y} ` : ""}är ingen allmän helgdag enligt lag${sondag ? ", men semesterlagen likställer den med söndag och den är ledig för de flesta" : a === "Påskafton" ? ", men infaller alltid på en lördag" : ""}${flaggUtom.length ? `. Däremot är dagen allmän flaggdag (${lista(flaggUtom.map(fras))})` : ""}.`;
  }
  if (flaggUtom.length) return `Nej, ingen röd dag – men den ${dt}${ibland ? ` ${y}` : ""} är allmän flaggdag: ${lista(flaggUtom.map(fras))}.`;
  if (rorliga.length) return `Inte ${y}. Den ${dt} är ingen fast helgdag, men vissa år infaller ${lista([...new Set(rorliga.map((x) => fras(x.namn)))])} här.`;
  return null; // vanlig dag: sidans tidigare mening står kvar
}

/** Närmaste röda dag före och efter, närmaste flaggdag och helgafton efter datumet (nästa förekomst). */
export function narmasteHelger(nasta) {
  if (!nasta) return [];
  const k = iso(nasta);
  const rad = (etikett, x) => x && { etikett, x, dt: franIsoDatum(x.iso), dagar: dagarMellan(nasta, franIsoDatum(x.iso)) };
  const fore = (typ) => HANDELSE_LISTA.filter((x) => x.typ === typ && x.iso < k).at(-1);
  const efter = (typ) => HANDELSE_LISTA.find((x) => x.typ === typ && x.iso > k);
  return [
    rad("Föregående röda dag", fore("röd dag")),
    rad("Nästa röda dag", efter("röd dag")),
    rad("Nästa helgafton", efter("helgafton")),
    rad("Nästa allmänna flaggdag", efter("flaggdag")),
  ].filter(Boolean);
}
export const avstandText = (d) => (d < 0 ? `${-d} ${d === -1 ? "dag" : "dagar"} före` : `${d} ${d === 1 ? "dag" : "dagar"} efter`);
export const datumMedAr = (dt) => `${veckodag(dt)} ${dagText(iso(dt).slice(5))} ${dt.getUTCFullYear()}`;

// Förnamnet i en persons namn → dagens namnsdag i almanackan (bara exakta almanacksnamn).
const NAMNSDAG = new Map(ALLA_NAMN.filter((n) => giltigt(n, AR)).map((n) => [n.namn, n]));
/** Namnsdagen för förnamnet i "Fredrik Lindström" → { namn, datum } eller null. */
export function personNamnsdag(person) {
  const fornamn = person.split(/[\s-]/)[0];
  return NAMNSDAG.get(fornamn) ?? null;
}
