// Almanackans räknemotor. Datumen för helgdagar kommer från helgdagar.js (som även andra sajter i
// natverket läser – dess API och texter lämnas orörda). Här finns det som bara den här sajten
// behöver: dagstatus, flaggdagar enligt gällande lydelse, klämdagar, lediga perioder,
// semesterbryggor och arbetsdagar. Inga texter från helgdagar.js visas på sajten.
import { datum, plusDagar, iso, arHelg, dagarMellan, isoVecka, veckorIAr } from "@natverk/core/datum.js";
import { helgdagarAr, paskdagen } from "./helgdagar.js";

export { paskdagen };

/** Första dag med veckodag vd (0 = sön … 6 = lör) från och med `fran`. */
const forsta = (fran, vd) => plusDagar(fran, (vd - fran.getUTCDay() + 7) % 7);

/** Röda dagar (typ "rod") och de tre aftnarna (typ "afton") ett år. */
export const helgerAr = (y) => helgdagarAr(y).map((h) => ({ id: h.id, namn: h.namn, typ: h.typ, datum: h.datum }));

const helgCache = new Map();
function helgKarta(y) {
  if (!helgCache.has(y)) helgCache.set(y, new Map(helgerAr(y).map((h) => [iso(h.datum), h])));
  return helgCache.get(y);
}
/** Helgdag eller afton på ett datum (eller undefined). */
export const helgPa = (dt) => helgKarta(dt.getUTCFullYear()).get(iso(dt));

/** Ledig för den som arbetar måndag–fredag och är ledig röda dagar och aftnar. */
export const ledig = (dt) => arHelg(dt) || Boolean(helgPa(dt));

// ---- Flaggdagar: förordning (1982:270) i lydelse t.o.m. SFS 2023:516 ----
/** Riksdagsval: andra söndagen i september vart fjärde år (senast 13 september 2026). */
export const riksdagsval = (y) => (y >= 2026 && (y - 2026) % 4 === 0 ? plusDagar(forsta(datum(y, 9, 1), 0), 7) : null);

export function flaggdagar(y) {
  const p = paskdagen(y);
  const lista = [
    [datum(y, 1, 1), "Nyårsdagen"],
    [datum(y, 1, 28), "Konungens namnsdag"],
    [datum(y, 3, 12), "Kronprinsessans namnsdag"],
    [p, "Påskdagen"],
    [datum(y, 4, 30), "Konungens födelsedag"],
    [datum(y, 5, 1), "Första maj"],
    [plusDagar(p, 49), "Pingstdagen"],
    [datum(y, 5, 29), "Veterandagen"],
    [datum(y, 6, 6), "Nationaldagen och svenska flaggans dag"],
    [forsta(datum(y, 6, 20), 6), "Midsommardagen"],
    [datum(y, 7, 14), "Kronprinsessans födelsedag"],
    [datum(y, 8, 8), "Drottningens namnsdag"],
    [datum(y, 10, 24), "FN-dagen"],
    [datum(y, 11, 6), "Gustav Adolfsdagen"],
    [datum(y, 12, 10), "Nobeldagen"],
    [datum(y, 12, 23), "Drottningens födelsedag"],
    [datum(y, 12, 25), "Juldagen"],
  ];
  const val = riksdagsval(y);
  if (val) lista.push([val, "Valdag (riksdagsval)"]);
  return lista.map(([d, namn]) => ({ datum: d, namn })).sort((a, b) => a.datum - b.datum);
}

// ---- Dagar och månader ----
/** Alla dagar ett år med status: "rod", "afton", "helg" (lör/sön) eller "vardag". */
export function dagarAr(y) {
  const flagg = new Map(flaggdagar(y).map((f) => [iso(f.datum), f.namn]));
  const klam = new Set(klamdagar(y).map((k) => iso(k.datum)));
  const ut = [];
  for (let d = datum(y, 1, 1); d.getUTCFullYear() === y; d = plusDagar(d, 1)) {
    const h = helgPa(d);
    const status = h ? h.typ : arHelg(d) ? "helg" : "vardag";
    ut.push({ datum: d, iso: iso(d), status, helg: h?.namn ?? null, flagg: flagg.get(iso(d)) ?? null, klam: klam.has(iso(d)) });
  }
  return ut;
}

/** Månadsrutnät: veckor (måndag först) med ISO-veckonummer. */
export function manadsrutnat(y, m) {
  const dagar = dagarAr(y).filter((d) => d.datum.getUTCMonth() === m);
  const veckor = [];
  let rad = null;
  for (const d of dagar) {
    const vd = (d.datum.getUTCDay() + 6) % 7; // måndag = 0
    if (!rad || vd === 0) { rad = { vecka: isoVecka(d.datum).vecka, dagar: Array(7).fill(null) }; veckor.push(rad); }
    rad.dagar[vd] = d;
  }
  return veckor;
}

/** Klämdag: en vardag med en ledig dag både före och efter. */
export function klamdagar(y) {
  const ut = [];
  for (let d = datum(y, 1, 1); d.getUTCFullYear() === y; d = plusDagar(d, 1)) {
    if (ledig(d) || !ledig(plusDagar(d, -1)) || !ledig(plusDagar(d, 1))) continue;
    const p = periodRunt(d, [d]);
    // Orsaken är den helgdag som ligger på en vardag (pingstdagen på söndag är aldrig orsaken).
    const grannar = [plusDagar(d, -1), plusDagar(d, 1)].map((t) => ({ t, h: helgPa(t) })).filter((g) => g.h);
    const orsak = (grannar.find((g) => !arHelg(g.t)) ?? grannar[0])?.h;
    ut.push({ datum: d, orsak: orsak?.namn ?? null, fran: p.fran, till: p.till, dagar: p.dagar });
  }
  return ut;
}

