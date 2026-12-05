// Tal och jämförelser i svensk form.
const nf = (dec) => new Intl.NumberFormat("sv-SE", { minimumFractionDigits: dec, maximumFractionDigits: dec });
/** 14.9 → "14,9", 44221 → "44 221" (hårt mellanslag ersätts med vanligt för läsbarhet i källkoden). */
export const tal = (v, dec = 0) => (v == null ? "–" : nf(dec).format(v).replace(/ /g, " "));
export const dec1 = (v) => tal(v, 1);
export const pct = (v) => (v == null ? "–" : `${tal(v, Number.isInteger(v) ? 0 : 1)} %`);
export const kr = (v) => `${tal(v)} kr`;

/** Skillnad mot ett jämförelsevärde, t.ex. "0,4 fler än riket (15,3)". */
export function skillnad(v, ref, { enhet = "", fler = "högre", farre = "lägre", mot = "riket" } = {}) {
  if (v == null || ref == null) return null;
  const d = Math.round((v - ref) * 10) / 10;
  if (d === 0) return `samma som ${mot}`;
  return `${dec1(Math.abs(d)).replace(/,0$/, "")}${enhet} ${d > 0 ? fler : farre} än ${mot} (${dec1(ref).replace(/,0$/, "")}${enhet})`;
}

export const plural = (n, en, flera) => `${tal(n)} ${n === 1 ? en : flera}`;
