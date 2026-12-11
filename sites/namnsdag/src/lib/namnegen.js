// Omgång 3 (2026-12-11): egna texter per namn, skrivna ur ett faktapaket per namn (SCB, Skatteverket, Wikidata, SSB, DVV, Språkbanken och
// ursprung med egna ord ur Isof och svenska Wikipedia). Varje tal i texterna är kontrollerat mot paketet i bygget av
// data/namn-egen.json. Rubrikerna är frågor som folk söker på. Datumsidorna får en kort, annorlunda formulerad rad per namn.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { urval } from "./namnegen-urval.js";

const p = join(process.cwd(), "data", "namn-egen.json");
const RA = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : { namn: {} };
const las = (f, def = {}) => { const q = join(process.cwd(), "data", f); return existsSync(q) ? JSON.parse(readFileSync(q, "utf8")).namn ?? def : def; };
// Faktagranskningen omgång 3: urval (högst 3 % per meningstyp) och kontroll mot underlaget sker här vid bygget.
const D = {
  scbAlla: las("scb-alla.json"), scbAr: (() => { const q = join(process.cwd(), "data", "scb-namn-ar.json"); return existsSync(q) ? JSON.parse(readFileSync(q, "utf8")) : {}; })(),
  dvv: las("dvv-finland.json"), ssb: las("ssb-norge.json"), fland: las("namn-fodelseland.json"), sw: las("swename2023.json"),
  skv: las("skv-nyfodda.json"), nyf: las("nyfodda-alla.json"), pers: las("wikidata-personer.json"), isof: las("isof-namn.json"),
  wikiRa: Object.fromEntries(Object.entries(las("raw/wikipedia-namnartiklar.json")).map(([n, v]) => [n, v?.text ?? ""])),
};
const EGEN = { namn: urval(RA.namn, D) };
export const EGEN_RA = RA.namn;

export const KALLOR = {
  scb: { namn: "SCB:s namnstatistik", url: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__BE__BE0001/", licens: "CC0" },
  skatteverket: { namn: "Skatteverket, Namn på nyfödda 2021–2025", url: "https://www.dataportal.se/datasets/26_416", licens: "öppna data" },
  wikidata: { namn: "Wikidata", url: "https://www.wikidata.org/", licens: "CC0" },
  isof: { namn: "Isof, Lär dig mer om årets namn", url: "https://www.isof.se/utforska/kunskapsbanker/lar-dig-mer-om-arets-namn-och-handelser", licens: null },
  wikipedia: { namn: "svenska Wikipedia", url: "https://sv.wikipedia.org/", licens: "CC BY-SA 4.0" },
  ssb: { namn: "Statistisk sentralbyrå (SSB), Norge, navnestatistikk", url: "https://www.ssb.no/befolkning/navn/statistikk/navn", licens: "CC BY 4.0" },
  dvv: { namn: "Myndigheten för digitalisering och befolkningsdata (DVV), Finland, förnamnsstatistik", url: "https://avoindata.suomi.fi/data/sv/dataset/57282ad6-3ab1-48fb-983a-8aba5ff8d29a", licens: "CC BY 4.0" },
  fodelseland: { namn: "SCB, Namn efter födelseland 2020 (SND)", url: "https://doi.org/10.5878/s91g-y391", licens: "CC BY 4.0" },
  sprakbanken: { namn: "Språkbanken Text, Svenska namn 2023", url: "https://doi.org/10.23695/6cna-hr56", licens: "CC BY 4.0" },
};
/** Namnets egna avsnitt: [{ rubrik, stycken: [text], kallor: [nyckel], url? }] eller []. */
export const egnaAvsnitt = (namn) => EGEN.namn[namn]?.avsnitt ?? [];
/** En till två meningar om namnet för datumsidan, eller null. */
export const datumRad = (namn) => EGEN.namn[namn]?.datum ?? null;
/** Länk till källan för ett avsnitt: Isof och Wikipedia pekar på namnets egen sida när den finns. */
export const kallaUrl = (namn, nyckel) => EGEN.namn[namn]?.urls?.[nyckel] ?? KALLOR[nyckel]?.url;