/** Sammanhängande ledig period runt `d` om dagarna i `extra` tas lediga. */
export function periodRunt(d, extra = []) {
  const x = new Set(extra.map(iso));
  const fri = (t) => ledig(t) || x.has(iso(t));
  let fran = d, till = d;
  while (fri(plusDagar(fran, -1))) fran = plusDagar(fran, -1);
  while (fri(plusDagar(till, 1))) till = plusDagar(till, 1);
  return { fran, till, dagar: dagarMellan(fran, till) + 1 };
}

/** Lediga perioder om minst tre dagar som innehåller en röd dag eller afton och börjar året `y`. */
export function langledigheter(y) {
  const ut = [];
  let d = datum(y, 1, 1);
  while (d.getUTCFullYear() === y) {
    if (!ledig(d)) { d = plusDagar(d, 1); continue; }
    const p = periodRunt(d);
    const helger = [];
    for (let t = p.fran; t <= p.till; t = plusDagar(t, 1)) if (helgPa(t)) helger.push(helgPa(t));
    if (p.dagar >= 3 && helger.length && p.fran.getUTCFullYear() === y) ut.push({ ...p, helger });
    d = plusDagar(p.till, 1);
  }
  return ut;
}

/** Arbetsdagar per månad: vardagar, röda dagar och aftnar på vardag, arbetsdagar. */
export function arbetsdagar(y) {
  const man = Array.from({ length: 12 }, () => ({ vardagar: 0, roda: 0, aftnar: 0, arbetsdagar: 0, timmar: 0 }));
  for (const d of dagarAr(y)) {
    if (arHelg(d.datum)) continue;
    const m = man[d.datum.getUTCMonth()];
    m.vardagar++;
    if (d.status === "rod") m.roda++;
    else if (d.status === "afton") m.aftnar++;
    else m.arbetsdagar++;
  }
  for (const m of man) m.timmar = m.arbetsdagar * 8;
  const summa = (k) => man.reduce((s, m) => s + m[k], 0);
  return { manader: man, totalt: { vardagar: summa("vardagar"), roda: summa("roda"), aftnar: summa("aftnar"), arbetsdagar: summa("arbetsdagar"), timmar: summa("timmar") } };
}

/**
 * Semesterbryggor: ta k sammanhängande arbetsdagar (i arbetsdagsordning) lediga och se hur lång
 * den lediga perioden blir. Bara perioder som innehåller en röd dag eller afton på en vardag räknas,
 * och för varje helg och k behålls den längsta. En bryggning visas bara om den sista dagen ger
 * mer än en extra ledig dag jämfört med k − 1 (annars är det bara vanlig semester).
 */
export function bryggor(y, maxK = 9) {
  const start = plusDagar(datum(y, 1, 1), -20), slut = plusDagar(datum(y, 12, 31), 20);
  const arbete = [];
  for (let d = start; d <= slut; d = plusDagar(d, 1)) if (!ledig(d)) arbete.push(d);
  const kand = [];
  for (let i = 0; i < arbete.length; i++) {
    for (let k = 1; k <= maxK && i + k - 1 < arbete.length; k++) {
      const ta = arbete.slice(i, i + k);
      const p = periodRunt(ta[0], ta);
      const helger = [];
      for (let t = p.fran; t <= p.till; t = plusDagar(t, 1)) {
        const h = helgPa(t);
        if (h && !arHelg(t)) helger.push(h);
      }
      if (!helger.length) continue;
      // Perioden hör till det år då dess första helgdag på vardag infaller.
      if (helger[0].datum.getUTCFullYear() !== y) continue;
      kand.push({ ...p, k, ta, helger, nyckel: helger.map((h) => h.id).join("+") });
    }
  }
  // Längsta per (nyckel, k)
  const bast = new Map();
  for (const c of kand) {
    const n = `${c.nyckel}|${c.k}`;
    if (!bast.has(n) || c.dagar > bast.get(n).dagar) bast.set(n, c);
  }
  const perNyckel = new Map();
  for (const c of bast.values()) (perNyckel.get(c.nyckel) ?? perNyckel.set(c.nyckel, []).get(c.nyckel)).push(c);
  const ut = [];
  for (const lista of perNyckel.values()) {
    lista.sort((a, b) => a.k - b.k);
    const utan = periodRunt(lista[0].helger[0].datum).dagar; // ledigt utan semester
    let forra = utan;
    for (const c of lista) {
      if (c.dagar - forra > 1 && c.dagar / c.k >= 2) ut.push({ ...c, utan });
      forra = Math.max(forra, c.dagar);
    }
  }
  // Ta bort dubbletter där samma period nås med samma antal dagar via olika nycklar
  const sett = new Set();
  return ut.sort((a, b) => a.fran - b.fran || a.k - b.k).filter((c) => {
    const n = `${iso(c.fran)}|${iso(c.till)}|${c.k}`;
    if (sett.has(n)) return false;
    sett.add(n);
    return true;
  });
}

/** Hur många av årets röda dagar som infaller på lördag eller söndag. */
export function rodaPaHelg(y) {
  const roda = helgerAr(y).filter((h) => h.typ === "rod");
  return { totalt: roda.length, helg: roda.filter((h) => arHelg(h.datum)), vardag: roda.filter((h) => !arHelg(h.datum)) };
}

export { veckorIAr, isoVecka };
