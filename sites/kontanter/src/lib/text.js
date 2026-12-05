// Små texthjälpare utan HTML-utdata.
export const slug = (s) => s.toLowerCase()
  .replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/[éè]/g, "e").replace(/ü/g, "u")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "VÄSTRA FRÖLUNDA" → "Västra Frölunda", "STOCKHOLM-ARLANDA" → "Stockholm-Arlanda". */
export const normalForm = (s) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("sv-SE")
  .replace(/(^|[\s\-/(])(\p{L})/gu, (_, f, b) => f + b.toLocaleUpperCase("sv-SE"));

/** Heltal med svenska tusentalsavgränsare (hårt mellanslag). */
export const tal = (x) => Math.round(x).toLocaleString("sv-SE");
export const kr = (x) => `${tal(x)} kr`;
export const procent = (del, hel) => (hel ? `${Math.round((del / hel) * 100)} %` : "–");
export const decimal = (x) => String(x).replace(".", ",");

/** "3 ställen", "1 ställe" */
export const antal = (n, en, flera) => `${tal(n)} ${n === 1 ? en : flera}`;

/** Lista med "och": ["a","b","c"] → "a, b och c" */
export const uppraknat = (xs) => xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} och ${xs[xs.length - 1]}`;
