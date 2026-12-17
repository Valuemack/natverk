// Egna nyckeltal per kommun, län och riket (ägarens beslut 2026-12-17: täthet, sena lådor och jämförelser som ingen
// annan visar). Allt räknas ur samma data som sidorna: PostNords brevlådelista (lådorna), SCB:s folkmängd 31 december
// 2024 (kommuner.json, samma siffror som SCB:s tabell BE0101A, se folkmangd.json) och SCB:s landareal 2024 (areal.json).
// Lördagstömning: PostNords lista har ingen låda med lördagstid (0 av 15 517). Det sägs en gång, på /tomningstider och
// i guiderna, inte som en nolla på varje sida. Historik: listan finns i en enda utgåva (januari 2026), så förändringar
// över tid kan inte räknas ännu.
import type { Brevlada, Kommun, Lan } from "../../data/types";
import { KOMMUNER, ladorI, sistaVardag, statistik, grannavstand, grannStat, SEN_GRANS, vidText } from "../brevlada/data";
import { avstand } from "../brevlada/tid";

const arealFil = import.meta.glob<{ kalla: string; url: string; hamtad: string; ar: number; landareal: Record<string, number> }>("/src/content/brevsidor/data/areal.json", { eager: true, import: "default" });
export const AREAL = Object.values(arealFil)[0] ?? { kalla: "", url: "", hamtad: "", ar: 0, landareal: {} };
export const FOLKMANGD = { kalla: "SCB, folkmängd per kommun 31 december 2024 (tabell BE0101A)", ar: 2024 };

export type Matt = {
  antal: number; invanare: number; areal: number;
  /** lådor per 10 000 invånare */ perInv: number;
  /** lådor per 100 km² landareal */ perYta: number;
  /** invånare per låda */ invPerLada: number;
  dagliga: number; andelDaglig: number;
  sena: number; andelSen: number;
  fore12: number; andelFore12: number;
  senaste: string | null; vanligaste: string | null;
  /** mittvärdet av avståndet till närmaste annan låda, meter */ grannMedian: number | null;
};

const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);

function matt(lador: Brevlada[], invanare: number, areal: number, grann: number[] | null): Matt {
  const s = statistik(lador);
  const sena = lador.filter((b) => (sistaVardag(b) ?? "") >= SEN_GRANS).length;
  const g = grann ? grannStat(grann) : null;
  return {
    antal: lador.length, invanare, areal,
    perInv: invanare ? (lador.length * 10000) / invanare : 0,
    perYta: areal ? (lador.length * 100) / areal : 0,
    invPerLada: lador.length ? invanare / lador.length : 0,
    dagliga: s.dagliga, andelDaglig: pct(s.dagliga, lador.length),
    sena, andelSen: pct(sena, lador.length),
    fore12: s.fore12, andelFore12: pct(s.fore12, s.medVardag),
    senaste: s.senaste, vanligaste: s.vanligaste[0]?.tid ?? null,
    grannMedian: g ? g.median : null,
  };
}

const arealAv = (k: Kommun) => AREAL.landareal[k.kommunkod] ?? 0;

const kommunCache = new Map<string, Matt>();
export function kommunMatt(k: Kommun): Matt {
  let m = kommunCache.get(k.kommunkod);
  if (!m) { m = matt(ladorI(k.kommunkod), k.invanare ?? 0, arealAv(k), grannavstand(k.kommunkod)); kommunCache.set(k.kommunkod, m); }
  return m;
}

const lanCache = new Map<string, Matt>();
export function lanMatt(lanNamn: string): Matt {
  let m = lanCache.get(lanNamn);
  if (!m) {
    const ks = KOMMUNER.filter((x) => x.lan === lanNamn);
    m = matt(ks.flatMap((x) => ladorI(x.kommunkod)), ks.reduce((s, x) => s + (x.invanare ?? 0), 0), ks.reduce((s, x) => s + arealAv(x), 0), ks.flatMap((x) => grannavstand(x.kommunkod)));
    lanCache.set(lanNamn, m);
  }
  return m;
}

let rik: Matt | undefined;
export const riketMatt = () => (rik ??= matt(KOMMUNER.flatMap((x) => ladorI(x.kommunkod)), KOMMUNER.reduce((s, x) => s + (x.invanare ?? 0), 0), KOMMUNER.reduce((s, x) => s + arealAv(x), 0), KOMMUNER.flatMap((x) => grannavstand(x.kommunkod))));

