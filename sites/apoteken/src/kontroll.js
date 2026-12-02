// Kontrollgrupp för mätningen (SEO-plan 6.3, difference-in-differences): de här sidorna behåller den gamla
// mallen (core KatalogEnhet/KatalogKommun) i 14–28 dagar, så att testsidornas förändring kan jämföras med
// sidor av samma typ och storlek som inte ändrats. Ta bort raderna när mätningen är klar (se seo-test.json).
export const KONTROLL = new Set([
  "/linkoping/", "/gavle/", "/solna/", "/gallivare/",
  "/linkoping/apotek-hjartat-universitetssjukhuset-norra-entren-linkoping/",
  "/uppsala/kronans-apotek-uppsala-rosendal/",
  "/solna/apotek-hjartat-ica-maxi-solna/",
  "/lilla-edet/apoteket-hjorten-lilla-edet/",
]);