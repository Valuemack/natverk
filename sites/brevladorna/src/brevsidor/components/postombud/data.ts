// Ombudsdata för förrenderingen. Importeras ENDAST via src/pages/postombud/alla.tsx, som routes.tsx laddar bakom
// import.meta.env.SSR || DEV. Därmed hamnar ingen data i klientens bundle.
// Filerna skapas av data-pipeline/ (ägs av datasessionen). import.meta.glob gör att bygget inte kraschar om en fil saknas.
import type { Kommun, Lan, Meta, Ombud } from "../../data/types";
import { harSidaBrevlada as brevladaHarSida } from "../brevlada/regel";
import { arPublicerad } from "../../fas";

const forsta = <T,>(g: Record<string, T>): T | undefined => Object.values(g)[0];
const kommunFil = import.meta.glob<Kommun[]>("/src/content/brevsidor/data/kommuner.json", { eager: true, import: "default" });
const lanFil = import.meta.glob<Lan[]>("/src/content/brevsidor/data/lan.json", { eager: true, import: "default" });
const metaFil = import.meta.glob<Meta>("/src/content/brevsidor/data/meta.json", { eager: true, import: "default" });
const ombudFiler = import.meta.glob<Ombud[]>("/src/content/brevsidor/data/ombud/*.json", { eager: true, import: "default" });

export const KOMMUNER: Kommun[] = [...(forsta(kommunFil) ?? [])].sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
export const LAN: Lan[] = [...(forsta(lanFil) ?? [])].sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
export const META: Meta | null = forsta(metaFil) ?? null;
export const kommunPerKod = new Map(KOMMUNER.map((k) => [k.kommunkod, k]));
export const lanPerSlug = new Map(LAN.map((l) => [l.slug, l]));

/** Datum för OSM-dataläget, annars byggdatum. */
export const DATALAGE = (META?.osmTid ?? META?.byggd ?? new Date().toISOString()).slice(0, 10);

const TYP_ORDNING: Record<Ombud["typ"], number> = { postombud: 0, brevlada_ombud: 0, foretagscenter: 1, paketbox: 2, annat: 3 };
const cache = new Map<string, Ombud[]>();
/** Alla ombud i kommunen, sorterade på ort och namn. */
export function ombudI(kod: string): Ombud[] {
  let l = cache.get(kod);
  if (!l) {
    l = [...(ombudFiler[`/src/content/brevsidor/data/ombud/${kod}.json`] ?? [])].sort(
      (a, b) => (a.ort ?? "~").localeCompare(b.ort ?? "~", "sv") || TYP_ORDNING[a.typ] - TYP_ORDNING[b.typ] || (a.adress ?? a.namn).localeCompare(b.adress ?? b.namn, "sv"),
    );
    cache.set(kod, l);
  }
  return l;
}
export const ALLA: Ombud[] = KOMMUNER.flatMap((k) => ombudI(k.kommunkod));
/** Dagen Brings lista över utlämningsställen hämtades (Bring Pickup Point API). */
export const BRING_DATUM: string | null = ALLA.find((o) => o.kalla === "bring-api")?.uppdaterad ?? null;

// ------------------------------------------------------------ kvalitetskrav
// Ägarens regel: inga tunna sidor och ingen noindex. En kommun får en egen sida bara när vår data räcker för en
// användbar lista: minst 5 platser, varav minst 3 med något utöver en punkt på kartan (adress, öppettider eller ett riktigt namn).
// Övriga kommuner blir ett avsnitt på länssidan, med alla sina platser.
export const MIN_PLATSER = 5;
export const MIN_INFORMATIVA = 3;
const GENERISK = /^(ombud|postombud|paketbox|paketautomat|postnord|posten|instabox|budbee|bring|dhl|schenker)( (ombud|paketbox))?$/i;
export const informativ = (o: Ombud) => !!(o.adress || o.oppettider || (o.namn && !GENERISK.test(o.namn.trim())));
const sidaCache = new Map<string, boolean>();
export function harSida(k: Kommun): boolean {
  let s = sidaCache.get(k.kommunkod);
  if (s === undefined) {
    const l = ombudI(k.kommunkod);
    s = l.length >= MIN_PLATSER && l.filter(informativ).length >= MIN_INFORMATIVA && arPublicerad(`/postombud/${k.slug}`);
    sidaCache.set(k.kommunkod, s);
  }
  return s;
}
export const kommunPath = (k: Kommun) => `/postombud/${k.slug}`;
export const lanPath = (l: { slug: string }) => `/postombud/lan/${l.slug}`;
/** Länk till kommunen: egen sida eller avsnittet på länssidan. */
// Om länssidan inte publiceras (HALLS_TILLBAKA i fas.ts, eller sammanslagen för att den hade under 1 500 ord) står kommunen som avsnitt på navet /postombud.
export const kommunUrl = (k: Kommun) =>
  harSida(k) ? kommunPath(k) : arPublicerad(lanPath({ slug: k.lanSlug })) ? `${lanPath({ slug: k.lanSlug })}#kommun-${k.slug}` : `/postombud#kommun-${k.slug}`;
