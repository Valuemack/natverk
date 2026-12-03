import { ROST } from "./rost.js";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { laddaKatalog, slug } from "@natverk/core/katalog.js";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export const IDAG = idagStockholm();
export const UPPDATERAD = iso(IDAG);

/** Ordformer som mallarna använder. art: "en" | "ett". */
export const ORD = {"sing":"badplats","plur":"badplatser","art":"en"};
export const SCHEMA_TYP = "Beach";
export const TITEL_ORD = "vattenkvalitet";
export const KALLA = "Källa: Havs- och vattenmyndigheten (HaV), öppna data om badplatser och badvatten, med kommunernas provsvar.";

/** Klistrad CTA för sidor utan egen badplats: närmaste badplats från besökarens position (/narmaste.json). */
export const CTA_NARMASTE = { huvud: { text: "Närmaste badplats", geo: true } };

const klassText = (x) => {
  const k = [x.klassificering, ...(x.klassificeringar ?? [])].find((k) => k && !/pågår|ej klass/i.test(k.klass));
  return k ? `${k.klass} (${k.ar})` : null;
};

// Sammanslagning 2026-12-03 (sammanslagning-utford.csv): badplatssidor utan egen efterfrågan i Search Console är
// avsnitt med ankare på kommunsidan. Egen sida får bara en badplats som hade en sida före sammanslagningen
// (data/gamla-url.txt) och som inte slagits ihop – nya badplatser i datan blir avsnitt på kommunsidan.
const lasRader = (f) => { const p = resolve(process.cwd(), f); return existsSync(p) ? readFileSync(p, "utf8").split(/\r?\n/).filter(Boolean) : []; };
const SAMMANSLAGNA = new Set(lasRader("sammanslagning-utford.csv").slice(1).map((r) => r.split(";")[0]));
const GAMLA = new Set(lasRader("data/gamla-url.txt"));
// harEgenSida anropas innan byggKatalog satt e.slug; samma slugregel som där (namn, krock → gatuadress, sedan -2, -3 …).
const anvanda = new Map();
const sokvag = (e) => {
  if (!anvanda.has(e.kommunSlug)) anvanda.set(e.kommunSlug, new Set());
  const a = anvanda.get(e.kommunSlug);
  let s = (e.slug && !a.has(e.slug) ? e.slug : slug(e.namn)) || "enhet";
  if (a.has(s) && e.gatuadress) s = `${s}-${slug(e.gatuadress)}`;
  let i = 2; const bas = s;
  while (a.has(s)) s = `${bas}-${i++}`;
  a.add(s);
  return `/${e.kommunSlug}/${s}/`;
};
export const KAT = laddaKatalog("../api-data/data/badplatser.json", {
  harEgenSida: (e) => {
    const p = sokvag(e); // anropas exakt en gång per badplats, i byggKatalogs ordning
    return !!(e.extra?.antal_prov || e.extra?.beskrivning || e.extra?.sammanfattning)
      && !SAMMANSLAGNA.has(p) && (GAMLA.size === 0 || GAMLA.has(p));
  },
  forbered: (e) => ({
    ...e,
    listaRad: [e.typ && e.typ[0].toUpperCase() + e.typ.slice(1), e.extra?.eu_badplats && "EU-badplats", klassText(e.extra ?? {})].filter(Boolean).join(" · "),
  }),
});

export const SITE = {
  rost: ROST,
  tema: "vatten",
  tagline: "Badplatser och vattenkvalitet",
  tjanstText: "Oberoende badguide · Provsvar från Havs- och vattenmyndighetens öppna data",
  kallor: ["Havs- och vattenmyndigheten, Badplatser och badvatten"],
  namn: "Badstränder",
  visningsnamn: "badstränder.se",
  url: "https://xn--badstrnder-v5a.se",
  beskrivning: "Alla badplatser och badstränder i Sverige med vattenkvalitet, provsvar och badtemperatur – från Havs- och vattenmyndighetens öppna data. Uppdateras varje natt.",
  organisation: "badstränder.se",
  farg: "#0b6e99",
  meny: [{"namn":"Bästa vattenkvalitet","href":"/basta-vattenkvalitet/"},{"namn":"Guider","href":"/guider/"},{"namn":"Alla län","href":"/#lan"},{"namn":"Om","href":"/om/"}],
  sidfot: [
    { namn: "Om badstränder.se", href: "/om/" },
    { namn: "Källor", href: "/om/#kallor" },
    { namn: "Integritet och cookies", href: "/integritet/" },
  ],
  sidfotText: "Källa: Havs- och vattenmyndigheten (HaV), öppna data om badplatser och badvatten, med kommunernas provsvar.",
  natverk: [],
};
