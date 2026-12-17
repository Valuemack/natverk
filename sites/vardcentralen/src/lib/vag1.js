// Våg 1 av SEO-planen (SEO-plan-nummer-ett.md avsnitt 10). Testsidorna får tjockare innehåll byggt av
// verkliga fakta: mottagningens kontaktkort på 1177 (data/raw/1177-kort), regionens regler för listning
// (1177:s regionsidor, hämtade 2026-12-02), patientavgifter (lib/avgifter.js) och jour/närakut ur 1177:s register.
// Kontrollsidorna (seo-test.json) ändras inte av den här filen.
import KORT1177 from "../data/kort-1177.json";
import { join } from "node:path";
import NOTER from "../../data/vag1-enheter.json";
import JN from "../data/jour-narakut.json"; // utdrag ur data/raw (scripts/17-jour-utdrag.mjs), incheckat så att bygget klarar sig utan rådata
const JOUR = JN.jour;
import { veckoSammanfattning, avstandKm, kmText } from "@natverk/core/katalog.js";
import { AVGIFTER, AVG_HAMTAD } from "./avgifter.js";

export const VAG1_HAMTAD = "2026-12-02";
export const KORT_HAMTAD = "2026-11-19";
export const TEST_ENHETER = new Set(Object.keys(NOTER).filter((k) => !k.startsWith("_")));
export const TEST_KOMMUNER = new Set(["orebro", "lund", "skelleftea"]);
export const noter = (e) => NOTER[e.id] ?? null;
export const arTest = (e) => TEST_ENHETER.has(e.id);

// ---- 1177-kortet ----
// Incheckat utdrag (scripts/18-kort-utdrag.mjs) så att bygget ger samma sidor med och utan data/raw (ombyggnaden 2026-12-17).
export function kort(e) {
  const h = e.extra?.hsa_id;
  return (h && KORT1177.kort[h]?.card) || null;
}

const DAG = { "Måndag": "mon", "Tisdag": "tue", "Onsdag": "wed", "Torsdag": "thu", "Fredag": "fri", "Lördag": "sat", "Söndag": "sun" };
/** 1177-schema ([{Day, Spans:[{Period}]}]) → öppettidsobjekt som core förstår. */
export function schemaTillTider(schedule) {
  if (!schedule?.length) return null;
  const t = {};
  for (const d of schedule) {
    const k = DAG[d.Day];
    if (!k) continue;
    const p = d.Spans.map((s) => s.Period).filter((x) => /\d/.test(x)).map((x) => x.replace(/\./g, ":").replace("–", "-"));
    t[k] = p.length ? p.join(",") : "stängt";
  }
  return t;
}
export const schemaText = (schedule) => { const t = schemaTillTider(schedule); return t ? veckoSammanfattning(t) : null; };

/** Telefonlinjer från kortet: huvudnumret med telefontid, äldremottagning, jourtid m.m. */
export function telefoner(e) {
  const c = kort(e);
  if (!c?.Phone) return [];
  const sett = new Set();
  return c.Phone.map((p) => ({ titel: p.Title, nummer: p.Numbers?.[0]?.National, tider: schemaText(p.Schedule) }))
    .filter((p) => p.nummer && !sett.has(p.titel + p.nummer) && sett.add(p.titel + p.nummer));
}

/** E-tjänsterna på 1177, städade (dubbletter och numrering bort). */
export function etjanster(e) {
  const c = kort(e);
  const ut = [];
  for (const n of c?._flags?.eServiceNames ?? []) {
    const s = n.replace(/^\d+\.\s*/, "").replace(/\s+/g, " ").trim();
    if (s && !ut.some((x) => x.toLowerCase() === s.toLowerCase())) ut.push(s);
  }
  return ut;
}

export const agarText = (e) => kort(e)?.OwnerAndFinancing?.FinancingText ?? null;
export const listningsKo = (e) => kort(e)?.UnitListingRelation?.HasListingQueue === true;
export const listningsUrl = (e) => kort(e)?.UnitListingRelation?.Url ?? null;
export const tillganglighetUrl = (e) => kort(e)?.AccessibilityUrl ?? null;

// ---- Jour och närakut ur 1177:s register (hämtat 2026-11-19) ----
// Bara mottagningar som inte själva är vårdcentraler i katalogen (i Region Örebro län registreras
// vårdcentralerna också som närakut; de visas redan i närhetslistan).
export function narmastJour(e, katEnheter, n = 2) {
  const vc = new Set(katEnheter.map((x) => x.extra?.hsa_id));
  return JOUR.enheter
    .filter((j) => !vc.has(j.HsaId) && j.Latitude != null)
    .map((j) => ({ j, km: avstandKm(e, { lat: j.Latitude, lon: j.Longitude }) }))
    .filter((x) => x.km <= 120)
    .sort((a, b) => a.km - b.km).slice(0, n)
    .map(({ j, km }) => ({ namn: j.Heading, adress: j.Address, telefon: j.PhoneNumber, url: `https://www.1177.se${j.Url}`, km, kmText: kmText(km) }));
}