/** Brevlådesektionens regel (src/components/brevlada/data.ts): egen sida när k.indexera, annars avsnitt på länssidan. */
export const brevladaUrl = (k: Kommun) => (brevladaHarSida(k) ? `/brevlada/${k.slug}` : `/brevlada/lan/${k.lanSlug}#kommun-${k.slug}`);

// ------------------------------------------------------------ räkning
export type Rakning = { totalt: number; ombud: number; paketbox: number; foretagscenter: number; medTider: number; medAdress: number; perNatverk: Record<string, number> };
export function rakna(l: Ombud[]): Rakning {
  const r: Rakning = { totalt: l.length, ombud: 0, paketbox: 0, foretagscenter: 0, medTider: 0, medAdress: 0, perNatverk: {} };
  for (const o of l) {
    if (o.typ === "paketbox") r.paketbox++;
    else if (o.typ === "foretagscenter") r.foretagscenter++;
    else r.ombud++;
    if (o.oppettider) r.medTider++;
    if (o.adress) r.medAdress++;
    r.perNatverk[o.natverk] = (r.perNatverk[o.natverk] ?? 0) + 1;
  }
  return r;
}
export const RAKNING_ALLA = rakna(ALLA);
/** Antal per nätverk och typ i hela landet, t.ex. natverkTyp("PostNord", "paketbox"). */
export const natverkTyp = (n: Ombud["natverk"], typ?: Ombud["typ"]) => ALLA.filter((o) => o.natverk === n && (!typ || o.typ === typ)).length;

// ------------------------------------------------------------ geografi
const mitt = new Map<string, { lat: number; lon: number }>();
for (const k of KOMMUNER) {
  const l = ombudI(k.kommunkod);
  if (l.length) mitt.set(k.kommunkod, { lat: l.reduce((s, o) => s + o.lat, 0) / l.length, lon: l.reduce((s, o) => s + o.lon, 0) / l.length });
}
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180));

/** Kommuner i samma län, närmast först (mätt mellan ombudens mittpunkter). */
export function grannar(k: Kommun, n = 8): Kommun[] {
  const ovriga = KOMMUNER.filter((x) => x.lan === k.lan && x.kommunkod !== k.kommunkod);
  const m = mitt.get(k.kommunkod);
  if (!m) return [...ovriga].sort((a, b) => b.antalOmbud - a.antalOmbud).slice(0, n);
  return ovriga
    .map((x) => ({ x, d: mitt.has(x.kommunkod) ? km(m, mitt.get(x.kommunkod)!) : 1e6 }))
    .sort((a, b) => a.d - b.d || a.x.namn.localeCompare(b.x.namn, "sv"))
    .slice(0, n)
    .map((a) => a.x);
}

export const kommunerI = (l: Lan): Kommun[] =>
  l.kommuner.map((kod) => kommunPerKod.get(kod)).filter((k): k is Kommun => !!k).sort((a, b) => ombudI(b.kommunkod).length - ombudI(a.kommunkod).length || a.namn.localeCompare(b.namn, "sv"));

/** Äldsta och nyaste ändringsår i OSM för en lista, för ärlig redovisning av hur färsk datan är. */
export function aldersSpann(l: Ombud[]): { aldst: string; nyast: string; fore2024: number } | null {
  // Bara OSM-platser: för Brings lista är datumet hämtdagen, inte när platsen ändrades.
  const osm = l.filter((o) => o.kalla === "osm");
  if (!osm.length) return null;
  const d = osm.map((o) => o.uppdaterad).sort();
  return { aldst: d[0].slice(0, 4), nyast: d[d.length - 1].slice(0, 4), fore2024: d.filter((x) => x < "2024").length };
}
