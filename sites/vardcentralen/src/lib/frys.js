// Frysning under SEO-testernas mätperiod (2026-12-11, samma mönster som sites/jourapotek/src/lib/frys.js).
// Test- och kontrollsidor i seo-test.json ändras inte förrän mätperioden är slut: 14 dagar från gruppens "publicerad"
// (masterclassen 7 steg 8). Sajten byggs varje natt, så ändringar som väntar på frysningen (sammanslagningarna i
// lib/sammanslagning.js) slås på av sig själva i första nattbygget efter periodens slut.
// FRYS_DATUM=ÅÅÅÅ-MM-DD bygger som om det vore den dagen (bara för frysningen), för att granska det som väntar.
// Obs: lib/unik.js har en egen, äldre frysning av sidornas innehåll som inte går ut; den här filen styr bara
// sammanslagningarna.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso, franIso } from "@natverk/core/datum.js";

export const MATDAGAR = 14;
export const IDAG = process.env.FRYS_DATUM ?? iso(idagStockholm());
const p = resolve(process.cwd(), "seo-test.json");
const GRUPPER = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : [];
// Ägarens beslut 2026-12-11: testerna är avslutade – "frystTill" i seo-test.json slår av frysningen direkt.
const slut = (g) => g.frystTill ?? iso(new Date(franIso(g.publicerad).getTime() + MATDAGAR * 86400000));
const sokvag = (u) => u.replace(/^https?:\/\/[^/]+/, "");

/** Sökväg -> första dagen efter mätperioden (den senaste om sidan ingår i flera grupper). */
const FRYST_TILL = new Map();
for (const g of GRUPPER) {
  if (!g.publicerad) continue;
  for (const u of [...(g.test ?? []), ...(g.kontroll ?? [])]) {
    const s = sokvag(u), d = slut(g);
    if (!FRYST_TILL.has(s) || FRYST_TILL.get(s) < d) FRYST_TILL.set(s, d);
  }
}
/** Sant om sidan är test- eller kontrollsida och mätperioden pågår. */
export const fryst = (path) => (FRYST_TILL.get(path) ?? "0000") > IDAG;
/** Dagen då den sista frysta sidan släpps. */
export const FRYS_SLUT = [...FRYST_TILL.values()].sort().at(-1) ?? null;
/** Sant när ingen sida längre är fryst (för ändringar som berör länkar på många frysta sidor). */
export const allaUpptinade = () => !FRYS_SLUT || FRYS_SLUT <= IDAG;
