// Frysning under SEO-testernas mätperiod (2026-12-10). Test- och kontrollsidor i seo-test.json ändras inte förrän
// mätperioden är slut: 14 dagar från gruppens "publicerad" (masterclassen 7 steg 8). Sajten byggs varje natt, så
// ändringarna i koden slås på av sig själva det första nattbygget efter periodens slut. Flytta MATDAGAR eller
// "publicerad" i seo-test.json om testet behöver mer tid.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { UPPDATERAD } from "../site.js";
import { iso, franIso } from "@natverk/core/datum.js";

export const MATDAGAR = 14;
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
/** Dagen som frysningen räknar med: i dag, eller FRYS_DATUM=ÅÅÅÅ-MM-DD för att granska bygget efter mätperioden
 * (FRYS_DATUM=2027-01-15 npm run build -w sites/jourapotek). Bara för granskning, inte för publicering. */
export const FRYS_IDAG = process.env.FRYS_DATUM ?? UPPDATERAD;
/** Sant om sidan är test- eller kontrollsida och mätperioden pågår. */
export const fryst = (path) => (FRYST_TILL.get(path) ?? "0000") > FRYS_IDAG;
/** Sant när alla grupper som en ändring berör är färdigmätta (för länkar som skulle påverka flera frysta sidor). */
export const allaUpptinade = (...paths) => paths.every((x) => !fryst(x));
/** Sista dagen då någon sida är fryst – för loggen. */
export const SISTA_FRYSDAG = [...FRYST_TILL.values()].sort().at(-1) ?? null;

// Skyddade sidor (klick senaste 90 dagarna eller plats 1–5 för en fråga med visningar), ur Search Console
// 2026-09-09–2026-12-09. Svaret överst, titel, H1 och meta ändras inte på dem.
const sk = resolve(process.cwd(), "data/skyddade.json");
const SKYDDADE = new Set(existsSync(sk) ? JSON.parse(readFileSync(sk, "utf8")).sidor : []);
export const skyddad = (path) => SKYDDADE.has(path);