// ---- Patientavgift i regionen ----
export const avgift = (lanNamn) => AVGIFTER.find((a) => a.lan === lanNamn) ?? null;
export { AVG_HAMTAD };

// ---- Regionens regler för listning ----
// Egna sammanfattningar av 1177:s regionsidor om att välja vårdcentral, lästa 2026-12-02.
// Bara det som står på regionens sida tas med; saknas regionala regler sägs det.
const NATIONELL = {
  kalla: "1177 – Välja vårdmottagning",
  url: "https://www.1177.se/sa-fungerar-varden/att-valja-vardmottagning/valja-vardmottagning/",
};
export const REGLER = {
  "Västra Götalands län": {
    region: "Västra Götalandsregionen", uppd: "2025-06-18",
    url: "https://www.1177.se/Vastra-Gotaland/sa-fungerar-varden/att-valja-vardmottagning/valja-vardcentral-i-vastra-gotaland/",
    auto: "Har du inte valt själv listas du på den vårdcentral som ligger närmast din folkbokföringsadress.",
    punkter: [
      "Du byter genom att logga in på 1177.se, välja Ändra vårdval och söka fram vårdcentralen. Du kan också be vårdcentralen om en blankett.",
      "Fler än två byten per år kan beviljas, till exempel när du flyttar till regionen eller mellan kommuner i regionen, eller om vårdcentralen inte klarar vårdgarantin. Ansök hos den vårdcentral du vill byta till.",
      "Nyfödda listas automatiskt, och det räknas inte som ett eget val.",
    ],
  },
  "Skåne län": {
    region: "Region Skåne", uppd: "2025-10-30",
    url: "https://www.1177.se/Skane/sa-fungerar-varden/att-valja-vardmottagning/valja-vardcentral-i-skane/",
    auto: "Har du inte valt själv listas du på vårdcentralen närmast där du bor.",
    punkter: [
      "Logga in på 1177.se och använd länken om listning på vårdcentralens sida, eller lämna en blankett på vårdcentralen.",
      "Du får byta två gånger på tolv månader, räknat från det första bytet.",
      "Barn upp till 13 år listar vårdnadshavaren som ombud på 1177.se. Barn 13–18 år listas med blankett som alla vårdnadshavare skriver under.",
      "Att vara listad hindrar dig inte från att söka vård på en annan vårdcentral.",
    ],
  },
  "Västernorrlands län": {
    region: "Region Västernorrland", uppd: "2026-01-28",
    url: "https://www.1177.se/Vasternorrland/sa-fungerar-varden/varden-i-vasternorrland/valja-halso-vardcentral-i-vasternorrland/",
    auto: "Är du folkbokförd i länet listas du automatiskt på en vårdcentral nära bostaden tills du väljer själv.",
    punkter: [
      "Från 16 år väljer du själv. För yngre barn väljer vårdnadshavaren.",
      "Du listar dig i 1177:s e-tjänster eller med en vårdvalsblankett som lämnas på vårdcentralen.",
      "Du måste vara folkbokförd i Västernorrland för att lista dig här. Har en vårdcentral intagsstopp kan du ställa dig i kö.",
      "Patientavgiften är densamma på alla vårdcentraler i länet, och du behöver ingen remiss.",
    ],
  },
  "Dalarnas län": {
    region: "Region Dalarna", uppd: "2025-11-19",
    url: "https://www.1177.se/Dalarna/sa-fungerar-varden/att-valja-vardmottagning/valja-vardcentral-i-dalarna/",
    auto: "Den som flyttar till Dalarna listas automatiskt på vårdcentralen närmast bostaden.",
    punkter: [
      "Ett nytt val i e-tjänsten på 1177 gäller direkt. Utan e-legitimation skickar du en valblankett till regionen eller lämnar den på vårdcentralen.",
      "Högst två byten på tolv månader. Extra byten vid särskilda skäl går via Vårdvalsenheten, 023-49 00 52.",
      "Vårdnadshavaren väljer för barn till och med 12 år. Från 13 år väljer barnet själv.",
      "Listar du dig i en annan region avlistas du i Dalarna.",
    ],
  },
  "Stockholms län": {
    region: "Region Stockholm", uppd: "2025-01-23",
    url: "https://www.1177.se/Stockholm/sa-fungerar-varden/att-valja-vardmottagning/valja-vardmottagning/om-listning-och-avlistning/",
    auto: "I Stockholms län listas ingen automatiskt, inte heller nyfödda. Du måste välja själv.",
    punkter: [
      "Du måste vara 18 år för att lista dig själv. Barn 1–13 år listas av vårdnadshavaren som ombud på 1177.se, barn 13–18 år med blankett.",
      "Högst två byten på tolv månader. Undantag finns, bland annat om du har flyttat det senaste året eller om din läkare byter arbetsplats.",
      "Är vårdcentralen full kan du ställa dig i kö.",
      "Är du inte listad gäller inte vårdgarantin, men akut hjälp kan du få på vilken vårdcentral som helst.",
    ],
  },
  "Örebro län": {
    region: "Region Örebro län", uppd: "2025-06-09",
    url: "https://www.1177.se/Orebrolan/Tema/Patientlagen/Min-region/Valja-vardcentral-i-Orebro-lan/",
    auto: "Väljer du inte själv listas du på vårdcentralen närmast bostaden.",
    punkter: [
      "Du väljer på listning.1177.se om du är folkbokförd i länet, annars med pappersblankett.",
      "Vårdnadshavaren byter för barn under 13 år när hen är inloggad. För barn 13–18 år skickas ett digitalt formulär till Hälsovalsenheten.",
      "Högst två byten på tolv månader, om det inte finns särskilda skäl.",
      "Patientavgiften är densamma på alla vårdcentraler i länet, och listningen omfattar även barn- och mödrahälsovård.",
    ],
  },
  "Uppsala län": {
    region: "Region Uppsala", uppd: null,
    url: "https://www.1177.se/Uppsala-lan/sa-fungerar-varden/att-valja-vardmottagning/valja-vardcentral-i-uppsala-lan/",
    auto: "Flyttar du till länet eller föds här tillhör du automatiskt vårdcentralen närmast bostadsadressen.",
    punkter: [
      "Du väljer i e-tjänsten Vårdval, högst två gånger per år. Utan e-legitimation lämnar eller skickar du en blankett.",
      "Flyttar du inom länet måste du själv byta om du vill.",
      "Vårdnadshavaren väljer för barn upp till 13 år. Barn som inte börjat skolan ska också tillhöra en BVC.",
      "Frågor besvaras av Region Uppsalas vårdvalsenhet, 018-611 62 00.",
    ],
  },
  "Västmanlands län": {
    region: "Region Västmanland", uppd: "2024-08-13",
    url: "https://www.1177.se/Vastmanland/sa-fungerar-varden/att-valja-vardmottagning/valja-vardcentral-i-vastmanland/",
    auto: "Väljer du inte själv listas du på vårdcentralen närmast bostaden.",
    punkter: [
      "Du väljer på 1177.se eller med blankett som skickas med post. Blanketten kan också beställas från Ekonomiservice, 021-17 44 44.",
      "I regel två byten på tolv månader. Har vårdcentralen listningstak kan du ställa dig i kö med blankett.",
      "Listningen omfattar även barn- och mödrahälsovård. Vårdnadshavaren väljer för barn upp till 18 år.",
      "Regionen är ansluten till nationell listning, så du kan lista dig i andra anslutna regioner.",
    ],
  },
  "Kalmar län": {
    region: "Region Kalmar län", uppd: "2025-08-13",
    url: "https://www.1177.se/Kalmar-lan/sa-fungerar-varden/att-valja-vardmottagning/valja-vardmottagning/",
    auto: "Nyinflyttade får ett brev om att de tilldelats den hälsocentral som ligger närmast folkbokföringsadressen.",
    punkter: [
      "Vårdvalet heter hälsoval. Du väljer i e-tjänsten på listning.1177.se eller med blankett till mottagningen.",
      "Nyfödda tilldelas samma hälsocentral som mamman har valt. Byter man för ett barn under 18 år ska båda vårdnadshavarna skriva under.",
      "Flyttar du från länet tas valet bort automatiskt.",
    ],
  },
  "Kronobergs län": {
    region: "Region Kronoberg", uppd: "2025-05-14", saknas: true,
    url: "https://www.1177.se/Kronoberg/sa-fungerar-varden/att-valja-vardmottagning/valja-vardmottagning/",
    auto: null,
    punkter: [
      "1177:s sida för Kronoberg har inga egna regler för listning på vårdcentral, utan den nationella texten gäller: byt via Välj/ändra vårdval på 1177.se eller kontakta vårdcentralen, högst två gånger per år.",
    ],
  },
  "Södermanlands län": {
    region: "Region Sörmland", uppd: "2024-11-15", saknas: true,
    url: "https://www.1177.se/Sormland/sa-fungerar-varden/att-valja-vardmottagning/valja-vardmottagning/",
    auto: null,
    punkter: [
      "1177:s sida för Sörmland har inga egna regler för listning på vårdcentral, utan den nationella texten gäller: byt via Välj/ändra vårdval på 1177.se eller kontakta vårdcentralen, högst två gånger per år.",
    ],
  },
  "Västerbottens län": {
    region: "Region Västerbotten", uppd: "2026-01-15",
    url: "https://www.1177.se/Vasterbotten/sa-fungerar-varden/att-valja-vardmottagning/valja-halsocentral-i-vasterbotten/",
    auto: "Väljer du inte själv tillhör du hälsocentralen i det område där du är folkbokförd.",
    punkter: [
      "Är du folkbokförd i Västerbotten byter du direkt genom att logga in på 1177.se. Du kan också skicka en valblankett till hälsocentralen.",
      "Högst två byten per år. En hälsocentral kan inte neka dig, men vid listningsstopp går den inte att välja.",
      "Vårdnadshavaren väljer för barn till 16 år. Från 16 år väljer du själv.",
      "Sjukresor ersätts bara till närmaste hälsocentral. Patientavgiften är densamma på alla hälsocentraler i länet.",
    ],
  },
};
export const regler = (lanNamn) => REGLER[lanNamn] ?? null;
export { NATIONELL };
