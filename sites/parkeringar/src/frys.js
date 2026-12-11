// Frysning av sidor i pågående SEO-test (SIDSTANDARD 5 och 6.6, seo-test.json). Test- och kontrollsidor får inte ändras
// under mätperioden. Ändringar som förbereds för en sådan sida skrivs bakom fryst(href) och syns först när gruppens
// mätperiod är slut: gruppens "frystTill" (ÅÅÅÅ-MM-DD) om den finns, annars publicerad + 14 dagar (masterclassen 7B:
// mät efter 2–4 veckor). Sajten byggs varje natt (.github/workflows/dagligt-bygge.yml), så ändringen går ut natten
// efter slutdatum utan att någon behöver göra något. En sida i flera grupper är fryst till den senaste gruppens slut.
// FRYS_DATUM=ÅÅÅÅ-MM-DD bygger som om det vore det datumet, för att granska de förberedda ändringarna (inte för publicering).
import { readFileSync, existsSync } from "node:fs";

const DAGAR = 14; // samma mätperiod som övriga sajter (jourapotek, namnsdag, brevladorna)
const grupper = existsSync("seo-test.json") ? JSON.parse(readFileSync("seo-test.json", "utf8")) : [];
const plusDagar = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const sokvag = (u) => String(u).replace(/^https?:\/\/[^/]+/, "");
const SLUT = new Map();
for (const g of grupper) {
  if (!g.publicerad) continue;
  const slut = g.frystTill ?? plusDagar(g.publicerad, DAGAR);
  for (const u of [...(g.test ?? []), ...(g.kontroll ?? [])]) {
    const p = sokvag(u);
    if (!SLUT.has(p) || SLUT.get(p) < slut) SLUT.set(p, slut);
  }
}
export const IDAG = process.env.FRYS_DATUM ?? new Date().toISOString().slice(0, 10);
/** Sant om sidan ingår i ett SEO-test vars mätperiod inte är slut. */
export const fryst = (href) => SLUT.has(href) && IDAG < SLUT.get(href);
/** Datum då sidan släpps (ÅÅÅÅ-MM-DD), eller null om den inte ingår i något test. */
export const frystTill = (href) => SLUT.get(href) ?? null;
