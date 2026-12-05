// Sajtens grund: adress, namn, Skolverkets data och små hjälpfunktioner. Ingen HTML här.
// Byt SAJT_URL när domänen är köpt – astro.config, canonical, sitemap, robots.txt och llms.txt läser härifrån.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { idagStockholm, iso } from "@natverk/core/datum.js";
import { FOLKMANGD, FOLKMANGD_AR } from "@natverk/core/folkmangd.js";

export const SAJT_URL = "https://ny-doman.invalid";
export const SAJTNAMN = "Studera som vuxen";
export const UNDERTITEL = "Handbok om komvux, sfi och CSN";

/** Visas på om-sidan. Fylls i av ägaren innan sajten publiceras (testet i test/ markerar det som kvar att göra). */
export const AGARE = "";
export const KONTAKT_EPOST = "";

export const BYGGDAG = iso(idagStockholm());
export const absolut = (sokvag) => new URL(sokvag, SAJT_URL).href;

// ---------- Format ----------
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
/** "2026-11-19" → "19 november 2026" */
export const dag = (d) => { const [y, m, dd] = String(d).slice(0, 10).split("-").map(Number); return `${dd} ${MAN[m - 1]} ${y}`; };
export const tal = (v, dec = 1) => (v == null ? "–" : Number(v).toLocaleString("sv-SE", { maximumFractionDigits: dec }).replace(/ /g, " "));
export const procent = (v) => (v == null ? "–" : `${tal(v)} %`);
export const kronor = (v) => `${Math.round(v).toLocaleString("sv-SE").replace(/ /g, " ")} kr`;
export const telHref = (t) => (t ? `tel:${t.replace(/[^\d+]/g, "").replace(/^0/, "+46")}` : null);
/** "Malmö" → "malmo" */
export const slugga = (s) => String(s).toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/é/g, "e")
  .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// ---------- Skolverkets data (hämtas av sites/skolor, som inte ändras härifrån) ----------
// Bygget körs från sites/komvux, testerna från natverk-roten.
const SAJT = existsSync(resolve(process.cwd(), "src/grund.js")) ? process.cwd() : resolve(process.cwd(), "sites/komvux");
const las = (fil) => JSON.parse(readFileSync(resolve(SAJT, "../skolor/data", fil), "utf8"));
const RAA_ENHETER = las("komvux.json");
const STATISTIK = las("kommunstatistik.json");
const PER_KOMMUN = las("komvux_per_kommun.json");
const KOMMUNLISTA = las("kommuner.json");

export const DATA_HAMTAD = STATISTIK.uppdaterad ?? RAA_ENHETER[0]?.uppdaterad;
export const RIKET = STATISTIK.kommuner["00"];
export const STAT_AR = RIKET?.komvux?.ar ?? null;
export { FOLKMANGD_AR };

export const NIVANAMN = {
  "grundläggande": "grundläggande nivå",
  "gymnasial": "gymnasial nivå",
  "sfi": "sfi",
  "anpassad grundläggande": "anpassad grundläggande nivå",
  "anpassad gymnasial": "anpassad gymnasial nivå",
};
const NIVAORDNING = Object.keys(NIVANAMN);
export const HUVUDMAN = { kommunal: "kommun", kommunalförbund: "kommunalförbund", region: "region", enskild: "enskild huvudman" };

