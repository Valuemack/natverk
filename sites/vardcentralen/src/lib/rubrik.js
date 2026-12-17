// Rubriker som skiljer sig mellan sidorna (granskning 2026-12-10: "Hitta dit och kontakta mottagningen",
// "Telefon och telefontider", "Jour och närakut i närheten" m.fl. stod ordagrant på 65–80 % av sidorna).
// En rubrik bygger på sidans egen uppgift när det finns en som säger något (närmaste jour, antal telefonlinjer,
// betyget mot länet); annars väljs en av flera formuleringar med mottagningens eget namn, fast per sida (hash av
// adressen), så att samma rubrik inte står på hundratals sidor.
export const kortNamn = (e) => e.namn.replace(/,.*$/, "");
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Väljer bland formuleringarna (null/false hoppas över) med sidans adress som frö. */
// Jämn fördelning (ombyggnaden 2026-12-17): plats i en lista i stället för hash, så att varje formulering hamnar på
// lika många sidor. salt förskjuter mellan rubriker.
export const valjJamnt = (i, alt, salt = 0) => { const a = alt.filter(Boolean); return a.length ? a[(Math.max(0, i) + salt) % a.length] : null; };
export const valj = (fro, alt) => { const a = alt.filter(Boolean); return a.length ? a[hash(fro) % a.length] : null; };

/**
 * Rubriken över läget när mottagningen är ensam i sin tätort (granskning omgång 2, 2026-12-11): "{namn} är ensam i
 * {ort}" stod på cirka 300 sidor. Nu en av många formuleringar som bygger på tätortens egna uppgifter, fast per sida.
 */
export const ensamRubrik = (fro, namn, t, tal, apoNamn) => valj(`${fro}#ensam`, [
  `${t.namn}: en vårdcentral på ${tal(t.folk)} invånare`,
  `Vårdcentralen i ${t.namn}`,
  `${namn} och tätorten ${t.namn}`,
  `Enda mottagningen i ${t.namn}`,
  `${t.namn} har bara ${namn}`,
  `Tätorten runt ${namn}`,
  `Läget i ${t.namn}`,
  `Så ligger ${namn} till i ${t.namn}`,
  `Grannskapet kring ${namn}`,
  `${t.namn} och dess vårdcentral`,
  `${tal(t.folk)} invånare, en vårdcentral: ${t.namn}`,
  `Invånarna i ${t.namn} och ${namn}`,
  apoNamn && `${namn} och ${apoNamn}`,
  `Ensam vårdcentral i ${t.namn}`,
  `Omgivningen: ${t.namn}`,
  `${namn} i tätorten`,
]);
