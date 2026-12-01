// Vilka sidor brevladorna.se publicerar, och när.
//
// Ägarens regel: ingen tunn sida och aldrig noindex. En sida som inte klarar kraven publiceras inte (eller slås
// ihop med 301 om den har varit live). Kvalitetsregeln per kommun ligger i components/brevlada/regel.ts och
// components/postombud/data.ts; här står undantagen och lanseringstakten.
//
// Lansering i steg (ägarens beslut 2026-11-30): en ny domän med många sidor av samma typ på en gång ser ut som
// massproduktion. Därför publiceras kärnan först och kommunsidorna några i taget. Nattbygget (dagligt-bygge.yml)
// bygger om varje natt, så nästa omgång kommer ut av sig själv. En sida som inte är publicerad får ingen fil (404),
// finns inte i sitemap och länkas inte (generatorn gör länkar dit till vanlig text).
import type { Kommun } from "./data/types";

/** Dag 0. Sätts till dagen för första publiceringen. Före den dagen visas allt (lokalt bygge och förhandsvisning). */
export const LANSERING = process.env.BL_LANSERING ?? "2026-11-30";
/** Kommunsidor (brevlåda och postombud) dag 0, och därefter per dag. */
export const KOMMUNER_DAG0 = 20;
export const KOMMUNER_PER_DAG = 8;

/**
 * Sidor som hålls tillbaka för att datan är för tunn. Ta bort raden och bygg om när datan räcker.
 * - /postombud/lan/gotlands-lan: 4 platser i kartdatan för hela Gotland, utan adresser och öppettider (2026-11-28).
 */
export const HALLS_TILLBAKA = new Set(["/postombud/lan/gotlands-lan"]);

const kommunFil = import.meta.glob<Kommun[]>("/src/content/brevsidor/data/kommuner.json", { eager: true, import: "default" });
const KOMMUNER: Kommun[] = Object.values(kommunFil)[0] ?? [];

/** Ordning: kommuner med flest lådor med känd tid först (bäst data = starkast sidor), därefter antal lådor. */
const ORDNING = new Map(
  [...KOMMUNER]
    .sort((a, b) => b.medTid * 2 + b.antalBrevlador - (a.medTid * 2 + a.antalBrevlador) || a.namn.localeCompare(b.namn, "sv"))
    .map((k, i) => [k.slug, i]),
);

const idag = () => process.env.BL_IDAG ?? new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
const dagarSedan = (fran: string, till: string) => Math.floor((Date.parse(till) - Date.parse(fran)) / 864e5);

/** Hur många kommuner som är publicerade i dag (Infinity före lanseringen och när alla är ute). */
export function antalKommunerIdag(): number {
  const d = dagarSedan(LANSERING, idag());
  if (d < 0) return Infinity;
  return KOMMUNER_DAG0 + d * KOMMUNER_PER_DAG;
}

/** Kommunens plats i lanseringsordningen (0 = först), eller null om sökvägen inte är en kommunsida. */
export function kommunPlats(path: string): number | null {
  const m = /^\/(?:brevlada|postombud)\/([a-z-]+)$/.exec(path);
  if (!m) return null;
  return ORDNING.get(m[1]) ?? null;
}

export const arPublicerad = (path: string) => {
  if (HALLS_TILLBAKA.has(path)) return false;
  const plats = kommunPlats(path);
  return plats === null || plats < antalKommunerIdag();
};
