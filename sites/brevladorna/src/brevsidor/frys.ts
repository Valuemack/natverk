// Vilka sidor som får ändras just nu.
// - FRYSTA: test- och kontrollsidor i seo-test.json. De ändras inte under mätperioden (minst 14 dagar från
//   publiceringen 2026-12-09). Ändringar som gäller dem slås på av sig själva från FRYS_TILL (nattbygget).
// - SKYDDADE: sidor med klick eller plats 1–5 i Search Console (skyddade.json). Titel, H1, meta och svaret högst upp
//   behålls; de får bara byggas ut längre ned.
// Generatorn sätter aktuell sida innan den renderas (renderingen är synkron), så att komponenterna kan fråga.
import { url } from "./lib/seo";

type Grupp = { test?: string[]; kontroll?: string[] };
const testFil = Object.values(import.meta.glob<Grupp[]>("/seo-test.json", { eager: true, import: "default" }))[0] ?? [];
const skyddFil = Object.values(import.meta.glob<{ sidor: string[] }>("/src/brevsidor/skyddade.json", { eager: true, import: "default" }))[0];

// BL_FRYS_TILL: bara för att prova bygget efter mätperioden lokalt.
export const FRYS_TILL = process.env.BL_FRYS_TILL ?? "2026-12-10"; // ägarens beslut 2026-12-11: testerna avslutade;
const IDAG = new Date().toISOString().slice(0, 10);
const FRYSTA = new Set(testFil.flatMap((g) => [...(g.test ?? []), ...(g.kontroll ?? [])]).map((u) => u.replace("https://brevladorna.se", "") || "/"));
const SKYDDADE = new Set(skyddFil?.sidor ?? []);

let aktuell = "";
/** Anropas av generatorn med mallens sökväg innan sidan renderas. */
export const sattAktuell = (mallPath: string) => { aktuell = url(mallPath); };
/** Test- eller kontrollsida under mätperioden: ändras inte. */
export const fryst = (sajtPath: string = aktuell) => IDAG < FRYS_TILL && FRYSTA.has(sajtPath);
/** Skyddad sida (klick eller plats 1–5): titel, H1, meta och svaret överst behålls. */
export const skyddad = (sajtPath: string = aktuell) => SKYDDADE.has(sajtPath);
/** Nya ändringar (2026-12-10) gäller sidan: inte fryst. */
export const nytt = (sajtPath: string = aktuell) => !fryst(sajtPath);
export { FRYSTA };
