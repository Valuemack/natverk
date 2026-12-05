// Rena hjälpfunktioner (ingen filläsning) som avgör sidstrukturen och formaterar öppettider.
// Testas i test/urval.test.js.
import { DAGAR, tolkaIntervall } from "@natverk/core/katalog.js";

// En stad får en egen stadsguide först när den har så här många butiker i registret. Färre butiker räcker inte till
// en sida med eget innehåll – då står butikerna i stadsregistret (/stader/) och på kedjesidorna.
// 30 är valt så att varje guide når minst 1 500 ord med belagda uppgifter (publiceringsspärren); Uppsala och
// Linköping (24 och 23 butiker 2026-11-19) blev för tunna som egna sidor och står i registret.
export const MIN_STADSGUIDE = 30;

export const KORTDAG = { mon: "Mån", tue: "Tis", wed: "Ons", thu: "Tor", fri: "Fre", sat: "Lör", sun: "Sön" };

/** Har butiken minst en dag med en känd öppettid (inte bara "stängt" eller okänt)? */
export const kandaTider = (e) => !!e.oppettider && DAGAR.some((d) => (tolkaIntervall(e.oppettider[d]) ?? []).length > 0);

/** Intervallen för en dag, [] om stängt eller okänt. */
export const intervall = (e, d) => tolkaIntervall(e.oppettider?.[d]) ?? [];

const klocka = (m) => {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return mm ? `${h}.${String(mm).padStart(2, "0")}` : String(h);
};

/** Kort text för en dag i butikens tidtabell: "11–18", "10–13, 14–17", "stängt" eller "?" (okänt). */
export function dagCell(v) {
  const iv = tolkaIntervall(v);
  if (iv === null) return "?";
  if (!iv.length) return "stängt";
  if (iv.length === 1 && iv[0][1] - iv[0][0] >= 24 * 60 - 1) return "dygnet runt";
  return iv.map(([a, b]) => `${klocka(a)}–${klocka(b)}`).join(", ");
}

export const klockText = klocka;

const SMADAG = { mon: "mån", tue: "tis", wed: "ons", thu: "tor", fri: "fre", sat: "lör", sun: "sön" };
/** Veckan på en rad, intilliggande dagar med samma tid ihop: "mån–fre 10–18, lör 10–16". Okända dagar hoppas över. */
export function veckaKort(e) {
  if (!kandaTider(e)) return null;
  const delar = [];
  let i = 0;
  while (i < DAGAR.length) {
    const c = dagCell(e.oppettider[DAGAR[i]]);
    let j = i;
    while (j + 1 < DAGAR.length && dagCell(e.oppettider[DAGAR[j + 1]]) === c) j++;
    if (c !== "stängt" && c !== "?") delar.push(`${SMADAG[DAGAR[i]]}${j > i ? `${j === i + 1 ? ", " : "–"}${SMADAG[DAGAR[j]]}` : ""} ${c}`);
    i = j + 1;
  }
  return delar.join("; ");
}

/** Timmar med öppet per vecka enligt ordinarie tider, eller null. */
export function timmarPerVecka(e) {
  if (!kandaTider(e)) return null;
  let min = 0;
  for (const d of DAGAR) for (const [a, b] of intervall(e, d)) min += b - a;
  return Math.round(min / 60);
}

/** Kommuner som får en stadsguide: minst `min` butiker, flest först. */
export function valjStader(butiker, min = MIN_STADSGUIDE) {
  const per = new Map();
  for (const e of butiker) if (e.kommun) per.set(e.kommun, (per.get(e.kommun) ?? 0) + 1);
  return [...per].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv")).map(([k]) => k);
}

/**
 * Var en butik "bor" på sajten (dit klistrade knappen och register länkar):
 *   kedja med egen sida   → /kedjor/<kedja>/#<id>
 *   kedja utan egen sida  → /kedjor/#<id> (de mindre kedjorna har var sitt avsnitt på kedjeöversikten)
 *   fristående i en stad med stadsguide → /stader/<stad>/#<id>
 *   övriga fristående     → /stader/#<id> (stadsregistret)
 */
export function hemAdress(e, { kedja, stadSlug }) {
  if (kedja) return kedja.egenSida ? `/kedjor/${kedja.slug}/#${e.id}` : `/kedjor/#${e.id}`;
  if (stadSlug) return `/stader/${stadSlug}/#${e.id}`;
  return `/stader/#${e.id}`;
}

/** Webbadresser som flera butiker delar (t.ex. en kedjas startsida) räknas inte som butikens egen sida. */
export function deladeWebbar(butiker) {
  const n = new Map();
  for (const e of butiker) if (e.webb) n.set(e.webb, (n.get(e.webb) ?? 0) + 1);
  return new Set([...n].filter(([, c]) => c > 1).map(([w]) => w));
}