export const ENHETER = RAA_ENHETER.map((e) => {
  const x = e.extra ?? {};
  return {
    id: e.id,
    namn: e.namn,
    ankare: `e-${x.slug}`,
    huvudman: e.kedja,
    huvudmanstyp: x.huvudmanstyp,
    adress: [e.gatuadress, [e.postnummer, e.ort].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    ort: e.ort,
    telefon: e.telefon,
    webb: e.webb,
    epost: e.epost,
    lat: e.lat, lon: e.lon,
    kommunkod: e.kommunkod,
    nivaer: NIVAORDNING.filter((n) => x.nivaer?.includes(n)),
    anordnare: (x.entreprenad_anordnare ?? []).filter((a) => a.anordnare && a.anordnare !== e.kedja),
    skolenhetskod: x.skolenhetskod,
    startar: x.startdatum?.slice(0, 4) ?? null,
    skolnamn: x.skolnamn && x.skolnamn !== e.namn ? x.skolnamn : null,
  };
});
const ENHET_PER_ID = new Map(ENHETER.map((e) => [e.id, e]));
export const enhet = (id) => ENHET_PER_ID.get(id);

// ---------- Vilka kommuner som får en egen sida ----------
// Regel (publiceringsspärren punkt 1–3): egen sida bara där Search Console visade efterfrågan för kommunen
// (minst 35 visningar på 16 månader för kommunens sidor på den nedlagda domänen, src/data/efterfragan.json)
// och där Skolverkets register har minst 20 skolenheter. Provbygget 2026-12-04 visade att kommuner med 10–18
// enheter (Stockholm, Uppsala, Västerås) gav 800–1 250 ord och samma meningsmallar på varje sida, alltså för lite
// eget innehåll för en egen URL. De är avsnitt på hubben tills mer data finns.
// Övriga kommuner är avsnitt med ankare på /kommunerna/.
const EFTERFRAGAN = JSON.parse(readFileSync(resolve(SAJT, "src/data/efterfragan.json"), "utf8"));
export const EFTERFRAGAN_PERIOD = EFTERFRAGAN.period;
export const MIN_VISNINGAR = 35;
export const MIN_ENHETER = 20;
const visningar = new Map(EFTERFRAGAN.kommuner.map((k) => [k.kod, k.visningar]));

export const KOMMUNER = KOMMUNLISTA.map((k) => {
  const pk = PER_KOMMUN.kommuner[k.kommunkod] ?? {};
  const enheter = (pk.enheter_i_kommunen ?? []).map(enhet).filter(Boolean).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
  const viaHuvudman = (pk.enheter_via_huvudman ?? []).map(enhet).filter(Boolean);
  const stat = STATISTIK.kommuner[k.kommunkod] ?? {};
  return {
    kod: k.kommunkod,
    namn: k.namn,
    slug: k.slug,
    lan: k.lan,
    folk: FOLKMANGD[k.namn] ?? null,
    enheter,
    viaHuvudman,
    huvudman: pk.huvudman ?? [],
    anordnare: pk.entreprenad_anordnare ?? [],
    kurser: pk.planerade_kurser_utbildningsguiden ?? null,
    utanEnhet: enheter.length === 0,
    narmast: (pk.narmaste_enheter ?? []).map((n) => ({ ...n, enhet: enhet(n.id) })).filter((n) => n.enhet),
    komvux: stat.komvux ?? null,
    sfi: stat.sfi ?? null,
    visningar: visningar.get(k.kommunkod) ?? 0,
  };
}).sort((a, b) => a.namn.localeCompare(b.namn, "sv"));

for (const k of KOMMUNER) k.egenSida = k.visningar >= MIN_VISNINGAR && k.enheter.length >= MIN_ENHETER;
for (const k of KOMMUNER) k.href = k.egenSida ? `/kommunerna/${k.slug}/` : `/kommunerna/#${k.slug}`;
export const KOMMUNSIDOR = KOMMUNER.filter((k) => k.egenSida);
const KOMMUN_PER_KOD = new Map(KOMMUNER.map((k) => [k.kod, k]));
export const kommun = (kod) => KOMMUN_PER_KOD.get(kod);
/** Länk till en skolenhet: kommunens egen sida eller hubben, med enhetens ankare. */
export const enhetHref = (e) => { const k = kommun(e.kommunkod); return `${k?.egenSida ? k.href : "/kommunerna/"}#${e.ankare}`; };

export const LAN = [...new Set(KOMMUNER.map((k) => k.lan))].sort((a, b) => a.localeCompare(b, "sv"))
  .map((namn) => ({ namn, slug: slugga(namn), kommuner: KOMMUNER.filter((k) => k.lan === namn) }));

/** Elever per 1 000 invånare (komvux, båda nivåerna). */
export const perTusen = (k) => (k.komvux && k.folk ? ((k.komvux.elever_gymnasial + k.komvux.elever_grundlaggande) / k.folk) * 1000 : null);
export const FOLK_RIKET = Object.values(FOLKMANGD).reduce((a, b) => a + b, 0);
export const PER_TUSEN_RIKET = RIKET?.komvux ? ((RIKET.komvux.elever_gymnasial + RIKET.komvux.elever_grundlaggande) / FOLK_RIKET) * 1000 : null;
