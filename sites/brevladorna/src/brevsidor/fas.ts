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
// Ägarens beslut 2026-12-08: alla kommuner släpps nu. Varje sida måste ändå klara 1 500 ord och unikhetstesterna;
// de som inte gör det blir avsnitt på länssidan som förut. (Tidigare 8 per dag.)
export const KOMMUNER_PER_DAG = 290;

/**
 * Sidor som hålls tillbaka för att datan är för tunn. Ta bort raden och bygg om när datan räcker.
 * - /postombud/lan/gotlands-lan: 4 platser i kartdatan för hela Gotland, utan adresser och öppettider (2026-11-28).
 * - /brevlada/ekero, /brevlada/uddevalla, /brevlada/stromsund, /postombud/kalmar, /postombud/norrkoping och /postombud/helsingborg: betyg C i olikhetsgranskningen 2026-12-08. Förbättras före publicering.
 * - /brevlada/gagnef: kom precis över 1 500 ord 2026-12-11 (nya rubriker och avståndsrad), men har ingen efterfrågan i Search
 *   Console och skulle ta 460 ord från /lan/dalarnas-lan (sidor får bara växa). Ägaren avgör.
 * - /brevlada/harjedalen, /brevlada/oskarshamn och /brevlada/simrishamn: kom precis över 1 500 ord i omgång 2 (2026-12-11, nya inledningsmeningar).
 *   Nya adresser kräver ägarens beslut; till dess står de kvar som avsnitt på länssidorna.
 */
export const HALLS_TILLBAKA = new Set(["/postombud/lan/gotlands-lan", "/brevlada/ekero", "/brevlada/uddevalla", "/brevlada/stromsund", "/postombud/kalmar", "/postombud/norrkoping", "/postombud/helsingborg", "/brevlada/gagnef", "/brevlada/harjedalen", "/brevlada/oskarshamn", "/brevlada/simrishamn"]);

/**
 * Sidor som har slagits ihop med en tjockare sida om samma sökavsikt (ägarens beslut 2026-12-02: ingen sida under
 * 1 500 ord, inget innehåll som upprepas på flera sidor). Mallsökväg -> sidan som tar över. scripts/bygg.mjs skriver
 * 301 för varje rad i dist/_redirects.
 */
export const SAMMANSLAGNA: Record<string, string> = {
  "/brevlada/nara-mig": "/brevlada",
  "/brevlada/gul-eller-bla": "/brevlada",
  "/guider/brevlada-borttagen": "/brevlada",
  "/brevlada/sen-tomning": "/brevlada/tomningstider",
  "/postombud/nara-mig": "/postombud",
  "/postombud/postnord-paketbox": "/postombud",
  "/postombud/dhl": "/postombud",
  "/postombud/schenker": "/postombud",
  "/postombud/budbee": "/postombud",
  "/postombud/instabox": "/postombud",
};

/**
 * Kommun- och länssidor som bygget har slagit ihop för att de hamnade under 1 500 ord (sätts av scripts/bygg.mjs,
 * som bygger om tills inga sådana sidor finns kvar). De visas då som avsnitt på länssidan eller navet, med 301 dit.
 * Samma regel gäller sidor som släpps senare enligt lanseringstakten nedan.
 */
/**
 * Kommunsidor som klarar 1 500 ord men som ännu inte visar efterfrågan i Search Console (lansering i steg). De står kvar
 * som avsnitt på länssidan, med 301 dit precis som sidor under gränsen. Ta bort raden när orten får visningar.
 * - 2026-12-09: passerade gränsen efter utbyggnaden av läns- och tabelltexterna (ingen fråga om orterna i GSC 90 dagar).
 */
export const SOM_AVSNITT = new Set(["/brevlada/tierp", "/brevlada/solleftea", "/brevlada/torsby", "/brevlada/vetlanda", "/brevlada/ystad", "/postombud/vasteras",
  // 2026-12-09, omgång 2: passerade gränsen när tätortsavsnittet fick faktarader (Landskrona: 1 visning på länssidan).
  "/brevlada/harryda", "/brevlada/landskrona", "/brevlada/leksand", "/brevlada/lidkoping", "/brevlada/strangnas", "/brevlada/tjorn", "/brevlada/trelleborg",
  // 2026-12-10: passerade gränsen när källraderna slogs ihop till en källruta (ingen fråga om orterna i GSC 90 dagar).
  "/brevlada/katrineholm", "/brevlada/varnamo"]);

/**
 * Ombyggnaden efter raset 13 december 2026 (ägarens beslut 2026-12-17: tunna sidor utan eget innehåll slås ihop med 301).
 * Regeln: sidan har 0 visningar i Search Console de senaste 90 dagarna (9 september–15 december 2026) och ingen volym i
 * sökordsplaneraren för sitt primära sökord. Kommunsidorna blir avsnitt på länssidan (#kommun-<slug>), ombudssidorna
 * avsnitt på länets ombudssida, och små ombudslän avsnitt på /postombud. Skälen per sida: sammanslagning-utford.csv.
 */
export const OMBYGGNAD_2026_12 = new Set([
  "/brevlada/arvika", "/brevlada/bollnas", "/brevlada/botkyrka", "/brevlada/gallivare", "/brevlada/hudiksvall", "/brevlada/kramfors",
  "/brevlada/krokom", "/brevlada/lindesberg", "/brevlada/osteraker", "/brevlada/pajala", "/brevlada/sigtuna", "/brevlada/soderhamn",
  "/postombud/goteborg", "/postombud/jonkoping", "/postombud/karlskrona", "/postombud/kristianstad", "/postombud/linkoping",
  "/postombud/umea", "/postombud/uppsala",
  "/postombud/lan/hallands-lan", "/postombud/lan/kalmar-lan", "/postombud/lan/varmlands-lan",
]);

/**
 * Sidorna som fick vara kvar efter ombyggnaden 2026-12-17. Kommun- och länssidor utanför listan publiceras inte, även om
 * de nya tidningsdelarna (nyckeltal, tidsbild) lyfter dem över 1 500 ord: lansering i steg, och nya adresser kräver
 * efterfrågan och ägarens beslut. De står kvar som avsnitt på länssidan.
 */
const pubFil = Object.values(import.meta.glob<{ sidor: string[] }>("/src/brevsidor/publicerade-2026-12-17.json", { eager: true, import: "default" }))[0];
export const PUBLICERADE = new Set(pubFil?.sidor ?? []);
const arKommunEllerLan = (p: string) => /^\/(brevlada|postombud)\/(lan\/)?[a-z-]+$/.test(p);

export const UNDER_GRANS = new Set((process.env.BL_UNDER_GRANS ?? "").split(",").filter(Boolean));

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
  if (HALLS_TILLBAKA.has(path) || path in SAMMANSLAGNA || UNDER_GRANS.has(path) || SOM_AVSNITT.has(path) || OMBYGGNAD_2026_12.has(path)) return false;
  if (PUBLICERADE.size && arKommunEllerLan(path) && !PUBLICERADE.has(path)) return false;
  const plats = kommunPlats(path);
  return plats === null || plats < antalKommunerIdag();
};
