// Frysning under SEO-testernas mätperiod, efter mönster av sites/jourapotek/src/lib/frys.js (2026-12-11). Används för
// sammanslagningarna (lib/sammanslagning.js): en test- eller kontrollsida i seo-test.json är fryst i 14 dagar från
// gruppens "publicerad" (masterclassen 7 steg 8). Sajten byggs varje natt, så det som väntar slås på av sig självt i
// första nattbygget efter periodens slut. lib/testsidor.js styr som förut vad som byggs om på de pågående testsidorna.
// FRYS_DATUM=ÅÅÅÅ-MM-DD bygger som om det vore det datumet, för att granska det som väntar (inte för publicering).
// Läser inte site.js (site.js läser lib/sammanslagning.js, som läser den här filen).
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, franIso } from "@natverk/core/datum.js";

export const MATDAGAR = 14;
export const FRYS_IDAG = process.env.FRYS_DATUM ?? iso(idagStockholm());
const p = resolve(process.cwd(), "seo-test.json");
export const GRUPPER = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
// Ägarens beslut 2026-12-11: testerna är avslutade – "frystTill" i seo-test.json slår av frysningen direkt.
export const slut = (g) => g.frystTill ?? iso(new Date(franIso(g.publicerad).getTime() + MATDAGAR * 86400000));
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
export const fryst = (path) => (FRYST_TILL.get(path) ?? "0000") > FRYS_IDAG;
/** Sista dagen då någon sida är fryst – för loggen. */
export const SISTA_FRYSDAG = [...FRYST_TILL.values()].sort().at(-1) ?? null;
