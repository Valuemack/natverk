// Grunduppgifter för snödjupet.se (projektmapp sites/vinter). Samma uppgifter överallt på sajten.
export const SAJT_URL = "https://xn--sndjupet-o4a.se";
export const SAJTNAMN = "snödjupet.se";
export const SAJT_KORT = "Snödjupet";
export const absolut = (sokvag) => new URL(sokvag, SAJT_URL).href;
// Vem som driver sajten och hur man når den (publiceringsspärren punkt 7). Fylls i av ägaren före lansering;
// tomma värden visas inte på sajten.
export const AGARE = "";
export const KONTAKT_EPOST = "info@snödjupet.se";
export const KONTAKT_HREF = "mailto:info@xn--sndjupet-o4a.se";
