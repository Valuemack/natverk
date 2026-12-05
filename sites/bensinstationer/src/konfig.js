// Sajtens identitet på ett ställe. Domänen köps senare: byt bara SAJT_URL (och vid behov namnet) här.
// astro.config.mjs (site), canonical, sitemap, robots.txt och strukturerad data läser alla härifrån.
export const SAJT_URL = "https://ny-doman.invalid";
export const SAJT_NAMN = "Bränslepanelen";
export const SAJT_VARD = new URL(SAJT_URL).host;
// Kontaktadressen följer domänen. Ägarens namn/organisation fylls i före publicering (se om-sidan).
export const KONTAKT_EPOST = `kontakt@${SAJT_VARD}`;
export const AGARE = null; // t.ex. "Förnamn Efternamn" eller företagsnamn – visas på /om/ när det är ifyllt

/** Huvudmenyn i det mörka sidhuvudet: kort etikett + adress. */
export const MENY = [
  { namn: "Idag", href: "/" },
  { namn: "Diesel", href: "/diesel/" },
  { namn: "E85 · HVO · gas", href: "/fornybart/" },
  { namn: "Historik", href: "/historik/" },
  { namn: "Europa", href: "/europa/" },
  { namn: "Vad styr priset", href: "/vad-styr-priset/" },
  { namn: "Stationer", href: "/stationer/" },
];

export const abs = (sokvag) => new URL(sokvag, SAJT_URL).href;
