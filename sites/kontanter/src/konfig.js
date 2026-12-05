// Sajtens inställningar. Byt SAJT_URL när domänen är köpt – canonical, sitemap och robots.txt läser härifrån.
export const SAJT_URL = "https://ny-doman.invalid";
export const SAJTNAMN = "Kontantguiden";

/** Vem som driver sajten och hur man når den. Visas på om-sidan. Måste fyllas i före publicering. */
export const AGARE = "";
export const KONTAKT_EPOST = "";

/** Datum då PTS-utdraget hämtades (data/pts/*.csv). */
export const DATA_HAMTAD = "2026-12-05";
export const DATA_HAMTAD_TEXT = "5 december 2026";

export const absolut = (sokvag) => new URL(sokvag, SAJT_URL).href;
