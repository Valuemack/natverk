// Sammanslagning 2026-12-03 (ägarens godkännande, scripts/seo/REGLER-AGENTER.md). Tunna sidor utan egen efterfrågan
// i Search Console (31 aug–30 nov 2026) blir avsnitt med ankare på en starkare sida i samma ämne och får 301.
// Den här filen är enda källan för (1) vilka sidor som byggs, (2) interna länkar och (3) dist/_redirects, som skrivs
// och kontrolleras av integrationen i astro.config.mjs. Underlag och beslut per URL: sammanslagning-forslag.csv.
//
//   /pask/2027/              → /pask/#ar-2027          (helgen ett visst år blir ett årsavsnitt på helgens ämnessida)
//   /midsommar/2027/         → /2027/#midsommar        (ämnessidan är kontroll- eller testsida i seo-test.json: årssidan tar emot)
//   /julafton/2027/, /nyarsafton/2027/ → /2027/#jul-och-nyar
//   /langfredagen/ m.fl.     → /pask/#langfredagen     (påskens enskilda dagar samlas på påsksidan)
//   /klamdagar/2028/         → /klamdagar/#ar-2028     (utom /klamdagar/2027/, kontrollsida)
//   /arbetsdagar/2028/       → /arbetsdagar/#ar-2028
//   /flaggdagar/2028/        → /flaggdagar/#ar-2028
import { GRUPPER, helgArHref } from "./ledighet.js";

const spann = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** År som hade egna sidor i sitemapen 2026-12-03. Frysta: de här sidtyperna får inga nya årssidor. */
export const PUBLICERADE_AR = spann(2024, 2032);
export const PUBLICERADE_HELG_AR = spann(2025, 2030);

/** Klämdagssidor som behålls som egna sidor (kontrollsida i seo-test.json). */
export const KLAM_EGNA = [2027];

/** Helger vars ämnessida är test- eller kontrollsida: årsavsnittet finns i stället på årssidan. */
const TILL_ARSIDA = { midsommar: "midsommar", julafton: "jul-och-nyar", nyarsafton: "jul-och-nyar" };
/** Helger som får årsavsnitt (#ar-2027) på sin ämnessida. */
export const HELG_MED_ARSAVSNITT = GRUPPER.map((g) => g.slug).filter((s) => !TILL_ARSIDA[s]);

/** Påskens enskilda dagar: egen sida → avsnitt på påsksidan. */
export const DELDAGAR = { langfredagen: "pask", paskafton: "pask", "annandag-pask": "pask" };

/** Mål för helgen ett visst år (gruppens slug, t.ex. "pask"). */
export const helgArMal = (gslug, y) => (TILL_ARSIDA[gslug] ? `/${y}/#${TILL_ARSIDA[gslug]}` : `/${gslug}/#ar-${y}`);
/** Länk till helgen ett visst år för en helgdagsslug (som helgArHref, men till sidan där innehållet nu finns). */
export function helgArLank(slug, y, arLista) {
  const gammal = helgArHref(slug, y, arLista);
  if (!gammal) return null;
  const [, g, ar] = gammal.split("/");
  return helgArMal(g, Number(ar));
}
/** Länk till en helgdag (påskens enskilda dagar ligger på påsksidan). */
export const helgdagHref = (slug) => (DELDAGAR[slug] ? `/${DELDAGAR[slug]}/#${slug}` : `/${slug}/`);
export const klamHref = (y) => (KLAM_EGNA.includes(y) ? `/klamdagar/${y}/` : `/klamdagar/#ar-${y}`);
export const arbetsHref = (y) => `/arbetsdagar/#ar-${y}`;
export const flaggHref = (y) => `/flaggdagar/#ar-${y}`;

/** Alla 301: { fran, till, grupp, skal }. */
export function omdirigeringar() {
  const r = [];
  for (const g of GRUPPER) for (const y of PUBLICERADE_HELG_AR) {
    r.push({ fran: `/${g.slug}/${y}/`, till: helgArMal(g.slug, y), grupp: "helg-per-ar",
      skal: TILL_ARSIDA[g.slug]
        ? `0 visningar – ämnessidan /${g.slug}/ är test-/kontrollsida, så helgens datum, ledighet och klämdagar ${y} finns i avsnittet på årssidan`
        : `0 visningar – datum, ledighet, klämdagar och semestertips ${y} blir ett årsavsnitt på ämnessidan /${g.slug}/` });
  }
  for (const [slug, mal] of Object.entries(DELDAGAR)) {
    r.push({ fran: `/${slug}/`, till: helgdagHref(slug), grupp: "helgdag",
      skal: `0 visningar – regel och datum 2025–2034 blir ett avsnitt på /${mal}/, där resten av påskhelgen redan finns` });
  }
  for (const y of PUBLICERADE_AR) {
    if (!KLAM_EGNA.includes(y)) r.push({ fran: `/klamdagar/${y}/`, till: klamHref(y), grupp: "klamdagar-per-ar",
      skal: `0 visningar – klämdagar och semestertips ${y} blir ett årsavsnitt på /klamdagar/` });
    r.push({ fran: `/arbetsdagar/${y}/`, till: arbetsHref(y), grupp: "arbetsdagar-per-ar",
      skal: `0 visningar – arbetsdagar per månad och kvartal ${y} blir ett årsavsnitt på /arbetsdagar/` });
    r.push({ fran: `/flaggdagar/${y}/`, till: flaggHref(y), grupp: "flaggdagar-per-ar",
      skal: `0 visningar – flaggdagarna ${y} blir ett årsavsnitt på /flaggdagar/` });
  }
  return r;
}
