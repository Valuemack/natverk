import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog } from "@natverk/core/katalog.js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"förskola","plur":"förskolor","art":"en"};
export const SCHEMA_TYP = "Preschool";
export const TITEL_ORD = "barngrupper";
// Källraden står på många sidor och hålls därför till själva källorna. Vad statistiken gäller (hela kommunen,
// inte enskilda förskolor) förklaras en gång, på /om/#statistik.
export const KALLA = "Källor: SCB (öppna geodata, förskolor), Skolverket (kommunala jämförelsetal) och öppna kartdata.";

export const KAT = laddaKatalog("../skolor/data/forskolor.json", {
  harEgenSida: (e) => !!(e.gatuadress && (e.telefon || e.webb || e.extra?.inriktning)),
  forbered: (e) => ({
    ...e,
    ort: e.extra?.tatort && !e.extra.tatort.includes(" och ") ? e.extra.tatort : e.ort,
    listaRad: [e.typ === "kommunal förskola" ? "Kommunal" : "Fristående", e.kedja && e.typ !== "kommunal förskola" && e.kedja !== e.namn && e.kedja, e.extra?.inriktning].filter(Boolean).join(" · "),
    fakta: [
      { namn: "Huvudman", varde: e.typ === "kommunal förskola" ? `${e.kommun} kommun` : (e.kedja ?? "Enskild huvudman") },
      e.extra?.inriktning && { namn: "Inriktning", varde: e.extra.inriktning },
      e.extra?.osm_kapacitet && { namn: "Antal platser", varde: String(e.extra.osm_kapacitet) },
    ].filter(Boolean),
  }),
});

// Sammanslagning 2026-12-03 (sammanslagning-forslag.csv): bara förskolor vars sida hade egna visningar i Search Console
// sep–nov 2026 behåller egen sida (data/behall-enheter.txt, fryst lista). Övriga står med ankare på kommunsidan
// (/kommun/#slug) och deras gamla URL:er får 301 dit (scripts/omdirigeringar.mjs).
// SAMMANSLAGNA = null betyder alla kommuner; en lista med kommun-slugs begränsar (användes för testet på 1–2 kommuner).
const SAMMANSLAGNA = null;
const BEHALL = new Set(readFileSync(resolve(process.cwd(), "data/behall-enheter.txt"), "utf8").split(/\r?\n/).filter(Boolean));
for (const e of KAT.enheter) {
  if (!e.egenSida || (SAMMANSLAGNA && !SAMMANSLAGNA.includes(e.kommunSlug))) continue;
  if (BEHALL.has(`/${e.kommunSlug}/${e.slug}/`)) continue;
  e.egenSida = false;
  e.href = `/${e.kommunSlug}/#${e.slug}`;
}
// Länssidorna är sammanslagna med startsidan: länslistan (ankare /#lan-<slug>, länets kommuner och antal)
// och länstabellen (/#lan-tabell, Skolverkssiffror per län).
for (const l of KAT.lan) l.href = `/#lan-${l.slug}`;

// Skolverkets kommunala jämförelsetal, nyckel = kommunkod ("00" = riket).
const STAT = JSON.parse(readFileSync(resolve(process.cwd(), "../skolor/data/kommunstatistik.json"), "utf8")).kommuner;
export const RIKET = STAT["00"]?.forskola ?? null;
export const statFor = (kommun) => STAT[kommun.enheter[0]?.kommunkod]?.forskola ?? null;

export const SITE = {
  rost: ROST,
  tema: "skola",
  tagline: "Alla förskolor i Sverige",
  tjanstText: "Oberoende förskoleguide · Statistik från Skolverket och SCB",
  kallor: ["SCB, öppna geodata Förskolor","Skolverket, kommunala jämförelsetal"],
  licenser: [{ text: "Platsuppgifter och kartdata: © OpenStreetMap-bidragsgivare, tillgängliga under Open Database License (ODbL)", url: "https://www.openstreetmap.org/copyright", lanktext: "openstreetmap.org/copyright" }],
  namn: "Förskolor",
  visningsnamn: "förskolor.nu",
  url: "https://xn--frskolor-n4a.nu",
  beskrivning: "Alla förskolor i Sverige per kommun – kommunala och fristående, med adress, barngruppernas storlek och andel förskollärare. Uppdateras varje natt.",
  organisation: "förskolor.nu",
  farg: "#1d5c63",
  meny: [{"namn":"Maxtaxa","href":"/maxtaxa/"},{"namn":"Guider","href":"/#guider"},{"namn":"Jämför kommuner","href":"/jamfor/"},{"namn":"Alla län","href":"/#lan"},{"namn":"Om","href":"/om/"}],
  sidfot: [
    { namn: "Om förskolor.nu", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: KALLA,
  natverk: [],
};
