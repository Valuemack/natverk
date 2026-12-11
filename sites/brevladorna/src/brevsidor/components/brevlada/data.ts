// Brevlådedata för förrenderingen. Importeras ENDAST via src/pages/brevlada/alla.tsx, som routes.tsx laddar bakom
// import.meta.env.SSR || DEV. Därmed hamnar ingen data i klientens bundle (dist/assets).
// Filerna skapas av data-pipeline/. import.meta.glob gör att bygget inte kraschar om en fil saknas.
import type { Brevlada, Kommun, Lan, Meta } from "../../data/types";
import { sistaTid, avstand } from "./tid";
import { harSidaBrevlada } from "./regel";
import { kommunUrl as ombudKommunUrl } from "../postombud/data";

const forsta = <T,>(g: Record<string, T>): T | undefined => Object.values(g)[0];
const kommunFil = import.meta.glob<Kommun[]>("/src/content/brevsidor/data/kommuner.json", { eager: true, import: "default" });
const lanFil = import.meta.glob<Lan[]>("/src/content/brevsidor/data/lan.json", { eager: true, import: "default" });
const metaFil = import.meta.glob<Meta>("/src/content/brevsidor/data/meta.json", { eager: true, import: "default" });
const ladFiler = import.meta.glob<Brevlada[]>("/src/content/brevsidor/data/brevlador/*.json", { eager: true, import: "default" });

export const KOMMUNER: Kommun[] = [...(forsta(kommunFil) ?? [])].sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
export const LAN: Lan[] = [...(forsta(lanFil) ?? [])].sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
export const META: Meta | null = forsta(metaFil) ?? null;

export const kommunPerKod = new Map(KOMMUNER.map((k) => [k.kommunkod, k]));
export const kommunPerSlug = new Map(KOMMUNER.map((k) => [k.slug, k]));
export const lanPerNamn = new Map(LAN.map((l) => [l.namn, l]));
export const lanPerSlug = new Map(LAN.map((l) => [l.slug, l]));
/** Ett län med en enda kommun som har egen sida (Gotland) får ingen egen länssida: den skulle upprepa kommunsidan. */
export const lanArKommun = (l: Lan) => l.kommuner.length === 1 && !!kommunPerKod.get(l.kommuner[0]) && harSidaBrevlada(kommunPerKod.get(l.kommuner[0])!);
export const lanUrl = (lanSlug: string) => {
  const l = lanPerSlug.get(lanSlug);
  return l && lanArKommun(l) ? `/brevlada/${kommunPerKod.get(l.kommuner[0])!.slug}` : `/brevlada/lan/${lanSlug}`;
};

const ladCache = new Map<string, Brevlada[]>();
/** Alla lådor i kommunen, sorterade på ort och adress. */
export function ladorI(kod: string): Brevlada[] {
  let l = ladCache.get(kod);
  if (!l) {
    l = [...(ladFiler[`/src/content/brevsidor/data/brevlador/${kod}.json`] ?? [])];
    ladCache.set(kod, l);
  }
  return l;
}
export { MIN_LADOR, MIN_MED_TID } from "./regel";
export const harSida = harSidaBrevlada;
export const kommunUrl = (k: Kommun) => (harSida(k) ? `/brevlada/${k.slug}` : `/brevlada/lan/${k.lanSlug}#kommun-${k.slug}`);
// Postombudssidor per stad som säkert finns (postabrevs befintliga URL:er). Övriga kommuner länkar till /postombud.
/** Postombudssektionens regel: egen sida om kommunen klarar kvalitetskravet, annars avsnitt på länssidan. */
export const ombudUrl = (k: Kommun) => ombudKommunUrl(k);
export const ALLA: Brevlada[] = KOMMUNER.flatMap((k) => ladorI(k.kommunkod));

/** Datum för dataläget (OSM), annars byggdatum. "2026-11-26" */
export const DATALAGE = (META?.osmTid ?? META?.byggd ?? new Date().toISOString()).slice(0, 10);

