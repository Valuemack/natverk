// Sajtens fasta uppgifter. Adressen står BARA här: astro.config, canonical, sitemap och robots.txt läser den.
// Byt SAJT_URL när ägaren har köpt den nya domänen. Den gamla domänen (förskolor.nu) pekas aldrig hit.
export const SAJT_URL = "https://ny-doman.invalid";

export const SAJT_NAMN = "Förskolefakta";
export const SAJT_UNDERTITEL = "Kö, avgift och barngrupper – kommun för kommun";

// Vem som står bakom sajten och hur man når den. Visas på /om/ och måste fyllas i före publicering.
export const UTGIVARE = { namn: null, epost: null };

/** Absolut adress för en sökväg på sajten. */
export const absolut = (sokvag) => new URL(sokvag, SAJT_URL).href;
