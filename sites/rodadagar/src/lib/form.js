// Små formatfunktioner för almanackans texter.
import { MANADER, VECKODAGAR, iso, isoVecka, plusDagar } from "@natverk/core/datum.js";

export const MAN = MANADER;
export const MAN_KORT = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export const VD_KORT = ["sö", "må", "ti", "on", "to", "fr", "lö"];
export const VD = VECKODAGAR;

/** "3 april" */
export const dm = (d) => `${d.getUTCDate()} ${MAN[d.getUTCMonth()]}`;
/** "3 april 2026" */
export const dma = (d) => `${dm(d)} ${d.getUTCFullYear()}`;
/** "fredag 3 april" */
export const vdm = (d) => `${VD[d.getUTCDay()]} ${dm(d)}`;
/** "fredag 3 april 2026" */
export const vdma = (d) => `${vdm(d)} ${d.getUTCFullYear()}`;
/** "3/4" */
export const siffror = (d) => `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
export const vecka = (d) => isoVecka(d).vecka;
export const versal = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const tal = (n, en, flera) => `${n} ${n === 1 ? en : flera}`;

const ORD = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv", "tretton", "fjorton", "femton", "sexton", "sjutton", "arton"];
/** Talord för små tal ("fyra"), annars siffror. */
export const ord = (n) => ORD[n] ?? String(n);

/** "28 mars–6 april" eller "24 december 2026–3 januari 2027" när åren skiljer. */
export function spann(a, b) {
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${dma(a)}–${dma(b)}`;
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}–${dm(b)}`;
  return `${dm(a)}–${dm(b)}`;
}

/** Lista med "och": ["a", "b", "c"] → "a, b och c" */
export const lista = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1)}`);

/** Datum som ska tas ledigt, kort: "30 mars–2 april" eller "28–30 dec och 4–5 jan". */
export function tagna(dagar) {
  const grupper = [];
  for (const d of dagar) {
    const g = grupper.at(-1);
    if (g && iso(plusDagar(g.at(-1), 1)) === iso(d)) g.push(d);
    else if (g && iso(plusDagar(g.at(-1), 3)) === iso(d) && d.getUTCDay() === 1) g.push(d);
    else grupper.push([d]);
  }
  return lista(grupper.map((g) => (g.length === 1 ? dm(g[0]) : spann(g[0], g.at(-1)))));
}