export const harTid = (b: Brevlada) => !!(b.tomning.vardag || b.tomning.lordag);
export const sistaVardag = (b: Brevlada) => sistaTid(b.tomning.vardag);
export const namnPa = (b: Brevlada) => b.adress ?? b.plats ?? null;
/** "vid Storgatan 3" / "vid ICA" / "inne i Coop" – för löptext efter "lådan". */
const PREP = /^(vid|utanför|framför|bredvid|mittemot|mitt emot|intill|nära|inne i|i|på|hörnet|korsningen|innanför) /i;
export const vidText = (b: Brevlada) => (b.adress ? `vid ${b.adress}${b.plats ? ` (${b.plats})` : ""}` : b.plats ? (PREP.test(b.plats) ? b.plats : `vid ${b.plats}`) : "utan känd adress");

// ------------------------------------------------------------ geografi: mittpunkt per kommun, för grannkommuner
const mitt = new Map<string, { lat: number; lon: number }>();
for (const k of KOMMUNER) {
  const l = ladorI(k.kommunkod);
  if (l.length) mitt.set(k.kommunkod, { lat: l.reduce((s, b) => s + b.lat, 0) / l.length, lon: l.reduce((s, b) => s + b.lon, 0) / l.length });
}
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
  Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180));

/** Kommuner i samma län, närmast först (mätt mellan lådornas mittpunkter). */
export function grannar(k: Kommun, n = 8): Kommun[] {
  const ovriga = KOMMUNER.filter((x) => x.lan === k.lan && x.kommunkod !== k.kommunkod);
  const m = mitt.get(k.kommunkod);
  if (!m) return ovriga.slice(0, n);
  return ovriga
    .map((x) => ({ x, d: mitt.has(x.kommunkod) ? km(m, mitt.get(x.kommunkod)!) : 1e6 }))
    .sort((a, b) => a.d - b.d || a.x.namn.localeCompare(b.x.namn, "sv"))
    .slice(0, n)
    .map((a) => a.x);
}

// ------------------------------------------------------------ avstånd mellan lådorna (fågelvägen, inom kommunen)
/** För varje låda: meter till närmaste annan låda i samma kommun, sorterat kortast först. Tom lista under två lådor. */
const grannCache = new Map<string, number[]>();
export function grannavstand(kod: string): number[] {
  let d = grannCache.get(kod);
  if (!d) {
    const l = ladorI(kod);
    d = l.length < 2 ? [] : l.map((b, i) => {
      let m = Infinity;
      for (let j = 0; j < l.length; j++) if (j !== i) { const x = avstand(b.lat, b.lon, l[j].lat, l[j].lon); if (x < m) m = x; }
      return m;
    }).sort((a, b) => a - b);
    grannCache.set(kod, d);
  }
  return d;
}
export type Grannar = { median: number; inom500: number; inom1000: number; antal: number };
/** Mittvärdet av avståndet till närmaste annan låda, och hur många lådor som har en annan inom 500 m. */
export function grannStat(d: number[]): Grannar | null {
  if (!d.length) return null;
  const s = [...d].sort((a, b) => a - b);
  return { median: s[Math.floor((s.length - 1) / 2)], inom500: s.filter((x) => x <= 500).length, inom1000: s.filter((x) => x <= 1000).length, antal: s.length };
}

