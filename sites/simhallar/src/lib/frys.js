// Frysning under SEO-testernas mätperiod (skribentomgång 1, 2026-12-11). Test- och kontrollsidor i seo-test.json får inga
// nya avsnitt, rubriker, titlar eller metabeskrivningar förrän mätperioden är slut: 14 dagar från gruppens "publicerad"
// (masterclassen 7 steg 8, samma regel som jourapotek). Sajten byggs varje natt, så det som väntar slås på av sig självt i
// det första nattbygget efter periodens slut. Simulera med BYGGDATUM=2026-12-24 npm run build -w sites/simhallar.
// Datarättelser (fel uppgift på sidan) räknas inte som ändring och gäller direkt, som tidigare (seo-test.json "andring").
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, franIso } from "@natverk/core/datum.js";

export const MATDAGAR = 14;
// FRYS_DATUM=ÅÅÅÅ-MM-DD styr bara frysningen (som parkeringar/jourapotek), för att granska det som väntar; övriga datumregler följer dagen.
const IDAG = process.env.FRYS_DATUM ?? iso(idagStockholm());
const p = resolve(process.cwd(), "seo-test.json");
const GRUPPER = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
// Ägarens beslut 2026-12-11: testerna är avslutade – "frystTill" i seo-test.json slår av frysningen direkt.
const slut = (g) => g.frystTill ?? iso(new Date(franIso(g.publicerad).getTime() + MATDAGAR * 86400000));
const sokvag = (u) => u.replace(/^https?:\/\/[^/]+/, "");

/** Sökväg -> sista dagen i mätperioden (den senaste om sidan ingår i flera grupper). */
const FRYST_TILL = new Map();
for (const g of GRUPPER) {
  if (!g.publicerad) continue;
  for (const u of [...(g.test ?? []), ...(g.kontroll ?? [])]) {
    const s = sokvag(u), d = slut(g);
    if (!FRYST_TILL.has(s) || FRYST_TILL.get(s) < d) FRYST_TILL.set(s, d);
  }
}
/** Sant om sidan är test- eller kontrollsida och mätperioden pågår. */
/** Dagen som frysningen räknar med (FRYS_DATUM eller i dag). */
export const FRYS_IDAG = IDAG;
export const fryst = (path) => (FRYST_TILL.get(path) ?? "0000") >= IDAG;
/** Sista frysdagen för en sida, eller null. */
export const frystTill = (path) => FRYST_TILL.get(path) ?? null;
