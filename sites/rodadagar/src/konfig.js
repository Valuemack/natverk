// Sajtens enda inställningsfil. Byt SAJT_URL när den nya domänen är köpt – canonical, sitemap,
// robots.txt och astro.config läser alla härifrån.
import { idagStockholm, iso } from "@natverk/core/datum.js";

export const SAJT_URL = "https://ny-doman.invalid";
export const SAJTNAMN = "Röda almanackan";

/** Ägare och kontakt visas på om-sidan. Måste fyllas i innan sajten publiceras. */
export const AGARE = "";
export const KONTAKT_EPOST = "";

export const IDAG = idagStockholm();
export const BYGGDAG = iso(IDAG);

/** År med egen årssida. Utökas ett år i taget när efterfrågan finns (Search Console). */
export const AR_SIDOR = [2026, 2027, 2028];

/** Året som sajten främst visar: innevarande år, men nästa år från och med 1 december. */
export const AKTUELLT_AR = IDAG.getUTCMonth() === 11 ? IDAG.getUTCFullYear() + 1 : IDAG.getUTCFullYear();

export const absolut = (sokvag) => new URL(sokvag, SAJT_URL).href;
