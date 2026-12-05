// All data som sidorna visar, samlad på ett ställe.
//  - Förskolor: SCB, Öppna geodata Förskolor (arbetsställen), via sites/skolor/data/forskolor.json.
//  - Statistik: Skolverkets kommunala jämförelsetal för förskolan, via sites/skolor/data/kommunstatistik.json.
//  - Folkmängd: SCB (packages/core/src/folkmangd.js).
//  - Efterfrågan: Search Console för den nedlagda domänen, data/efterfragan.json (scripts/efterfragan.mjs).
// Filerna läses, de ändras aldrig härifrån.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { slug, lanKortnamn } from "@natverk/core/katalog.js";
import { FOLKMANGD, FOLKMANGD_AR } from "@natverk/core/folkmangd.js";

// Under astro build är arbetskatalogen sites/forskolor; testerna körs från natverk-roten.
const ROT = existsSync(resolve(process.cwd(), "data/efterfragan.json")) ? process.cwd() : resolve(process.cwd(), "sites/forskolor");
const las = (p) => JSON.parse(readFileSync(resolve(ROT, p), "utf8"));

/**
 * Lanseringsregel för egna kommunsidor (publiceringsspärren, punkt 3 och 4):
 *  - efterfrågan: minst VISNINGAR visningar i Search Console på den gamla domänen (kommunsidan + kommunens
 *    förskolesidor, 16 månader), och
 *  - tillräckligt eget underlag för en tjock sida: minst FORSKOLOR förskolor i SCB:s register.
 * Övriga kommuner är avsnitt med ankare på länssidan.
 */
export const EGNA_KOMMUNSIDOR_KRAV = { VISNINGAR: 50, FORSKOLOR: 140 };

export function byggData({ forskolor, statistik, kommunlista, efterfragan, folkmangd = FOLKMANGD, krav = EGNA_KOMMUNSIDOR_KRAV }) {
  const stat = statistik.kommuner;
  const riket = stat["00"]?.forskola ?? null;
  const kommuner = new Map();
  for (const k of kommunlista) {
    kommuner.set(k.kommunkod, {
      kod: k.kommunkod, namn: k.namn, slug: k.slug, lan: k.lan, lanSlug: slug(k.lan),
      folk: folkmangd[k.namn] ?? null, stat: stat[k.kommunkod]?.forskola ?? null,
      efterfragan: efterfragan.kommuner?.[k.slug]?.visningar ?? 0,
      fragor: efterfragan.kommuner?.[k.slug]?.fragor ?? [],
      forskolor: [],
    });
  }
  for (const e of forskolor) {
    const k = kommuner.get(e.kommunkod);
    if (!k) continue;
    const kommunal = e.typ === "kommunal förskola";
    k.forskolor.push({
      id: e.id, namn: e.namn, slug: e.extra?.slug ?? slug(`${e.namn}-${e.kommun}`), kommunal,
      huvudman: kommunal ? `${e.kommun} kommun` : (e.kedja || null),
      gatuadress: e.gatuadress ?? null, postnummer: e.postnummer ?? null, ort: e.ort ?? null,
      inriktning: e.extra?.inriktning ?? [], lat: e.lat, lon: e.lon, webb: e.webb ?? null,
    });
  }
  const sv = (a, b) => a.localeCompare(b, "sv");
  for (const k of kommuner.values()) {
    k.forskolor.sort((a, b) => sv(a.namn, b.namn));
    k.egenSida = k.efterfragan >= krav.VISNINGAR && k.forskolor.length >= krav.FORSKOLOR;
    k.href = k.egenSida ? `/kommun/${k.slug}/` : `/lan/${k.lanSlug}/#k-${k.slug}`;
    for (const f of k.forskolor) f.href = k.egenSida ? `/kommun/${k.slug}/#f-${f.slug}` : `/lan/${k.lanSlug}/#f-${f.slug}`;
  }

  const lan = new Map();
  for (const k of kommuner.values()) {
    const l = lan.get(k.lanSlug) ?? { namn: k.lan, slug: k.lanSlug, kortnamn: lanKortnamn(k.lan), kommuner: [] };
    l.kommuner.push(k);
    lan.set(k.lanSlug, l);
  }
  for (const l of lan.values()) {
    l.kommuner.sort((a, b) => sv(a.namn, b.namn));
    l.antal = l.kommuner.reduce((s, k) => s + k.forskolor.length, 0);
    l.folk = l.kommuner.reduce((s, k) => s + (k.folk ?? 0), 0);
    l.stat = lansStat(l.kommuner);
    l.href = `/lan/${l.slug}/`;
  }
  const lanLista = [...lan.values()].sort((a, b) => sv(a.namn, b.namn));
  const kommunLista = [...kommuner.values()].sort((a, b) => sv(a.namn, b.namn));
  return { riket, lan: lanLista, kommuner: kommunLista, ar: riket?.ar ?? null };
}

