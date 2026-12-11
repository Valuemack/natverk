// Frysning under SEO-testernas mätperiod (skribentomgång 1, varv 2, 2026-12-11). Samma regel som jourapotek och
// simhallar: test- och kontrollsidor i seo-test.json får inga nya avsnitt, rubriker, titlar eller metabeskrivningar
// förrän mätperioden är slut, 14 dagar från gruppens "publicerad" (masterclassen 7 steg 8). Sajten byggs varje natt,
// så det som väntar slås på av sig självt i det första nattbygget efter periodens slut.
//
// Grupper utan "publicerad" (testet är förberett men inte startat, t.ex. biblioteken-v4) räknas som frysta tills
// datumet sätts – annars skulle testsidorna ändras innan mätningen ens har börjat.
//
// Granskning av det som väntar: FRYS_DATUM=ÅÅÅÅ-MM-DD npm run build -w sites/biblioteken bygger som om det vore det
// datumet (ostartade grupper räknas då som färdigmätta). Bara för granskning, aldrig för publicering.
//
// Datarättelser (fel tid eller adress, src/data/rattelser.json) räknas inte som ändring och gäller direkt, som
// tidigare omgångar (noterat i seo-test.json under "andring_…").
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, franIso } from "@natverk/core/datum.js";

// Ägarens beslut 2026-12-11: testerna är avslutade – "frystTill" i seo-test.json slår av frysningen direkt.
export const MATDAGAR = 14;
export const FRYS_DATUM = process.env.FRYS_DATUM ?? null;
export const IDAG = FRYS_DATUM ?? iso(idagStockholm());
const p = resolve(process.cwd(), "seo-test.json");
const GRUPPER = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
const slut = (g) => g.frystTill ?? (g.publicerad ? iso(new Date(franIso(g.publicerad).getTime() + MATDAGAR * 86400000)) : FRYS_DATUM ? "0000-00-00" : "9999-12-31");
const sokvag = (u) => u.replace(/^https?:\/\/[^/]+/, "");

/** Sökväg -> sista dagen i mätperioden (den senaste om sidan ingår i flera grupper). */
const FRYST_TILL = new Map();
for (const g of GRUPPER) {
  for (const u of [...(g.test ?? []), ...(g.kontroll ?? [])]) {
    const s = sokvag(u), d = slut(g);
    if (!FRYST_TILL.has(s) || FRYST_TILL.get(s) < d) FRYST_TILL.set(s, d);
  }
}
/** Sant om sidan är test- eller kontrollsida och mätperioden pågår (sista dagen ingår). */
export const fryst = (path) => (FRYST_TILL.get(path) ?? "0000") >= IDAG;
/** Sista frysdagen för en sida, eller null. */
export const frystTill = (path) => FRYST_TILL.get(path) ?? null;