/** Plats i länet (1 = högst värde). */
export function plats(k: Kommun, f: (m: Matt) => number): { plats: number; av: number } {
  const ks = KOMMUNER.filter((x) => x.lan === k.lan && ladorI(x.kommunkod).length);
  const s = ks.map((x) => ({ x, v: f(kommunMatt(x)) })).sort((a, b) => b.v - a.v || a.x.namn.localeCompare(b.x.namn, "sv"));
  const v = s.find((y) => y.x.kommunkod === k.kommunkod)?.v ?? 0;
  return { plats: s.filter((y) => y.v > v).length + 1, av: s.length }; // lika värden delar plats
}
/** Plats bland landets kommuner med lådor (1 = högst värde). */
export function platsRiket(k: Kommun, f: (m: Matt) => number): { plats: number; av: number } {
  const ks = KOMMUNER.filter((x) => ladorI(x.kommunkod).length);
  const s = ks.map((x) => ({ x, v: f(kommunMatt(x)) })).sort((a, b) => b.v - a.v || a.x.namn.localeCompare(b.x.namn, "sv"));
  const v = s.find((y) => y.x.kommunkod === k.kommunkod)?.v ?? 0;
  return { plats: s.filter((y) => y.v > v).length + 1, av: s.length }; // lika värden delar plats
}
/** Länets plats bland landets 21 län. */
export function lanPlats(l: Lan, f: (m: Matt) => number): { plats: number; av: number } {
  const namn = [...new Set(KOMMUNER.map((x) => x.lan))];
  const s = namn.map((n) => ({ n, v: f(lanMatt(n)) })).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n, "sv"));
  const v = s.find((y) => y.n === l.namn)?.v ?? 0;
  return { plats: s.filter((y) => y.v > v).length + 1, av: s.length };
}

// ------------------------------------------------------------ närmaste låda med sen tömning
const mittpunkt = (l: { lat: number; lon: number }[]) => (l.length ? { lat: l.reduce((s, b) => s + b.lat, 0) / l.length, lon: l.reduce((s, b) => s + b.lon, 0) / l.length } : null);
let SENA: Brevlada[] | undefined;
const sena = () => (SENA ??= KOMMUNER.flatMap((x) => ladorI(x.kommunkod)).filter((b) => (sistaVardag(b) ?? "") >= SEN_GRANS));

export type NarmastSen = { b: Brevlada; m: number; egen: boolean; kommun: Kommun | undefined; fran: string };
/**
 * Den låda som töms kl. 16 eller senare och ligger närmast kommunens största ort (lådornas mittpunkt där). Står den
 * i kommunen själv är egen = true; annars söks hela landet. Avståndet är fågelvägen.
 */
export function narmastSenLada(k: Kommun): NarmastSen | null {
  const l = ladorI(k.kommunkod);
  if (!l.length) return null;
  const perOrt = new Map<string, Brevlada[]>();
  for (const b of l) if (b.ort) perOrt.set(b.ort, [...(perOrt.get(b.ort) ?? []), b]);
  const storst = [...perOrt].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "sv"))[0];
  const p = mittpunkt(storst ? storst[1] : l);
  if (!p) return null;
  const egna = l.filter((b) => (sistaVardag(b) ?? "") >= SEN_GRANS);
  const kand = egna.length ? egna : sena();
  let best: Brevlada | null = null, bd = Infinity;
  for (const b of kand) { const d = avstand(p.lat, p.lon, b.lat, b.lon); if (d < bd) { bd = d; best = b; } }
  return best ? { b: best, m: bd, egen: egna.length > 0, kommun: KOMMUNER.find((x) => x.kommunkod === best!.kommunkod), fran: storst ? storst[0] : k.namn } : null;
}

// ------------------------------------------------------------ tömningstiderna som bild: lådor per halvtimme
export type Halvtimme = { fran: string; dagliga: number; ovriga: number };
export function perHalvtimme(lador: Brevlada[]): Halvtimme[] {
  const m = new Map<string, Halvtimme>();
  for (const b of lador) {
    const t = sistaVardag(b);
    if (!t) continue;
    const h = t.slice(0, 2), fran = `${h}:${Number(t.slice(3, 5)) < 30 ? "00" : "30"}`;
    const r = m.get(fran) ?? { fran, dagliga: 0, ovriga: 0 };
    if (b.daglig) r.dagliga++; else r.ovriga++;
    m.set(fran, r);
  }
  return [...m.values()].sort((a, b) => a.fran.localeCompare(b.fran));
}

// ------------------------------------------------------------ formatering
export const dec1 = (n: number) => n.toFixed(1).replace(".", ",");
export const helTal = (n: number) => Math.round(n).toLocaleString("sv-SE").replace(/\s/g, " ");
export const pctTal = (n: number) => `${Math.round(n)} %`;
export const kvot = (v: number, ref: number) => (ref ? v / ref : 0);
export const ladText = (b: Brevlada) => vidText(b);