/**
 * Länstal räknade av oss ur Skolverkets kommuntal: summor av inskrivna barn, barngrupper och förskoleenheter,
 * och barn per grupp = inskrivna barn / barngrupper (samma kvot som Skolverkets eget mått på kommunnivå).
 */
export function lansStat(kommuner) {
  const med = kommuner.filter((k) => k.stat);
  const summa = (f) => med.reduce((s, k) => s + (k.stat[f] ?? 0), 0);
  const barn = summa("barn_inskrivna"), grupper = summa("barngrupper");
  return {
    barn, grupper,
    enheter: summa("forskoleenheter_kommunal") + summa("forskoleenheter_enskild"),
    enheterEnskild: summa("forskoleenheter_enskild"),
    barnPerGrupp: grupper ? Math.round((barn / grupper) * 10) / 10 : null,
  };
}

/** Rangordning bland alla kommuner för ett mått. lagFörst = true: lägst värde får plats 1. */
export function plats(kommuner, k, falt, lagForst) {
  const med = kommuner.filter((x) => x.stat?.[falt] != null);
  const sorterade = [...med].sort((a, b) => (lagForst ? a.stat[falt] - b.stat[falt] : b.stat[falt] - a.stat[falt]));
  const v = k.stat?.[falt];
  if (v == null) return null;
  // Delad placering vid lika värden.
  return { plats: sorterade.findIndex((x) => x.stat[falt] === v) + 1, av: med.length };
}

/** Förskolorna grupperade efter postort (SCB:s adressuppgift), största gruppen först. */
export function perPostort(forskolor) {
  const g = new Map();
  for (const f of forskolor) { const o = f.ort ?? "Ort saknas"; g.set(o, [...(g.get(o) ?? []), f]); }
  return [...g].map(([ort, lista]) => ({ ort, slug: slug(ort), lista })).sort((a, b) => b.lista.length - a.lista.length || a.ort.localeCompare(b.ort, "sv"));
}

/** Fristående huvudmän med flest förskolor i en kommun. */
export function storstaHuvudman(forskolor, min = 2) {
  const n = new Map();
  for (const f of forskolor) if (!f.kommunal && f.huvudman) n.set(f.huvudman, (n.get(f.huvudman) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));
}

/** Antal förskolor per inriktning eller driftsform (OpenStreetMap/SCB-uppgift i underlaget). */
export function inriktningar(forskolor) {
  const n = new Map();
  for (const f of forskolor) for (const i of f.inriktning) n.set(i, (n.get(i) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]);
}

let cache;
export function data() {
  if (cache) return cache;
  cache = byggData({
    forskolor: las("../skolor/data/forskolor.json"),
    statistik: las("../skolor/data/kommunstatistik.json"),
    kommunlista: las("../skolor/data/kommuner.json"),
    efterfragan: las("data/efterfragan.json"),
  });
  const rapport = las("../skolor/data/rapport.json");
  cache.uppdaterad = rapport.uppdaterad;
  cache.statUppdaterad = las("../skolor/data/kommunstatistik.json").uppdaterad;
  cache.efterfraganPeriod = las("data/efterfragan.json").period;
  cache.folkAr = FOLKMANGD_AR;
  return cache;
}