// ------------------------------------------------------------ statistik
export type Stat = {
  antal: number; medTid: number; medVardag: number; medLordag: number; medSondag: number; phOff: number; phNamnd: number;
  fore12: number; mellan12och15: number; efter15: number; fran16: number;
  perTimme: { timme: number; antal: number }[];
  vanligaste: { tid: string; antal: number }[];
  senaste: string | null; kontrollerade: number;
  /** dagliga = strategiska lådor (töms varje vardag), varannan = X/Y, fasta = två fasta dagar, okandaDagar = utdelningsdagar okända */
  dagliga: number; varannan: number; fasta: number; okandaDagar: number;
};
export function statistik(lador: Brevlada[]): Stat {
  const s: Stat = { antal: lador.length, medTid: 0, medVardag: 0, medLordag: 0, medSondag: 0, phOff: 0, phNamnd: 0, fore12: 0, mellan12och15: 0, efter15: 0, fran16: 0, perTimme: [], vanligaste: [], senaste: null, kontrollerade: 0, dagliga: 0, varannan: 0, fasta: 0, okandaDagar: 0 };
  const timmar = new Map<number, number>(), tider = new Map<string, number>();
  for (const b of lador) {
    if (harTid(b)) s.medTid++;
    if (b.tomning.lordag) s.medLordag++;
    if (b.tomning.sondag) s.medSondag++;
    if (b.kontrollerad) s.kontrollerade++;
    if (b.daglig) s.dagliga++;
    if (b.varannan === "X" || b.varannan === "Y") s.varannan++;
    else if (b.varannan === "U") s.okandaDagar++;
    else if (b.varannan) s.fasta++;
    const ra = b.tomningRa ?? "";
    if (/\bPH\b/.test(ra)) s.phNamnd++;
    if (/\bPH\s*(off|closed)\b/i.test(ra)) s.phOff++;
    const t = sistaVardag(b);
    if (!t) continue;
    s.medVardag++;
    if (t < "12:00") s.fore12++;
    else if (t < "15:00") s.mellan12och15++;
    else s.efter15++;
    if (t >= "16:00") s.fran16++;
    const h = Number(t.slice(0, 2));
    timmar.set(h, (timmar.get(h) ?? 0) + 1);
    tider.set(t, (tider.get(t) ?? 0) + 1);
    if (!s.senaste || t > s.senaste) s.senaste = t;
  }
  s.perTimme = [...timmar].map(([timme, antal]) => ({ timme, antal })).sort((a, b) => a.timme - b.timme);
  s.vanligaste = [...tider].map(([tid, antal]) => ({ tid, antal })).sort((a, b) => b.antal - a.antal || b.tid.localeCompare(a.tid));
  return s;
}

/** Lådorna med senast vardagstömning, senast först. */
export function senastTommda(lador: Brevlada[], n = Infinity): Brevlada[] {
  return lador
    .filter((b) => sistaVardag(b))
    .sort((a, b) => sistaVardag(b)!.localeCompare(sistaVardag(a)!) || (b.tomning.lordag ? 1 : 0) - (a.tomning.lordag ? 1 : 0) || (namnPa(a) ?? "").localeCompare(namnPa(b) ?? "", "sv"))
    .slice(0, n);
}

// ------------------------------------------------------------ sen tömning
export const SEN_GRANS = "16:00";
export const SEN_MIN_ANTAL = 10;
/** Kommuner med minst 10 lådor som töms kl. 16 eller senare på vardagar. */
export const SEN_KOMMUNER: { k: Kommun; lador: Brevlada[] }[] = KOMMUNER.map((k) => ({
  k, lador: senastTommda(ladorI(k.kommunkod)).filter((b) => sistaVardag(b)! >= SEN_GRANS),
})).filter((x) => harSida(x.k) && x.lador.length >= SEN_MIN_ANTAL).sort((a, b) => b.lador.length - a.lador.length);
/** Samma räkning utan kravet på egen sida (för antalet i löptext: Solna har sena lådor men ingen egen sida). */
export const SEN_ALLA: { k: Kommun; lador: Brevlada[] }[] = KOMMUNER.map((k) => ({
  k, lador: ladorI(k.kommunkod).filter((b) => (sistaVardag(b) ?? "") >= SEN_GRANS),
})).filter((x) => x.lador.length >= SEN_MIN_ANTAL).sort((a, b) => b.lador.length - a.lador.length);
export const senSidaFinns = (slug: string) => SEN_KOMMUNER.some((x) => x.k.slug === slug);

export const NATIONELL = statistik(ALLA);

// ------------------------------------------------------------ närmaste låda med sen tömning (för kommuner utan egen sen låda)
const SENA_LADOR = ALLA.filter((b) => (sistaVardag(b) ?? "") >= SEN_GRANS);
/** Närmaste låda i landet som töms kl. 16 eller senare, mätt från kommunens mittpunkt. Null om kommunen själv har en. */
export function narmastSen(k: Kommun): { b: Brevlada; km: number } | null {
  const m = mitt.get(k.kommunkod);
  if (!m || ladorI(k.kommunkod).some((b) => (sistaVardag(b) ?? "") >= SEN_GRANS)) return null;
  let best: Brevlada | null = null, bd = Infinity;
  for (const b of SENA_LADOR) { const d = km(m, b); if (d < bd) { bd = d; best = b; } }
  return best ? { b: best, km: bd } : null;
}
