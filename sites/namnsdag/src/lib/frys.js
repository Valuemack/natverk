// Frysning under SEO-testernas mätperiod (seo-test.json). En sida som är test- eller kontrollsida i en grupp vars
// mätperiod pågår får inga nya avsnitt eller länkar; ändringarna slås på av sig själva i nattbygget när perioden är slut.
// Mätperiod: MATDAGAR dagar från gruppens "publicerad" (SEO-plan: minst 14 dagar). Grupper utan datum fryser inget.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { UPPDATERAD, iso, plusDagar } from "../site.js";

export const MATDAGAR = 14;
const p = join(process.cwd(), "seo-test.json");
const GRUPPER = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
// Ägarens beslut 2026-12-11: testerna är avslutade – "frystTill" i seo-test.json slår av frysningen direkt.
const slut = (g) => g.frystTill ?? iso(plusDagar(new Date(`${g.publicerad}T00:00:00Z`), MATDAGAR));
const vag = (u) => new URL(u).pathname;

/** Grupper vars mätperiod pågår i dag. */
const PAGAENDE = GRUPPER.filter((g) => g.publicerad && UPPDATERAD < slut(g));
const FRYSTA = new Set(PAGAENDE.flatMap((g) => [...(g.test ?? []), ...(g.kontroll ?? [])].map(vag)));

/** true om sidan (sökväg, t.ex. "/27-juni/") är test- eller kontrollsida under pågående mätperiod. */
export const fryst = (sokvag) => FRYSTA.has(sokvag);
/** Sista dagen sidan är fryst (ISO), eller null. */
export const frystTill = (sokvag) => {
  const g = PAGAENDE.filter((x) => [...(x.test ?? []), ...(x.kontroll ?? [])].map(vag).includes(sokvag));
  return g.length ? g.map(slut).sort().at(-1) : null;
};
