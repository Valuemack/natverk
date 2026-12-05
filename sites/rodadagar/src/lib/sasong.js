// Beräkningar för helgsidorna: jul–trettondag, påsk och midsommar per år.
import { datum, plusDagar, iso, dagarMellan, arHelg } from "@natverk/core/datum.js";
import { helgerAr, ledig, periodRunt, bryggor, paskdagen } from "./almanacka.js";

const hitta = (y, id) => helgerAr(y).find((h) => h.id === id).datum;

/** Arbetsdagar (enligt almanackan) från och med a till och med b. */
export function arbetsdagarMellan(a, b) {
  const ut = [];
  for (let d = a; d <= b; d = plusDagar(d, 1)) if (!ledig(d)) ut.push(d);
  return ut;
}

/** Sista arbetsdag före d och första arbetsdag efter d. */
export function sistaFore(d) { let t = plusDagar(d, -1); while (ledig(t)) t = plusDagar(t, -1); return t; }
export function forstaEfter(d) { let t = plusDagar(d, 1); while (ledig(t)) t = plusDagar(t, 1); return t; }

/** Julsäsongen som börjar julafton år y. */
export function julsasong(y) {
  const julafton = datum(y, 12, 24), nyarsafton = datum(y, 12, 31);
  const trettondag = datum(y + 1, 1, 6);
  const julhelg = periodRunt(julafton);
  const nyarshelg = periodRunt(nyarsafton);
  const mellan = arbetsdagarMellan(datum(y, 12, 27), datum(y, 12, 30));
  const tillNyar = arbetsdagarMellan(julafton, nyarsafton);
  const helaSpannet = arbetsdagarMellan(julafton, trettondag);
  return {
    y, julafton, juldagen: datum(y, 12, 25), annandag: datum(y, 12, 26), nyarsafton, nyarsdagen: datum(y + 1, 1, 1), trettondag,
    julhelg, nyarshelg, mellan,
    tillNyar: { ta: tillNyar, ...periodRunt(julafton, tillNyar) },
    helaSpannet: { ta: helaSpannet, ...periodRunt(julafton, helaSpannet) },
    get bryggor() { return bryggor(y).filter((b) => b.helger.some((h) => ["julafton", "juldagen", "annandag-jul", "nyarsafton"].includes(h.id) && h.datum.getUTCFullYear() === y)); },
  };
}

/** Påskens dagar år y. */
export function pask(y) {
  const p = paskdagen(y);
  return {
    y, paskdagen: p, skartorsdag: plusDagar(p, -3), langfredag: plusDagar(p, -2), paskafton: plusDagar(p, -1), annandag: plusDagar(p, 1),
    kristi: plusDagar(p, 39), pingst: plusDagar(p, 49),
    dagIAr: dagarMellan(datum(y, 3, 22), p), // 0 = tidigast möjliga (22 mars)
    get bryggor() { return bryggor(y).filter((b) => b.helger.some((h) => h.id === "langfredagen")); },
  };
}

/** Midsommar år y. */
export function midsommar(y) {
  const afton = hitta(y, "midsommarafton");
  return { y, afton, dagen: plusDagar(afton, 1), helg: periodRunt(afton), get bryggor() { return bryggor(y).filter((b) => b.helger.some((h) => h.id === "midsommarafton")); } };
}

export { iso, arHelg };
