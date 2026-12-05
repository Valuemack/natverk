// Datalagret för sidorna: läser JSON som scripts/bygg-data.mjs har skrivit och räknar fram
// grupperingar per län, kommun, postort och aktör. Inga påhittade värden: allt härleds ur PTS-utdraget.
import uttagJson from "../../data/uttag.json" with { type: "json" };
import insJson from "../../data/insattning.json" with { type: "json" };
import metaJson from "../../data/meta.json" with { type: "json" };
import kommunerJson from "../../data/ref/kommuner.json" with { type: "json" };
import { slug } from "./text.js";

export const UTTAG = uttagJson;
export const INSATTNING = insJson;
export const META = metaJson;

const sortSv = (a, b) => a.localeCompare(b, "sv");

/** Alla 290 kommuner i SCB:s ordning (kommunkod), med län. */
export const KOMMUNER = kommunerJson.map((k) => ({
  kod: k.kommunkod, namn: k.namn, lan: k.lan, slug: slug(k.namn),
  uttag: UTTAG.filter((x) => x.kommunkod === k.kommunkod),
  ins: INSATTNING.filter((x) => x.kommunkod === k.kommunkod),
}));

/** Storstäder med egen sida på toppnivå. Kräver minst 45 egna uttagsställen i PTS-utdraget; med färre
 *  räcker inte kommunens egen data till en tjock sida (publiceringsspärren), och kommunen blir ett
 *  avsnitt med ankare på länssidan i stället. Linköping (42) och Örebro (38) ligger under gränsen 2026-12-05. */
const STADSKANDIDATER = [
  { slug: "stockholm", kommun: "Stockholm" },
  { slug: "goteborg", kommun: "Göteborg" },
  { slug: "malmo", kommun: "Malmö" },
  { slug: "uppsala", kommun: "Uppsala" },
  { slug: "linkoping", kommun: "Linköping" },
  { slug: "orebro", kommun: "Örebro" },
];
export const STADER = STADSKANDIDATER
  .map((s) => ({ ...s, k: KOMMUNER.find((k) => k.namn === s.kommun) }))
  .filter((s) => s.k && s.k.uttag.length >= 45);
const stadFor = (kommunNamn) => STADER.find((s) => s.kommun === kommunNamn);

export const LAN = [...new Set(KOMMUNER.map((k) => k.lan))].map((namn) => {
  const kommuner = KOMMUNER.filter((k) => k.lan === namn);
  return {
    namn, slug: slug(namn), kommuner,
    uttag: kommuner.flatMap((k) => k.uttag),
    ins: kommuner.flatMap((k) => k.ins),
  };
});

/** Länk till kommunens plats på sajten: storstadssidan eller avsnittet på länssidan. */
export function kommunHref(kommunNamn) {
  const s = stadFor(kommunNamn);
  if (s) return `/${s.slug}/`;
  const k = KOMMUNER.find((x) => x.namn === kommunNamn);
  return `/lan/${slug(k.lan)}/#${k.slug}`;
}
export const stadSida = stadFor;

export const dygn = (xs) => xs.filter((x) => x.dygnetRunt).length;
export const automater = (xs) => xs.reduce((s, x) => s + x.antal, 0);

/** Grupperar på nyckel och sorterar efter antal (fallande), sedan namn. */
export function gruppera(xs, nyckel) {
  const m = new Map();
  for (const x of xs) { const k = nyckel(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
  return [...m].map(([namn, poster]) => ({ namn, poster })).sort((a, b) => b.poster.length - a.poster.length || sortSv(a.namn, b.namn));
}
export const perOrt = (xs) => gruppera(xs, (x) => x.ort).sort((a, b) => sortSv(a.namn, b.namn));

/** Sammanställning per aktörsgrupp (sparbankerna som en grupp). */
export function aktorer(xs) {
  return gruppera(xs, (x) => x.grupp).map(({ namn, poster }) => {
    const max = [...new Set(poster.map((p) => p.max))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
    const avg = gruppera(poster, (p) => p.avgift?.text ?? "").map((g) => ({ text: g.namn, antal: g.poster.length }));
    const former = gruppera(poster, (p) => p.form).map((g) => ({ form: g.namn, antal: g.poster.length }));
    return { namn, poster, stallen: poster.length, automater: automater(poster), dygn: dygn(poster), max, avgifter: avg, former };
  });
}

export const FORMNAMN = {
  automat: "Uttagsautomat", ombud: "Över disk i butik", bankkassa: "Bankkassa", servicebox: "Servicebox",
};
export const INSFORMNAMN = {
  automat: "Insättningsautomat", ombud: "Över disk", bankkassa: "Bankkassa", servicebox: "Servicebox",
};

/** Valutaväxlarnas egna ställen i utdraget (FOREX Bank och ChangeGroup). */
export const VAXLARE = ["FOREX Bank", "ChangeGroup"];
export const VALUTA = UTTAG.filter((x) => VAXLARE.includes(x.aktor));

/** Flygplats utifrån namn och adress i datan (postorten Malmö-Sturup räknas också). */
const FLYG = [
  [/arlanda/i, "Stockholm Arlanda"],
  [/landvetter (airport|-)|landvetter airport|terminalbyggnaden/i, "Göteborg Landvetter"],
  [/malmö airport|sturup|terminalvägen 14/i, "Malmö Airport"],
  [/skavsta/i, "Stockholm Skavsta"],
  [/luleå ai/i, "Luleå Airport"],
  [/umeå airport/i, "Umeå Airport"],
  [/östersund airport/i, "Åre Östersund Airport"],
  [/småland airport/i, "Växjö Småland Airport"],
  [/skellefteå flygplats/i, "Skellefteå Airport"],
];
export function flygplats(x) {
  const t = `${x.namn} ${x.adress} ${x.ort === "Malmö-Sturup" ? "Sturup" : ""}`;
  const f = FLYG.find(([re]) => re.test(t));
  return f ? f[1] : null;
}
